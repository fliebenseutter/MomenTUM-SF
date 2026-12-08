# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "xarray", "netCDF4", "pandas"]
# ///
"""Generate SYNTHETIC dromos fixtures so the UI and routing can start before real data exists.

Writes to data/fixtures/:
  ice_nwp_20240915_synthetic.nc        ice grid in the shared format (docs/hackathon/PLAN.md §3)
  ice_nwp_20240915_synthetic_sic.csv   same SIC as lat,long,SIC for MeshiPhi's `scalar_csv` loader
  routes_nwp_20240915_synthetic.geojson  three example routes in the shared route format
  currents_zero_nwp.csv                zero ocean currents (lat,long,uC,vC) for PolarRoute

Everything here is invented for development. Every file is flagged `synthetic`.

Run:  uv run scripts/fixtures/make_synthetic.py
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
import xarray as xr

OUT = Path(__file__).resolve().parents[2] / "data" / "fixtures"
DATE = "2024-09-15"
CORRIDOR = "nwp"

# Northwest Passage corridor box (WGS84). 0.25° grid keeps the fixture small.
LAT = np.round(np.arange(67.0, 78.0 + 1e-9, 0.25), 3)
LONG = np.round(np.arange(-135.0, -60.0 + 1e-9, 0.25), 3)

# Approximate NWP southern route waypoints (lat, long): Baffin Bay → Lancaster Sound →
# Barrow Strait → Peel Sound → Victoria Strait → Queen Maud Gulf → Dease Strait → Amundsen Gulf → Beaufort.
# Hand-placed for a plausible-looking demo track; not a navigational route.
ICE_AWARE_PC7 = [
    (74.0, -66.0), (74.3, -80.0), (74.4, -90.0), (73.0, -96.0), (71.5, -97.0),
    (69.5, -100.5), (68.6, -105.0), (68.5, -110.0), (69.3, -115.0), (70.3, -122.0), (71.0, -128.0),
]
# "Naive" route via Parry Channel / M'Clure Strait: shorter on the map, but through heavy ice.
NAIVE = [
    (74.0, -66.0), (74.3, -80.0), (74.4, -90.0), (74.5, -100.0), (74.6, -108.0),
    (74.6, -115.0), (74.0, -121.0), (72.5, -125.5), (71.0, -128.0),
]


def haversine_nm(a: tuple[float, float], b: tuple[float, float]) -> float:
    r_nm = 3440.065
    la1, lo1, la2, lo2 = map(np.radians, (a[0], a[1], b[0], b[1]))
    h = np.sin((la2 - la1) / 2) ** 2 + np.cos(la1) * np.cos(la2) * np.sin((lo2 - lo1) / 2) ** 2
    return float(2 * r_nm * np.arcsin(np.sqrt(h)))


def track_length_nm(track: list[tuple[float, float]]) -> float:
    return sum(haversine_nm(track[i], track[i + 1]) for i in range(len(track) - 1))


def make_ice() -> xr.Dataset:
    rng = np.random.default_rng(42)
    lat2d, long2d = np.meshgrid(LAT, LONG, indexing="ij")

    # Heavy multi-year ice in the north-western channels (Parry Channel / M'Clure Strait),
    # a mostly open southern route, and smooth noise. SIC in percent (0–100), as PolarRoute expects.
    north = 1 / (1 + np.exp(-(lat2d - 72.8) / 0.5))  # icy north of ~73°N
    west = 1 / (1 + np.exp(-((-long2d) - 100.0) / 5.0))  # heavier west of ~100°W
    sic = 100 * north * (0.35 + 0.65 * west)
    sic += 8 * np.sin(long2d / 4.0) * np.cos(lat2d / 2.0) + rng.normal(0, 3, sic.shape)
    sic = np.clip(sic, 0, 100).astype("float32")

    # Stage of development as POLARIS ice-type index (see data/fixtures/README.md):
    # 0 ice free ... 11 heavy multi-year ice. Thicker types where concentration is high.
    sod = np.select(
        [sic < 10, sic < 30, sic < 50, sic < 70, sic < 85, sic < 95],
        [0, 2, 4, 6, 8, 9],
        default=10,
    ).astype("int8")

    sic_std = (5 + 15 * np.exp(-(((sic - 50) / 25) ** 2)) + rng.normal(0, 1, sic.shape)).clip(0, 40)
    thickness_by_sod = np.array([0, 0.05, 0.15, 0.25, 0.4, 0.6, 0.9, 1.2, 1.6, 2.0, 2.5, 3.5])
    thickness = thickness_by_sod[sod].astype("float32")

    ds = xr.Dataset(
        {
            "SIC": (("time", "lat", "long"), sic[None], {"units": "percent", "long_name": "sea ice concentration"}),
            "SOD": (("time", "lat", "long"), sod[None], {"long_name": "stage of development (POLARIS ice-type index 0-11)"}),
            "SIC_std": (("time", "lat", "long"), sic_std.astype("float32")[None], {"units": "percent", "long_name": "ensemble spread of SIC"}),
            "thickness": (("time", "lat", "long"), thickness[None], {"units": "m", "long_name": "ice thickness derived from SOD"}),
        },
        coords={"time": [np.datetime64(DATE)], "lat": LAT, "long": LONG},
        attrs={
            "source": "synthetic",
            "model_version": "fixture-0",
            "scene_ids": "",
            "created_utc": "2026-12-05T00:00:00Z",  # fixed so regenerating gives identical files
            "synthetic": "true",
            "corridor": CORRIDOR,
            "crs": "EPSG:4326",
            "note": "SYNTHETIC development fixture. Not real ice. Do not use for anything but development.",
        },
    )
    return ds


def make_routes() -> dict:
    def feature(route_id: str, track, ship_class: str, variant: str, speed_kn: float,
                fuel_t_per_day: float, min_rio: float, blocked: bool) -> dict:
        dist = track_length_nm(track)
        hours = None if blocked else dist / speed_kn
        fuel = None if blocked else fuel_t_per_day * hours / 24
        return {
            "type": "Feature",
            "geometry": {"type": "LineString", "coordinates": [[lon, lat] for lat, lon in track]},
            "properties": {
                "route_id": route_id,
                "corridor": CORRIDOR,
                "date": DATE,
                "ship_class": ship_class,
                "variant": variant,
                "ice_source": "synthetic",
                "distance_nm": round(dist, 1),
                "duration_h": None if hours is None else round(hours, 1),  # null when blocked
                "fuel_t": None if fuel is None else round(fuel, 1),
                "co2_t": None if fuel is None else round(fuel * 3.114, 1),  # 3.114 t CO2 / t HFO [unverified]
                "min_rio": min_rio,
                "blocked": blocked,
                "model_version": "fixture-0",
                "synthetic": True,
            },
        }

    return {
        "type": "FeatureCollection",
        "properties": {"synthetic": True, "note": "SYNTHETIC development fixture: invented routes and KPIs."},
        "features": [
            feature("nwp-pc7-ice_aware", ICE_AWARE_PC7, "PC7", "ice_aware", 11.0, 30.0, 4.0, False),
            feature("nwp-pc7-naive", NAIVE, "PC7", "naive", 6.0, 38.0, -14.0, False),
            feature("nwp-none-naive", NAIVE, "none", "naive", 0.0, 0.0, -14.0, True),
        ],
    }


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ds = make_ice()
    nc = OUT / f"ice_{CORRIDOR}_{DATE.replace('-', '')}_synthetic.nc"
    enc = {v: {"zlib": True, "complevel": 5} for v in ds.data_vars}
    ds.to_netcdf(nc, encoding=enc)

    csv = OUT / f"ice_{CORRIDOR}_{DATE.replace('-', '')}_synthetic_sic.csv"
    df = ds["SIC"].isel(time=0).to_dataframe().reset_index()[["lat", "long", "SIC"]]
    df["SIC"] = df["SIC"].round(1)
    df.to_csv(csv, index=False)

    routes = make_routes()
    gj = OUT / f"routes_{CORRIDOR}_{DATE.replace('-', '')}_synthetic.geojson"
    gj.write_text(json.dumps(routes, indent=1), encoding="utf-8")

    # Zero ocean currents: PolarRoute's route planner requires uC/vC fields.
    cur = OUT / f"currents_zero_{CORRIDOR}.csv"
    g = np.array(np.meshgrid(np.arange(67.0, 78.01, 0.5), np.arange(-135.0, -59.99, 0.5), indexing="ij")).reshape(2, -1).T
    pd.DataFrame({"lat": g[:, 0], "long": g[:, 1], "uC": 0.0, "vC": 0.0}).to_csv(cur, index=False)

    for p in (nc, csv, gj, cur):
        print(f"{p.relative_to(OUT.parents[1])}: {p.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
