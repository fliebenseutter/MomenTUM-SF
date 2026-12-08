"""OSI SAF sea-ice concentration climate data record → dromos shared ice-grid format (docs/hackathon/PLAN.md §3).

Historical background for WS A model dates (2018-2021), which the CMEMS forecast (2024-07-19 onward)
does not cover. No login needed; files come over plain HTTP from the MET Norway THREDDS server:

- OSI-450-a (CDR v3, 1978-2020): .../reprocessed/ice/conc_450a_files/YYYY/MM/ice_conc_nh_ease2-250_cdr-v3p0_YYYYMMDD1200.nc
- OSI-430-a (interim CDR v3, 2021 onward): .../reprocessed/ice/conc_cra_files/YYYY/MM/ice_conc_nh_ease2-250_icdr-v3p0_YYYYMMDD1200.nc

Both are daily passive-microwave SIC on the 25 km EASE2 north grid, with a per-pixel
``total_standard_uncertainty`` (one standard deviation, %) that becomes ``SIC_std``.
Licence (file attribute ``license``): free of charge; show "Copyright EUMETSAT" with any product shown.

Conversion: nearest valid (sea, finite) OSI SAF pixel per target cell on a regular lat/long grid
aligned with the WS A model grid (0.04° x 0.1°). Land comes from Natural Earth 10 m land polygons
(public domain) when ``land`` is passed in, else from the OSI SAF land flag (25 km, closes narrow straits).

Stage of development: OSI SAF has no SOD. Its ice-type product (OSI-403) only reports open water,
"ambiguous" and unclassified pixels in the NWP box on 2018-09-17 (checked), so it does not help in
late summer. Every ice cell gets one POLARIS index, ``ice_sod`` (default 11, heavy multi-year): ice
left near the September minimum has mostly survived the melt season, i.e. it is old ice
[speculation], and 11 is the safe-side row, the same choice WS A makes for AI4Arctic "old ice".
"""

from __future__ import annotations

import shutil
import urllib.request
from pathlib import Path

import numpy as np
import xarray as xr

from .ice_cmems import CACHE, CORRIDORS

THREDDS = "https://thredds.met.no/thredds/fileServer/osisaf/met.no/reprocessed/ice"
# (first year, product id, THREDDS folder, file infix)
PRODUCTS = (
    (1978, "osi-450-a", "conc_450a_files", "cdr"),
    (2021, "osi-430-a", "conc_cra_files", "icdr"),
)
NATURAL_EARTH_LAND = "https://naciscdn.org/naturalearth/10m/physical/ne_10m_land.zip"
GRID_STEP = (0.04, 0.1)  # (lat, long) degrees, aligned with the WS A model grid
DEFAULT_ICE_SOD = 11  # heavy multi-year, see module docstring [speculation]
# SIC (%) from which a cell counts as ice and gets ice_sod; below it SOD = 0. POLARIS rounds SIC to
# tenths, so cells under 5 % add no ice to RIO either way; the threshold only keeps trace SIC tidy.
ICE_MIN_SIC = 1.0
# Same nominal thickness per POLARIS index as dromos.ice_grid.POLARIS_NOMINAL_THICKNESS_M (tested).
POLARIS_NOMINAL_THICKNESS_M = np.array([0.0, 0.05, 0.15, 0.25, 0.4, 0.6, 0.9, 1.2, 1.6, 2.0, 2.5, 3.5], "float32")
FLAG_LAND, FLAG_LAKE = 1, 2  # status_flag bits
CREDIT = "Copyright EUMETSAT (OSI SAF sea-ice concentration); land: Natural Earth (public domain)"


def product_for(date: str) -> tuple[str, str]:
    """(product id, download URL) of the daily northern-hemisphere file for ``date`` (YYYY-MM-DD)."""
    year, month, day = date.split("-")
    if int(year) < PRODUCTS[0][0]:
        raise ValueError(f"no OSI SAF SIC record before {PRODUCTS[0][0]}: {date}")
    pid, folder, infix = next((p, f, i) for y0, p, f, i in reversed(PRODUCTS) if int(year) >= y0)
    name = f"ice_conc_nh_ease2-250_{infix}-v3p0_{year}{month}{day}1200.nc"
    return pid, f"{THREDDS}/{folder}/{year}/{month}/{name}"


def _download(url: str, dest: Path) -> Path:
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        part = dest.with_suffix(dest.suffix + ".part")
        with urllib.request.urlopen(url, timeout=300) as r, open(part, "wb") as f:  # noqa: S310 (fixed https URLs)
            shutil.copyfileobj(r, f)
        part.replace(dest)
    return dest


def fetch(date: str) -> xr.Dataset:
    """Download (or load cached) the OSI SAF SIC file for one day."""
    _, url = product_for(date)
    return xr.open_dataset(_download(url, CACHE / "osisaf" / url.rsplit("/", 1)[1]))


def target_axes(corridor: str = "nwp", step: tuple[float, float] = GRID_STEP) -> tuple[np.ndarray, np.ndarray]:
    box = CORRIDORS[corridor]
    lat = np.round(np.arange(box["lat"][0], box["lat"][1] + step[0] / 2, step[0]), 4)
    lon = np.round(np.arange(box["long"][0], box["long"][1] + step[1] / 2, step[1]), 4)
    return lat, lon


def _unit_xyz(lat, lon) -> np.ndarray:
    la, lo = np.radians(np.asarray(lat, float).ravel()), np.radians(np.asarray(lon, float).ravel())
    return np.column_stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])


