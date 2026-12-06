"""Write a historical background ice grid (OSI SAF SIC, shared format) for one corridor and date.

Usage (from routing/):
  uv run python scripts/make_background.py --date 2018-09-17 --corridor nwp --out ../data/cache

Output: <out>/ice_<corridor>_<YYYYMMDD>_osisaf.nc, validated with dromos.ice_grid. Pass it to
cp1_route.py --background, together with --model-grid for the same date.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROUTING = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROUTING))
sys.path.insert(0, str(ROUTING.parent))  # repo root, for dromos.ice_grid (numpy-only)

import numpy as np  # noqa: E402

from dromos.ice_grid import IceGrid, ice_grid_filename  # noqa: E402
from dromos_routing import ice_osisaf  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", required=True, help="YYYY-MM-DD (OSI-450-a to 2020, OSI-430-a from 2021)")
    ap.add_argument("--corridor", default="nwp", choices=sorted(ice_osisaf.CORRIDORS))
    ap.add_argument("--out", type=Path, default=ROUTING.parent / "data" / "cache")
    ap.add_argument("--land", default="naturalearth", choices=["naturalearth", "osisaf"],
                    help="land mask: Natural Earth 10 m polygons (default) or the 25 km OSI SAF flag")
    ap.add_argument("--ice-sod", type=int, default=ice_osisaf.DEFAULT_ICE_SOD,
                    help="POLARIS index for every ice cell (product has no stage of development)")
    args = ap.parse_args()

    ds = ice_osisaf.ice_grid(args.date, args.corridor, land_source=args.land, ice_sod=args.ice_sod)
    IceGrid.from_dataset(ds)  # raises if the grid breaks the shared format
    path = args.out / ice_grid_filename(args.corridor, args.date, "osisaf")
    path.parent.mkdir(parents=True, exist_ok=True)
    ds.to_netcdf(path, encoding={v: {"zlib": True, "complevel": 4} for v in ds.data_vars})
    sea = ds["land"].values == 0
    sic = ds["SIC"].values[0][sea]
    print(f"{ds.attrs['model_version']} {args.date}: {sea.mean():.0%} sea cells, mean SIC {np.mean(sic):.1f} %, "
          f"ice (SIC >= {ice_osisaf.ICE_MIN_SIC:g} %) on {np.mean(sic >= ice_osisaf.ICE_MIN_SIC):.0%} of sea, max source distance "
          f"{np.nanmax(ds['src_distance_km'].values):.0f} km")
    print(f"wrote {path}")


if __name__ == "__main__":
    main()
