---
name: land-pr
description: Land the current branch's work. Commits, pushes, opens or updates the PR, has a fresh pr-reviewer subagent review it, fixes findings, records the review and enables auto-merge, as AGENTS.md requires. Use when a task is done and ready to merge.
argument-hint: "[PR number, optional]"
---

Land the current work following the "PR review and auto-merge" section of `AGENTS.md`. PR number (optional): $ARGUMENTS

1. **Preflight**
   - Confirm you are not on `main`.
   - Run `git fetch origin` and `git merge origin/main`. Resolve conflicts and keep teammates' changes.
   - Run checks: `uv run python scripts/ci/check_repo.py --base origin/main`, `uv run pytest -q` if `tests/` exists, and `chalk lint --local` if there is Chalk code.
   - Fix any failures before continuing.
2. **Commit and push**
   - Stage specific files, not `git add .` near data folders.
   - Commit with a short imperative message and run `git push -u origin HEAD`.
3. **PR**
   - If there is no open PR for the branch, run `gh pr create --base main --fill`. Then edit the body to match `.github/pull_request_template.md`: purpose, changes, checks you ran with their results, and handover notes. Pass long bodies with `--body-file`.
4. **Review**
   - Start a fresh `pr-reviewer` subagent with only: "Review PR #<n>". Do not pass it your reasoning.
   - If it reports blocking findings, fix them, push, and start a **new** `pr-reviewer`. Repeat until `BLOCKING: no`.
5. **Record**
   - Post the final reviewer summary with `gh pr comment <n> --body-file <file>`.
6. **Merge**
   - If the reviewer or `AGENTS.md` says a human review is required (shared files, someone else's files, the decision log, failing CI), stop. Tell the user which teammate needs to look and why.
   - Otherwise run `gh pr merge <n> --auto --squash --delete-branch`. Then check `gh pr view <n> --json state,mergedAt,mergeStateStatus` and `gh pr checks <n>`, and report the result.
   - If the PR stays open with `mergeStateStatus: CLEAN` and no checks are pending, there is no required check yet to trigger auto-merge. Merge with `gh pr merge <n> --squash --delete-branch`.
7. **After merge**
   - Run `git switch main`, then `git pull --ff-only`. Use separate commands: Windows PowerShell 5.1 has no `&&`.
   - `gh pr merge --delete-branch` normally deletes the local branch too. If it is still there, leave it. `git branch -D` is denied for agents, so ask the user to delete it if needed.
