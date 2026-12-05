# Research

Everyone commits their research here so we can compare it side by side before choosing a project.

## Layout

```
docs/research/
├── README.md            # this file
├── COMPARISON.md        # cross-team ranking of candidates (A maintains it; everyone can add rows)
├── A.md  B.md  C.md     # one structured lane summary per person (fill the template)
├── fliebenseutter/      # free-form research: reports, notes, agent output, sample checks
├── fabianfrankwerner/
└── rhat27/
```

- **Your folder** (`docs/research/<github-user>/`) is yours: put full reports, notes, summaries of agent output and small plots there. Use one subfolder per research run, named `YYYY-MM-DD-<topic>/`, with a `summary.md` at the top.
- **Your lane file** (`A.md`, `B.md`, `C.md`) holds your best 2–6 candidates in the shared template, so the three files can be compared directly.
- **COMPARISON.md** holds one row per candidate across all lanes. Add your candidates there when your lane file is ready.

## Rules

- Commit only to your own folder and lane file. To comment on someone else's research, open a PR comment or add a row/note in `COMPARISON.md`.
- Mark claims **[verified]** (link/command/output), **[reported]** (from a source you didn't check) or **[speculation]**.
- No datasets, rasters, weights or credentials here. Small images (< 1 MB) and CSV samples (< 1 MB) are fine; link to large data instead.
- Commit from a branch and open a small PR (see `CONTRIBUTING.md`):

```bash
git switch main && git pull --ff-only
git switch -c research/<github-user>/<topic>
# add files under docs/research/<github-user>/ and your lane file
git add docs/research/<github-user>/ docs/research/<A|B|C>.md
git commit -m "Research: <topic>"
git push -u origin HEAD
gh pr create --fill --base main
```

Research PRs only touch your own files, so they can be merged quickly without conflicts.
