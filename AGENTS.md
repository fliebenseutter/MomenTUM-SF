# Team rules for coding agents (MomenTUM SF hackathon)

These rules apply to every coding agent in this repo: Claude Code, Codex, Cursor, Copilot and Devin. Claude Code loads this file through the `@AGENTS.md` import in `CLAUDE.md`, and the Chalk guide that follows it there has lower precedence. Context and decisions: `docs/PROJECT.md`. Git workflow: `CONTRIBUTING.md`.

**Goal: ship small, correct increments fast.** Agents work autonomously within the guardrails below. The Claude Code hook `.claude/hooks/guard.py` enforces the hard limits, and so will CI (`.github/workflows/ci.yml`, pending a token with `workflow` scope) once it is added. The rest is up to you.

## Fast loop

```bash
git switch main && git pull --ff-only
git switch -c feat/<github-user>/<task>     # or research/<github-user>/<topic>
uv sync                                     # deps from uv.lock
uv run pytest -q                            # tests (if tests/ exists)
uv run python scripts/ci/check_repo.py      # same repo hygiene check as CI
chalk lint --local                          # once Chalk code exists
chalk apply --branch <github-user>-<topic>  # your own Chalk branch only
```

In Windows PowerShell 5.1, `&&` does not exist: run the commands one by one or join them with `;`.

Then land the PR with the `land-pr` skill (`/land-pr` in Claude Code), or follow **PR review and auto-merge** below by hand. Merge every 30–90 minutes. Do not let branches drift.

Parallel agents on one machine each get their own worktree: `claude -w <task>` (creates `.claude/worktrees/<task>/`), or `git worktree add ../MomenTUM-SF-<task> -b feat/<github-user>/<task> origin/main`.

## Rules

- **Phase:** research and idea selection (see the decision log in `docs/PROJECT.md`). Do not pick a project, model, framework or architecture, and do not add app code or dependencies, unless the decision log records that choice.
- **Ownership:** work only on the task you were given. Each task has one owner and a completion check. Do not edit another person's research file (`docs/research/A|B|C.md`) or another person's branch unless they ask you to.
- **Branches:** never commit or push to `main`. Use `research/<github-user>/<topic>`, `feat/<github-user>/<task>` or `chore/<github-user>/<task>`. Keep PRs small. Never force-push shared branches, rewrite history, or discard someone else's changes. `--force-with-lease` on your own unshared branch is fine.
- **Shared files:** coordinate before changing `pyproject.toml`, `uv.lock`, `chalk.yaml`, shared schemas or feature definitions. Say what changed in the PR.
- **Verification:** run the relevant checks before you report a task as done. Report what you ran and the result, including failures. If you could not verify something, say so.
- **Evidence vs. speculation:** mark each claim as *verified* (with a link, command output or file), *reported* (from a source you did not check), or *speculation*. Do not state dataset access, licences, GPU capacity or Chalk APIs as facts unless you checked them. For Chalk APIs, check the official docs (linked in `CLAUDE.md`) and do not guess.
- **Secrets and data:** never commit credentials, tokens, `.env` files, `~/.chalk.yml` contents, `.mcp.json` files that hold secrets, downloaded satellite data, AIS archives, model weights or checkpoints. `.gitignore` covers the common cases. Small fixtures (< 1 MB) go in `data/fixtures/` or `tests/fixtures/`.
- **Chalk deployments:** deploy only to your own branch: `chalk apply --branch <github-user>-<topic>`. Only the demo deployment owner (listed in `docs/PROJECT.md`) runs `chalk apply` without `--branch`. Never delete or change other people's Chalk branches or deployments.

## PR review and auto-merge (default)

Every PR you open gets an independent code review and then auto-merge. You do not wait for a human, except in the cases listed at the end of this section. `main` requires a PR and squash merges but no approvals, so the review subagent is the gate until CI becomes a required check. Never skip it.

1. **Review with a new subagent every time.** In Claude Code, use the `pr-reviewer` agent. Start it fresh; it must not have seen your reasoning. Give it only the PR number. It reads `gh pr diff <n>` and `gh pr view <n>` itself, and you do not pass it your conclusions. It checks:
   - **Code:** correctness bugs, and these rules.
   - **Research:** claim labels, working links, numbers that match their sources, and file ownership.
   - **All PRs:** secrets, data or large files.
2. **Fix and review again.** Fix every blocking finding, push, and start a *new* reviewer. Repeat until it reports no blocking findings. Do not reuse the previous reviewer or mark your own findings as resolved.
3. **Record the review.** Post the reviewer's final summary on the PR with `gh pr comment <n>`. GitHub does not let you approve your own PR, so this comment is the review record.
4. **Enable auto-merge:** `gh pr merge <n> --auto --squash --delete-branch`. Never use `--admin` or bypass the ruleset. Until a required status check exists, GitHub can leave an auto-merge request pending with `mergeStateStatus: CLEAN`. In that case, after a clean review, merge with `gh pr merge <n> --squash --delete-branch`.

**Wait for a human teammate instead of auto-merging** when the PR:
- changes shared files (`pyproject.toml`, `uv.lock`, `chalk.yaml`, shared schemas or feature definitions, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `.claude/settings.json`, `.claude/hooks/`, `.github/`);
- edits another person's lane file, research folder or branch;
- records a project decision in `docs/PROJECT.md`; or
- has CI failing or open reviewer findings.
