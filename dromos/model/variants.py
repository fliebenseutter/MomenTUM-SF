"""Model input sets for the context toggle (docs/hackathon/PLAN.md §5, criterion 2).

Variable names are the AI4Arctic Ready-To-Train ones (checked on a downloaded scene,
20180311T111524_cis_prep.nc). SAR-grid variables are 80 m; the rest are on the 2 km grid.
"""

from __future__ import annotations

SAR_GRID = ("nersc_sar_primary", "nersc_sar_secondary", "sar_incidenceangle", "distance_map")
AMSR2 = ("btemp_18_7h", "btemp_18_7v", "btemp_36_5h", "btemp_36_5v")  # MMSeaIce's PMW channels
# Thermal context: ERA5 skin and 2 m air temperature bundled in AI4Arctic. This is a reanalysis
# stand-in for satellite IST (de Loe); label it as such on slides.
THERMAL_ERA5 = ("skt", "t2m")

VARIANTS: dict[str, tuple[str, ...]] = {
    "sar": SAR_GRID,
    "sar_amsr2": SAR_GRID + AMSR2,
    "sar_amsr2_thermal": SAR_GRID + AMSR2 + THERMAL_ERA5,
}
DEFAULT_VARIANT = "sar_amsr2"

TARGETS = ("SIC", "SOD")
MASK_VALUE = 255
N_SIC_CLASSES = 11  # 0..10, i.e. 0 %..100 % in 10 % steps
N_SOD_CLASSES = 6   # open water, new, young, thin FY, thick FY, old


def channels(variant: str) -> tuple[str, ...]:
    try:
        return VARIANTS[variant]
    except KeyError:
        raise ValueError(f"unknown variant {variant!r}; choose from {sorted(VARIANTS)}") from None


def split_grids(variant: str) -> tuple[tuple[str, ...], tuple[str, ...]]:
    """(SAR-grid channels, 2 km-grid channels) for a variant, in model input order."""
    ch = channels(variant)
    return tuple(c for c in ch if c in SAR_GRID), tuple(c for c in ch if c not in SAR_GRID)
