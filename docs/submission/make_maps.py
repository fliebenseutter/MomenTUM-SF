"""Hero maps in the Chalk brand palette (docs/ui/animation-spec.md §2) for the submission visuals.

  cd routing && uv run --with matplotlib --with cartopy python ../docs/submission/make_maps.py

Writes docs/submission/img/{map_fresh,map_weekold,map_routes}.png with transparent backgrounds, no text
(labels and credits are set in HTML).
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
# animation-spec.md §2 / pitch/src/lib/theme.ts
OCEAN700, ICE100, ICE300, ICE500, ACCENT, DANGER, NEUTRAL, LAND = (
    "#224A41", "#EEFEF7", "#B9CFC7", "#7BA392", "#BADE61", "#F8947F", "#94A8A3", "#1B2A26")
ICE_CMAP = LinearSegmentedColormap.from_list("ice", [OCEAN700, "#3F7067", ICE500, ICE300, ICE100])
HERO = json.loads((REPO / "docs" / "hero" / "2024-08-25" / "hero.geojson").read_text())
DROMOS = np.array(next(f for f in HERO["features"] if f["properties"]["plan"] == "dromos")["geometry"]["coordinates"])
DETOUR = np.array(next(f for f in HERO["features"] if f["properties"]["plan"] == "conventional")["geometry"]["coordinates"])


def ice_map(ds, conservative: bool, weekold: bool, out: Path) -> None:
    sic = ds["SIC"].values[0]
    land = ds["land"].values.astype(bool)
    sod = np.clip(ds["SOD"].values[0], 0, 11)
    rio = polaris.rio(np.where(land, np.nan, sic / 100), sod, "PC7")
    blk = polaris.blocked(rio, "PC7") | (polaris.elevated(rio, "PC7") if conservative else False)
    lon, lat = ds.long.values, ds.lat.values
    fig = plt.figure(figsize=(14, 7.6), dpi=130)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.pcolormesh(lon, lat, np.where(land, np.nan, sic), cmap=ICE_CMAP, vmin=0, vmax=100, shading="auto")
    ax.contourf(lon, lat, land.astype(float), levels=[0.5, 1.5], colors=[LAND])
    ax.contourf(lon, lat, (blk & ~land).astype(float), levels=[0.5, 1.5], colors=[DANGER], alpha=0.75)
    c = DROMOS
    if weekold:
        dense = np.vstack([np.linspace(c[i], c[i + 1], 30, endpoint=False) for i in range(len(c) - 1)] + [c[-1:]])
        hit = route._sample(blk.astype(float), ds, dense) > 0
        k = int(np.argmax(hit)) if hit.any() else len(dense) - 1
        part = dense[: k + 1]
        ax.plot(part[:, 0], part[:, 1], color=NEUTRAL, lw=3, ls=(0, (6, 4)))
        if hit.any():
            ax.scatter([part[-1, 0]], [part[-1, 1]], marker="X", s=560, color=DANGER, edgecolors=ICE100, linewidths=2, zorder=5)
    else:
        ax.plot(c[:, 0], c[:, 1], color=ACCENT, lw=5.5, solid_capstyle="round", zorder=4)
    ax.scatter([c[0, 0], c[-1, 0]], [c[0, 1], c[-1, 1]], s=100, color=ICE100, zorder=6)
    ax.set_xlim(lon.min(), lon.max()); ax.set_ylim(lat.min(), lat.max())
    ax.set_aspect(1 / np.cos(np.radians(72)), adjustable="datalim")
    ax.axis("off")
    fig.savefig(out, transparent=True)
    plt.close(fig)


def routes_map(out: Path) -> None:
    import cartopy.crs as ccrs
    import cartopy.feature as cfeature

    proj = ccrs.NorthPolarStereo(central_longitude=-110)
    fig = plt.figure(figsize=(14, 7.6), dpi=130)
    ax = fig.add_axes([0, 0, 1, 1], projection=proj)
    ax.set_facecolor("none")
    ax.set_extent([-172, -48, 4, 82], crs=ccrs.PlateCarree())
    ax.add_feature(cfeature.LAND.with_scale("50m"), facecolor=LAND, edgecolor="none")
    ax.plot(DETOUR[:, 0], DETOUR[:, 1], color=NEUTRAL, lw=3, ls=(0, (6, 4)), transform=ccrs.Geodetic())
    ax.plot(DROMOS[:, 0], DROMOS[:, 1], color=ACCENT, lw=5.5, transform=ccrs.Geodetic())
    ax.scatter([DROMOS[0, 0], DROMOS[-1, 0]], [DROMOS[0, 1], DROMOS[-1, 1]], s=100, color=ICE100, zorder=6,
               transform=ccrs.PlateCarree())
    ax.spines["geo"].set_visible(False)
    fig.savefig(out, transparent=True)
    plt.close(fig)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ice_map(ice_cmems.ice_grid("2024-08-25"), False, False, OUT / "map_fresh.png")
    ice_map(baseline.baseline_grid("2024-08-25"), True, True, OUT / "map_weekold.png")
    routes_map(OUT / "map_routes.png")
    for p in sorted(OUT.glob("*.png")):
        print(p.name, f"{p.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
