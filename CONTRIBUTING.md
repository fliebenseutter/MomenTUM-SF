# Contributing

This is a three-person hackathon repo. The aim is small, frequent PRs and a `main` branch that always works.

## Ground rules

- Everyone works in their own clone. Never commit directly to `main`.
- Use short-lived task branches:
  - `research/<github-user>/<topic>`, e.g. `research/rhat27/chalk-gpu-check`
  - `feat/<github-user>/<task>`, e.g. `feat/fabianfrankwerner/ais-ingest`
- Each task has **one owner** and a **completion check**, e.g. "notebook downloads one Sentinel-1 scene and prints its shape". Claim a task in the team chat or as a GitHub issue before you start.
- Coordinate before you change shared files: `pyproject.toml`, `uv.lock`, `chalk.yaml`, shared schemas and feature definitions. If two people need a new dependency, one person adds both.
- Never force-push a shared branch, rewrite `main`, or overwrite a teammate's changes. Force-pushing your own unshared branch is fine (`--force-with-lease`).
- **Git only syncs committed work.** It does not share uncommitted files, `.env` files, credentials or downloaded datasets. Share data locations (bucket path, download script, dataset URL) in the PR or in `docs/`, not the data itself.

## One-time setup

```bash
git clone https://github.com/fliebenseutter/MomenTUM-SF.git
cd MomenTUM-SF
git config user.name  "Your Name"          # repo-local only; skip if your global identity is fine
git config user.email "you@example.com"
```

Install the [uv](https://docs.astral.sh/uv/) Python environment and the Chalk CLI:

```bash
uv sync
# macOS/Linux
curl -s -L https://api.chalk.ai/install.sh | sh
export PATH="$HOME/.chalk/bin:$PATH"
```

```powershell
# Windows PowerShell
powershell -ExecutionPolicy ByPass -c "irm https://api.chalk.ai/install.ps1 | iex"
$env:Path = "$HOME\.chalk\bin;$env:Path"   # current terminal only; new terminals find it automatically
```

Then log in to Chalk (this opens a browser):

```bash
chalk login
chalk whoami        # shows project and environment
```

Credentials are saved to `~/.chalk.yml`, outside the repo. Do **not** run `chalk init`, because the repo is already initialized. To use the Chalk MCP server in Claude Code, run `chalk mcp configure-claude`. It uses user scope by default. Do not use `--claude-scope project`, which writes credentials to `.mcp.json` in the repo. Source: [docs.chalk.ai/docs/mcp-server](https://docs.chalk.ai/docs/mcp-server).

## Daily loop

```bash
# 1. Start a task from an up-to-date main
git switch main
git pull --ff-only
git switch -c research/<github-user>/<topic>

# 2. Work, then commit small steps
git status
git add <files>                 # add specific files; avoid `git add .` near data folders
git commit -m "Short imperative summary"

# 3. Bring in teammates' merged work (do this often)
git fetch origin
git merge origin/main           # or: git rebase origin/main, only if the branch is not shared yet

# 4. Push and open a PR
git push -u origin HEAD
gh pr create --fill --base main # or use the link git prints after the push
```

The PR template asks for purpose, changes, checks and handover notes. Merge small PRs quickly and do not let them pile up.

**Review and merge.** By default, a PR is reviewed by a fresh `pr-reviewer` agent and then auto-merged with `gh pr merge <n> --auto --squash --delete-branch`. In Claude Code, `/land-pr` does all of this; see "PR review and auto-merge" in `AGENTS.md`. A human teammate still reviews PRs that touch shared files, someone else's files or the decision log, and PRs whose CI is failing.

**Guardrails.** CI (`.github/workflows/ci.yml`, added in a follow-up PR) runs `scripts/ci/check_repo.py` on every PR. It catches secrets, files over 5 MB and data artifacts, so run it locally first with `uv run python scripts/ci/check_repo.py --base origin/main`. In Claude Code, the `.claude/hooks/guard.py` hook also blocks:
- commits and pushes to `main`;
- force-pushes;
- `--admin` merges;
- mainline `chalk apply`.

### After your PR is merged

```bash
git switch main
git pull --ff-only
git branch -d research/<github-user>/<topic>
git push origin --delete research/<github-user>/<topic>   # if GitHub did not delete it
```

## Several agents on one machine

In Claude Code, `claude -w <task>` creates a worktree under `.claude/worktrees/<task>/` (git-ignored) on its own branch. Otherwise:

Each concurrent agent gets its own worktree and branch, so agents do not overwrite each other's working files:

```bash
git worktree add ../MomenTUM-SF-<task> -b feat/<github-user>/<task> origin/main
# ...the agent works in ../MomenTUM-SF-<task> ...
git worktree remove ../MomenTUM-SF-<task>     # after the branch is merged
```

Each worktree needs its own `uv sync` (`.venv` is per-directory).

## Chalk deployments

- **Personal development:** deploy only to your own branch. Name it `<github-user>-<topic>`:
  ```bash
  chalk apply --branch fliebenseutter-<topic>
  chalk branch list
  chalk branch delete fliebenseutter-<topic>   # clean up your own branches only
  ```
  Each `chalk apply --branch <name>` replaces the code on that branch only. Branch deploys cannot write to online/offline stores, add data sources, change secrets or run stream resolvers. Those need a mainline deploy. Source: [docs.chalk.ai/docs/branches](https://docs.chalk.ai/docs/branches).
- **Shared/demo deployment:** only the demo deployment owner (see `docs/PROJECT.md`) runs `chalk apply` without `--branch`, and announces it first. Do not change or delete deployments you did not create.
- GPU types, quotas and storage limits for our team space have **not** been verified. Record what you find in `docs/research/C.md`.

## Windows / VS Code notes

- Use Git Bash or PowerShell. The Git commands above are the same in both. The Chalk install and `PATH` commands differ as shown above.
- In PowerShell, set environment variables with `$env:NAME = "value"` instead of `export NAME=value`. Activate the venv with `.venv\Scripts\Activate.ps1`, or skip activation and use `uv run <cmd>`.
- If PowerShell blocks scripts: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- Line endings: keep Git's default (`core.autocrlf=true` on Windows) and do not commit whole-file line-ending changes. If a diff shows every line changed, stop and check before you commit.
- VS Code: the repo recommends the Chalk extension (`.vscode/extensions.json`) and turns off Pylance/Pyright on purpose (`.vscode/settings.json`). Keep those settings. The Source Control panel works for staging and committing. Create branches and PRs with the commands above or through the GitHub Pull Requests extension.
- Keep data folders outside OneDrive-synced paths. Long paths: `git config --global core.longpaths true` if a checkout fails (this changes your own global setting, so it is optional).
