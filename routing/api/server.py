"""dromos route API (standard library only). Runs as a Chalk ScalingGroup with the `dromos-routes`
volume mounted at /routes, and locally for development.

Endpoints:
  GET /health                         → {"ok": true}
  GET /runs                           → list of route runs on the volume
  GET /routes?run=r1[&date=...][&ship_class=...][&variant=...]
                                      → GeoJSON FeatureCollection in the shared route format (docs/hackathon/PLAN.md §3),
                                        plus properties.no_route = jobs where no compliant path exists
                                        and properties.failed = jobs that crashed (route unknown)
CORS is open so the UI can call it from a browser.

  python server.py --root /routes --port 8080        (Chalk)
  python server.py --root ../../data/cache/volume    (local: a folder with <run>/*.json)
"""

from __future__ import annotations

import argparse
import json
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path("/routes")
RUN_RE = re.compile(r"[A-Za-z0-9_-]{1,64}")  # run names only: no paths (endpoint is public)


EXC_PREFIX_RE = re.compile(r"^[\w.]+(?:Error|Exception)\s*:\s*")  # e.g. "polar_route.x.NoRouteFoundError: "
PATH_RE = re.compile(r"(?<![\w.])(?:/|[A-Za-z]:\\)[^\s'\"]+")  # absolute paths, also quoted '/tmp/x'; "km/h" stays


def public_error(err: object) -> str:
    """Error text for the public endpoint: drop a leading exception type and replace file paths with <path>."""
    return PATH_RE.sub("<path>", EXC_PREFIX_RE.sub("", str(err or "").strip()))[:160]


def load_run(run: str) -> tuple[list[dict], list[dict], list[dict]]:
    """Split a run's records into (features, no_route, failed).

    no_route: status "no_path", PolarRoute found no compliant path (the passage is closed for that ship).
    failed:   any other non-ok status (job crash, bad input): NOT evidence that no route exists.
    """
    features, no_route, failed = [], [], []
    folder = ROOT / run
    if not folder.is_dir():
        return features, no_route, failed
    for f in sorted(folder.glob("*.json")):
        try:
            rec = json.loads(f.read_text())
            if not isinstance(rec, dict):
                continue
            if rec.get("status") == "ok":
                feat = rec["feature"]
                feat["properties"]["compute_s"] = rec.get("seconds")
                features.append(feat)
            else:
                entry = {"route_id": rec.get("route_id"), "status": rec.get("status"),
                         "error": public_error(rec.get("error")), "seconds": rec.get("seconds")}
                (no_route if rec.get("status") == "no_path" else failed).append(entry)
        except (OSError, json.JSONDecodeError, KeyError, TypeError):
            continue  # skip malformed records instead of dropping the connection
    return features, no_route, failed


def list_runs() -> list[str]:
    """Run folders that /routes accepts (names matching RUN_RE); hidden or odd names are not listed."""
    if not ROOT.is_dir():
        return []
    return sorted(p.name for p in ROOT.iterdir() if p.is_dir() and RUN_RE.fullmatch(p.name))


FILTERS = ("date", "ship_class", "variant", "corridor")


def rid_fields(rid: str) -> dict:
    """route_id = <corridor>-<class>-<variant>-<YYYY-MM-DD>: parse it so no-route records filter on exact fields.
    Assumes corridor, class and variant contain no '-' (true for nwp / PC3 / ice_aware ...)."""
    parts = str(rid).split("-", 3)
    return dict(zip(("corridor", "ship_class", "variant", "date"), parts)) if len(parts) == 4 else {}


def routes_response(run: str, q: dict) -> dict:
    """GeoJSON FeatureCollection for one run, filtered by the optional query fields in FILTERS."""
    features, no_route, failed = load_run(run)

    def keep(props: dict) -> bool:
        return all(props.get(k) == q[k] for k in FILTERS if k in q)

    def keep_records(records: list[dict]) -> list[dict]:
        return [r for r in records if keep(rid_fields(r.get("route_id") or ""))]

    return {"type": "FeatureCollection", "features": [f for f in features if keep(f["properties"])],
            "properties": {"run": run, "no_route": keep_records(no_route), "failed": keep_records(failed)}}


class Handler(BaseHTTPRequestHandler):
    def _send(self, code: int, body: dict) -> None:
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:  # noqa: N802 (http.server API)
        url = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(url.query).items()}
        if url.path == "/health":
            return self._send(200, {"ok": True})
        if url.path == "/runs":
            runs = list_runs()
            return self._send(200, {"runs": runs})
        if url.path == "/routes":
            run = q.get("run")
            if not run or not RUN_RE.fullmatch(run):
                return self._send(400, {"error": "query parameter 'run' is required (letters, digits, - and _), see /runs"})
            return self._send(200, routes_response(run, q))
        return self._send(404, {"error": "not found", "endpoints": ["/health", "/runs", "/routes?run="]})

    def log_message(self, fmt: str, *args) -> None:  # keep logs short
        print(f"{self.address_string()} {fmt % args}", flush=True)


def main() -> None:
    global ROOT
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path, default=ROOT)
    ap.add_argument("--port", type=int, default=8080)
    args = ap.parse_args()
    ROOT = args.root
    print(f"dromos route API on :{args.port}, root={ROOT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", args.port), Handler).serve_forever()


if __name__ == "__main__":
    main()
