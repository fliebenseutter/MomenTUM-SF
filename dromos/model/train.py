"""Train one ensemble member of the WS A ice model on a time budget.

Runs inside a Chalk GPU sandbox (see scripts/ws_a/launch_training.py) with the
``ai4arctic`` volume at /data and ``ice-weights`` at /weights. Writes to
``/weights/<run>/<variant>/seed<k>/``: ``model.pt``, ``config.json``, ``metrics.json``, ``train.log``.

    python -m dromos.model.train --variant sar_amsr2 --seed 0 --minutes 45 --run v1
"""

from __future__ import annotations

import argparse
import json
import math
import random
import subprocess
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

from .data import Scene, list_test, list_train, load_scene
from .unet import UNet
from .variants import MASK_VALUE, N_SOD_CLASSES, channels


def log(msg: str, fh) -> None:
    line = f"{time.strftime('%H:%M:%S')} {msg}"
    print(line, flush=True)
    fh.write(line + "\n")
    fh.flush()


def sample_batch(scenes: list[Scene], weights: np.ndarray, batch: int, patch: int, rng: random.Random):
    xs, sics, sods = [], [], []
    attempts = 0
    while len(xs) < batch:
        attempts += 1
        if attempts > 1000 * batch:
            raise RuntimeError(f"could not sample {batch} labelled {patch}px patches; check data or --patch")
        s = scenes[rng.choices(range(len(scenes)), weights=weights)[0]]
        _, h, w = s.x.shape
        if h < patch or w < patch:
            continue
        i, j = rng.randrange(h - patch + 1), rng.randrange(w - patch + 1)
        sic = s.y["SIC"][i : i + patch, j : j + patch]
        if (sic != MASK_VALUE).mean() < 0.1:  # skip mostly-unlabelled patches
            continue
        xs.append(s.x[:, i : i + patch, j : j + patch])
        sics.append(sic)
        sods.append(s.y["SOD"][i : i + patch, j : j + patch])
        if rng.random() < 0.5:  # horizontal flip
            xs[-1], sics[-1], sods[-1] = xs[-1][..., ::-1], sics[-1][..., ::-1], sods[-1][..., ::-1]
    to = lambda a: torch.from_numpy(np.ascontiguousarray(np.stack(a)))  # noqa: E731
    return to(xs), to(sics), to(sods)


def losses(model, x, sic, sod):
    pred_sic, pred_sod = model(x)
    sic = sic.long()
    m = sic != MASK_VALUE
    l_sic = F.mse_loss(pred_sic[m], sic[m].float()) if m.any() else pred_sic.sum() * 0
    l_sod = F.cross_entropy(pred_sod.float(), sod.long(), ignore_index=MASK_VALUE)
    return l_sic, l_sod


@torch.no_grad()
def predict_scene(model, x: np.ndarray, device) -> tuple[np.ndarray, np.ndarray]:
    """Whole-scene inference; returns (SIC class value 0..10 float, SOD class int)."""
    c, h, w = x.shape
    mult = model.multiple
    H, W = math.ceil(h / mult) * mult, math.ceil(w / mult) * mult
    t = torch.zeros((1, c, H, W), device=device)
    t[0, :, :h, :w] = torch.from_numpy(x).to(device)
    with torch.autocast(device.type, dtype=torch.bfloat16, enabled=device.type == "cuda"):
        sic, sod = model(t)
    return sic[0, :h, :w].float().cpu().numpy(), sod[0, :, :h, :w].argmax(0).cpu().numpy()


def r2(y: np.ndarray, p: np.ndarray) -> float:
    ss_res = float(((y - p) ** 2).sum())
    ss_tot = float(((y - y.mean()) ** 2).sum())
    return 1.0 - ss_res / ss_tot if ss_tot > 0 else float("nan")


def weighted_f1(y: np.ndarray, p: np.ndarray, n: int) -> float:
    f1s, support = [], []
    for k in range(n):
        tp = float(((p == k) & (y == k)).sum())
        fp = float(((p == k) & (y != k)).sum())
        fn = float(((p != k) & (y == k)).sum())
        denom = 2 * tp + fp + fn
        f1s.append(2 * tp / denom if denom else 0.0)
        support.append(float((y == k).sum()))
    s = sum(support)
    return sum(f * w for f, w in zip(f1s, support)) / s if s else float("nan")


