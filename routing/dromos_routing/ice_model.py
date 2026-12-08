"""Fuse a WS A model ice grid (SAR scene, ~400 km) over a CMEMS/Bremen background grid.

The model grid (``ice_<corridor>_<date>_model.nc``, from ``dromos.model.infer export``) carries
``coverage`` (1 = observed by the SAR scene, 0 = nearest-filled). Inside the observed footprint
the model's SIC/SOD/SIC_std/thickness replace the background. Everywhere else, and on all land, the
background stays. The result has the background's grid and land mask, so the rest of the routing
pipeline (POLARIS layers, MeshiPhi inputs) is unchanged.

Both inputs must be for the same date: the model's scenes are 2018-2021, so the background must
come from a product that covers that date (the CMEMS forecast used in ice_cmems starts 2024-07-19).
"""

from __future__ import annotations

import numpy as np

FIELDS = ("SIC", "SOD", "SIC_std", "thickness")


def axis_index(axis: np.ndarray, values: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Nearest index of ``values`` on a regular ascending ``axis`` and whether it lies inside it."""
    axis = np.asarray(axis, dtype=float)
    if axis.size < 2:
        raise ValueError("grid axis needs at least 2 points")
    step = (axis[-1] - axis[0]) / (axis.size - 1)
    idx = np.round((np.asarray(values, dtype=float) - axis[0]) / step).astype(int)
    inside = (idx >= 0) & (idx < axis.size)
    return np.clip(idx, 0, axis.size - 1), inside


def fuse_arrays(bg: dict[str, np.ndarray], bg_lat, bg_lon, bg_land: np.ndarray,
                model: dict[str, np.ndarray], m_lat, m_lon, m_coverage: np.ndarray):
    """Pure-numpy fusion on 2-D (lat, long) arrays. Returns (fused fields, use_model mask)."""
    iy, in_y = axis_index(m_lat, bg_lat)
    ix, in_x = axis_index(m_lon, bg_lon)
    inside = in_y[:, None] & in_x[None, :]
    observed = np.asarray(m_coverage)[iy[:, None], ix[None, :]] > 0
    use = inside & observed & ~np.asarray(bg_land, dtype=bool)
    out = {}
    for name in FIELDS:
        b = np.asarray(bg[name])
        m = np.asarray(model[name])[iy[:, None], ix[None, :]].astype(b.dtype, copy=False)
        out[name] = np.where(use, m, b)
    return out, use


def fuse(bg_ds, model_ds):
    """xarray wrapper: model grid over background grid, both in the shared format (docs/hackathon/PLAN.md §3)."""
    for need in ("coverage",):
        if need not in model_ds:
            raise ValueError(f"model grid lacks '{need}'; export it with dromos.model.infer (WS A)")
    bg_date = str(np.datetime_as_string(bg_ds.time.values[0], unit="D"))
    m_date = str(np.datetime_as_string(model_ds.time.values[0], unit="D"))
    if bg_date != m_date:
        raise ValueError(f"date mismatch: background {bg_date} vs model {m_date}")
    bg_ds = bg_ds.copy()
    for f in ("SIC_std", "thickness"):  # optional in background grids (e.g. the coarse CMEMS fixture)
        if f not in bg_ds:
            bg_ds[f] = (bg_ds["SIC"].dims, np.full(bg_ds["SIC"].shape, np.nan, "float32"),
                        {"note": "not provided by the background product"})
    two_d = lambda ds, v: ds[v].values[0] if ds[v].ndim == 3 else ds[v].values  # noqa: E731
    out, use = fuse_arrays(
        {f: two_d(bg_ds, f) for f in FIELDS}, bg_ds.lat.values, bg_ds.long.values, bg_ds["land"].values,
        {f: two_d(model_ds, f) for f in FIELDS}, model_ds.lat.values, model_ds.long.values,
        two_d(model_ds, "coverage"),
    )
    fused = bg_ds.copy()
    for f, arr in out.items():
        fused[f] = (bg_ds[f].dims, arr[np.newaxis, ...] if bg_ds[f].ndim == 3 else arr, bg_ds[f].attrs)
    fused["model_coverage"] = (("lat", "long"), use.astype("int8"),
                               {"long_name": "1 = value from the WS A model grid, 0 = background"})
    fused.attrs.update({
        "source": "model",
        "model_version": f"{model_ds.attrs.get('model_version', '')}+{bg_ds.attrs.get('source', 'bg')}",
        "scene_ids": model_ds.attrs.get("scene_ids", ""),
        "background": f"{bg_ds.attrs.get('source', '')}:{bg_ds.attrs.get('model_version', '')}",
        "model_cell_fraction": float(use.mean()),
    })
    return fused
