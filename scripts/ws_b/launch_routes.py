"""Fan out dromos route jobs on Chalk: one CPU sandbox per (date, ship class, variant).

Each sandbox runs routing/scripts/route_job.py (PolarRoute + POLARIS) on a shipped ice grid and writes
one JSON record to the `dromos-routes` Chalk Volume under /<run>/. The sandbox's entrypoint is the job,
so it exits, and stops billing, when the job ends.

Environment quota (WS A notes): 16 CPU cores and 64 GiB in total, shared with GPU training.
Keep --cpu x jobs small, or use --max-jobs.

    uv run python scripts/ws_b/launch_routes.py launch --run r1 --dates 2025-08-20 --classes PC3 PC7 none
    uv run python scripts/ws_b/launch_routes.py status --run r1
    uv run python scripts/ws_b/launch_routes.py collect --run r1      # → data/cache/routes_<run>.geojson
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import tarfile
import tempfile
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

from chalkcompute import Image, Sandbox, Volume

try:
    from chalkcompute import QuotaExceededError
except ImportError:  # older chalkcompute: fall back to the message match in is_quota_error
    class QuotaExceededError(Exception):  # type: ignore[no-redef]
        pass

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "data" / "cache"
VOLUME = "dromos-routes"
BASE_IMAGE = "python:3.12-slim"
PIP = ["polar-route==1.2.0", "xarray", "netCDF4", "scipy", "pandas", "numpy"]


RUN_RE = re.compile(r"[A-Za-z0-9_-]{1,64}")  # same rule as the route API (routing/api/server.py)


def run_name(value: str) -> str:
    """argparse type for --run: only names the route API can serve (it rejects anything else)."""
    if not RUN_RE.fullmatch(value):
        raise argparse.ArgumentTypeError(f"invalid run name {value!r}: use 1-64 letters, digits, - or _")
    return value


def sandbox_prefix(run: str) -> str:
    """Name prefix shared by a run's sandboxes (used by `status` to find them)."""
    r = re.sub(r"-+", "-", run.lower().replace("_", "-"))[:16].strip("-") or "run"
    return f"ws-b-route-{r}-"


def sandbox_name(run: str, date: str, cls: str, variant: str) -> str:
    """DNS-safe sandbox name (lowercase letters, digits, '-'; at most 63 characters). The run name may hold
    uppercase or '_' (allowed by the API), so it is lowercased, '_' becomes '-', and it is cut to 16 characters."""
    return f"{sandbox_prefix(run)}{date.replace('-', '')}-{cls.lower()}-{variant.replace('_', '')}-{uuid.uuid4().hex[:4]}"


def select_jobs(dates, classes, variants, only, max_jobs) -> list[tuple[str, str, str]]:
    """All (date, class, variant) jobs, restricted to --only triples (date:class:variant), then capped at max_jobs.
    Raises ValueError for --only triples that match no job (typo, or a date missing from --dates)."""
    jobs = [(d, c, v) for d in dates for c in classes for v in variants]
    if only:
        wanted = {tuple(x.split(":")) for x in only}
        unmatched = sorted(":".join(w) for w in wanted - set(jobs))
        if unmatched:
            raise ValueError(f"--only triples match no job in --dates/--classes/--variants: {', '.join(unmatched)}")
        jobs = [j for j in jobs if j in wanted]
    return jobs[:max_jobs]


def is_quota_error(exc: BaseException) -> bool:
    """Environment quota rejection. chalkcompute raises a typed QuotaExceededError (RESOURCE_EXHAUSTED);
    the message match is a fallback for SDK versions without it."""
    return isinstance(exc, QuotaExceededError) or "quota exceeded" in str(exc).lower()


def grid_path(date: str, corridor: str, source: str) -> Path:
    return CACHE / f"ice_{corridor}_{date.replace('-', '')}_{source}.nc"


def package_archive(grids: list[Path]) -> Path:
    """Tar the routing package, the job script and the ice grids with POSIX names.

    Same workaround as WS A: chalkcompute's add_local_dir on Windows uploads nested files under
    backslash names, so ship one flat archive and extract it in the container.
    """
    folder = Path(tempfile.mkdtemp(prefix="dromos_routes_"))
    out = folder / "dromos_routes.tar.gz"
    with tarfile.open(out, "w:gz") as tar:
        for src in sorted((ROOT / "routing" / "dromos_routing").glob("*.py")):
            tar.add(src, arcname=src.relative_to(ROOT).as_posix())
        job = ROOT / "routing" / "scripts" / "route_job.py"
        tar.add(job, arcname=job.relative_to(ROOT).as_posix())
        for g in grids:
            tar.add(g, arcname=f"grids/{g.name}")
    return out


