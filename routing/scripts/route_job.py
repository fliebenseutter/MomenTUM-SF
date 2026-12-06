"""One routing job: ice grid + ship class + variant → one GeoJSON feature (or a no-route record).

Runs locally or inside a Chalk sandbox (scripts/ws_b/launch_routes.py fans these out).

  python route_job.py --ice-grid ice_nwp_20250820_cmems.nc --ship-class PC7 --variant ice_aware --out out/
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import xarray as xr  # noqa: E402

from dromos_routing import route  # noqa: E402

WAYPOINTS = {"nwp": ((73.5, -68.0), (71.0, -130.0))}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ice-grid", type=Path, required=True)
    ap.add_argument("--ship-class", required=True)
    ap.add_argument("--variant", required=True, choices=["ice_aware", "naive", "conventional"])
    ap.add_argument("--corridor", default="nwp")
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--work", type=Path, default=Path("/tmp/dromos_work"))
    args = ap.parse_args()

    t0 = time.time()
    args.out.mkdir(parents=True, exist_ok=True)
    # Fallback id from the file name until the grid is open, so every failure still writes a record.
    m = re.search(r"(\d{4})(\d{2})(\d{2})", args.ice_grid.stem)  # ice_<corridor>_<YYYYMMDD>_<source>.nc
    fallback_date = f"{m[1]}-{m[2]}-{m[3]}" if m else args.ice_grid.stem
    rid = f"{args.corridor}-{args.ship_class}-{args.variant}-{fallback_date}"
    try:
        ds = xr.open_dataset(args.ice_grid)
        date = str(ds.time.values[0])[:10]
        rid = f"{args.corridor}-{args.ship_class}-{args.variant}-{date}"
        start, end = (route.nearest_sea(ds, *wp) for wp in WAYPOINTS[args.corridor])
        work = args.work / rid
        layers = route.build_inputs(ds, args.ship_class, args.variant, work)
        out = route.run_polarroute(work, start, end)
        feature = route.to_feature(out, ds, layers, args.corridor, args.ship_class, args.variant)
        record = {"status": "ok", "feature": feature}
    except Exception as e:  # noqa: BLE001 (record every failure)
        msg = str(e) or type(e).__name__
        no_path = "NoRouteFoundError" in msg or "no path" in msg.lower()
        record = {"status": "no_path" if no_path else "failed",
                  "route_id": rid, "error": msg.splitlines()[-1][:300]}
    record["seconds"] = round(time.time() - t0, 1)
    # collect() keeps the record with the latest finished_at per route_id (volume versions carry stale copies).
    record["finished_at"] = datetime.now(timezone.utc).isoformat()
    (args.out / f"{rid}.json").write_text(json.dumps(record))
    print(json.dumps({k: v for k, v in record.items() if k != "feature"} | (
        {"kpis": {k: record["feature"]["properties"].get(k) for k in ("distance_nm", "duration_h", "fuel_t", "min_rio", "blocked", "speed_capped_nm")}}
        if record["status"] == "ok" else {})))
    return 0 if record["status"] != "failed" else 1


if __name__ == "__main__":
    sys.exit(main())