def evaluate(model, scenes: list[Scene], device) -> dict:
    model.eval()
    ys, ps, yd, pd = [], [], [], []
    for s in scenes:
        sic, sod = predict_scene(model, s.x, device)
        m = s.y["SIC"] != MASK_VALUE
        ys.append(s.y["SIC"][m].astype(np.float32))
        ps.append(np.round(sic[m]))  # AutoICE scores SIC as classes
        md = s.y["SOD"] != MASK_VALUE
        yd.append(s.y["SOD"][md])
        pd.append(sod[md])
    model.train()
    ys, ps, yd, pd = map(np.concatenate, (ys, ps, yd, pd))
    out = {"sic_r2": r2(ys, ps), "sod_f1_weighted": weighted_f1(yd, pd, N_SOD_CLASSES), "n_scenes": len(scenes)}
    # AutoICE weights SIC and SOD equally (FLOE omitted); nan-safe so a constant-SIC set still scores.
    parts = [v for v in (out["sic_r2"], out["sod_f1_weighted"]) if not math.isnan(v)]
    out["score"] = sum(parts) / len(parts) if parts else -1.0
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", type=Path, default=Path("/data"))
    ap.add_argument("--out", type=Path, default=Path("/weights"))
    ap.add_argument("--run", default="v1")
    ap.add_argument("--variant", default="sar_amsr2")
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--minutes", type=float, default=45.0, help="training time budget")
    ap.add_argument("--ds", type=int, default=5, help="downsample factor from 80 m")
    ap.add_argument("--patch", type=int, default=256)
    ap.add_argument("--batch", type=int, default=32)
    ap.add_argument("--lr", type=float, default=1e-3)
    ap.add_argument("--eval-every", type=int, default=500)
    ap.add_argument("--max-train-scenes", type=int, default=0, help="0 = all")
    args = ap.parse_args()

    out = args.out / args.run / args.variant / f"seed{args.seed}"
    out.mkdir(parents=True, exist_ok=True)
    fh = (out / "train.log").open("a")
    rng = random.Random(args.seed)
    torch.manual_seed(args.seed)
    np.random.seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    log(f"device={device} {torch.cuda.get_device_name(0) if device.type == 'cuda' else ''} args={vars(args)}", fh)

    paths = list_train(args.data)
    if args.max_train_scenes:
        paths = paths[: args.max_train_scenes]
    t0 = time.time()
    train = [load_scene(p, args.variant, args.ds) for p in paths]
    test = [load_scene(p, args.variant, args.ds, reference=r) for p, r in list_test(args.data)]
    log(f"loaded {len(train)} train / {len(test)} test scenes in {time.time() - t0:.0f}s", fh)
    if not train:
        raise SystemExit("no training scenes under " + str(args.data / "train"))
    weights = np.array([max(s.valid_fraction, 1e-3) for s in train])

    model = UNet(len(channels(args.variant)), n_sod=N_SOD_CLASSES).to(device)
    model = model.to(memory_format=torch.channels_last)
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
    budget = args.minutes * 60
    start, step, best = time.time(), 0, -float("inf")
    history = []
    while time.time() - start < budget:
        frac = (time.time() - start) / budget
        for g in opt.param_groups:  # cosine decay over the time budget
            g["lr"] = args.lr * 0.5 * (1 + math.cos(math.pi * min(frac, 1.0)))
        x, sic, sod = sample_batch(train, weights, args.batch, args.patch, rng)
        x = x.to(device, non_blocking=True).to(memory_format=torch.channels_last)
        sic, sod = sic.to(device), sod.to(device)
        with torch.autocast(device.type, dtype=torch.bfloat16, enabled=device.type == "cuda"):
            l_sic, l_sod = losses(model, x, sic, sod)
            loss = l_sic + l_sod
        opt.zero_grad(set_to_none=True)
        loss.backward()
        opt.step()
        step += 1
        if step % 50 == 0:
            log(f"step {step} loss {loss.item():.4f} sic_mse {l_sic.item():.4f} sod_ce {l_sod.item():.4f}", fh)
        if test and step % args.eval_every == 0:
            m = evaluate(model, test, device) | {"step": step, "minutes": (time.time() - start) / 60}
            history.append(m)
            log(f"eval {json.dumps(m)}", fh)
            best = max(best, m["score"])
            # Save the latest weights (no selection on the test set), so a crash keeps progress.
            torch.save(model.state_dict(), out / "model.pt")
            commit_volume(args.out, fh)

    final = evaluate(model, test, device) | {"step": step} if test else {"step": step}
    history.append(final)
    torch.save(model.state_dict(), out / "model.pt")  # model.pt == the weights "final" describes
    config = {
        "variant": args.variant, "channels": list(channels(args.variant)), "seed": args.seed,
        "ds": args.ds, "pixel_spacing_m": 80 * args.ds, "widths": [32, 64, 128, 256],
        "n_sod": N_SOD_CLASSES, "train_scenes": [s.name for s in train], "test_scenes": [s.name for s in test],
        "model_version": f"{args.run}-{args.variant}-seed{args.seed}",
    }
    (out / "config.json").write_text(json.dumps(config, indent=1))
    metrics = {
        "final": final, "best_score": best, "history": history,
        # model.pt is the final weights (fixed time budget, no checkpoint selection), so "final"
        # is an unbiased test score for it. best_score is the max over evals: optimistic, info only.
        "note": "model.pt = final weights; report 'final'. best_score is the max over evals (optimistic)",
    }
    (out / "metrics.json").write_text(json.dumps(metrics, indent=1))
    log(f"done: {json.dumps(final)}", fh)
    commit_volume(args.out, fh)


def commit_volume(mount: Path, fh) -> None:
    """Publish staged writes on a Chalk Volume mount (no-op outside Chalk)."""
    commit = mount / ".chalk-volume" / "commit"
    if commit.exists():
        r = subprocess.run([str(commit)], cwd=commit.parent, capture_output=True, text=True)
        log(f"volume commit rc={r.returncode} {r.stdout.strip()} {r.stderr.strip()}", fh)


if __name__ == "__main__":
    main()