def nearest(src_lat, src_lon, tgt_lat, tgt_lon) -> tuple[np.ndarray, np.ndarray]:
    """Index into the flattened source points nearest to each target point, and the distance in km."""
    from scipy.spatial import cKDTree

    chord, idx = cKDTree(_unit_xyz(src_lat, src_lon)).query(_unit_xyz(tgt_lat, tgt_lon))
    return idx, 2 * 6371.0 * np.arcsin(np.clip(chord / 2, 0, 1))


def land_mask_naturalearth(lat: np.ndarray, lon: np.ndarray) -> np.ndarray:
    """(lat, long) bool mask, True where the cell centre is on Natural Earth 10 m land. Needs geopandas."""
    import geopandas as gpd
    import shapely

    path = _download(NATURAL_EARTH_LAND, CACHE / "naturalearth" / "ne_10m_land.zip")
    bbox = (float(lon.min()) - 1, float(lat.min()) - 1, float(lon.max()) + 1, float(lat.max()) + 1)
    geom = shapely.clip_by_rect(shapely.union_all(gpd.read_file(f"zip://{path}", bbox=bbox).geometry.values), *bbox)
    la, lo = np.meshgrid(lat, lon, indexing="ij")
    return shapely.contains_xy(geom, lo, la)


def to_shared_grid(raw: xr.Dataset, date: str, corridor: str = "nwp", land: np.ndarray | None = None,
                   step: tuple[float, float] = GRID_STEP, ice_sod: int = DEFAULT_ICE_SOD) -> xr.Dataset:
    """OSI SAF SIC file → shared format: SIC %, SOD (POLARIS), SIC_std %, thickness, land mask.

    ``land``: optional (lat, long) bool mask on the target grid (e.g. ``land_mask_naturalearth``);
    without it, a cell is land when its nearest OSI SAF pixel carries the land/lake flag.
    """
    if not 0 <= ice_sod <= 11:
        raise ValueError("ice_sod must be a POLARIS index 0-11")
    lat, lon = target_axes(corridor, step)
    tla, tlo = np.meshgrid(lat, lon, indexing="ij")
    shape = tla.shape
    s_lat, s_lon = np.asarray(raw["lat"].values, float), np.asarray(raw["lon"].values, float)
    conc = np.asarray(raw["ice_conc"].values, float).reshape(s_lat.shape)  # % (scale_factor decoded)
    unc = np.asarray(raw["total_standard_uncertainty"].values, float).reshape(s_lat.shape)
    flag = np.nan_to_num(np.asarray(raw["status_flag"].values, float)).astype(int).reshape(s_lat.shape)
    off_land = (flag & (FLAG_LAND | FLAG_LAKE)) == 0

    if land is None:
        idx_all, _ = nearest(s_lat, s_lon, tla, tlo)
        land = ~off_land.ravel()[idx_all].reshape(shape)
    land = np.asarray(land, bool)
    if land.shape != shape:
        raise ValueError(f"land mask has shape {land.shape}, expected {shape}")

    valid = off_land & np.isfinite(conc) & np.isfinite(unc)
    if not valid.any():
        raise ValueError("no valid OSI SAF pixels")
    idx, dist = nearest(s_lat[valid], s_lon[valid], tla, tlo)
    sic = np.clip(conc[valid][idx], 0, 100).reshape(shape)
    std = np.clip(unc[valid][idx], 0, 100).reshape(shape)
    dist = dist.reshape(shape)
    sod = np.where(sic >= ICE_MIN_SIC, ice_sod, 0).astype("int8")

    sic = np.where(land, np.nan, sic).astype("float32")
    pid, url = product_for(date)
    t3 = ("time", "lat", "long")
    return xr.Dataset(
        {
            "SIC": (t3, sic[None], {"units": "percent", "long_name": "sea ice concentration"}),
            "SOD": (t3, np.where(land, -1, sod).astype("int8")[None],
                    {"long_name": "POLARIS ice-type index 0-11, -1 on land",
                     "note": f"no SOD in the product: every ice cell set to {ice_sod} [speculation]"}),
            "SIC_std": (t3, np.where(land, np.nan, std).astype("float32")[None],
                        {"units": "percent", "long_name": "OSI SAF total_standard_uncertainty (1 sigma)"}),
            "thickness": (t3, np.where(land, np.nan, POLARIS_NOMINAL_THICKNESS_M[sod]).astype("float32")[None],
                          {"units": "m", "long_name": "nominal thickness of the SOD row (not observed)"}),
            "land": (("lat", "long"), land.astype("int8"), {"long_name": "1 = land"}),
            "src_distance_km": (("lat", "long"), np.where(land, np.nan, dist).astype("float32"),
                                {"units": "km", "long_name": "distance to the OSI SAF pixel used (25 km grid)"}),
        },
        coords={"time": [np.datetime64(date, "ns")], "lat": lat, "long": lon},
        attrs={
            "source": "osisaf",
            "model_version": pid,
            "scene_ids": "",
            "created_utc": "",
            "synthetic": "false",
            "corridor": corridor,
            "crs": "EPSG:4326",
            "credit": CREDIT,
            "source_url": url,
        },
    )


def ice_grid(date: str, corridor: str = "nwp", land_source: str = "naturalearth",
             ice_sod: int = DEFAULT_ICE_SOD) -> xr.Dataset:
    """Shared-format OSI SAF grid for one day, Natural Earth land by default ("osisaf" for the product's flag)."""
    if land_source not in ("naturalearth", "osisaf"):
        raise ValueError(f"unknown land source {land_source!r}")
    lat, lon = target_axes(corridor)
    land = land_mask_naturalearth(lat, lon) if land_source == "naturalearth" else None
    return to_shared_grid(fetch(date), date, corridor, land=land, ice_sod=ice_sod)
