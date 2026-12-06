"""PreToolUse guardrail for Bash/PowerShell commands (stdlib only, cross-platform).

Blocks the few actions that are hard to undo or that break team rules, so agents
can otherwise run with broad permissions. Exit code 2 blocks the tool call and
shows stderr to the agent; exit 0 lets it through.

This is a guardrail against mistakes, not a security boundary.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

PROTECTED_BRANCHES = {"main", "master"}
REPO_ROOT = Path(__file__).resolve().parents[2]

# Split compound commands on shell separators (bash and PowerShell).
SEPARATORS = re.compile(r"&&|\|\||;|\||\r?\n")

try:  # shared helpers: git lookup and staged-file rules
    sys.path.insert(0, str(REPO_ROOT / "scripts" / "ci"))
    from check_repo import GIT, check_paths  # type: ignore
except Exception:  # never block on a hook bug
    GIT, check_paths = "git", None


def current_branch(cwd: str) -> str | None:
    try:
        out = subprocess.run(
            [GIT, "symbolic-ref", "--quiet", "--short", "HEAD"],  # works before the first commit too
            cwd=cwd, capture_output=True, text=True, timeout=10,
        )
        return out.stdout.strip() or None
    except Exception:
        return None


def check_push(seg: str, cwd: str) -> str | None:
    tokens = seg.split()
    if any(t in ("--force", "-f") or (t.startswith("-") and not t.startswith("--") and "f" in t[1:])
           for t in tokens if t != "--force-with-lease" and not t.startswith("--force-with-lease=")):
        return "Force-push is blocked. Use --force-with-lease, and only on your own unshared branch."
    if any(t.startswith("+") for t in tokens[2:]):
        return "Force refspecs (+branch) are blocked."
    if "--delete" in tokens or "-d" in tokens:
        if any(t.split(":")[-1] in PROTECTED_BRANCHES for t in tokens):
            return "Deleting a protected branch is blocked."
    # Explicit refspecs targeting main, e.g. `git push origin main` or `HEAD:main`.
    args = [t for t in tokens[2:] if not t.startswith("-")]
    for ref in args[1:]:  # args[0] is the remote
        if ref.split(":")[-1].removeprefix("refs/heads/") in PROTECTED_BRANCHES:
            return "Pushing to main is blocked. Push your branch and open a PR."
    bare_or_head = len(args) <= 1 or all(r in ("HEAD", "@") for r in args[1:])
    if bare_or_head and current_branch(cwd) in PROTECTED_BRANCHES:
        return "You are on main. Create a branch (git switch -c feat/<user>/<task>) and push that."
    return None


def check_commit(cwd: str) -> str | None:
    if current_branch(cwd) in PROTECTED_BRANCHES:
        return "Committing on main is blocked. Create a branch first: git switch -c feat/<user>/<task>"
    # Inspect what is staged right now. Files added in the same command line are not seen.
    if check_paths is None:
        return None
    try:
        top = subprocess.run(
            [GIT, "rev-parse", "--show-toplevel"], cwd=cwd, capture_output=True, text=True, timeout=10,
        ).stdout.strip() or cwd
        staged = subprocess.run(
            [GIT, "diff", "--cached", "--name-only", "--diff-filter=AM", "-z"],
            cwd=top, capture_output=True, text=True, timeout=20,
        ).stdout.split("\0")
        problems = check_paths([p for p in staged if p], root=Path(top))
        if problems:
            return "Staged files break repo rules:\n- " + "\n- ".join(problems) + "\nUnstage them (git restore --staged <file>)."
    except Exception as exc:  # never block on a hook bug
        print(f"guard.py: staged-file check skipped ({exc})", file=sys.stderr)
    return None


QUOTED = re.compile(r"\"(?:\\.|[^\"\\])*\"|'[^']*'")


def normalize(seg: str) -> str:
    """Canonical form: drop `&`/`env` prefixes, `git.exe` -> `git`, and `git -C <dir>` / `-c k=v` options."""
    s = seg.strip()
    s = re.sub(r"^(&\s*|env\s+(\w+=\S+\s+)*)", "", s)
    s = re.sub(r"^(\S*[\\/])?git(\.exe)?(?=\s)", "git", s, flags=re.IGNORECASE)
    s = re.sub(r"^git((\s+-C\s+\S+)|(\s+-c\s+\S+))+", "git", s)
    return s


def check_segment(seg: str, cwd: str) -> str | None:
    s = normalize(seg)
    low = s.lower()
    if re.match(r"^git\s+push\b", low):
        if "--mirror" in low.split():
            return "git push --mirror can overwrite every remote branch, including main."
        return check_push(s, cwd)
    if re.match(r"^git\s+commit\b", low):
        return check_commit(cwd)
    if re.match(r"^git\s+reset\s+.*--hard\b", low) or (
        re.match(r"^git\s+clean\b", low) and re.search(r"\s-(\w*f\w*)\b|\s--force\b", low)
    ):
        return "git reset --hard / git clean -f discard work. Ask the user first."
    if re.match(r"^gh\s+pr\s+merge\b", low) and "--admin" in low:
        return "gh pr merge --admin bypasses the ruleset. Use --auto --squash."
    if re.match(r"^chalk\s+apply\b", low) and "--branch" not in low:
        return "Mainline `chalk apply` is reserved for the demo deployment owner. Use `chalk apply --branch <github-user>-<topic>`."
    return None


def main() -> int:
    payload = json.loads(sys.stdin.read().lstrip("﻿"))
    command = str((payload.get("tool_input") or {}).get("command") or "")
    cwd = payload.get("cwd") or "."
    # Quoted text (commit messages, PR bodies, here-strings) is data, not commands: blank it before splitting.
    command = re.sub(r"""&?\s*["'][^"']*[\\/]git(\.exe)?["'](?=\s)""", "git", command, flags=re.IGNORECASE)
    command = re.sub(r"@'.*?\n'@|@\".*?\n\"@", '""', command, flags=re.DOTALL)  # PowerShell here-strings
    command = QUOTED.sub('""', command)
    switched_branch = False
    for seg in SEPARATORS.split(command):
        norm = normalize(seg).lower()
        if re.match(r"^git\s+(switch\s+(-c|--create|-C)|checkout\s+-b)\s", norm):
            switched_branch = True  # later commits/pushes in this line happen on the new branch
            continue
        if switched_branch and re.match(r"^git\s+(commit|push)\b", norm) and "--force" not in norm:
            continue
        reason = check_segment(seg, cwd)
        if reason:
            deny(reason)
            return 0
    return 0


def deny(reason: str) -> None:
    """Block via JSON on exit 0. Exit code 2 is never used, so startup failures cannot block every command."""
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": f"Blocked by .claude/hooks/guard.py: {reason}",
    }}))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # fail open: never block because the hook itself broke
        print(f"guard.py error (allowing command): {exc}", file=sys.stderr)
        sys.exit(0)
