"""Repo hygiene check, shared by CI and the Claude Code guard hook (stdlib only).

Fails on files that must never be committed: likely secrets, large files,
and raw satellite/AIS/model artifacts outside fixture folders.

Usage:
  python scripts/ci/check_repo.py                 # all tracked files
  python scripts/ci/check_repo.py --base origin/main   # files added/changed vs a base ref
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

MAX_BYTES = 5 * 1024 * 1024  # 5 MiB; fixtures should stay < 1 MB

FORBIDDEN_NAMES = re.compile(
    r"(^|/)(\.env(\..*)?|\.chalk\.yml|\.netrc|\.mcp\.json|credentials[^/]*\.json|service-account[^/]*\.json"
    r"|id_rsa|id_ed25519|[^/]*\.pem|[^/]*\.key)$",
    re.IGNORECASE,
)
ALLOWED_NAMES = re.compile(r"(^|/)\.env\.example$", re.IGNORECASE)
DATA_EXTENSIONS = {
    ".tif", ".tiff", ".jp2", ".nc", ".h5", ".hdf", ".hdf5", ".grib", ".grib2", ".zarr",
    ".pt", ".pth", ".ckpt", ".safetensors", ".onnx",
    ".zip", ".zst", ".7z", ".tar", ".gz",
    ".npy", ".npz", ".pkl", ".pickle", ".joblib", ".parquet", ".feather", ".arrow",
    ".bin", ".gpkg",
}
DATA_NAMES = re.compile(r"(^|/)(aisdk-[^/]*\.csv|AIS_[^/]*\.csv)$")  # raw AIS exports
SECRET_PATTERNS = [
    (re.compile(rb"-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----"), "private key"),
    (re.compile(rb"\bAKIA[0-9A-Z]{16}\b"), "AWS access key id"),
    (re.compile(rb"\bgh[pousr]_[A-Za-z0-9]{36,}\b"), "GitHub token"),
    (re.compile(rb"\bsk-ant-[A-Za-z0-9_\-]{20,}"), "Anthropic API key"),
    (re.compile(rb"\bsk-(proj-)?[A-Za-z0-9]{32,}"), "OpenAI-style API key"),
    (re.compile(rb"\bxox[baprs]-[A-Za-z0-9-]{10,}"), "Slack token"),
    (re.compile(rb"(?i)client_secret\s*[:=]\s*['\"][^'\"\s]{12,}['\"]"), "client_secret value"),
]


def check_paths(paths: list[str], root: Path = Path(".")) -> list[str]:
    problems: list[str] = []
    for rel in paths:
        rel = rel.replace("\\", "/")
        p = root / rel
        if not p.is_file():
            continue
        in_fixtures = "fixtures" in rel.split("/")[:-1]  # same rule as `!**/fixtures/**` in .gitignore
        if FORBIDDEN_NAMES.search(rel) and not ALLOWED_NAMES.search(rel):
            problems.append(f"{rel}: credentials/env file")
            continue
        size = p.stat().st_size
        if size > MAX_BYTES:
            problems.append(f"{rel}: {size / 1e6:.1f} MB > {MAX_BYTES / 1e6:.0f} MB limit (link to data instead)")
        if (p.suffix.lower() in DATA_EXTENSIONS or DATA_NAMES.search(rel)) and not in_fixtures:
            problems.append(f"{rel}: data/model artifact ({p.suffix}); keep it outside Git or under a fixtures/ folder")
        if size <= MAX_BYTES:
            data = p.read_bytes()
            for pattern, label in SECRET_PATTERNS:
                if pattern.search(data):
                    problems.append(f"{rel}: looks like it contains a {label}")
                    break
    return problems


def find_git() -> str:
    """git on PATH, else the usual Git for Windows install locations."""
    found = shutil.which("git")
    if found:
        return found
    for base in (os.environ.get("LOCALAPPDATA", ""), os.environ.get("ProgramFiles", ""), os.environ.get("ProgramFiles(x86)", "")):
        for sub in ("Programs/Git/cmd/git.exe", "Git/cmd/git.exe"):
            candidate = Path(base) / sub
            if base and candidate.is_file():
                return str(candidate)
    return "git"


GIT = find_git()


def git_lines(*args: str) -> list[str]:
    out = subprocess.run([GIT, *args], capture_output=True, text=True, encoding="utf-8", errors="replace", check=True)
    return [line for line in out.stdout.split("\0") if line]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", help="only check files added/modified relative to this ref")
    args = parser.parse_args()
    if args.base:
        paths = git_lines("diff", "--name-only", "--diff-filter=AM", "-z", f"{args.base}...HEAD")
    else:
        paths = git_lines("ls-files", "-z")
    problems = check_paths(paths)
    if problems:
        print("Repo hygiene check failed:")
        for problem in problems:
            print(f"  - {problem}")
        return 1
    print(f"Repo hygiene check passed ({len(paths)} files).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
