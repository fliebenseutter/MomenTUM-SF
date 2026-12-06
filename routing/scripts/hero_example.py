"""Save the pitch hero example as a self-contained folder: data, computed routes, comparison and chart.

  uv run --with matplotlib python scripts/hero_example.py --date 2024-08-25 --ship-class PC7 --run r2

Writes docs/hero/<date>/:
  fixtures/ice_fresh_cmems_coarse.nc   ice the dromos plan used (CMEMS, voyage date), 2x2-coarsened for size
  fixtures/ice_conventional_coarse.nc  ice the conventional plan used (7-day-old, 25 km block-max), 2x2-coarsened
  hero.geojson                   dromos route + conventional detour + savings (from compare.py)
  compare.json                   all comparison rows of the run, incl. assumptions
  map_nwp.png                    chart: both ice pictures with the dromos route
  map_detour.png                 chart: dromos route vs the detour via Panama
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import matplotlib  # noqa: E402

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import xarray as xr  # noqa: E402

from dromos_routing import baseline, ice_cmems, polaris  # noqa: E402

REPO = Path(__file__).resolve().parents[2]


def coarse_copy(ds: xr.Dataset, out: Path) -> None:
    small = ds.coarsen(lat=2, long=2, boundary="trim").mean()
    for v in ("SOD", "land"):
        if v in ds:
            small[v] = ds[v].coarsen(lat=2, long=2, boundary="trim").max().astype("int8")
    small = small.drop_vars([v for v in ("SIC_std",) if v in small])
    small.attrs = dict(ds.attrs) | {"note": "2x2-coarsened copy for the hero example (size); real CMEMS-derived data"}
    small.to_netcdf(out, encoding={v: {"zlib": True, "complevel": 6} for v in small.data_vars})


def panel(ax, ds: xr.Dataset, title: str, ship_class: str, route=None, conservative=False) -> None:
    sic = ds["SIC"].values[0]
    land = ds["land"].values.astype(bool)
    sod = np.clip(ds["SOD"].values[0], 0, 11)
    rio = polaris.rio(np.where(land, np.nan, sic / 100), sod, ship_class)
    blk = polaris.blocked(rio, ship_class) | (polaris.elevated(rio, ship_class) if conservative else False)
    lon, lat = ds.long.values, ds.lat.values
    ax.pcolormesh(lon, lat, np.where(land, np.nan, sic), cmap="Blues", vmin=0, vmax=100, shading="auto")
    ax.contourf(lon, lat, land.astype(float), levels=[0.5, 1.5], colors=["#c8bfa8"])
    ax.contourf(lon, lat, (blk & ~land).astype(float), levels=[0.5, 1.5], colors=["#d62728"], alpha=0.45)
    if route is not None:
        c = np.array(route)
        ax.plot(c[:, 0], c[:, 1], color="#2ca02c", lw=2.5, label="dromos route")
    ax.set_title(title, fontsize=10)
    ax.set_xlim(lon.min(), lon.max()); ax.set_ylim(lat.min(), lat.max())
    ax.set_xlabel("longitude"); ax.set_ylabel("latitude")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default="2024-08-25")
    ap.add_argument("--ship-class", default="PC7")
    ap.add_argument("--run", default="r2")
    args = ap.parse_args()
    out = REPO / "docs" / "hero" / args.date
    out.mkdir(parents=True, exist_ok=True)

    fresh = ice_cmems.ice_grid(args.date)
    conv = baseline.baseline_grid(args.date)
    (out / "fixtures").mkdir(exist_ok=True)  # .nc is git-ignored except under fixtures/
    coarse_copy(fresh, out / "fixtures" / "ice_fresh_cmems_coarse.nc")
    coarse_copy(conv, out / "fixtures" / "ice_conventional_coarse.nc")
    hero_src = ice_cmems.CACHE / f"hero_{args.run}_{args.date}_{args.ship_class}.geojson"
    shutil.copy(hero_src, out / "hero.geojson")
    shutil.copy(ice_cmems.CACHE / f"compare_{args.run}.json", out / "compare.json")
    hero = json.loads(hero_src.read_text())
    dromos = next(f for f in hero["features"] if f["properties"]["plan"] == "dromos")
    detour = next(f for f in hero["features"] if f["properties"]["plan"] == "conventional")
    s = hero["properties"]["saved"]

    fig, axes = plt.subplots(1, 2, figsize=(15, 5.2), constrained_layout=True)
    panel(axes[0], conv, f"Conventional: ice picture 7 days old, 25 km (from {conv.attrs['baseline_info_date']})\n"
          f"red = no-go for {args.ship_class} → no safe passage found", args.ship_class, conservative=True)
    panel(axes[1], fresh, f"dromos: fresh ice on {args.date}\nred = POLARIS no-go → route found: "
          f"{dromos['properties']['distance_nm']:.0f} nm", args.ship_class, dromos["geometry"]["coordinates"])
    axes[1].legend(loc="lower left")
    fig.suptitle(f"Northwest Passage, {args.date}, ship class {args.ship_class}: blue = ice concentration "
                 f"(darker = more ice)", fontsize=11)
    fig.savefig(out / "map_nwp.png", dpi=110)
    plt.close(fig)

    fig, ax = plt.subplots(figsize=(11, 6), constrained_layout=True)
    c = np.array(detour["geometry"]["coordinates"]); d = np.array(dromos["geometry"]["coordinates"])
    ax.plot(c[:, 0], c[:, 1], color="#d62728", lw=2,
            label=f"conventional: passage looks closed → via Panama, {detour['properties']['distance_nm']:,.0f} nm")
    ax.plot(d[:, 0], d[:, 1], color="#2ca02c", lw=3, label=f"dromos: Northwest Passage, {dromos['properties']['distance_nm']:,.0f} nm")
    ax.scatter([-68.0, -130.0], [73.5, 71.0], color="k", zorder=5)
    ax.annotate("start: Baffin Bay", (-68.0, 73.5), xytext=(5, 5), textcoords="offset points")
    ax.annotate("end: Beaufort Sea", (-130.0, 71.0), xytext=(5, -12), textcoords="offset points")
    ax.set_xlim(-175, -45); ax.set_ylim(0, 80); ax.grid(alpha=0.3)
    ax.set_xlabel("longitude"); ax.set_ylabel("latitude")
    ax.set_title(f"{args.date}, {args.ship_class}: saved {s['distance_nm']:,.0f} nm ({s['distance_pct']:.0f} %) "
                 f"≈ {s['time_h'] / 24:.0f} days, {s['fuel_t']:,.0f} t fuel (modelled scenario)")
    ax.legend(loc="lower left")
    fig.savefig(out / "map_detour.png", dpi=110)
    plt.close(fig)

    for p in sorted(out.rglob("*")):
        if p.is_dir():
            continue
        print(f"{p.relative_to(REPO)}: {p.stat().st_size / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
