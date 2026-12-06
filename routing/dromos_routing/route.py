"""Run PolarRoute on a dromos ice grid with POLARIS blocking, and export routes in the shared GeoJSON format.

Pipeline per (date, corridor, ship class, variant):
  ice grid → MeshiPhi inputs (SIC %, elevation with land + POLARIS-blocked cells raised, zero currents)
  → create_mesh → add_vehicle → optimise_routes → GeoJSON feature with KPIs.

Variants:
  ice_aware: real SIC, POLARIS-blocked cells for this ship class are inaccessible.
  naive:     planned as if ice-free (land only), then evaluated against the real ice (min RIO, blocked).
Speed: PolarRoute's ice-resistance model on the grid's real thickness, then POLARIS Table 1.2 caps per segment.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import xarray as xr

from . import polaris

# ice_aware = dromos on fresh satellite ice; conventional = same router on a week-old coarse grid, cautious
# (baseline.py); naive = planned ice-free.
ICE_VARIANTS = ("ice_aware", "conventional")
BLOCKED_TOLERANCE_NM = 5.0  # smoothing artifacts at ice edges; real violations are tens to hundreds of nm

CO2_PER_T_FUEL = 3.114  # t CO2 per t HFO [unverified]
NM_PER_KM = 1 / 1.852

# BAS example research-vessel model from PolarRoute's examples. One vessel model for all classes in CP1
# [technical gap: class-specific hulls]. max_ice_conc=100, so POLARIS (not this cap) decides accessibility.
VESSEL = {"vessel_type": "SDA", "max_speed": 26.5, "unit": "km/hr", "beam": 24.0, "hull_type": "slender",
          "force_limit": 96634.5, "max_ice_conc": 100, "min_depth": 10}
ROUTE_CFG = {"objective_function": "traveltime", "path_variables": ["fuel", "traveltime"], "vector_names": ["uC", "vC"]}


class NoPathError(RuntimeError):
    """PolarRoute found no route between the waypoints (as opposed to a crash or bad input)."""


def _bin(name: str) -> str:
    return str(Path(sys.executable).parent / name)


def _child_env() -> dict[str, str]:
    """Environment for PolarRoute subprocesses: UTF-8 mode, so its stdout/stderr are UTF-8 on every OS."""
    return {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}


def _haversine_nm(lat1, lon1, lat2, lon2):
    r_km = 6371.0
    la1, lo1, la2, lo2 = map(np.radians, (lat1, lon1, lat2, lon2))
    h = np.sin((la2 - la1) / 2) ** 2 + np.cos(la1) * np.cos(la2) * np.sin((lo2 - lo1) / 2) ** 2
    return 2 * r_km * np.arcsin(np.sqrt(h)) * NM_PER_KM


def nearest_sea(ds: xr.Dataset, lat: float, lon: float) -> tuple[float, float]:
    """Snap a waypoint to the nearest sea cell at least 3 cells from land."""
    from scipy.ndimage import binary_dilation

    # Buffer the land by 3 cells so the snapped point also stays sea on the 2x2 max-coarsened mesh input.
    land = binary_dilation(ds["land"].values.astype(bool), iterations=3)
    la, lo = np.meshgrid(ds.lat.values, ds.long.values, indexing="ij")
    d = (la - lat) ** 2 + ((lo - lon) * np.cos(np.radians(lat))) ** 2
    d[land] = np.inf
    i, j = np.unravel_index(np.argmin(d), d.shape)
    return float(la[i, j]), float(lo[i, j])


def _cell(ds: xr.Dataset, lat: float, lon: float) -> tuple[int, int]:
    return int(np.abs(ds.lat.values - lat).argmin()), int(np.abs(ds.long.values - lon).argmin())


def in_mesh_input(ds: xr.Dataset, lat: float, lon: float, coarsen: int = 2) -> bool:
    """Whether a point lies inside the coarsened CSV input (build_inputs trims edge rows/columns)."""
    i, j = _cell(ds, lat, lon)
    return coarsen <= 1 or (i < (ds.lat.size // coarsen) * coarsen and j < (ds.long.size // coarsen) * coarsen)


def blocked_in_mesh(blocked: np.ndarray, ds: xr.Dataset, lat: float, lon: float, coarsen: int = 2) -> bool:
    """Whether a point falls in a blocked cell of the 2x2 max-coarsened CSV input of build_inputs.

    This is the CSV input, not the final MeshiPhi cells: MeshiPhi aggregates elevation again with MAX
    over its (larger, adaptive) cells, so a point that passes here can still sit in a blocked mesh cell.
    Points outside the input (see in_mesh_input) return False.
    """
    i, j = _cell(ds, lat, lon)
    if coarsen <= 1:
        return bool(blocked[i, j])
    if not in_mesh_input(ds, lat, lon, coarsen):
        return False
    bi, bj = i - i % coarsen, j - j % coarsen
    return bool(np.asarray(blocked[bi:bi + coarsen, bj:bj + coarsen]).any())


def build_inputs(ds: xr.Dataset, ship_class: str, variant: str, workdir: Path, coarsen: int = 2) -> dict:
    """Write MeshiPhi CSV inputs and the environment config. Returns grids needed for evaluation."""
    workdir.mkdir(parents=True, exist_ok=True)
    sic = ds["SIC"].values[0] / 100.0
    sod = np.clip(ds["SOD"].values[0], 0, 11)
    land = ds["land"].values.astype(bool)
    rio = polaris.rio(np.where(land, np.nan, sic), sod, ship_class)
    blk = polaris.blocked(rio, ship_class)
    if variant == "conventional":
        # Conventional planning on a week-old coarse chart: also avoid elevated-risk cells (cautious practice).
        blk = blk | polaris.elevated(rio, ship_class)

    elev_risk = polaris.elevated(rio, ship_class)
    has_thickness = "thickness" in ds  # optional in PLAN.md §3; without it fall back to MeshiPhi's climatology
    use_thickness_csv = has_thickness or variant == "naive"  # naive is ice-free: zero thickness, never climatology
    thick = np.nan_to_num(ds["thickness"].values[0]) if has_thickness else np.zeros_like(sic)

    use_sic = sic if variant in ICE_VARIANTS else np.zeros_like(sic)
    use_thick = thick if variant in ICE_VARIANTS else np.zeros_like(sic)
    inaccessible = land | (blk if variant in ICE_VARIANTS else False)
    elev = np.where(inaccessible, 100.0, -1000.0)

    g = xr.Dataset({"SIC": (("lat", "long"), np.nan_to_num(use_sic) * 100), "elevation": (("lat", "long"), elev),
                    "thickness": (("lat", "long"), use_thick)},
                   coords={"lat": ds.lat.values, "long": ds.long.values})
    if coarsen > 1:
        c = g.coarsen(lat=coarsen, long=coarsen, boundary="trim")
        # elevation: max keeps narrow land/blocks; SIC: mean, so mixed cells are not biased to the densest ice
        g = xr.Dataset({"SIC": c.mean()["SIC"], "elevation": c.max()["elevation"],
                        "thickness": c.mean()["thickness"]})  # thickness: mean, like SIC
    df = g.to_dataframe().reset_index()
    df[["lat", "long", "SIC"]].round(4).to_csv(workdir / "sic.csv", index=False)
    df[["lat", "long", "elevation"]].round(4).to_csv(workdir / "elevation.csv", index=False)
    df[["lat", "long", "thickness"]].round(3).to_csv(workdir / "thickness.csv", index=False)
    lat_c = np.arange(np.floor(ds.lat.min()), np.ceil(ds.lat.max()) + 1e-9, 0.5)
    lon_c = np.arange(np.floor(ds.long.min()), np.ceil(ds.long.max()) + 1e-9, 0.5)
    cg = np.array(np.meshgrid(lat_c, lon_c, indexing="ij")).reshape(2, -1).T
    pd.DataFrame({"lat": cg[:, 0], "long": cg[:, 1], "uC": 0.0, "vC": 0.0}).to_csv(workdir / "currents.csv", index=False)

    lat_min, lat_max = float(np.floor(ds.lat.min())), float(np.ceil(ds.lat.max()))
    lon_min, lon_max = float(np.floor(ds.long.min())), float(np.ceil(ds.long.max()))
    date = str(np.datetime_as_string(ds.time.values[0], unit="D"))
    d0 = (pd.Timestamp(date) - pd.Timedelta(days=1)).strftime("%Y-%m-%d")
    d1 = (pd.Timestamp(date) + pd.Timedelta(days=1)).strftime("%Y-%m-%d")
    env = {
        "region": {"lat_min": lat_min, "lat_max": lat_max, "long_min": lon_min, "long_max": lon_max,
                   "start_time": d0, "end_time": d1, "cell_width": 5, "cell_height": 1},
        "data_sources": [
            {"loader": "scalar_csv", "params": {"files": [str(workdir / "elevation.csv")], "data_name": "elevation",
                                                "value_fill_types": "parent", "aggregate_type": "MAX",
                                                "splitting_conditions": [{"elevation": {"threshold": -10, "upper_bound": 1, "lower_bound": 0}}]}},
            {"loader": "scalar_csv", "params": {"files": [str(workdir / "sic.csv")], "data_name": "SIC",
                                                "value_fill_types": "parent", "aggregate_type": "MEAN",
                                                "splitting_conditions": [{"SIC": {"threshold": 35, "upper_bound": 0.9, "lower_bound": 0.1}}]}},
            # Real ice thickness from the grid (CMEMS or WS A model) instead of MeshiPhi's climatology LUT.
            {"loader": "scalar_csv", "params": {"files": [str(workdir / "thickness.csv")], "data_name": "thickness",
                                                "value_fill_types": "parent", "aggregate_type": "MEAN"}}
            if use_thickness_csv else
            {"loader": "thickness", "params": {"data_name": "thickness", "value_fill_types": "parent", "aggregate_type": "MEAN"}},
            {"loader": "density", "params": {"data_name": "density", "value_fill_types": "parent", "aggregate_type": "MEAN"}},
            {"loader": "vector_csv", "params": {"files": [str(workdir / "currents.csv")], "data_name": "uC,vC",
                                                "value_fill_types": "parent", "aggregate_type": "MEAN"}},
        ],
        "splitting": {"split_depth": 6, "minimum_datapoints": 5},
    }
    (workdir / "env.json").write_text(json.dumps(env, indent=1))
    (workdir / "vessel.json").write_text(json.dumps(VESSEL))
    (workdir / "route.json").write_text(json.dumps(ROUTE_CFG))
    return {"rio": rio, "blocked": blk, "elevated": elev_risk}


def run_polarroute(workdir: Path, start: tuple[float, float], end: tuple[float, float]) -> dict:
    (workdir / "waypoints.csv").write_text(
        f"Name,Lat,Long,Source,Destination\nstart,{start[0]},{start[1]},X,\nend,{end[0]},{end[1]},,X\n")
    for cmd in (
        [_bin("create_mesh"), "env.json", "-o", "mesh.json"],
        [_bin("add_vehicle"), "vessel.json", "mesh.json", "-o", "vessel_mesh.json"],
        [_bin("optimise_routes"), "route.json", "vessel_mesh.json", "waypoints.csv", "-o", "routes.json"],
    ):
        # PolarRoute logs non-ASCII characters. Force UTF-8 in the child and decode leniently, so reading
        # its output cannot crash on Windows (cp1252 default) and the error path still reports stderr.
        res = subprocess.run(cmd, cwd=workdir, capture_output=True, encoding="utf-8",
                             errors="replace", env=_child_env())
        if res.returncode != 0:
            err = (res.stderr or "")[-1500:]
            # Only stderr text is available from the subprocess, so the no-path match lives here, once. Match the
            # exception name only: a generic "no path" phrase could be a crash, which must not read as "no route".
            no_path = "NoRouteFoundError" in err
            raise (NoPathError if no_path else RuntimeError)(f"{Path(cmd[0]).name} failed:\n{err}")
    return json.loads((workdir / "routes.json").read_text())


def _sample(grid: np.ndarray, ds: xr.Dataset, coords: np.ndarray) -> np.ndarray:
    lat_idx = np.abs(ds.lat.values[None, :] - coords[:, 1:2]).argmin(axis=1)
    lon_idx = np.abs(ds.long.values[None, :] - coords[:, 0:1]).argmin(axis=1)
    return grid[lat_idx, lon_idx]


def to_feature(routes: dict, ds: xr.Dataset, layers: dict, corridor: str, ship_class: str, variant: str) -> dict:
    paths = routes["paths"]["features"]
    if not paths:
        raise NoPathError("no path found: PolarRoute returned no path")
    p = paths[0]
    coords = np.array(p["geometry"]["coordinates"], dtype=float)
    # Densify for sampling the ice grid along the path.
    dense = np.vstack([np.linspace(coords[i], coords[i + 1], 20, endpoint=False) for i in range(len(coords) - 1)] + [coords[-1:]])
    rio_along = _sample(layers["rio"], ds, dense)
    blk_along = _sample(layers["blocked"].astype(float), ds, dense) > 0
    dist = float(np.sum(_haversine_nm(coords[:-1, 1], coords[:-1, 0], coords[1:, 1], coords[1:, 0])))
    pr = p["properties"]
    def last(v):  # PolarRoute gives per-point arrays; total = last element. None for missing/empty.
        if isinstance(v, list):
            return float(v[-1]) if v else None
        return float(v) if v is not None else None

    days = last(pr.get("traveltime"))  # None for a missing or empty list
    hours = days * 24 if days is not None else None
    # POLARIS Table 1.2 speed caps, applied after routing: in elevated-risk cells a polar-class ship may not
    # exceed its cap, so faster segments get stretched. Route choice itself does not see the caps (gap).
    # Approximation: each segment is sampled at `samples` points; the elevated-risk share f of the samples is the
    # capped share of its distance and time (PolarRoute's time assumed uniform along the segment).
    # Fuel is NOT rescaled for capped segments (slower = less fuel per hour, more hours): kept as PolarRoute's value.
    capped_nm = None  # None: caps not applied (naive estimate, non-polar class or no per-point times)
    cap = polaris.SPEED_CAP_KN.get(ship_class)
    tt = pr.get("traveltime")  # cumulative days at each path point
    caps_apply = variant in ICE_VARIANTS and cap and hours is not None
    if caps_apply and not (isinstance(tt, list) and len(tt) == len(coords)):
        # Should not happen with PolarRoute 1.2: say so instead of silently looking like "caps do not apply".
        warnings.warn(f"POLARIS speed caps skipped for {corridor}-{ship_class}-{variant}: traveltime has "
                      f"{len(tt) if isinstance(tt, list) else 'no'} per-point values for {len(coords)} path points; "
                      "duration_h is uncapped and speed_capped_nm is null", RuntimeWarning, stacklevel=2)
    elif caps_apply:
        samples = 20
        seg_nm = _haversine_nm(coords[:-1, 1], coords[:-1, 0], coords[1:, 1], coords[1:, 0])
        seg_h = np.diff(np.asarray(tt, dtype=float)) * 24
        t = (np.arange(samples) + 0.5) / samples  # sample centres along each segment
        pts = coords[:-1, None, :] + t[None, :, None] * (coords[1:] - coords[:-1])[:, None, :]
        elev = _sample(layers["elevated"].astype(float), ds, pts.reshape(-1, 2)).reshape(-1, samples) > 0
        f = elev.mean(axis=1)
        capped_h = (1 - f) * seg_h + np.maximum(f * seg_h, f * seg_nm / cap)
        capped_nm = float((f * seg_nm).sum())
        hours = float(capped_h.sum())
    fuel = last(pr.get("fuel"))
    # Blocked distance along the path (per segment, 40 samples). PolarRoute's path smoothing can clip the
    # edge of a blocked area by a few cells, so the route counts as blocked only above a small tolerance.
    seg_nm_all = _haversine_nm(coords[:-1, 1], coords[:-1, 0], coords[1:, 1], coords[1:, 0])
    blocked_nm = 0.0
    for i in range(len(coords) - 1):
        pts = np.linspace(coords[i], coords[i + 1], 40, endpoint=False)
        blocked_nm += float(seg_nm_all[i] * (_sample(layers["blocked"].astype(float), ds, pts) > 0).mean())
    blocked_route = blocked_nm > BLOCKED_TOLERANCE_NM
    date = str(np.datetime_as_string(ds.time.values[0], unit="D"))
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords.round(4).tolist()},
        "properties": {
            "route_id": f"{corridor}-{ship_class}-{variant}-{date}",
            "corridor": corridor,
            "date": date,
            "ship_class": ship_class,
            "variant": variant,
            # dromos = fresh satellite ice; conventional = week-old coarse chart, cautious (baseline.py)
            "plan": "conventional" if variant == "conventional" else ("naive" if variant == "naive" else "dromos"),
            "ice_source": ds.attrs.get("source", "unknown"),
            "distance_nm": round(dist, 1),
            # Contract (data/fixtures/README.md): KPIs are null when the route is blocked.
            # Non-blocked naive routes keep ice-free estimates, flagged via `kpi_basis`.
            "duration_h": None if (hours is None or blocked_route) else round(hours, 1),
            "fuel_t": None if (fuel is None or blocked_route) else round(fuel, 1),
            "co2_t": None if (fuel is None or blocked_route) else round(fuel * CO2_PER_T_FUEL, 1),
            "kpi_basis": None if blocked_route else ("ice_free_estimate" if variant == "naive" else "polarroute_ice_resistance"),
            "min_rio": float(np.nanmin(rio_along)) if np.isfinite(rio_along).any() else None,
            "blocked_nm": round(blocked_nm, 1),  # distance in POLARIS-blocked cells; blocked if > 5 nm
            "speed_capped_nm": None if capped_nm is None else round(capped_nm, 1),  # distance sailed under POLARIS Table 1.2 speed caps
            "blocked": blocked_route,
            "model_version": ds.attrs.get("model_version", ""),
            "synthetic": False,
        },
    }
