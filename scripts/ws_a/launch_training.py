"""Launch WS A training runs on Chalk GPU sandboxes: one sandbox per (variant, seed).

Each sandbox's entrypoint is the training command, so the sandbox exits, and stops billing,
when training ends. ``lifetime`` is a backstop. Volumes: ``ai4arctic`` -> /data (read),
``ice-weights`` -> /weights (outputs under /weights/<run>/<variant>/seed<k>/).

    uv run python scripts/ws_a/launch_training.py launch --run v1 --variants sar_amsr2 --seeds 0 1 2 --minutes 45
    # GPU quota of 1: all members as parallel processes on one H100
    uv run python scripts/ws_a/launch_training.py launch --run v1 --variants sar_amsr2 --seeds 0 1 2 \
        --member sar:0 --member sar_amsr2_thermal:0 --one-sandbox --cpu 16 --memory 48Gi
    uv run python scripts/ws_a/launch_training.py status --run v1
"""

from __future__ import annotations

import argparse
import shlex
import sys
import tarfile
import tempfile
import uuid
from pathlib import Path

from chalkcompute import Image, Sandbox

ROOT = Path(__file__).resolve().parents[2]
TORCH_IMAGE = "pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime"
GPU = "nvidia-h100-80gb:1"  # the only GPU type that scheduled in the 2026-12-06 probe


def package_archive() -> Path:
    """Tar the dromos package with POSIX member names.

    chalkcompute 2.15.2's add_local_dir on Windows uploads nested files under backslash names
    ("model\\train.py"), so subpackages vanish in the Linux container, and per-file mounts of a
    nested tree fail container creation. One archive, extracted at start, avoids both.
    """
    folder = Path(tempfile.mkdtemp(prefix="dromos_pkg_"))
    out = folder / "dromos_pkg.tar.gz"
    with tarfile.open(out, "w:gz") as tar:
        for src in sorted((ROOT / "dromos").rglob("*.py")):
            tar.add(src, arcname=src.relative_to(ROOT).as_posix())
    return out


def image() -> Image:
    # Mount the archive's folder with add_local_dir: single-file add_local_file mounts failed
    # container creation (exit 128) in our tests, and a flat folder avoids the backslash bug.
    return (
        Image.base(TORCH_IMAGE)
        .pip_install(["xarray", "netCDF4"])
        .add_local_dir(str(package_archive().parent), "/pkg")
    )


UNPACK = "mkdir -p /app && tar -xzf /pkg/dromos_pkg.tar.gz -C /app && cd /app"


def sandbox_name(run: str, label: str) -> str:
    return f"ws-a-train-{run}-{label.replace('_', '-')}-{uuid.uuid4().hex[:4]}"


def train_cmd(args, variant: str, seed: int) -> str:
    return (
        f"python -u -m dromos.model.train --run {shlex.quote(args.run)} --variant {variant} "
        f"--seed {seed} --minutes {args.minutes} --batch {args.batch} --ds {args.ds}"
    )


def parse_members(args) -> list[tuple[str, int]]:
    members = [(v, s) for v in args.variants for s in args.seeds]
    for m in args.member or []:
        v, _, s = m.partition(":")
        members.append((v, int(s or 0)))
    return list(dict.fromkeys(members))


def start(args, img, name: str, cmd: str) -> bool:
    lifetime_s = int(args.minutes * 60 + 45 * 60)  # + data loading, eval, image pull
    try:
        sb = Sandbox(
            image=img,
            name=name,
            gpu=GPU,
            cpu=args.cpu,
            memory=args.memory,
            volumes=[("ai4arctic", "/data"), ("ice-weights", "/weights")],
            entrypoint=["sh", "-c", f"{UNPACK} && {cmd}"],
            lifetime=f"{lifetime_s}s",
            tags={"owner": "fabianfrankwerner", "purpose": "ws-a-training", "run": args.run},
        ).run()
        print(f"started {name} id={sb.id}", flush=True)
        return True
    except Exception as exc:  # e.g. GPU quota or capacity: keep launching the others
        print(f"FAILED {name}: {exc}", file=sys.stderr, flush=True)
        return False


def launch(args) -> int:
    img = image()
    members = parse_members(args)
    if args.one_sandbox:
        # GPU quota in momentum-sf is 1: train all members as parallel processes on one GPU.
        # Group after UNPACK so every process runs in /app. Per-member stdout goes to the weights
        # volume (host /tmp is in-memory and counts against the memory quota) so crashes are visible.
        logs = f"/weights/{shlex.quote(args.run)}/stdout"
        # Wait on each PID so a failed member fails the sandbox (a bare `wait` always returns 0).
        procs = " ".join(f"{train_cmd(args, v, s)} > {logs}/{v}-s{s}.out 2>&1 & pids=\"$pids $!\";"
                         for v, s in members)
        cmd = (f"mkdir -p {logs} && {{ pids=''; {procs} rc=0; "
               f"for p in $pids; do wait $p || rc=1; done; exit $rc; }}")
        ok = start(args, img, sandbox_name(args.run, f"x{len(members)}"), cmd)
        return 0 if ok else 1
    results = [start(args, img, sandbox_name(args.run, f"{v}-s{s}"), train_cmd(args, v, s)) for v, s in members]
    return 0 if all(results) else 1


def status(args) -> int:
    for sb in Sandbox.list_all():
        info = sb.refresh()
        name = getattr(info, "name", "") or ""
        if name.startswith(f"ws-a-train-{args.run}-"):
            print(name, sb.id, getattr(info, "status", info))
    print("logs: chalk volume cp chalk://ice-weights/<run>/<variant>/seed<k>/train.log -")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    lp = sub.add_parser("launch")
    lp.add_argument("--run", default="v1")
    lp.add_argument("--variants", nargs="+", default=["sar_amsr2"])
    lp.add_argument("--seeds", nargs="+", type=int, default=[0])
    lp.add_argument("--member", action="append", help="extra variant:seed, repeatable")
    lp.add_argument("--one-sandbox", action="store_true", help="all members as parallel processes on one GPU")
    lp.add_argument("--minutes", type=float, default=45.0)
    lp.add_argument("--batch", type=int, default=32)
    lp.add_argument("--ds", type=int, default=5)
    lp.add_argument("--cpu", default="4")
    lp.add_argument("--memory", default="16Gi")  # env quota: 64 GiB total
    sp = sub.add_parser("status")
    sp.add_argument("--run", default="v1")
    args = ap.parse_args()
    return launch(args) if args.cmd == "launch" else status(args)


if __name__ == "__main__":
    sys.exit(main())
