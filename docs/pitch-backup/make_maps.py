"""Static map images for the backup deck (hero scene NWP 2024-08-25, PC7). Pitch theme colours, no titles.

  cd routing && uv run --with matplotlib --with cartopy python ../docs/pitch-backup/make_maps.py

Needs data/cache/ice_nwp_20240825_cmems.nc and ice_nwp_20240818_cmems.nc (routing/README.md CP3 steps).
Writes docs/pitch-backup/img/{map_weekold,map_fresh,map_routes}.png.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "routing"))

import matplotlib  # noqa: E402

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib.colors import LinearSegmentedColormap  # noqa: E402

from dromos_routing import baseline, ice_cmems, polaris, route  # noqa: E402

OUT = Path(__file__).resolve().parent / "img"
OCEAN900, OCEAN700, ICE100, ICE300, ACCENT, DANGER, LAND = "#0B1D2E", "#14324A", "#F2F7FA", "#C9DCE6", "#FFB020", "#E5484D", "#22384C"
ICE_CMAP = LinearSegmentedColormap.from_list("ice", [OCEAN700, "#8FB3C7", ICE100])
HERO = json.loads((REPO / "docs" / "hero" / "2024-08-25" / "hero.geojson").read_text())
DROMOS = np.array(next(f for f in HERO["features"] if f["properties"]["plan"] == "dromos")["geometry"]["coordinates"])
DETOUR = np.array(next(f for f in HERO["features"] if f["properties"]["plan"] == "conventional")["geometry"]["coordinates"])


def ice_panel(ds, conservative: bool, path_coords, stop_at_block: bool, tag: str, out: Path) -> None:
    sic = ds["SIC"].values[0]
    land = ds["land"].values.astype(bool)
    sod = np.clip(ds["SOD"].values[0], 0, 11)
    rio = polaris.rio(np.where(land, np.nan, sic / 100), sod, "PC7")
    blk = polaris.blocked(rio, "PC7") | (polaris.elevated(rio, "PC7") if conservative else False)
    lon, lat = ds.long.values, ds.lat.values

    fig = plt.figure(figsize=(16, 9), dpi=120, facecolor=OCEAN900)
    ax = fig.add_axes([0.03, 0.06, 0.94, 0.86], facecolor=OCEAN900)
    ax.pcolormesh(lon, lat, np.where(land, np.nan, sic), cmap=ICE_CMAP, vmin=0, vmax=100, shading="auto")
    ax.contourf(lon, lat, land.astype(float), levels=[0.5, 1.5], colors=[LAND])
    ax.contourf(lon, lat, (blk & ~land).astype(float), levels=[0.5, 1.5], colors=[DANGER], alpha=0.55)

    c = path_coords
    if stop_at_block:
        # Walk the dromos path on this chart and stop at the first no-go cell: "the attempted way ends at ✕".
        dense = np.vstack([np.linspace(c[i], c[i + 1], 30, endpoint=False) for i in range(len(c) - 1)] + [c[-1:]])
        hit = route._sample(blk.astype(float), ds, dense) > 0
        k = int(np.argmax(hit)) if hit.any() else len(dense) - 1
        part = dense[: k + 1]
        ax.plot(part[:, 0], part[:, 1], color=ICE300, lw=3, ls=(0, (6, 4)))
        if hit.any():  # the ✕ only where this chart really blocks the way
            ax.scatter([part[-1, 0]], [part[-1, 1]], marker="X", s=520, color=DANGER, edgecolors=ICE100, linewidths=2, zorder=5)
    else:
        ax.plot(c[:, 0], c[:, 1], color=ACCENT, lw=5, solid_capstyle="round", zorder=4)
    ax.scatter([c[0, 0], c[-1, 0]], [c[0, 1], c[-1, 1]], s=90, color=ICE100, zorder=6)

    ax.set_xlim(lon.min(), lon.max()); ax.set_ylim(lat.min(), lat.max())
    ax.set_aspect(1 / np.cos(np.radians(72)))
    ax.axis("off")
    fig.text(0.035, 0.94, tag, color=ICE300, fontsize=22, family="monospace", va="center")
    fig.text(0.965, 0.025, "E.U. Copernicus Marine Service Information · IMO POLARIS (PC7)", color="#7A8A99", fontsize=11, ha="right")
    legend = [(ACCENT, "dromos route") if not stop_at_block else (ICE300, "planned way"), (DANGER, "no-go for PC7"), ("#8FB3C7", "sea ice")]
    for i, (col, lab) in enumerate(legend):
        fig.patches.append(plt.Rectangle((0.035 + i * 0.16, 0.018), 0.018, 0.025, color=col, transform=fig.transFigure, figure=fig))
        fig.text(0.058 + i * 0.16, 0.03, lab, color=ICE300, fontsize=14, va="center")
    fig.savefig(out, facecolor=OCEAN900)
    plt.close(fig)


def routes_map(out: Path) -> None:
    import cartopy.crs as ccrs
    import cartopy.feature as cfeature

    proj = ccrs.NorthPolarStereo(central_longitude=-110)
    fig = plt.figure(figsize=(16, 9), dpi=120, facecolor=OCEAN900)
    ax = fig.add_axes([0.0, 0.05, 1.0, 0.9], projection=proj, facecolor=OCEAN900)
    ax.set_extent([-175, -45, 3, 82], crs=ccrs.PlateCarree())
    ax.add_feature(cfeature.LAND.with_scale("50m"), facecolor=LAND, edgecolor="none")
    ax.plot(DETOUR[:, 0], DETOUR[:, 1], color=DANGER, lw=3, transform=ccrs.Geodetic())
    ax.plot(DROMOS[:, 0], DROMOS[:, 1], color=ACCENT, lw=5, transform=ccrs.Geodetic())
    ax.scatter([DROMOS[0, 0], DROMOS[-1, 0]], [DROMOS[0, 1], DROMOS[-1, 1]], s=90, color=ICE100, zorder=6, transform=ccrs.PlateCarree())
    ax.spines["geo"].set_visible(False)
    for i, (col, lab) in enumerate([(ACCENT, "dromos · Northwest Passage · 1,167 nm"), (DANGER, "conventional · via Panama · 11,567 nm*")]):
        fig.patches.append(plt.Rectangle((0.035, 0.09 - i * 0.045), 0.018, 0.025, color=col, transform=fig.transFigure, figure=fig))
        fig.text(0.058, 0.102 - i * 0.045, lab, color=ICE300, fontsize=15, va="center")
    fig.text(0.965, 0.025, "* modelled detour (searoute + offshore Alaska waypoints) · land: Natural Earth", color="#7A8A99", fontsize=11, ha="right")
    fig.savefig(out, facecolor=OCEAN900)
    plt.close(fig)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    fresh = ice_cmems.ice_grid("2024-08-25")
    old = baseline.baseline_grid("2024-08-25")
    ice_panel(old, True, DROMOS, True, "7 days old · 25 km", OUT / "map_weekold.png")
    ice_panel(fresh, False, DROMOS, False, "today · 6 km", OUT / "map_fresh.png")
    routes_map(OUT / "map_routes.png")
    for p in sorted(OUT.glob("*.png")):
        print(p.name, f"{p.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