def image(archive: Path) -> Image:
    # python:3.12-slim lacks libexpat (needed by the PolarRoute stack's imports): install it via apt.
    return Image.base(BASE_IMAGE).apt_install(["libexpat1"]).pip_install(PIP).add_local_dir(str(archive.parent), "/pkg")


UNPACK = "mkdir -p /app && tar -xzf /pkg/dromos_routes.tar.gz -C /app && cd /app"
# Commit the mounted volume from inside the sandbox. Not in the public docs; the SDK itself uses this control
# file (chalkcompute/_experiment_context.py: <mount>/.chalk-volume/commit), and run r1 used it successfully.
# A failed commit loses the record silently otherwise, so it is reported in the sandbox log (see `status`).
COMMIT = "(cd /routes/.chalk-volume && ./commit) || echo 'WARNING: volume commit failed, record not saved' >&2"


def launch(args) -> int:
    grids = {d: grid_path(d, args.corridor, args.source) for d in args.dates}
    missing = [str(p) for p in grids.values() if not p.exists()]
    if missing:
        print("missing ice grids (run routing/scripts/cp1_route.py or ice_cmems.ice_grid first):", *missing, sep="\n  ")
        return 1
    try:
        jobs = select_jobs(args.dates, args.classes, args.variants, args.only, args.max_jobs)
    except ValueError as exc:
        print(exc, file=sys.stderr)
        return 2
    img = image(package_archive(list(grids.values())))
    ok = 0
    queue = list(jobs)
    deadline = time.time() + args.wait_minutes * 60
    while queue:
        date, cls, variant = queue.pop(0)
        name = sandbox_name(args.run, date, cls, variant)
        cmd = (f"{UNPACK} && python -u routing/scripts/route_job.py --ice-grid grids/{grids[date].name} "
               f"--ship-class {cls} --variant {variant} --corridor {args.corridor} --out /routes/{args.run}; "
               f"rc=$?; {COMMIT}; exit $rc")
        try:
            sb = Sandbox(
                image=img,
                name=name,
                cpu=args.cpu,
                memory=args.memory,
                volumes=[(VOLUME, "/routes")],
                entrypoint=["sh", "-c", cmd],
                lifetime=f"{args.minutes * 60}s",
                tags={"owner": args.owner, "purpose": "ws-b-routing", "run": args.run},
            ).run()
            print(f"started {name} id={sb.id}", flush=True)
            ok += 1
        except Exception as exc:
            quota = is_quota_error(exc)
            if quota and time.time() < deadline:
                # Shared 16-core environment quota: wait for cores to free up, then retry this job.
                print(f"quota full, waiting to start {date} {cls} {variant} ...", flush=True)
                queue.insert(0, (date, cls, variant))
                time.sleep(30)
                continue
            print(f"FAILED {name}: {exc}", file=sys.stderr, flush=True)
    print(f"{ok}/{len(jobs)} sandboxes started")
    return 0 if ok == len(jobs) else 1


def status(args) -> int:
    for info in Sandbox.list_all():  # returns SandboxInfo records
        name = info.name or ""
        if name.startswith(sandbox_prefix(args.run)):
            print(name, info.status, info.status_message or "")
    return 0


def record_time(rec: dict, updated_at: datetime | None) -> datetime:
    """When a job record was written: its own `finished_at`, else the volume file's `updated_at`.

    Both become timezone-aware datetimes, so records with and without `finished_at` compare correctly.
    """
    try:
        ts = datetime.fromisoformat(rec["finished_at"])
    except (KeyError, TypeError, ValueError):
        ts = updated_at if isinstance(updated_at, datetime) else datetime.min
    return ts if ts.tzinfo else ts.replace(tzinfo=timezone.utc)


def split_records(records: dict[str, tuple[datetime, dict]]) -> tuple[list[dict], list[dict], list[dict]]:
    """(features, no_route, failed), sorted by route_id. Same split as the route API (routing/api/server.py):
    no_route = status "no_path" (no compliant path); failed = any other non-ok status (crash, route unknown)."""
    features, no_route, failed = [], [], []

    def rid(rec: dict) -> str:
        return rec.get("route_id") or rec.get("feature", {}).get("properties", {}).get("route_id", "")

    for _, rec in sorted(records.values(), key=lambda t: rid(t[1])):
        if rec.get("status") == "ok":
            features.append(rec["feature"] | {"properties": rec["feature"]["properties"] | {"compute_s": rec.get("seconds")}})
        else:
            (no_route if rec.get("status") == "no_path" else failed).append(rec)
    return features, no_route, failed


