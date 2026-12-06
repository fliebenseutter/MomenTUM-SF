# pitch/: dromos pitch animation (WS C)

Remotion project and clip player for the pitch opener described in [`docs/ui/animation-brief.md`](../docs/ui/animation-brief.md). It is a self-contained Node project: it doesn't touch the Python/Chalk setup (`pyproject.toml`, `uv.lock`).

## What's here

| Path | What |
|---|---|
| `src/frames/` | Code-built frames: **04** ice map, **04b** Chalk fan-out, **05** routes + KPI card, **06** voyage cost, and the transitions between them |
| `src/lib/` | Theme tokens (brief §2), polar projection, cached map bitmap, route map, shared UI |
| `scripts/prepare-data.mjs` | Turns `../data/fixtures` (ice grid CSV + route GeoJSON) into `src/data/scene.json` (git-ignored) |
| `scripts/render.mjs` | Renders clips to `clips/*.mp4` and rest keyframes to `keyframes/rest_*.png` |
| `player/` | Arrow-key player: loops each frame until →, finishes the loop, plays the transition, starts the next loop. `manifest.json` lists the 8 frames |

Frames 01–03b are AI clips from Higgsfield (brief §4). Drop them into `clips/` with the names in `player/manifest.json`. Until a clip exists, the player shows a placeholder card, so you can rehearse the deck right away.

## Commands

Run these from `pitch/`:

```bash
npm install
npm run studio          # Remotion Studio: preview and tweak frames live
npm run render          # all code-built clips -> clips/
npm run still           # rest keyframes -> keyframes/ (frame 4's still is the end frame for the AI 3b->4 transition)
npm run player          # http://localhost:4173/player/
npm run typecheck
```

Rendering needs a Chromium. Set `REMOTION_BROWSER` to use an installed Chrome instead of Remotion's automatic download:

```powershell
$env:REMOTION_BROWSER = "C:\Program Files\Google\Chrome\Application\chrome.exe"; npm run render
```

Player keys: → / space / click = next (or the next caption step), ← = back (cut), 1–8 = jump, F = fullscreen, H = hide the status bar. Add `?frame=5` to the URL to start at a given frame.

## Data and honesty

- Every number on frames 05 and 06 comes from the route GeoJSON (`distance_nm`, `duration_h`, `fuel_t`, `co2_t`, `min_rio`, `blocked`). Null KPIs (blocked routes) render as "—".
- While the inputs are the **synthetic fixtures**, every data frame carries the tag "Synthetic fixture · illustrative, not a result" (`PLAN.md` §5).
- To switch to real WS B outputs, point the script at them:
  ```powershell
  $env:DROMOS_ROUTES = "path\to\routes.geojson"; $env:DROMOS_SIC = "path\to\sic.csv"; npm run render
  ```
  The tag disappears once `synthetic` is false.
- **Blocked zone is a placeholder:** cells with SIC ≥ 90 % are hatched as "blocked" until WS B provides a POLARIS RIO grid (`src/lib/mapImage.ts`, `BLOCKED_SIC`). The legend says so.
- **Cost assumptions are placeholders:** frame 06 uses bunker price and charter rate placeholders ($600/t, $20,000/day), shown in red as "PLACEHOLDER, source TBD". Set real values and a source in `src/Root.tsx` (`cost`).
- **Map orientation:** the map uses a polar stereographic projection centred on the corridor (−97.5°), not EPSG:3413's −45°, so the passage reads left to right. Coastlines are Natural Earth 1:50m (public domain, via `world-atlas`).
- The fixture routes cross land, because the fixtures have no land mask yet (`data/fixtures/README.md`).

## Not in Git

`clips/`, `keyframes/`, `out/`, `node_modules/` and `src/data/` are ignored (`pitch/.gitignore`). Share rendered media through the team's shared storage.
