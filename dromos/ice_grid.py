"""Shared ice-grid format (docs/hackathon/PLAN.md §3), the hand-off from WS A (model) to WS B (routing).

One NetCDF per corridor and date, ``ice_<corridor>_<YYYYMMDD>_<source>.nc``:

- coords ``time``, ``lat``, ``long`` (WGS84 degrees, ascending, regular)
- ``SIC``       float32, percent 0-100
- ``SOD``       int8, POLARIS ice-type index 0-11 (row order of MSC.1/Circ.1519 Table 1.3)
- ``SIC_std``   float32, ensemble spread in percent (>= 0)
- ``thickness`` float32, metres, optional (derived from SOD here)
- attrs ``source``, ``model_version``, ``scene_ids``, ``created_utc``, ``synthetic``

The checks are numpy-only so they run in CI without xarray. Reading and writing
NetCDF needs ``xarray`` and ``netCDF4``, imported lazily in ``to_dataset`` / ``write``.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Mapping

import numpy as np

SOURCES = ("model", "cmems", "bremen", "osisaf")
VARIABLES = ("SIC", "SOD", "SIC_std", "thickness")
REQUIRED_VARIABLES = ("SIC", "SOD", "SIC_std")
REQUIRED_ATTRS = ("source", "model_version", "scene_ids", "created_utc", "synthetic")
FILENAME_RE = re.compile(r"^ice_(?P<corridor>[a-z0-9]+)_(?P<date>\d{8})_(?P<source>[a-z0-9]+)\.nc$")

# POLARIS ice types, MSC.1/Circ.1519 Table 1.3 row order. Same table as data/fixtures/README.md.
POLARIS_ICE_TYPES = (
    "Ice free",
    "New ice",
    "Grey ice",
    "Grey-white ice",
    "Thin first-year ice, 1st stage",
    "Thin first-year ice, 2nd stage",
    "Medium first-year ice, < 1 m",
    "Medium first-year ice",
    "Thick first-year ice",
    "Second-year ice",
    "Light multi-year ice",
    "Heavy multi-year ice",
)
# Nominal thickness per POLARIS index; rough midpoints, same values as the fixture [speculation].
POLARIS_NOMINAL_THICKNESS_M = np.array(
    [0.0, 0.05, 0.15, 0.25, 0.4, 0.6, 0.9, 1.2, 1.6, 2.0, 2.5, 3.5], dtype=np.float32
)

# AI4Arctic SOD classes -> POLARIS index. Each AI4Arctic class spans several POLARIS rows;
# we take the thickest (highest-risk) row in the span, so routing errs on the safe side.
#   0 open water        -> 0 ice free
#   1 new ice           -> 1 new ice
#   2 young ice         -> 3 grey-white ice      (young = grey + grey-white)
#   3 thin first-year   -> 5 thin FY, 2nd stage
#   4 thick first-year  -> 8 thick FY            (AI4Arctic "thick FYI" also covers medium FYI)
#   5 old ice           -> 11 heavy multi-year   (old = second-year + multi-year)
# Class definitions as reported in the AI4Arctic dataset manual; the safe-side choice is ours.
AI4ARCTIC_SOD_TO_POLARIS = np.array([0, 1, 3, 5, 8, 11], dtype=np.int8)
# AI4Arctic SIC targets are classes 0..10 in steps of 10 %.
AI4ARCTIC_SIC_CLASS_PERCENT = 10.0


class IceGridError(ValueError):
    """The arrays or attributes do not match the shared ice-grid format."""


def sic_percent_from_ai4arctic(sic_class: np.ndarray) -> np.ndarray:
    """AI4Arctic SIC class (0..10, may be a float expectation) -> percent 0-100."""
    return np.clip(np.asarray(sic_class, dtype=np.float32) * AI4ARCTIC_SIC_CLASS_PERCENT, 0.0, 100.0)


def polaris_from_ai4arctic_sod(sod_class: np.ndarray) -> np.ndarray:
    """AI4Arctic SOD class (0..5) -> POLARIS index (0..11). Raises on out-of-range codes."""
    sod = np.asarray(sod_class)
    if not np.issubdtype(sod.dtype, np.integer):
        raise IceGridError(f"SOD classes must be integers, got {sod.dtype}")
    if sod.size and (sod.min() < 0 or sod.max() >= len(AI4ARCTIC_SOD_TO_POLARIS)):
        raise IceGridError(f"AI4Arctic SOD class out of range 0..5: {sod.min()}..{sod.max()}")
    return AI4ARCTIC_SOD_TO_POLARIS[sod]


def thickness_from_polaris(sod: np.ndarray) -> np.ndarray:
    return POLARIS_NOMINAL_THICKNESS_M[np.asarray(sod, dtype=np.intp)]


def ice_grid_filename(corridor: str, date: str, source: str) -> str:
    """``ice_<corridor>_<YYYYMMDD>_<source>.nc``; ``date`` may be YYYY-MM-DD or YYYYMMDD."""
    name = f"ice_{corridor}_{date.replace('-', '')}_{source}.nc"
    m = FILENAME_RE.match(name)
    if not m or (m["source"] not in SOURCES and m["source"] != "synthetic"):
        raise IceGridError(f"bad ice-grid filename: {name}")
    datetime.strptime(m["date"], "%Y%m%d")  # raises on an impossible date
    return name


def _check_axis(name: str, values: np.ndarray, lo: float, hi: float) -> None:
    v = np.asarray(values, dtype=np.float64)
    if v.ndim != 1 or v.size < 2:
        raise IceGridError(f"{name} must be 1-D with at least 2 points")
    if not np.all(np.isfinite(v)) or v.min() < lo or v.max() > hi:
        raise IceGridError(f"{name} outside [{lo}, {hi}] or not finite")
    step = np.diff(v)
    if np.any(step <= 0):
        raise IceGridError(f"{name} must be strictly ascending")
    if not np.allclose(step, step[0], rtol=1e-3, atol=1e-6):
        raise IceGridError(f"{name} must be a regular grid")


@dataclass
class IceGrid:
    """One ice grid for one corridor and date, in the shared format."""

    lat: np.ndarray
    long: np.ndarray
    time: np.datetime64
    SIC: np.ndarray
    SOD: np.ndarray
    SIC_std: np.ndarray | None  # required for source=model; None/NaN = not provided (CMEMS, Bremen)
    attrs: dict[str, Any]
    thickness: np.ndarray | None = None
    extra_attrs: dict[str, Any] = field(default_factory=dict)
    # Optional, model grids only: 1 where scene pixels were observed, 0 where the value was filled.
    coverage: np.ndarray | None = None
    # Optional: 1 = land. On land cells SIC may be NaN and SOD -1 (WS B's CMEMS convention).
    land: np.ndarray | None = None

    def __post_init__(self) -> None:
        self.lat = np.asarray(self.lat, dtype=np.float64)
        self.long = np.asarray(self.long, dtype=np.float64)
        self.time = np.datetime64(self.time, "ns")
        self.SIC = np.asarray(self.SIC, dtype=np.float32)
        if self.land is not None:
            self.land = (np.asarray(self.land) > 0).astype(np.int8)
        sod = np.asarray(self.SOD)
        if not np.issubdtype(sod.dtype, np.integer):
            raise IceGridError("SOD must be an integer POLARIS index 0-11")
        self.SOD = sod.astype(np.int8, copy=False)
        if self.SIC_std is None:  # optional for background products ("not provided")
            self.SIC_std = np.full(self.SIC.shape, np.nan, np.float32)
        self.SIC_std = np.asarray(self.SIC_std, dtype=np.float32)
        if self.thickness is None:
            self.thickness = thickness_from_polaris(np.clip(self.SOD, 0, 11))
        self.thickness = np.asarray(self.thickness, dtype=np.float32)
        if self.coverage is not None:
            self.coverage = (np.asarray(self.coverage) > 0).astype(np.int8)
        self.validate()

    def validate(self) -> None:
        _check_axis("lat", self.lat, -90.0, 90.0)
        _check_axis("long", self.long, -180.0, 180.0)
        shape = (self.lat.size, self.long.size)
        for name in VARIABLES + ("coverage", "land"):
            arr = getattr(self, name)
            if arr is not None and arr.shape != shape:
                raise IceGridError(f"{name} has shape {arr.shape}, expected (lat, long) = {shape}")
        land = self.land.astype(bool) if self.land is not None else np.zeros(shape, bool)
        sea = ~land
        is_model = self.attrs.get("source") == "model"
        # Sea cells must be fully defined; land cells may be NaN (SIC) / -1 (SOD).
        for name in ("SIC", "thickness") + (("SIC_std",) if is_model else ()):
            if not np.all(np.isfinite(getattr(self, name)[sea])):
                raise IceGridError(f"{name} has NaN/inf on sea cells; fill gaps (e.g. from CMEMS/Bremen) first")
        # A 0-1 fraction cannot be told apart from a near-ice-free percent grid, so producers must
        # convert explicitly (sic_percent_from_ai4arctic; CMEMS siconc x 100).
        sic = self.SIC[np.isfinite(self.SIC)]
        if sic.size and (sic.min() < 0 or sic.max() > 100):
            raise IceGridError("SIC must be percent 0-100")
        sod_sea = self.SOD[sea]
        if sod_sea.size and (sod_sea.min() < 0 or sod_sea.max() > 11):
            raise IceGridError("SOD must be a POLARIS index 0-11 on sea cells")
        sod_land = self.SOD[land]
        if sod_land.size and (sod_land.min() < -1 or sod_land.max() > 11):
            raise IceGridError("SOD on land must be -1 or a POLARIS index 0-11")
        std = self.SIC_std[np.isfinite(self.SIC_std)]
        if std.size and (std.min() < 0 or std.max() > 100):
            raise IceGridError("SIC_std must be percent in [0, 100] (NaN = not provided)")
        th = self.thickness[np.isfinite(self.thickness)]
        if th.size and th.min() < 0:
            raise IceGridError("thickness must be >= 0 m")
        missing = [a for a in REQUIRED_ATTRS if a not in self.attrs]
        if missing:
            raise IceGridError(f"missing attrs: {missing}")
        synthetic = str(self.attrs["synthetic"]).lower()
        if synthetic not in ("true", "false"):
            raise IceGridError("attr synthetic must be 'true' or 'false'")
        src = self.attrs["source"]
        if src not in SOURCES and not (synthetic == "true" and src == "synthetic"):
            raise IceGridError(f"attr source must be one of {SOURCES}, got {src!r}")

    @classmethod
    def from_model(
        cls,
        *,
        lat: np.ndarray,
        long: np.ndarray,
        date: str,
        sic_percent: np.ndarray,
        sic_std_percent: np.ndarray,
        sod_polaris: np.ndarray,
        model_version: str,
        scene_ids: list[str],
        corridor: str,
        extra_attrs: Mapping[str, Any] | None = None,
        coverage: np.ndarray | None = None,
    ) -> "IceGrid":
        """Build the WS A model export. Inputs are already on the regular lat/long grid.

        ``coverage`` (bool/0-1 per cell) marks observed cells; unobserved cells get SIC_std = 100
        so a consumer treats them as unknown, and the mask is written as variable ``coverage``.
        """
        if coverage is not None:
            coverage = np.asarray(coverage)
            if coverage.shape != np.shape(sic_std_percent):
                raise IceGridError(f"coverage has shape {coverage.shape}, expected {np.shape(sic_std_percent)}")
            sic_std_percent = np.where(coverage > 0, sic_std_percent, 100.0)
        attrs = {
            "source": "model",
            "model_version": model_version,
            "scene_ids": ",".join(scene_ids),
            "created_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "synthetic": "false",
            "corridor": corridor,
            "crs": "EPSG:4326",
        }
        return cls(
            lat=lat, long=long, time=np.datetime64(date),
            SIC=sic_percent, SOD=sod_polaris, SIC_std=sic_std_percent,
            attrs=attrs, extra_attrs=dict(extra_attrs or {}), coverage=coverage,
        )

    def to_dataset(self):
        import xarray as xr

        dims = ("time", "lat", "long")

        def var(arr, attrs):
            return xr.Variable(dims, arr[np.newaxis, ...], attrs)

        ds = xr.Dataset(
            {
                "SIC": var(self.SIC, {"units": "percent", "long_name": "sea ice concentration"}),
                "SOD": var(self.SOD, {"long_name": "stage of development (POLARIS ice-type index 0-11)"}),
                "SIC_std": var(self.SIC_std, {"units": "percent", "long_name": "ensemble spread of SIC"}),
                "thickness": var(self.thickness, {"units": "m", "long_name": "ice thickness derived from SOD"}),
            },
            coords={"time": [self.time], "lat": self.lat, "long": self.long},
            attrs={**self.attrs, **self.extra_attrs},
        )
        if self.coverage is not None:
            ds["coverage"] = var(self.coverage, {
                "long_name": "1 = observed by the scene(s), 0 = filled from the nearest observed cell",
            })
        if self.land is not None:  # (lat, long), as WS B's CMEMS grids write it
            ds["land"] = xr.Variable(("lat", "long"), self.land, {"long_name": "1 = land"})
        return ds

    @classmethod
    def from_dataset(cls, ds) -> "IceGrid":
        is_model = ds.attrs.get("source") == "model"
        required = REQUIRED_VARIABLES if is_model else tuple(v for v in REQUIRED_VARIABLES if v != "SIC_std")
        missing = [v for v in required if v not in ds]
        if missing:
            raise IceGridError(f"missing variables: {missing}")
        if ds.sizes.get("time") != 1:
            raise IceGridError("expected exactly one time step")

        def get(v):
            da = ds[v]
            return da.transpose("time", "lat", "long").values[0] if "time" in da.dims else da.transpose("lat", "long").values

        opt = lambda v: get(v) if v in ds else None  # noqa: E731
        attrs = dict(ds.attrs)
        core = {k: attrs.pop(k) for k in list(attrs) if k in REQUIRED_ATTRS}
        return cls(
            lat=ds["lat"].values, long=ds["long"].values, time=ds["time"].values[0],
            SIC=get("SIC"), SOD=get("SOD"), SIC_std=opt("SIC_std"), thickness=opt("thickness"),
            attrs=core, extra_attrs=attrs, coverage=opt("coverage"), land=opt("land"),
        )

    def write(self, out_dir: Path | str, corridor: str | None = None) -> Path:
        corridor = corridor or self.attrs.get("corridor") or self.extra_attrs.get("corridor")
        if not corridor:
            raise IceGridError("corridor is required for the filename")
        date = str(self.time)[:10]
        path = Path(out_dir) / ice_grid_filename(corridor, date, self.attrs["source"])
        path.parent.mkdir(parents=True, exist_ok=True)
        extra = tuple(v for v in ("coverage", "land") if getattr(self, v) is not None)
        enc = {v: {"zlib": True, "complevel": 4} for v in VARIABLES + extra}
        self.to_dataset().to_netcdf(path, encoding=enc)
        return path


def read(path: Path | str) -> IceGrid:
    """Open and validate an ice-grid NetCDF."""
    import xarray as xr

    with xr.open_dataset(path) as ds:
        return IceGrid.from_dataset(ds.load())
