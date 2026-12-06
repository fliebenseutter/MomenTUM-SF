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

import xarray as xr  # noqa: E402

from dromos_routing import ice_cmems, ice_model, route  # noqa: E402

# Baffin Bay (east entrance) → Beaufort Sea (west exit), snapped to the nearest sea cell.
WAYPOINTS = {"nwp": ((73.5, -68.0), (71.0, -130.0))}


def latlon(s: str) -> tuple[float, float]:
    """Parse "LAT,LON" (e.g. "68.5,-101.0") for --waypoints."""
    try:
        lat, lon = (float(v) for v in s.split(","))
    except ValueError:
        raise argparse.ArgumentTypeError(f"expected LAT,LON, got {s!r}") from None
    return lat, lon


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default="2024-09-15")
    ap.add_argument("--corridor", default="nwp")
    ap.add_argument("--classes", nargs="+", default=["PC7"])
    ap.add_argument("--variants", nargs="+", default=["ice_aware", "naive"])
    ap.add_argument("--background", type=Path,
                    help="shared-format ice grid to use instead of the CMEMS forecast (e.g. a reanalysis "
                         "grid for 2018-2021 dates, which the forecast product does not cover)")
    ap.add_argument("--model-grid", type=Path,
                    help="WS A model grid (ice_<corridor>_<date>_model.nc); fused over the background "
                         "where its coverage == 1")
    ap.add_argument("--waypoints", nargs=2, type=latlon, metavar="LAT,LON",
                    help="start and end instead of the corridor default (still snapped to sea)")
    ap.add_argument("--bbox", nargs=4, type=float, metavar=("LAT0", "LAT1", "LON0", "LON1"),
                    help="crop the ice grid before routing (smaller mesh, faster); default: whole grid. The 2x2 "
                         "mesh-input blocks then align to the cropped grid, so compare runs with the same bbox. "
                         "The output file name ignores --bbox/--waypoints: a leg run overwrites a full run "
                         "of the same date and source")
    args = ap.parse_args()

    ds = xr.open_dataset(args.background) if args.background else ice_cmems.ice_grid(args.date, args.corridor)
    if args.model_grid:
        ds = ice_model.fuse(ds, xr.open_dataset(args.model_grid))
    if args.bbox:
        lat0, lat1, lon0, lon1 = args.bbox
        ds = ds.sel(lat=slice(lat0, lat1), long=slice(lon0, lon1))
        if ds.lat.size < 4 or ds.long.size < 4:
            raise SystemExit(f"--bbox {args.bbox} leaves too few grid cells ({ds.lat.size}x{ds.long.size})")
        if "model_coverage" in ds:  # keep the attribute in step with the cropped grid
            ds.attrs["model_cell_fraction"] = float(ds["model_coverage"].mean())
    if args.model_grid:
        print(f"model grid fused: {float(ds['model_coverage'].mean()):.1%} of routing-grid cells from the SAR model")
    tag = ds.attrs.get("source", "cmems")
    start, end = (route.nearest_sea(ds, *wp) for wp in (args.waypoints or WAYPOINTS[args.corridor]))
    print(f"waypoints (snapped to sea): {start} -> {end}")
    import numpy as np
    from dromos_routing import polaris
    for cls in args.classes:
        sic = ds["SIC"].values[0] / 100
        r = polaris.rio(np.where(ds["land"].values.astype(bool), np.nan, sic), np.clip(ds["SOD"].values[0], 0, 11), cls)
        b = polaris.blocked(r, cls)
        for name, (la, lo) in (("start", start), ("end", end)):
            # Checked on the 2x2 max-coarsened input of build_inputs (MeshiPhi may coarsen further).
            if not route.in_mesh_input(ds, la, lo):
                print(f"WARNING {cls}: {name} waypoint lies in the trimmed edge, outside the mesh input")
            elif "ice_aware" in args.variants and route.blocked_in_mesh(b, ds, la, lo):
                # Only the ice_aware plan makes blocked cells inaccessible; naive ignores them.
                print(f"WARNING {cls}: {name} waypoint is in a POLARIS-blocked cell of the mesh input "
                      "(ice_aware plan)")

    features = []
    for cls in args.classes:
        for variant in args.variants:
            t0 = time.time()
            work = ice_cmems.CACHE / "polarroute" / f"{args.corridor}_{args.date}_{tag}_{cls}_{variant}"
            layers = route.build_inputs(ds, cls, variant, work)
            try:
                out = route.run_polarroute(work, start, end)
                f = route.to_feature(out, ds, layers, args.corridor, cls, variant)
            except RuntimeError as e:
                msg = str(e)
                no_path = "NoRouteFoundError" in msg or msg.startswith("no path found")
                kind = "no path found" if no_path else "PolarRoute FAILED"
                print(f"{cls}/{variant}: {kind} ({msg.splitlines()[-1][:160]})")
                continue
            features.append(f)
            p = f["properties"]
            print(f"{cls:>4}/{variant:<9} {p['distance_nm']:>7} nm  {p['duration_h']} h  fuel {p['fuel_t']} t  "
                  f"min RIO {p['min_rio']}  blocked={p['blocked']}  ({time.time() - t0:.0f}s)")

    out = ice_cmems.CACHE / f"routes_{args.corridor}_{args.date.replace('-', '')}_{tag}.geojson"
    out.write_text(json.dumps({"type": "FeatureCollection", "features": features}, indent=1))
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
