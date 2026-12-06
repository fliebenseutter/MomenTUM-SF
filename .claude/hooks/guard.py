"""PreToolUse guardrail for Bash/PowerShell commands (stdlib only, cross-platform).

Blocks the few actions that are hard to undo or that break team rules, so agents
can otherwise run with broad permissions. A block is reported as JSON on stdout
(`permissionDecision: "deny"` with a reason). The process always exits 0, and the
settings.json hook command ends in `; exit 0`, so a broken hook, a missing uv or a
missing Python lets commands through instead of blocking every command.

This is a guardrail against mistakes, not a security boundary.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

PROTECTED_BRANCHES = {"main", "master"}
BOM = "\ufeff"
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
            cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=10,
        )
        return out.stdout.strip() or None
    except Exception:
        return None


def branch_now(cwd: str, override: str | None) -> str | None:
    """Branch the command will be on: an earlier `git switch` in the same command line wins."""
    return override if override is not None else current_branch(cwd)


def check_push(seg: str, cwd: str, override: str | None = None) -> str | None:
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
    if bare_or_head and branch_now(cwd, override) in PROTECTED_BRANCHES:
        return "You are on main. Create a branch (git switch -c feat/<user>/<task>) and push that."
    return None


def check_commit(cwd: str, override: str | None = None) -> str | None:
    if branch_now(cwd, override) in PROTECTED_BRANCHES:
        return "Committing on main is blocked. Create a branch first: git switch -c feat/<user>/<task>"
    # Inspect what is staged right now. Files added in the same command line are not seen.
    if check_paths is None:
        return None
    try:
        top = subprocess.run(
            [GIT, "rev-parse", "--show-toplevel"], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=10,
        ).stdout.strip() or cwd
        staged = subprocess.run(
            [GIT, "diff", "--cached", "--name-only", "--diff-filter=AM", "-z"],
            cwd=top, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=20,
        ).stdout.split("\0")
        problems = check_paths([p for p in staged if p], root=Path(top))
        if problems:
            return "Staged files break repo rules:\n- " + "\n- ".join(problems) + "\nUnstage them (git restore --staged <file>)."
    except Exception as exc:  # never block on a hook bug
        print(f"guard.py: staged-file check skipped ({exc})", file=sys.stderr)
    return None


QUOTED = re.compile(r"\"(?:\\.|[^\"\\])*\"|'[^']*'")


def normalize(seg: str) -> str:
    """Canonical form: drop `(`, `&`, `env`/`VAR=x` prefixes, `git.exe` -> `git`, and git global options."""
    s = seg.strip().lstrip("(").rstrip(")").strip()
    s = re.sub(r"^(&\s*|env\s+)?(\w+=\S*\s+)*", "", s)
    s = re.sub(r"^(\S*[\\/])?git(\.exe)?(?=\s)", "git", s, flags=re.IGNORECASE)
    s = re.sub(
        r"^git((\s+-[Cc]\s+\S+)|(\s+--(no-pager|paginate|bare|literal-pathspecs|no-replace-objects|no-optional-locks))"
        r"|(\s+--(git-dir|work-tree|namespace|exec-path)=\S+))+",
        "git", s,
    )
    return s


GIT_GLOBAL_LONG = {
    "no-pager", "paginate", "bare", "literal-pathspecs", "no-replace-objects",
    "git-dir", "work-tree", "namespace", "exec-path", "no-optional-locks",
}


def target_dir(seg: str, cwd: str) -> str | None:
    """Repo dir the git command acts on: `git -C <dir>` wins over the session cwd.

    Returns None when the dir cannot be resolved (e.g. a shell variable like $wt),
    so callers skip current-branch checks instead of checking the wrong repo.
    """
    s = re.sub(r"^(&\s*|env\s+)?(\w+=\S*\s+)*", "", seg.strip().lstrip("(").strip())
    m = re.match(r"^(?:\S*[\\/])?git(?:\.exe)?\s+(.*)$", s, flags=re.IGNORECASE | re.DOTALL)
    if not m:
        return cwd
    # Walk git's global options in order. `-C` (case-sensitive!) changes dir and may repeat;
    # `-c key=value` is config and must not be confused with it.
    tokens, i, dirs = m.group(1).split(), 0, []
    while i < len(tokens):
        t = tokens[i]
        if t in ("-C", "-c") and i + 1 < len(tokens):
            if t == "-C":
                dirs.append(tokens[i + 1].strip("\"'"))
            i += 2
        elif t.startswith("--") and t[2:].split("=")[0] in GIT_GLOBAL_LONG:
            i += 1
        else:
            break
    if not dirs:
        return cwd
    p = Path(cwd)
    for d in dirs:
        if not d or "$" in d or "%" in d:
            return None
        if sys.platform == "win32":
            d = re.sub(r"^/([a-zA-Z])(?=/|$)", r"\1:", d)  # Git Bash /c/Users -> C:/Users
        p = Path(d) if Path(d).is_absolute() else p / d
    return str(p) if p.is_dir() else None


def repo_key(path: str) -> str:
    """Identify a checkout by its worktree root, so `-C src` and the repo root match."""
    try:
        top = subprocess.run(
            [GIT, "rev-parse", "--show-toplevel"], cwd=path, capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=10,
        ).stdout.strip()
    except Exception:
        top = ""
    return str(Path(top or path).resolve()).lower()


def check_segment(seg: str, cwd: str, switched: dict[str, str] | None = None) -> str | None:
    s = normalize(seg)
    low = s.lower()
    repo = target_dir(seg, cwd)
    if repo is None:  # unknown target repo: still check refspecs/flags, skip current-branch checks
        repo, override = cwd, "<unknown>"
    else:  # an earlier `git switch` in this command line applies only to the repo it ran in
        override = (switched or {}).get(repo_key(repo))
    cwd = repo
    if re.match(r"^git\s+push\b", low):
        if "--mirror" in low.split():
            return "git push --mirror can overwrite every remote branch, including main."
        return check_push(s, cwd, override)
    if re.match(r"^git\s+commit\b", low):
        if override == "<unknown>":  # can't tell which repo's branch or staged files to check
            return None
        return check_commit(cwd, override)
    if re.match(r"^git\s+reset\s+.*--hard\b", low) or (
        re.match(r"^git\s+clean\b", low) and re.search(r"\s-(\w*f\w*)\b|\s--force\b", low)
    ):
        return "git reset --hard / git clean -f discard work. Ask the user first."
    if re.match(r"^gh\s+pr\s+merge\b", low) and "--admin" in low:
        return "gh pr merge --admin bypasses the ruleset. Use --auto --squash."
    if re.match(r"^chalk\s+apply\b", low) and "--branch" not in low:
        return "Mainline `chalk apply` is reserved for the demo deployment owner. Use `chalk apply --branch <github-user>-<topic>`."
    return None


SWITCH = re.compile(r"^git\s+(?:switch|checkout)\s+(?:(?:-c|-C|--create|-b|-B)\s+)?([\w./-]+)\s*$")


def main() -> int:
    payload = json.loads(sys.stdin.read().lstrip(BOM))
    command = str((payload.get("tool_input") or {}).get("command") or "")
    cwd = payload.get("cwd") or "."
    # Text that is data, not commands: quoted strings, here-strings, heredoc bodies.
    command = re.sub(r"""&?\s*["'][^"']*[\\/]git(\.exe)?["'](?=\s)""", "git", command, flags=re.IGNORECASE)
    command = re.sub(r"@'.*?\n'@|@\".*?\n\"@", '""', command, flags=re.DOTALL)  # PowerShell here-strings
    command = re.sub(r"<<-?\s*['\"]?(\w+)['\"]?[^\n]*\n.*?\n\s*\1\b", "", command, flags=re.DOTALL)  # heredocs
    command = re.sub(r"([\"'])([\w./\\:@+~^-]+)\1", r"\2", command)  # unquote single words/paths: "main" -> main
    command = QUOTED.sub('""', command)
    switched: dict[str, str] = {}  # repo dir -> branch selected by an earlier `git switch` in this command line
    for seg in SEPARATORS.split(command):
        m = SWITCH.match(normalize(seg))
        if m:
            target = target_dir(seg, cwd)
            if target is not None:
                switched[repo_key(target)] = m.group(1)
            continue
        reason = check_segment(seg, cwd, switched)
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