def collect(args) -> int:
    """Merge job records across ALL volume versions.

    Each sandbox commits a version based on the snapshot it mounted at start, so concurrent jobs
    overwrite each other in `main` (last commit wins). Every record still exists in the version
    its job committed, so we read every version. A later version can still carry a STALE copy of another
    job's file (from the snapshot it mounted), so the newest record is chosen by its own `finished_at`
    timestamp (written by route_job.py), falling back to the file's `updated_at`, never by version id.
    """
    vol = Volume(VOLUME)
    records: dict[str, tuple[datetime, dict]] = {}
    seen: set[tuple[str, str]] = set()  # (path, hash): skip identical copies across versions
    for ver in vol.versions():  # pages through the server cursor (limit is the page size), so all versions
        snap = vol.at_version(ver.id)
        try:
            entries = snap.listdir(args.run)
        except Exception:
            continue
        for entry in entries:
            path = getattr(entry, "path", str(entry))
            if not path.startswith(f"{args.run}/") or not path.endswith(".json"):  # no r1 vs r10 mixing
                continue
            key = (path, getattr(entry, "hash", "") or f"v{ver.id}")
            if key in seen:
                continue
            seen.add(key)
            try:
                raw = snap.read_file(path)
                rec = json.loads(raw if isinstance(raw, str) else raw.decode())
            except Exception as exc:  # noqa: BLE001 (one unreadable record must not abort the collect)
                print(f"skipping {path} (version {ver.id}): {exc}", file=sys.stderr, flush=True)
                continue
            if not isinstance(rec, dict):
                print(f"skipping {path} (version {ver.id}): not a JSON object", file=sys.stderr, flush=True)
                continue
            ts = record_time(rec, getattr(entry, "updated_at", None))
            rid = Path(path).stem
            if rid not in records or ts > records[rid][0]:
                records[rid] = (ts, rec)
    features, no_route, failed = split_records(records)
    other = no_route + failed
    if args.publish:
        # Write the merged records back to `main` in one commit, so a fresh mount (route API) sees all.
        stage = Path(tempfile.mkdtemp(prefix="dromos_publish_")) / args.run
        stage.mkdir(parents=True)
        for rid, (_, rec) in records.items():
            (stage / f"{rid}.json").write_text(json.dumps(rec))
        vol.put_dir(stage, args.run)
        print(f"published {len(records)} records to chalk://{VOLUME}/{args.run}/ (main)")
    out = CACHE / f"routes_{args.run}.geojson"
    out.write_text(json.dumps({"type": "FeatureCollection", "features": features,
                               "properties": {"run": args.run, "no_route": no_route, "failed": failed}}, indent=1))
    for f in features:
        p = f["properties"]
        print(f"{p['route_id']:<34} {p['distance_nm']:>7} nm  {p['duration_h']} h  fuel {p['fuel_t']}  "
              f"minRIO {p['min_rio']}  blocked={p['blocked']}  capped {p.get('speed_capped_nm')} nm  ({p.get('compute_s')} s)")
    for r in other:
        print(f"{r.get('route_id', '?'):<34} {r.get('status')}: {str(r.get('error') or '')[:100]}")
    print(f"wrote {out}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    lp = sub.add_parser("launch")
    lp.add_argument("--run", required=True, type=run_name)
    lp.add_argument("--dates", nargs="+", default=["2025-08-20"])
    lp.add_argument("--classes", nargs="+", default=["PC3", "PC7", "none"])
    lp.add_argument("--variants", nargs="+", default=["ice_aware", "naive"])
    lp.add_argument("--corridor", default="nwp")
    lp.add_argument("--source", default="cmems", help="ice grid source tag in the cache file name")
    lp.add_argument("--cpu", default="1")
    lp.add_argument("--memory", default="3Gi")
    lp.add_argument("--minutes", type=int, default=40, help="sandbox lifetime backstop")
    lp.add_argument("--max-jobs", type=int, default=24)
    lp.add_argument("--only", nargs="+", help="restrict to date:class:variant triples")
    lp.add_argument("--owner", default="fliebenseutter", help="GitHub user for the sandboxes' owner tag (default: WS B owner)")
    lp.add_argument("--wait-minutes", type=int, default=0,
                    help="on CPU-quota errors, retry for up to this many minutes instead of failing")
    for name in ("status", "collect"):
        sp = sub.add_parser(name)
        sp.add_argument("--run", required=True, type=run_name)
        if name == "collect":
            sp.add_argument("--publish", action="store_true", help="write merged records back to the volume's main")
    args = ap.parse_args()
    return {"launch": launch, "status": status, "collect": collect}[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
