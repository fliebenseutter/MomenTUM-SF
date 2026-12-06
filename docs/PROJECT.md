# Project: MomenTUM SF, Chalk challenge

## Context

- **Event:** MomenTUM SF, December 5–6, 2026. We are entering the **Chalk challenge**.
- **Objective:** an unconventional satellite-data project with a demo that works, surprises people and holds up to scrutiny.
- **Judging criteria:** impact; how data/context improves the result; what the working demo proves; Chalk's role.
- **Chalk must do real computational work.** It should not just wrap the project.
- **Data:** the datasets must be high quality, large enough and actually accessible. Ferdinand has satellite-data experience and TUM academic access.
- **Team:** Ferdinand Lieben-Seutter (`fliebenseutter`), Fabian Frank Werner (`fabianfrankwerner`), `rhat27`. Everyone uses Claude Code or similar coding agents.
- **Resources (claimed, not yet verified):** hackathon Claude/ChatGPT credits; a shared Chalk team space with GPU resources and advertised unlimited credits; possibly Cognition and Modal credits.

## Working sequence

1. Research promising ideas, scientific evidence, usable datasets and demo feasibility (`docs/research/A|B|C.md`).
2. Compare findings and select one idea as a team.
3. Define three independent implementation workstreams.
4. Build one real end-to-end example early, then expand.
5. Reserve the final 2–3 hours for integration and rehearsal.

## Confirmed constraints

| Constraint | Status |
|---|---|
| Repo `fliebenseutter/MomenTUM-SF`, private, default branch `main` | Verified 2026-12-05 |
| All three teammates have repo access (fliebenseutter admin; fabianfrankwerner, rhat27 write) | Verified 2026-12-05 via GitHub API |
| Chalk project initialized with `chalk init` (uv, Python 3.12 runtime, Claude Code skills) | In repo, commit `a22ebfb` |
| Hacking cutoff and submission **December 6, 13:00 Pacific** | Confirmed 2026-12-06 by fliebenseutter |

## Open questions

- [ ] Confirm the hacking cutoff and submission format on site.
- [ ] Chalk team space: which project/environment do we use (`chalk.yaml` says `project: Default`)? Can every member log in?
- [ ] Chalk roles: per the docs, branch deploys need the Data Scientist/Developer role or higher; mainline `chalk apply` needs Admin/Owner/Team Manager. What role does each of us have?
- [ ] Does the environment already have a mainline deployment? Branch deploys need one first.
- [ ] Actual GPU types, quotas, runtime limits and storage in the Chalk team space (owner: C).
- [ ] Are the Cognition and Modal credits available, and how much?
- [ ] Where do we keep shared large data (bucket, Chalk storage, TUM)? It cannot go in Git.

## Chalk deployments

| Purpose | Name | Owner |
|---|---|---|
| Personal dev (Ferdinand, WS B) | `chalk apply --branch fliebenseutter-<topic>` | fliebenseutter |
| Personal dev (Fabian, WS A) | `chalk apply --branch fabianfrankwerner-<topic>` | fabianfrankwerner |
| Personal dev (rhat27, WS C) | `chalk apply --branch rhat27-<topic>` | rhat27 |
| Demo deployment (mainline `chalk apply`) | dromos demo (name TBD at first deploy) | **Owner: fliebenseutter. Backup: fabianfrankwerner** |

Do not change existing deployments. Only the demo owner deploys mainline, and announces it first.

## Decision log

Newest first. Record decisions here with date, decision, who and why.

| Date | Decision | By | Notes |
|---|---|---|---|
| 2026-12-06 | **Hero scene for the pitch and the model: NWP 2024-08-25, PC7, dromos vs conventional** (week-old 25 km chart → no passage → Panama detour; dromos 1,167 nm vs 11,567 nm, 90 % shorter). WS A model output should also be shown on this scene | fliebenseutter | Basis and real-vs-assumed summary: `docs/hero/2024-08-25/README.md`. Replaces other demo-scene candidates (e.g. 2019-10-11 Victoria Strait in #32/#33) as the hero |
| 2026-12-06 | "New pass" live re-plan button: deferred to the morning (re-scope then) | fliebenseutter | The Chalk clip slide covers the Chalk story until then |
| 2026-12-06 | Real-vessel comparison (real cargo track vs dromos): postponed to the morning | fliebenseutter | Options and sources: `docs/hero/real-vessel-options.md` (best: Nordic Orion Sep 2013, open satellite AIS; add-on: Taagborg Aug 2024, ICOADS) |
| 2026-12-06 | Submission cutoff confirmed: **13:00 PT** | fliebenseutter | Feature freeze 10:00 PT per PLAN.md §4 |
| 2026-12-05 | **Pitch roadmap: own satellites.** Polar LEO SAR smallsats (dawn-dusk SSO, 600 km, 97.8°), **not geostationary** (GEO sees 75°N at 6° elevation and nothing above 81°N). Payload line: every sensor we take from public data today. Market: all ice-affected shipping plus data sales. Staged: 1 pathfinder, then 6 satellites in 3 planes | fliebenseutter (grill-me session; pending team review in this PR) | Pitch story only, not demo scope. Basis: [`docs/research/fliebenseutter/2026-12-05-own-satellite/summary.md`](research/fliebenseutter/2026-12-05-own-satellite/summary.md); frames 07–09 in `pitch/` (WS C lane, rhat27 to review) |
| 2026-12-05 | WS C pitch animation: **Remotion** (React → MP4) in `pitch/` with its own `package.json`, for the data frames, overlays and the arrow-key clip player; illustrated clips from **Higgsfield** (Kling 3.0 / Veo 3.1, start + end frame) | rhat27 (grill-me session) | Brief: `docs/ui/animation-brief.md`. Self-contained Node project; no change to `pyproject.toml` / `uv.lock`. Does not decide the app UI stack |
| 2026-12-05 | **Project selected: dromos** (working title), satellite sea-ice detection → POLARIS-aware PolarRoute routing for Arctic shipowners, on Chalk. Scope, owners, formats and timeline in [`PLAN.md`](../PLAN.md) | fliebenseutter (grill-me session; pending team review in this PR) | Basis: `docs/research/fliebenseutter/2026-12-05-arctic-ice-routing/summary.md`. Supersedes the provisional research split |
| 2026-12-05 | Workstreams: A data+model = fabianfrankwerner; B routing+API = fliebenseutter; C UI+story = rhat27. Demo deployment owner fliebenseutter, backup fabianfrankwerner | fliebenseutter | Owners can be changed by the team |
| 2026-12-05 | Repo setup: shared docs, research templates, branch workflow | fliebenseutter | No project selected |
| 2026-12-05 | Chalk project initialized with uv + Claude Code skills | fabianfrankwerner | Tooling only (commit `a22ebfb`) |
| 2026-12-05 | **Project selection pending.** Provisional research split: A water/climate/land/infrastructure + synthesis; B maritime/AIS/SAR/optical fusion/logistics/industrial; C physics-based inference + Chalk capability checks | team | Change when the team selects an idea |
