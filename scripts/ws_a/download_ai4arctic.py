"""Download an AI4Arctic Ready-To-Train subset from figshare (WS A, docs/hackathon/PLAN.md §2).

Standard library only, so it runs in a bare python image inside a Chalk sandbox,
writing straight into the `ai4arctic` Chalk Volume.

Datasets (both CC BY 4.0, DTU):
  train: Ready-To-Train v3, figshare article 21316608 (512 scenes, ~60 GB)
  test:  Ready-To-Train test set with labels, figshare article 21762830 (20 scenes, ~2.5 GB)

The selection is deterministic: CIS scenes (Canadian Ice Service charts, the NWP area)
sorted by time and sampled at an even stride, so the subset spans all seasons and years.
Files already present with the right size and MD5 are skipped, so re-running with a
larger --n-cis only adds scenes.

Usage:
  python download_ai4arctic.py --out /data --n-cis 80 --n-dmi 0 --test
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

TRAIN_ARTICLE = 21316608
TEST_ARTICLE = 21762830
API = "https://api.figshare.com/v2/articles/{}/files?page_size=1000"
CHUNK = 1 << 20


def list_files(article: int) -> list[dict]:
    with urllib.request.urlopen(API.format(article), timeout=60) as r:
        return json.load(r)


def stride_sample(items: list[dict], n: int) -> list[dict]:
    """Pick n items evenly spread over the time-sorted list (all if n >= len)."""
    items = sorted(items, key=lambda f: f["name"])
    if n <= 0:
        return []
    if n >= len(items):
        return items
    step = len(items) / n
    return [items[int(i * step)] for i in range(n)]


def select_train(files: list[dict], n_cis: int, n_dmi: int) -> list[dict]:
    scenes = [f for f in files if f["name"].endswith("_prep.nc")]
    cis = [f for f in scenes if "_cis_" in f["name"]]
    dmi = [f for f in scenes if "_dmi_" in f["name"]]
    return stride_sample(cis, n_cis) + stride_sample(dmi, n_dmi)


def select_test(files: list[dict]) -> list[dict]:
    keep = ("_prep.nc", "_prep_reference.nc")
    return [f for f in files if f["name"].endswith(keep)]


def md5sum(path: Path) -> str:
    h = hashlib.md5()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(CHUNK), b""):
            h.update(block)
    return h.hexdigest()


def is_complete(path: Path, meta: dict) -> bool:
    return path.exists() and path.stat().st_size == meta["size"] and md5sum(path) == meta["computed_md5"]


def download(meta: dict, dest: Path, retries: int = 4) -> tuple[str, str]:
    if is_complete(dest, meta):
        return meta["name"], "skipped"
    tmp = dest.with_suffix(dest.suffix + ".part")
    for attempt in range(1, retries + 1):
        try:
            with urllib.request.urlopen(meta["download_url"], timeout=120) as r, tmp.open("wb") as fh:
                for block in iter(lambda: r.read(CHUNK), b""):
                    fh.write(block)
            if tmp.stat().st_size != meta["size"] or md5sum(tmp) != meta["computed_md5"]:
                raise IOError("size/md5 mismatch")
            tmp.replace(dest)
            return meta["name"], "downloaded"
        except Exception as exc:  # retry on any network or checksum error
            print(f"  retry {attempt}/{retries} {meta['name']}: {exc}", flush=True)
            time.sleep(5 * attempt)
    tmp.unlink(missing_ok=True)
    return meta["name"], "failed"


def run(jobs: list[tuple[dict, Path]], workers: int) -> dict[str, str]:
    results: dict[str, str] = {}
    done_bytes = 0
    total = sum(m["size"] for m, _ in jobs)
    t0 = time.time()
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = {pool.submit(download, m, p): m for m, p in jobs}
        for i, fut in enumerate(as_completed(futs), 1):
            name, status = fut.result()
            results[name] = status
            if status != "failed":
                done_bytes += futs[fut]["size"]
            rate = done_bytes / max(time.time() - t0, 1e-6) / 1e6
            print(f"[{i}/{len(jobs)}] {status:10s} {name}  ({done_bytes/1e9:.2f}/{total/1e9:.2f} GB, {rate:.0f} MB/s)", flush=True)
    return results


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", type=Path, default=Path("/data"))
    ap.add_argument("--n-cis", type=int, default=80)
    ap.add_argument("--n-dmi", type=int, default=0)
    ap.add_argument("--test", action="store_true", help="also fetch the labelled test set")
    ap.add_argument("--workers", type=int, default=12, help="DTU serves ~1 MB/s per connection")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    train = select_train(list_files(TRAIN_ARTICLE), args.n_cis, args.n_dmi)
    test = select_test(list_files(TEST_ARTICLE)) if args.test else []
    jobs = [(m, args.out / "train" / m["name"]) for m in train] + [(m, args.out / "test" / m["name"]) for m in test]
    total_gb = sum(m["size"] for m, _ in jobs) / 1e9
    print(f"train scenes: {len(train)}, test files: {len(test)}, total {total_gb:.2f} GB", flush=True)
    if args.dry_run:
        for m, p in jobs:
            print(f"  {p}  {m['size']/1e6:.0f} MB")
        return 0

    for sub in ("train", "test"):
        (args.out / sub).mkdir(parents=True, exist_ok=True)
    results = run(jobs, args.workers)

    manifest = {
        "created_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": {"train": f"figshare {TRAIN_ARTICLE} (AI4Arctic RTT v3, CC BY 4.0)",
                   "test": f"figshare {TEST_ARTICLE} (AI4Arctic RTT test, CC BY 4.0)"},
        "args": {"n_cis": args.n_cis, "n_dmi": args.n_dmi, "test": args.test},
        "files": [{"split": p.parent.name, "name": m["name"], "size": m["size"], "md5": m["computed_md5"],
                   "status": results.get(m["name"])} for m, p in jobs],
    }
    (args.out / "manifest.json").write_text(json.dumps(manifest, indent=1))
    # Chalk Volume writes are staged until committed; other sandboxes see only committed versions.
    commit = args.out / ".chalk-volume" / "commit"
    if commit.exists():
        r = subprocess.run([str(commit)], cwd=commit.parent, capture_output=True, text=True)
        print(f"volume commit: rc={r.returncode} {r.stdout.strip()} {r.stderr.strip()}", flush=True)
    failed = [n for n, s in results.items() if s == "failed"]
    print(f"done: {len(results) - len(failed)} ok, {len(failed)} failed", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
