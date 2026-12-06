"""Ensemble inference on an AI4Arctic scene and export as a shared-format ice grid.

    python -m dromos.model.infer export --scene /data/test/X_prep.nc \
        --members /weights/v1/sar_amsr2/seed0 /weights/v1/sar_amsr2/seed1 /weights/v1/sar_amsr2/seed2 \
        --corridor nwp --out /weights/v1/grids
    python -m dromos.model.infer footprints --root /data    # scene bboxes, to pick demo scenes

Geolocation: RTT files carry a 21x21 tie-point grid ``sar_grid2d_latitude/longitude`` with
dims (sample, line), i.e. transposed relative to the image (line, sample). We assume the
tie points span the scene evenly [checked only on 4 land/water corners of one scene].
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np

from ..ice_grid import IceGrid, polaris_from_ai4arctic_sod, sic_percent_from_ai4arctic
from .data import load_scene, reference_for
from .variants import N_SOD_CLASSES


def tie_point_grid(tie: np.ndarray, shape: tuple[int, int]) -> np.ndarray:
    """Interpolate a (sample, line) tie-point array to an image of ``shape`` = (lines, samples)."""
    t = np.asarray(tie, dtype=np.float64).T  # -> (line, sample)
    h, w = shape
    ty, tx = t.shape
    ys = np.linspace(0, ty - 1, h)
    xs = np.linspace(0, tx - 1, w)
    rows = np.stack([np.interp(xs, np.arange(tx), t[i]) for i in range(ty)])  # (ty, w)
    return np.stack([np.interp(ys, np.arange(ty), rows[:, j]) for j in range(w)], axis=1)


def scene_latlon(path: Path | str, shape: tuple[int, int]) -> tuple[np.ndarray, np.ndarray]:
    import xarray as xr

    with xr.open_dataset(path) as d:
        lat = tie_point_grid(d["sar_grid2d_latitude"].values, shape)
        lon = tie_point_grid(d["sar_grid2d_longitude"].values, shape)
    return lat, lon


def load_members(dirs: list[Path], device):
    import torch

    from .unet import UNet

    models, configs = [], []
    for d in dirs:
        cfg = json.loads((d / "config.json").read_text())
        m = UNet(len(cfg["channels"]), widths=tuple(cfg["widths"]), n_sod=cfg["n_sod"])
        m.load_state_dict(torch.load(d / "model.pt", map_location=device))
        models.append(m.to(device).eval())
        configs.append(cfg)
    variants = {c["variant"] for c in configs}
    if len(variants) != 1 or len({c["ds"] for c in configs}) != 1:
        raise ValueError(f"ensemble members must share variant and ds, got {variants}")
    return models, configs


def predict_ensemble(models, x: np.ndarray, device) -> dict[str, np.ndarray]:
    """Per-pixel ensemble mean SIC (%), spread (%), and SOD (AI4Arctic class, summed-softmax vote)."""
    import math

    import torch

    c, h, w = x.shape
    mult = models[0].multiple
    H, W = math.ceil(h / mult) * mult, math.ceil(w / mult) * mult
    t = torch.zeros((1, c, H, W), device=device)
    t[0, :, :h, :w] = torch.from_numpy(x).to(device)
    sics, probs = [], torch.zeros((N_SOD_CLASSES, h, w), device=device)
    with torch.no_grad(), torch.autocast(device.type, dtype=torch.bfloat16, enabled=device.type == "cuda"):
        for m in models:
            sic, sod = m(t)
            sics.append(sic[0, :h, :w].float())
            probs += torch.softmax(sod[0, :, :h, :w].float(), dim=0)
    s = torch.stack(sics)  # class value 0..10
    return {
        "sic_percent": sic_percent_from_ai4arctic(s.mean(0).cpu().numpy()),
        "sic_std_percent": (s.std(0, unbiased=False) * 10.0).cpu().numpy() if len(sics) > 1
        else np.zeros((h, w), np.float32),
        "sod_class": probs.argmax(0).cpu().numpy().astype(np.int64),
    }


def grid_to_latlong(lat, lon, fields: dict[str, np.ndarray], valid: np.ndarray, res_lat: float, res_lon: float,
                    bbox: tuple[float, float, float, float] | None = None):
    """Bin pixels onto a regular lat/long grid: mean for floats, majority for SOD.

    Returns (lat_axis, long_axis, gridded fields, coverage) where coverage counts pixels per cell.
    Cells without pixels are filled from the nearest covered cell (coverage stays 0 there).
    """
    la, lo = lat[valid], lon[valid]
    if bbox is None:
        bbox = (np.floor(la.min() / res_lat) * res_lat, np.ceil(la.max() / res_lat) * res_lat,
                np.floor(lo.min() / res_lon) * res_lon, np.ceil(lo.max() / res_lon) * res_lon)
    lat0, lat1, lon0, lon1 = bbox
    lat_ax = np.round(np.arange(lat0, lat1 + res_lat / 2, res_lat), 6)
    lon_ax = np.round(np.arange(lon0, lon1 + res_lon / 2, res_lon), 6)
    iy = np.round((la - lat0) / res_lat).astype(int)
    ix = np.round((lo - lon0) / res_lon).astype(int)
    keep = (iy >= 0) & (iy < lat_ax.size) & (ix >= 0) & (ix < lon_ax.size)
    flat = iy[keep] * lon_ax.size + ix[keep]
    n = lat_ax.size * lon_ax.size
    count = np.bincount(flat, minlength=n).astype(np.float64)
    out = {}
    for name, arr in fields.items():
        v = arr[valid][keep]
        if name == "sod_class":
            votes = np.stack([np.bincount(flat, weights=(v == k), minlength=n) for k in range(N_SOD_CLASSES)])
            out[name] = votes.argmax(0)
        else:
            out[name] = np.bincount(flat, weights=v, minlength=n) / np.maximum(count, 1)
    covered = count > 0
    if not covered.any():
        raise ValueError("no scene pixels fall inside the grid bbox")
    if not covered.all():  # nearest covered cell, via index lookup on the flattened grid
        gy, gx = np.divmod(np.arange(n), lon_ax.size)
        cy, cx = gy[covered], gx[covered]
        missing = np.flatnonzero(~covered)
        # chunked brute-force nearest neighbour in grid-index space (grids here are < 1e6 cells)
        nearest = np.empty(missing.size, dtype=int)
        for s in range(0, missing.size, 2048):
            m = missing[s : s + 2048]
            d = (gy[m, None] - cy[None, :]) ** 2 + (gx[m, None] - cx[None, :]) ** 2
            nearest[s : s + 2048] = np.flatnonzero(covered)[d.argmin(1)]
        for name in out:
            out[name][missing] = out[name][nearest]
    shape = (lat_ax.size, lon_ax.size)
    return lat_ax, lon_ax, {k: v.reshape(shape) for k, v in out.items()}, count.reshape(shape)


def scene_date(name: str) -> str:
    return f"{name[0:4]}-{name[4:6]}-{name[6:8]}"


def export(args) -> Path:
    import torch

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    models, configs = load_members([Path(m) for m in args.members], device)
    cfg = configs[0]
    # Test scenes keep targets in a sibling *_prep_reference.nc; train scenes carry them inline.
    ref = Path(args.reference) if args.reference else reference_for(args.scene)
    scene = load_scene(args.scene, cfg["variant"], cfg["ds"], reference=ref, targets=args.mask_land)
    pred = predict_ensemble(models, scene.x, device)
    lat, lon = scene_latlon(args.scene, scene.x.shape[1:])
    valid = np.isfinite(scene.x).all(axis=0)
    if args.mask_land:
        if "SIC" not in scene.y:
            raise SystemExit("--mask-land needs ice-chart targets (inline or a *_prep_reference.nc)")
        valid &= scene.y["SIC"] != 255  # ice-chart mask: land and unlabelled areas
    bbox = tuple(args.bbox) if args.bbox else None
    lat_ax, lon_ax, g, coverage = grid_to_latlong(lat, lon, pred, valid, args.res_lat, args.res_lon, bbox)
    run = Path(args.members[0]).parent.parent.name
    grid = IceGrid.from_model(
        lat=lat_ax, long=lon_ax, date=scene_date(scene.name),
        sic_percent=np.clip(g["sic_percent"], 0, 100), sic_std_percent=np.clip(g["sic_std_percent"], 0, 100),
        sod_polaris=polaris_from_ai4arctic_sod(g["sod_class"]),
        model_version=f"{run}-{cfg['variant']}-x{len(models)}", scene_ids=[scene.name], corridor=args.corridor,
        coverage=coverage > 0,
        extra_attrs={"variant": cfg["variant"], "ensemble_size": len(models),
                     "coverage_fraction": float((coverage > 0).mean()),
                     "note": "coverage=0 cells are nearest-filled with SIC_std=100; "
                             "use CMEMS/Bremen there."},
    )
    path = grid.write(args.out)
    print(f"wrote {path} ({lat_ax.size}x{lon_ax.size}, coverage {float((coverage > 0).mean()):.0%})")
    return path


def footprints(args) -> None:
    import xarray as xr

    for p in sorted(Path(args.root).glob("*/*_prep.nc")):
        with xr.open_dataset(p) as d:
            la, lo = d["sar_grid2d_latitude"].values, d["sar_grid2d_longitude"].values
        print(f"{p.parent.name:5s} {p.name}  lat {la.min():6.2f}..{la.max():6.2f}  lon {lo.min():8.2f}..{lo.max():8.2f}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    e = sub.add_parser("export")
    e.add_argument("--scene", required=True)
    e.add_argument("--reference", help="targets file; default: sibling *_prep_reference.nc if present")
    e.add_argument("--members", nargs="+", required=True)
    e.add_argument("--corridor", default="nwp")
    e.add_argument("--out", default="grids")
    e.add_argument("--res-lat", type=float, default=0.04)
    e.add_argument("--res-lon", type=float, default=0.1)
    e.add_argument("--bbox", type=float, nargs=4, metavar=("LAT0", "LAT1", "LON0", "LON1"))
    e.add_argument("--mask-land", action="store_true", help="drop pixels the ice chart marks 255")
    f = sub.add_parser("footprints")
    f.add_argument("--root", default="/data")
    args = ap.parse_args()
    export(args) if args.cmd == "export" else footprints(args)


if __name__ == "__main__":
    main()
