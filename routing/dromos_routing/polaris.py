"""IMO POLARIS (MSC.1/Circ.1519) risk layers for dromos.

RIO = sum_i C_i (tenths) * RIV_i(ship class, ice type). Per grid cell we approximate the ice as one
dominant ice type plus open water: RIO = c * RIV(type) + (10 - c) * RIV(ice free).
That single-type simplification is a technical gap. Real egg-code charts carry up to three ice types.

Ice-type index (SOD) = column order of Circ.1519 Table 1.3:
 0 ice free, 1 new, 2 grey, 3 grey-white, 4 thin FY 1st stage, 5 thin FY 2nd stage,
 6 medium FY < 1 m, 7 medium FY, 8 thick FY, 9 second-year, 10 light MY, 11 heavy MY.
"""

from __future__ import annotations

import numpy as np

# Table 1.3 (standard ice). Rows checked against the research notes' extraction of the circular.
# Decayed-ice Table 1.4 needs on-board confirmation, so it is not used for satellite-based planning.
RIV = {
    "PC3": np.array([3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 0, -1]),
    "PC7": np.array([3, 2, 2, 2, 1, 1, 0, -1, -2, -3, -3, -3]),
    "none": np.array([3, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -8]),  # not ice-strengthened
}

POLAR_CLASSES = {"PC1", "PC2", "PC3", "PC4", "PC5", "PC6", "PC7"}

# Table 1.2: speed limits (knots) in elevated-risk cells (-10 <= RIO < 0), polar classes only.
SPEED_CAP_KN = {"PC1": 11.0, "PC2": 8.0, "PC3": 5.0, "PC4": 5.0, "PC5": 5.0, "PC6": 3.0, "PC7": 3.0}

# WMO stage-of-development thickness bounds (m) for first-year ice → SOD 1..8.
_FY_BOUNDS = [0.10, 0.15, 0.30, 0.50, 0.70, 1.00, 1.20]  # new|grey|grey-white|thin1|thin2|med<1m|med|thick


def ice_type_from_model(sic: np.ndarray, thick_ice: np.ndarray, fy_fraction: np.ndarray) -> np.ndarray:
    """Dominant POLARIS ice type per cell from model concentration, ice thickness and first-year fraction.

    sic: 0..1. thick_ice: ice thickness in metres (ice-covered part). fy_fraction: first-year share of the ice, 0..1.
    Multi-year where the first-year share is < 0.5, split by thickness into second-year/light/heavy MY.
    Heuristic mapping [speculation]; replaced by the model's SOD output in WS A.
    """
    sod = np.zeros(sic.shape, dtype="int8")
    ice = sic > 0.0
    fy_types = (np.digitize(thick_ice, _FY_BOUNDS) + 1).astype("int8")  # 1..8
    my_types = np.select([thick_ice <= 1.8, thick_ice <= 2.5], [9, 10], default=11).astype("int8")
    is_my = fy_fraction < 0.5
    sod[ice] = np.where(is_my[ice], my_types[ice], fy_types[ice])
    return sod


def rio(sic: np.ndarray, sod: np.ndarray, ship_class: str) -> np.ndarray:
    """Risk Index Outcome per cell. sic in 0..1, sod as POLARIS index. NaN where sic is NaN (land)."""
    riv = RIV[ship_class]
    c = np.clip(np.round(np.nan_to_num(sic) * 10), 0, 10)
    out = c * riv[sod] + (10 - c) * riv[0]
    return np.where(np.isnan(sic), np.nan, out)


def blocked(rio_grid: np.ndarray, ship_class: str) -> np.ndarray:
    """Cells to avoid in voyage planning (Circ.1519 Table 1.1 'operation subject to special consideration')."""
    limit = -10 if ship_class in POLAR_CLASSES else 0
    return np.nan_to_num(rio_grid, nan=0) < limit


def elevated(rio_grid: np.ndarray, ship_class: str) -> np.ndarray:
    """Elevated-risk cells (-10 <= RIO < 0) for polar classes, where Table 1.2 speed caps apply."""
    if ship_class not in POLAR_CLASSES:
        return np.zeros(rio_grid.shape, dtype=bool)
    r = np.nan_to_num(rio_grid, nan=0)
    return (r >= -10) & (r < 0)
