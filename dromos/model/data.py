"""Load AI4Arctic Ready-To-Train scenes into downsampled numpy arrays.

The RTT inputs are already standard-scaled with NaNs removed, so no normalisation here.
SAR-grid inputs (80 m) are block-averaged by ``ds``; targets take the block's centre pixel
(keeps class labels and the 255 mask intact). 2 km inputs are bilinearly resized to the
downsampled SAR grid.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np

from .variants import MASK_VALUE, TARGETS, channels, split_grids


@dataclass
class Scene:
    name: str
    x: np.ndarray  # (C, H, W) float32
    y: dict[str, np.ndarray]  # target -> (H, W) uint8, 255 = no label

    @property
    def valid_fraction(self) -> float:
        return float((self.y["SIC"] != MASK_VALUE).mean())


def block_mean(a: np.ndarray, ds: int) -> np.ndarray:
    h, w = (a.shape[0] // ds) * ds, (a.shape[1] // ds) * ds
    return a[:h, :w].reshape(h // ds, ds, w // ds, ds).mean(axis=(1, 3), dtype=np.float32)


def block_centre(a: np.ndarray, ds: int) -> np.ndarray:
    h, w = (a.shape[0] // ds) * ds, (a.shape[1] // ds) * ds
    return a[ds // 2 : h : ds, ds // 2 : w : ds]


def resize_bilinear(a: np.ndarray, shape: tuple[int, int]) -> np.ndarray:
    """Align-corners=False bilinear resize, numpy only."""
    h, w = a.shape
    H, W = shape
    ys = np.clip((np.arange(H) + 0.5) * h / H - 0.5, 0, h - 1)
    xs = np.clip((np.arange(W) + 0.5) * w / W - 0.5, 0, w - 1)
    y0 = np.floor(ys).astype(int)
    x0 = np.floor(xs).astype(int)
    y1 = np.minimum(y0 + 1, h - 1)
    x1 = np.minimum(x0 + 1, w - 1)
    wy = (ys - y0)[:, None].astype(np.float32)
    wx = (xs - x0)[None, :].astype(np.float32)
    top = a[y0][:, x0] * (1 - wx) + a[y0][:, x1] * wx
    bot = a[y1][:, x0] * (1 - wx) + a[y1][:, x1] * wx
    return (top * (1 - wy) + bot * wy).astype(np.float32)


def reference_for(path: Path | str) -> Path | None:
    """The test set keeps targets in a sibling ``*_prep_reference.nc``; None if absent."""
    p = Path(path)
    ref = p.with_name(p.name.replace("_prep.nc", "_prep_reference.nc"))
    return ref if ref != p and ref.exists() else None


def load_scene(path: Path | str, variant: str, ds: int = 5, reference: Path | str | None = None,
               targets: bool = True) -> Scene:
    """Load one scene. ``reference`` is the test set's ``*_prep_reference.nc`` holding the targets.

    With ``targets=False`` (inference on a scene without labels), ``y`` is empty.
    """
    import xarray as xr

    sar_ch, coarse_ch = split_grids(variant)
    with xr.open_dataset(path) as d:
        sar = [block_mean(d[c].values, ds) for c in sar_ch]
        shape = sar[0].shape
        coarse = [resize_bilinear(d[c].values.astype(np.float32), shape) for c in coarse_ch]
        by_name = dict(zip(sar_ch + coarse_ch, sar + coarse))
        x = np.stack([by_name[c] for c in channels(variant)]).astype(np.float32)
    if not targets:
        return Scene(name=Path(path).name, x=x, y={})
    with xr.open_dataset(reference if reference is not None else path) as t_src:
        y = {t: block_centre(t_src[t].values, ds).astype(np.uint8) for t in TARGETS}
    for t in TARGETS:
        if y[t].shape != shape:
            raise ValueError(f"{Path(path).name}: target {t} shape {y[t].shape} != input {shape}")
    return Scene(name=Path(path).name, x=x, y=y)


def list_train(root: Path) -> list[Path]:
    return sorted((root / "train").glob("*_prep.nc"))


def list_test(root: Path) -> list[tuple[Path, Path]]:
    return [(p, ref) for p in sorted((root / "test").glob("*_prep.nc")) if (ref := reference_for(p))]
