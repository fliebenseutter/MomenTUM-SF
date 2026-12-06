"""Baseline ice picture for a ship WITHOUT dromos: week-old, coarse, conservative.

Today's practice (see docs in routing/README.md, "Why the baseline is defensible"):
- Canadian Ice Service regional Arctic charts are weekly (valid Mondays) and built from imagery collected over
  several days. The US NIC publishes ice type/thickness only weekly.
- Full-resolution SAR scenes (> 50 MB) are impractical over shared Iridium links, so the bridge plans on charts.
- Captains plan manually and conservatively ("better stay away from the ridged ice", Lehtola et al. 2020).

Construction (one shared-format grid, same router and ship as dromos):
1. stale:        ice grid from `lag_days` before the voyage date (default 7 days).
2. coarse:       block-reduce to ≈ 25 km (chart-like polygons). Within each block take the MAX concentration and
                 the MAX (thickest) ice type, which is what a cautious reading of a coarse chart implies.
3. conservative: the router treats elevated-risk cells (POLARIS −10 ≤ RIO < 0) as no-go too, i.e. the
                 planner avoids every cell that might be risky (route variant `conventional` in `route.build_inputs`).
The fine land mask is kept so coastlines stay accurate.
"""

from __future__ import annotations

import warnings

import numpy as np
import pandas as pd
import xarray as xr

from . import ice_cmems


def coarse_conservative(ds: xr.Dataset, km: float = 25.0) -> xr.Dataset:
    """Block-max SIC/SOD/thickness to ≈ `km` blocks, broadcast back to the fine grid (land unchanged)."""
    dlat_km = abs(float(np.diff(ds.lat.values).mean())) * 111.0
    mid_lat = float(ds.lat.values.mean())
    dlon_km = abs(float(np.diff(ds.long.values).mean())) * 111.0 * np.cos(np.radians(mid_lat))
    f_lat, f_lon = max(1, round(km / dlat_km)), max(1, round(km / dlon_km))

    out = ds.copy(deep=True)
    land = ds["land"].values.astype(bool)
    for var in ("SIC", "SOD", "thickness"):
        if var not in ds:
            continue
        a = ds[var].values[0].astype("float64")
        a = np.where(land, np.nan, a)
        ny, nx = a.shape
        py, px = (-ny) % f_lat, (-nx) % f_lon
        ap = np.pad(a, ((0, py), (0, px)), constant_values=np.nan)
        blocks = ap.reshape(ap.shape[0] // f_lat, f_lat, ap.shape[1] // f_lon, f_lon)
        with np.errstate(all="ignore"), warnings.catch_warnings():
            warnings.simplefilter("ignore", RuntimeWarning)  # all-land blocks → NaN, filled below
            bmax = np.nanmax(blocks, axis=(1, 3))
        full = np.repeat(np.repeat(bmax, f_lat, axis=0), f_lon, axis=1)[:ny, :nx]
        full = np.where(land, ds[var].values[0], np.nan_to_num(full, nan=0.0))
        out[var] = (ds[var].dims, full[None].astype(ds[var].dtype), ds[var].attrs)
    out.attrs = dict(ds.attrs) | {"coarse_km": km, "coarse_factor": f"{f_lat}x{f_lon}"}
    return out


def baseline_grid(date: str, corridor: str = "nwp", lag_days: int = 7, km: float = 25.0) -> xr.Dataset:
    """The ice picture a conventionally-planned ship uses for a voyage starting on `date`."""
    stale_date = (pd.Timestamp(date) - pd.Timedelta(days=lag_days)).strftime("%Y-%m-%d")
    stale = ice_cmems.ice_grid(stale_date, corridor)
    ds = coarse_conservative(stale, km)
    # Present it as the planning grid for the voyage date (the ship sails on `date` with week-old info).
    ds = ds.assign_coords(time=[np.datetime64(date)])
    ds.attrs |= {
        "source": "baseline",
        "model_version": f"cmems {stale_date} (+{lag_days} d stale), {km:.0f} km block-max, conservative",
        "baseline_info_date": stale_date,
        "baseline_lag_days": lag_days,
    }
    return ds


def save_baseline(date: str, corridor: str = "nwp", lag_days: int = 7, km: float = 25.0):
    out = ice_cmems.CACHE / f"ice_{corridor}_{date.replace('-', '')}_baseline.nc"
    ds = baseline_grid(date, corridor, lag_days, km)
    ds.to_netcdf(out)
    return out
