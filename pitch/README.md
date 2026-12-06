# pitch/: dromos pitch animation (WS C)

Remotion project and clip player for the pitch opener described in [`docs/ui/animation-brief.md`](../docs/ui/animation-brief.md). It is a self-contained Node project: it doesn't touch the Python/Chalk setup (`pyproject.toml`, `uv.lock`).

## What's here

| Path | What |
|---|---|
| `src/frames/intro/` | Illustrative intro, code-built in the brief's style (flat vector, grain, dromos palette, no numbers): **01** ship, **02** satellite, **03** radar cross-section, **03b** context layers, and the transitions 01→02→03→03b→04 |
| `src/frames/` | Code-built frames: **04** ice map, **04b** Chalk fan-out, **05** routes + KPI card (PC7), **05b** same day for a non-ice-class ship, **06** voyage cost, and the transitions between them |
| `src/frames/own/` | Frames **07** why our own satellites, **08** orbit (polar SSO vs GEO), **09** business case and outlook. Pitch roadmap, after the demo. Numbers from `docs/research/fliebenseutter/2026-12-05-own-satellite/` (`orbit.py`, `economics.py`, `summary.md`) |
| `src/lib/` | Theme tokens (brief §2), polar projection, cached map bitmap, route map, shared UI |
| `scripts/prepare-data.mjs` | Reads the ice grid (`.nc`, NetCDF4 via `h5wasm`) and route GeoJSON from the fixtures, computes POLARIS risk per cell and ship class, and writes `src/data/scene.json` (git-ignored) |
| `scripts/render.mjs` | Renders clips to `clips/*.mp4` and rest keyframes to `keyframes/rest_*.png` (video export; the deck doesn't need it) |
| `src/clips.ts` | One table of all 24 clips (id, component, duration, props), used by Remotion (`src/Root.tsx`) and by the live deck |
| `src/deck/`, `scripts/build-deck.mjs` | The live deck: the same React scenes played in the browser with `@remotion/player`, bundled by esbuild to `player/deck.js` (git-ignored). No videos |
| `player/` | Deck page. `manifest.json` lists the 12 frames; frames marked `once` (03b, 06, 07, 09) play a single time and hold their last frame |

Frames 01–03b are code-built too (`src/frames/intro/`), so the whole deck renders from this project. How they connect:
- **One camera move.** Each transition starts on the previous loop's frame 0 and ends on the next loop's frame 0. All eight hand-off frames (01→02 … 03b→04) match the loops they join pixel for pixel (checked on PNG stills).
- **Exact landing on frame 04.** 03b→04 lands on frame 04's real map, so the illustrative intro hands over to the data frames without a cut.
- **Seamless loops.** Every loop moves in whole cycles, so its last frame steps into frame 0 like any other frame.
- **One-shot frames.** 03b adds its context layers once (6.5 s) and holds the full stack; 03b→04 starts from that held picture. 06 grows its bars and counts up the saving once (4 s) and holds.

**Live deck.** The deck plays the scenes live, not as videos: one always-running timeline, each clip mounted in its own layer.
- **→ starts the transition at once.** You don't wait for the loop to end. The intro transitions (01→02→03→03b) pick up the loop at the frame where you pressed; the others cross-fade from the current loop frame over 10 frames. → during a transition jumps to the next loop.
- **No blink at the loop wrap**, because nothing reloads: the loop's frame counter wraps.
- **Preloading.** The next transition and loop are drawn once at opacity 0.002 while the current loop runs, so their first frame doesn't stall.
- **Only transform and opacity animate.** Blur, masks, patterns, shadows and tile layout are static or cross-faded, and frozen pictures are memoized, so the browser doesn't re-render or re-raster a scene per frame. Keep to this when adding frames.
- **Smoothness is measured, not judged by eye.** `/player/?perf=1` runs every loop and transition and prints the frame times (target: no frame over 25 ms); `/player/?clip=loop-08` loops one clip on its own. On an Intel Iris Xe laptop GPU (headless Chrome, 2026-12-06):
  - every loop played on its own runs without slow frames (loop 03: 1 in 12 s);
  - in the full run, each loop has a few slow frames (up to about 4) in its first seconds, while the next clip loads;
  - transitions: 0–2 slow frames each, except 01→02, whose first play has 6–10, up to about 230 ms.

Higgsfield AI clips (brief §4) are no longer wired in: the deck plays the code-built scenes only.

## Commands

Run these from `pitch/`:

```bash
npm install
npm run studio          # Remotion Studio: preview and tweak frames live
npm run render          # all code-built clips -> clips/
npm run still           # rest keyframes -> keyframes/ (frame 4's still is the end frame for the AI 3b->4 transition)
npm run player          # builds the deck, serves http://localhost:4173/player/
npm run deck            # rebuild player/deck.js only
npm run typecheck
```

Rendering needs a Chromium. Set `REMOTION_BROWSER` to use an installed Chrome instead of Remotion's automatic download:

```powershell
$env:REMOTION_BROWSER = "C:\Program Files\Google\Chrome\Application\chrome.exe"; npm run render
```

Deck keys: → / space / Enter / PageDown = next, ← / PageUp = back (cut), 1–9 = jump (frames 07–09 sit at positions 10–12: reach them with → or `?frame=10`), Home = first frame, F = fullscreen, H = hide the status bar. URL: `?frame=5` starts at a frame, `?clip=<id>` loops one clip, `?perf=1` runs the frame-time test.

## Data and honesty

**Which data (choose a scene).** `prepare-data` reads `DROMOS_FIXTURES` (default `../data/fixtures`). A scene is `<corridor>_<YYYYMMDD>`. The script does not guess: if a choice is ambiguous it stops and lists the options. It prints the files it used, the credits and each route's KPIs.
- **Default = the CP1 story:** `nwp_20250820`, pinned to `routes_nwp_20250820_cmems.geojson` + `ice_nwp_20250820_cmems_coarse.nc` (Copernicus Marine, 20 Aug 2025). Adding fixtures does not change it.
- List the scenes: `node scripts/prepare-data.mjs --list`.
- Pick one (PowerShell; the variable stays set for the session, so clear it with `Remove-Item Env:DROMOS_SCENE`):
  ```powershell
  $env:DROMOS_SCENE = "nwp_20180917"; npm run still     # AI model grid over OSI SAF, passage closed
  ```
- If a scene has several route sets, set `DROMOS_ROUTES_SOURCE` (the token after the date, e.g. `model`, `osisaf`).
- **Ice grid:** by default, the grid whose token starts with the routes' `ice_source`. `DROMOS_ICE_SOURCE` picks one by token, e.g. `osisaf` or `cmems_coarse`.
- **Model grids** (a `coverage` variable, e.g. `ice_<scene>_model.nc`) go over a background grid, as `routing/dromos_routing/ice_model.fuse` does. The model value is used only where `coverage = 1` and the background cell is sea; elsewhere the background stays. The background is the scene's only non-model, non-synthetic grid. Set `DROMOS_ICE_BACKGROUND=<token>|<path.nc>|none` if there are several. With `none`, only the SAR footprint is drawn, and the map is fitted to the model grid's smaller box.
- `scene.json` keeps per-cell `grid.coverage` (1 = AI model value) and `grid.sic_std` (uncertainty, %), plus `ice.credits`. Frame 04 outlines the model footprint ("AI model area").
- `DROMOS_ROUTES` / `DROMOS_ICE` (file paths) still override the lookup.
- Verified 2026-12-06: `nwp_20180917` fuses 7,111 model cells (6.2 % of sea cells, 3.4 % of all cells, the same share `routing/README.md` reports) into the 276 × 751 OSI SAF grid. The resulting `scene.json` is about 3.7 MB (CP1: 1.0 MB).

**What's real and what's derived.**
- **Route numbers:** every dromos number on frames 05, 05b and 06 comes straight from the route GeoJSON (`distance_nm`, `duration_h`, `fuel_t`, `co2_t`, `min_rio`, `blocked`); the detour numbers are estimates (see below). Null KPIs render as "—".
- **Risk hatching** is computed per cell from the ice grid's `SIC` and `SOD` (after model fusion). It uses the same POLARIS model as WS B's `routing/dromos_routing/polaris.py`: Circ.1519 Table 1.3, one dominant ice type per cell. On OSI SAF backgrounds, SOD is WS B's heuristic (every ice cell = heavy multi-year), so the hatching is conservative there (labelled [speculation] in `data/fixtures/README.md`).
  - **Blocked** = RIO < −10 for polar classes, RIO < 0 for non-ice-class.
  - **Elevated** = −10 ≤ RIO < 0.
  - These cell counts are the same formula on the 2×2-coarsened sample grid. They are not cross-checked against WS B's routing mesh.
- **Ice-free detour instead of the naive route.** On CMEMS data the naive route is planned as if ice-free (`routing/README.md`), so it is not drawn. Frames 05, 05b and 06 compare dromos with an ice-free detour via the Panama Canal and the Bering Strait (`src/lib/detour.ts`). The detour is *illustrative*: hand-picked waypoints with great-circle legs (≈11,310 nm), and its time and fuel are *estimated* at the open-water per-nm rates of WS B's naive plan, with canal tolls left out. It is marked "*" with a footnote on screen. The dromos numbers come straight from the route GeoJSON.
- **`kpi_basis`** (contract in `data/fixtures/README.md`) is normalised by `prepare-data`: `polarroute_ice_resistance` → `ice`, `ice_free_estimate` → `ice_free`, `null` (blocked) → `null`. Unknown values stop the script. Only files without the property fall back to "naive route from cmems/bremen/osisaf/model = ice-free". The detour takes its per-nm rates from the naive route. When that route is blocked (no KPIs), the detour's time and cost show "—"/"not estimated".
- **All-blocked scenes** (e.g. `nwp_20180917`: no ice-aware route for either class): frames 05/05b say "<class>: only the long way round" with "No safe route through the ice today". Frame 06 says "No safe short way on this day" and "No compliant route" instead of a saving. Nothing renders as zero.
- **Credit and tags:** the data tag lists one credit per ice input. It uses the grid's own `credit` attribute if it has one, otherwise: Copernicus Marine "E.U. Copernicus Marine Service Information"; OSI SAF "Copyright EUMETSAT (OSI SAF sea-ice concentration)"; AI model "AI ice model (dromos U-Net) on AI4Arctic data: ESA Sentinel-1 SAR + AMSR2". The AI4Arctic/Sentinel-1 wording has not been checked against the dataset licence [speculation]. Synthetic data carries "Synthetic fixture · illustrative, not a result" (`PLAN.md` §5).
- **Cost assumptions are placeholders:** frame 06 uses bunker price and charter rate placeholders ($600/t, $20,000/day), shown in red as "PLACEHOLDER, source TBD". Set real values and a source in `src/Root.tsx` (`cost`).
- **Map orientation:** the map uses a polar stereographic projection centred on the corridor (−97.5°), not EPSG:3413's −45°, so the passage reads left to right. Coastlines are Natural Earth 1:50m (public domain, via `world-atlas`).
- The synthetic fixture routes cross land (no land mask). The CP1 routes use the model's land mask.

## Not in Git

`clips/`, `keyframes/`, `out/`, `node_modules/` and `src/data/` are ignored (`pitch/.gitignore`). Share rendered media through the team's shared storage.
