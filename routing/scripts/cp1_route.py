"""CP1: real Copernicus Marine ice → POLARIS → PolarRoute → shared GeoJSON, for one corridor and date.

Usage (from routing/):
  uv run python scripts/cp1_route.py --date 2024-09-15 --classes PC7 none --variants ice_aware naive

Output: ../data/cache/routes_<corridor>_<date>_cmems.geojson (data/cache is git-ignored).
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from dromos_routing import ice_cmems, route  # noqa: E402

# Baffin Bay (east entrance) → Beaufort Sea (west exit), snapped to the nearest sea cell.
WAYPOINTS = {"nwp": ((73.5, -68.0), (71.0, -130.0))}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default="2024-09-15")
    ap.add_argument("--corridor", default="nwp")
    ap.add_argument("--classes", nargs="+", default=["PC7"])
    ap.add_argument("--variants", nargs="+", default=["ice_aware", "naive"])
    args = ap.parse_args()

    ds = ice_cmems.ice_grid(args.date, args.corridor)
    start, end = (route.nearest_sea(ds, *wp) for wp in WAYPOINTS[args.corridor])
    print(f"waypoints (snapped to sea): {start} -> {end}")
    import numpy as np
    from dromos_routing import polaris
    for cls in args.classes:
        sic = ds["SIC"].values[0] / 100
        r = polaris.rio(np.where(ds["land"].values.astype(bool), np.nan, sic), np.clip(ds["SOD"].values[0], 0, 11), cls)
        b = polaris.blocked(r, cls)
        for name, (la, lo) in (("start", start), ("end", end)):
            i = int(np.abs(ds.lat.values - la).argmin()); j = int(np.abs(ds.long.values - lo).argmin())
            if b[i, j]:
                print(f"WARNING {cls}: {name} waypoint is in a POLARIS-blocked cell (RIO {r[i, j]:.0f})")

    features = []
    for cls in args.classes:
        for variant in args.variants:
            t0 = time.time()
            work = ice_cmems.CACHE / "polarroute" / f"{args.corridor}_{args.date}_{cls}_{variant}"
            layers = route.build_inputs(ds, cls, variant, work)
            try:
                out = route.run_polarroute(work, start, end)
                f = route.to_feature(out, ds, layers, args.corridor, cls, variant)
            except RuntimeError as e:
                msg = str(e)
                kind = "no path found" if "NoRouteFoundError" in msg else "PolarRoute FAILED"
                print(f"{cls}/{variant}: {kind} ({msg.splitlines()[-1][:160]})")
                continue
            features.append(f)
            p = f["properties"]
            print(f"{cls:>4}/{variant:<9} {p['distance_nm']:>7} nm  {p['duration_h']} h  fuel {p['fuel_t']} t  "
                  f"min RIO {p['min_rio']}  blocked={p['blocked']}  ({time.time() - t0:.0f}s)")

    out = ice_cmems.CACHE / f"routes_{args.corridor}_{args.date.replace('-', '')}_cmems.geojson"
    out.write_text(json.dumps({"type": "FeatureCollection", "features": features}, indent=1))
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
