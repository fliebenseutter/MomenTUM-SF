"""Copernicus Marine Arctic ice → dromos shared ice-grid format (docs/hackathon/PLAN.md §3).

Source: ARCTIC_ANALYSISFORECAST_PHY_002_001, dataset cmems_mod_arc_phy_anfc_6km_detided_P1D-m
(TOPAZ/NERSC-HYCOM model, daily, 2024-07-19 onward). Needs a Copernicus Marine login (`copernicusmarine login`).
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import xarray as xr

from . import polaris

DATASET_ID = "cmems_mod_arc_phy_anfc_6km_detided_P1D-m"
CORRIDORS = {
    "nwp": dict(lat=(67.0, 78.0), long=(-135.0, -60.0)),
}
REPO = Path(__file__).resolve().parents[2]
CACHE = REPO / "data" / "cache"


def fetch(date: str, corridor: str = "nwp") -> xr.Dataset:
    """Download (or load cached) model ice fields for one day and corridor."""
    CACHE.mkdir(parents=True, exist_ok=True)
    raw = CACHE / f"cmems_raw_{corridor}_{date.replace('-', '')}.nc"
    if not raw.exists():
        import copernicusmarine as cm

        box = CORRIDORS[corridor]
        ds = cm.open_dataset(
            dataset_id=DATASET_ID,
            variables=["siconc", "sithick", "siconc_fy"],
            minimum_longitude=box["long"][0], maximum_longitude=box["long"][1],
            minimum_latitude=box["lat"][0], maximum_latitude=box["lat"][1],
            start_datetime=f"{date}T00:00:00", end_datetime=f"{date}T23:59:59",
        )
        ds.load().to_netcdf(raw)
    return xr.open_dataset(raw)


def to_shared_grid(raw: xr.Dataset, date: str, corridor: str = "nwp") -> xr.Dataset:
    """Convert raw model fields to the shared format: SIC %, SOD (POLARIS index), thickness, land mask."""
    raw = raw.rename({"latitude": "lat", "longitude": "long"})
    sic = raw["siconc"].values  # 0..1, NaN on land
    sithick = raw["sithick"].values
    fy = raw["siconc_fy"].values
    with np.errstate(invalid="ignore", divide="ignore"):
        # TOPAZ sithick is treated as the grid-cell mean, so divide by concentration for ice-only thickness
        # [unverified: check the product manual]. Clip to keep thin edges sane.
        thick_ice = np.where(sic > 0.05, np.clip(sithick / np.maximum(sic, 0.05), 0, 6), 0)
        fy_frac = np.where(sic > 0.0, np.clip(fy / np.maximum(sic, 1e-6), 0, 1), 1)
    sod = polaris.ice_type_from_model(np.nan_to_num(sic), np.nan_to_num(thick_ice), np.nan_to_num(fy_frac, nan=1))
    land = np.isnan(sic)

    ds = xr.Dataset(
        {
            "SIC": (("time", "lat", "long"), (sic * 100).astype("float32"), {"units": "percent"}),
            "SOD": (("time", "lat", "long"), np.where(land, -1, sod).astype("int8"),
                    {"long_name": "POLARIS ice-type index 0-11, -1 on land"}),
            "SIC_std": (("time", "lat", "long"), np.full(sic.shape, np.nan, "float32"),
                        {"units": "percent", "note": "not provided by the model product"}),
            "thickness": (("time", "lat", "long"), thick_ice.astype("float32"), {"units": "m"}),
            "land": (("lat", "long"), land[0].astype("int8"), {"long_name": "1 = land (model mask)"}),
        },
        coords={"time": raw["time"].values, "lat": raw["lat"].values, "long": raw["long"].values},
        attrs={
            "source": "cmems",
            "model_version": DATASET_ID,
            "scene_ids": "",
            "created_utc": "",
            "synthetic": "false",
            "corridor": corridor,
            "crs": "EPSG:4326",
            "credit": "E.U. Copernicus Marine Service Information",
        },
    )
    return ds


def ice_grid(date: str, corridor: str = "nwp") -> xr.Dataset:
    out = CACHE / f"ice_{corridor}_{date.replace('-', '')}_cmems.nc"
    if out.exists():
        return xr.open_dataset(out)
    ds = to_shared_grid(fetch(date, corridor), date, corridor)
    ds.to_netcdf(out)
    return ds
