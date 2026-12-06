# pitch/: dromos pitch animation (WS C)

Remotion project and live deck for the 3-minute pitch. **Frame order, on-screen text rules and the spoken text: [`STORYBOARD.md`](STORYBOARD.md) and [`SPEAKER-SCRIPT.md`](SPEAKER-SCRIPT.md)** (signed off 2026-12-06; they override the older [`docs/ui/animation-brief.md`](../docs/ui/animation-brief.md) where the two differ). It is a self-contained Node project: it doesn't touch the Python/Chalk setup (`pyproject.toml`, `uv.lock`).

## What's here

| Path | What |
|---|---|
| `src/frames/intro/` | Illustrative intro, code-built in the brief's style (flat vector, grain, dromos palette, no numbers): **01** ship, **02** satellite, **03** radar cross-section, **03b** context layers, and the transitions 01→02→03→03b→04 |
| `src/frames/` | Code-built data frames on the hero scene: **04** week-old chart, passage closed (red ✕ where it closes the dromos route) → click → **04o** fresh chart, passage open, dromos route; **04b** the real Chalk pipeline (train on H100 → route fan-out in Sandboxes → route API on a ScalingGroup); **05** dromos route vs the detour via Panama; **06** the two savings figures, "computed on Chalk"; and the transitions between them. **05b** is no longer in the deck (storyboard); its source stays |
| `src/frames/own/` | **08** own polar-orbit satellites (no text), **10** closing frame. **07** and **09** are no longer in the deck (storyboard); their sources stay for reference. Numbers from `docs/research/fliebenseutter/2026-12-05-own-satellite/` (`orbit.py`, `economics.py`, `summary.md`) |
| `src/lib/` | Theme tokens (brief §2), polar projection, cached map bitmap, route map, shared UI |
| `scripts/prepare-data.mjs` | Reads the ice grid(s) (`.nc`, NetCDF4 via `h5wasm`) and the route or hero GeoJSON, computes POLARIS risk per cell and ship class, and writes `src/data/scene.json` (git-ignored) |
| `scripts/render.mjs` | Renders clips to `clips/*.mp4` and rest keyframes to `keyframes/rest_*.png` (video export; the deck doesn't need it) |
| `src/clips.ts` | One table of all 21 clips (id, component, duration, props), used by Remotion (`src/Root.tsx`) and by the live deck |
| `src/deck/`, `scripts/build-deck.mjs` | The live deck: the same React scenes played in the browser with `@remotion/player`, bundled by esbuild to `player/deck.js` (git-ignored). No videos |
| `player/` | Deck page. `manifest.json` lists the 11 frames; frames marked `once` (03b, 06) play a single time and hold their last frame |

Frames 01–03b are code-built too (`src/frames/intro/`), so the whole deck renders from this project. How they connect:
- **One camera move.** Each transition starts on the previous loop's frame 0 and ends on the next loop's frame 0. All eight hand-off frames (01→02 … 03b→04) match the loops they join pixel for pixel (checked on PNG stills).
- **Exact landing on frame 04.** 03b→04 lands on frame 04's real map, so the illustrative intro hands over to the data frames without a cut.
- **Seamless loops.** Every loop moves in whole cycles, so its last frame steps into frame 0 like any other frame.
- **One-shot frames.** 03b adds its context layers once (6.5 s) and holds the full stack; 03b→04 starts from that held picture. 06 grows its bars and counts up the saving once (4 s) and holds.

**Live deck.** The deck plays the scenes live, not as videos: one always-running timeline, each clip mounted in its own layer.
- **→ starts the transition at once.** You don't wait for the loop to end. The intro transitions (01→02→03→03b) pick up the loop at the frame where you pressed; the others cross-fade from the current loop frame over 10 frames. → during a transition jumps to the next loop.
- **No blink at the loop wrap**, because nothing reloads: the loop's frame counter wraps.
- **Preloading.** The next transition and loop are drawn at opacity 0.002 for a few frames while the current loop runs, so they are rastered and their first frame doesn't stall; then they sit at opacity 0, so the GPU doesn't composite them every frame.
- **Only transform and opacity animate.** Blur, masks, patterns, shadows and tile layout are static or cross-faded, and frozen pictures are memoized, so the browser doesn't re-render or re-raster a scene per frame. Keep to this when adding frames.
- **Smoothness is measured, not judged by eye.** `/player/?perf=1` runs every loop and transition and prints the frame times (target: no frame over 25 ms); `/player/?clip=loop-08` loops one clip on its own. On an Intel Iris Xe laptop GPU (headless Chrome, 2026-12-06):
  - every loop played on its own runs without slow frames (loop 03: 1 in 12 s);
  - in the full run, each loop has a few slow frames (up to about 4) in its first seconds, while the next clip loads;
  - transitions: 0–2 slow frames each, except 01→02, whose first play has 6–10, up to about 230 ms.
  - hero scene (`nwp_20240825`, same laptop, 3 full runs): loops 04–06 have 0–5 slow frames, max 50 ms, and transitions 04b→05→05b→06 have 0–1. The CP1 scene measured 1 slow frame on loop 05. The stale chart's bitmaps (frame 05b) are built before the deck starts, like the others. Without that, loop 05 stalled once for 533 ms.
  - storyboard deck (11 frames, pane visible, 2 full runs, 2026-12-06): loop 03, 03→03b, loop 03b and 03b→04 have 3–6 slow frames each (max 167 ms, on loop 03 while the 3D stack mounts); every other clip 0–2. Before, those four had 15–53 each. The cause: preloaded clips sat at opacity 0.002 for good, so the GPU composited every hidden 3D stack each frame. Now a hidden slot draws at 0.002 for its first 8 frames (`WARM` in `src/deck/main.tsx`), then at 0 with `will-change: opacity`.
  - same deck at 1600×900 on a 250 % display (4000×2250 device px, the heavier case): loop 03 1 slow frame, 03→03b 6, loop 03b 8, 03b→04 11 (max 100 ms), every other clip 0–2.
- **GPU memory: draw static pictures into canvases.** Chrome rasters SVG, filter and gradient layers at device pixels: on a 250 % display a full-sheet layer is ≈ 50 MB. The 03b stack had ~15 such layers and the deck mounts up to three copies, so Chrome ran out of GPU memory and left parts unpainted (frame 03 went dark while 03b preloaded; 03b's radar and thermal sheets came up empty). The 03b sheets, sea, shimmer and the grain are now `<Baked>` canvases (`src/lib/baked.tsx`) at a fixed size (≤ 1920×1080, smaller where blurred), whatever the display scale. Do the same for any new large static layer.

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

Deck keys: → / space / Enter / PageDown = next, ← / PageUp = back (cut), number keys = jump to a slide (two digits for 10–11: press 1 then 0 or 1 within 0.8 s; 08 and the close sit at positions 10–11), Home / End = first / last slide, F = fullscreen, H = hide the status bar. URL: `?frame=5` starts at a frame, `?clip=<id>` loops one clip, `?perf=1` runs the frame-time test.

## Data and honesty

**Which data (choose a scene).** `prepare-data` reads `DROMOS_FIXTURES` (default `../data/fixtures`). A scene is `<corridor>_<YYYYMMDD>`. The script does not guess: if a choice is ambiguous it stops and lists the options. It prints the files it used, the credits and each route's KPIs.
- **The pitch uses the hero scene `nwp_20240825`** (the default; decision log 2026-12-06 in `docs/PROJECT.md`, basis in `docs/hero/2024-08-25/README.md`): Northwest Passage, 25 Aug 2024, PC7. Its files are pinned by path in `prepare-data.mjs`:
  - `data/fixtures/hero_nwp_20240825_PC7.geojson` (= `docs/hero/2024-08-25/hero.geojson`): the dromos route (`plan: "dromos"`, 1,167 nm) and the conventional detour via Panama (`plan: "conventional"`, 11,567 nm), plus `saved`;
  - `docs/hero/2024-08-25/fixtures/ice_fresh_cmems_coarse.nc`: the chart dromos planned on (Copernicus Marine, 25 Aug 2024);
  - `docs/hero/2024-08-25/fixtures/ice_conventional_coarse.nc`: the chart the conventional ship planned on (18 Aug 2024, 7 days old, 25 km block-max), kept in `scene.json` as `stale`;
  - `docs/hero/2024-08-25/compare.json`: the scenario assumptions for frame 06 (fuel $600/t, charter $25,000/day). The script stops if its numbers differ from the hero GeoJSON.
- **CP1 story:** `nwp_20250820`, pinned to `routes_nwp_20250820_cmems.geojson` + `ice_nwp_20250820_cmems_coarse.nc` (Copernicus Marine, 20 Aug 2025). It was the default before the hero decision.
- List the scenes: `node scripts/prepare-data.mjs --list`.
- Pick one (PowerShell; the variable stays set for the session, so clear it with `Remove-Item Env:DROMOS_SCENE`):
  ```powershell
  $env:DROMOS_SCENE = "nwp_20250820"; npm run still     # the CP1 story
  ```
- If a scene has several route sets, set `DROMOS_ROUTES_SOURCE` (the token after the date, e.g. `model`, `osisaf`).
- **Ice grid:** by default, the grid whose token starts with the routes' `ice_source`. `DROMOS_ICE_SOURCE` picks one by token, e.g. `osisaf` or `cmems_coarse`.
- **Model grids** (a `coverage` variable, e.g. `ice_<scene>_model.nc`) go over a background grid, as `routing/dromos_routing/ice_model.fuse` does. The model value is used only where `coverage = 1` and the background cell is sea; elsewhere the background stays. The background is the scene's only non-model, non-synthetic grid. Set `DROMOS_ICE_BACKGROUND=<token>|<path.nc>|none` if there are several. With `none`, only the SAR footprint is drawn, and the map is fitted to the model grid's smaller box.
- `scene.json` keeps per-cell `grid.coverage` (1 = AI model value) and `grid.sic_std` (uncertainty, %), plus `ice.credits`. Frame 04 outlines the model footprint ("AI model area").
- `DROMOS_ROUTES` / `DROMOS_ICE` (file paths) still override the lookup.
- Verified 2026-12-06: `nwp_20180917` fuses 7,111 model cells (6.2 % of sea cells, 3.4 % of all cells, the same share `routing/README.md` reports) into the 276 × 751 OSI SAF grid. The resulting `scene.json` is about 3.7 MB (CP1: 1.0 MB).

**What's real and what's derived.**
- **Route numbers:** every dromos number on frames 05, 05b and 06 comes straight from the route GeoJSON (`distance_nm`, `duration_h`, `fuel_t`, `co2_t`, `min_rio`, `blocked`); the detour numbers are estimates (see below). Null KPIs render as "—".
- **Hero scene (what the pitch shows), following `docs/hero/2024-08-25/README.md`:**
  - **Real calculations:** the dromos route (1,167 nm, PolarRoute on Chalk, run r2) and "no safe passage" on the week-old, coarse chart.
  - **Scenario we built:** the conventional ship plans on that chart and goes round via Panama (11,567 nm, at the same vessel's open-water speed and fuel use; Alaska leg assumed ice-free; canal fees and waiting not included). It is not a recorded voyage.
  - **On screen (storyboard deck):** frame 04 shows the week-old chart with the attempted dromos way ending at a red ✕ where that chart's POLARIS risk first reaches "elevated" for PC7 (an illustration on the 2×2-coarsened grid); 04o the fresh chart and the dromos route; 05 the dromos route and the detour with a legend only; 06 "−10,399 nm, −90 % distance" and "1.38 M USD*" with the assumptions footnote. The savings are `saved` from the GeoJSON.
  - **On screen (older frames, not in the deck):** frame 05 shows today's chart with the dromos route and "up to 90 % shorter" (the GeoJSON's `saved.distance_pct`, 89.9). Frame 05b shows last week's chart with "No safe passage on this chart" and the detour. Frame 06 shows the cost bars and the saving as "SAVED PER VOYAGE, UP TO · SCENARIO ESTIMATE". Its line "≈33 days, ≈911 t fuel, ≈2,836 t CO₂" comes from `saved`. Footnotes on 05, 05b and 06 say it is a scenario, not a recorded voyage. Frame 06 also says that waiting for next week's chart would cost up to about 7 days (an estimate, marked as ours on screen), which is why the numbers are "up to".
  - **Detour line:** the hero's conventional track, cut where it leaves the Arctic (first point south of 58°N, last point south of 62°N). The full track runs via Panama off the map.
  - **Hatching on 05b** is the pitch's POLARIS formula on the 2×2-coarsened stale grid, an illustration. The "no safe passage" result comes from WS B's routing on the full grid (the hero README's reproduce steps), not from this hatching.
  - **Cost assumptions** are the hero's scenario values ($600/t, $25,000/day), labelled "scenario values, not quotes" on screen. The saving, $1,384,000, is `saved.fuel_cost_usd` + `saved.charter_cost_usd` rounded to $1,000.
- **Risk hatching** is computed per cell from the ice grid's `SIC` and `SOD` (after model fusion). It uses the same POLARIS model as WS B's `routing/dromos_routing/polaris.py`: Circ.1519 Table 1.3, one dominant ice type per cell. On OSI SAF backgrounds, SOD is WS B's heuristic (every ice cell = heavy multi-year), so the hatching is conservative there (labelled [speculation] in `data/fixtures/README.md`).
  - **Blocked** = RIO < −10 for polar classes, RIO < 0 for non-ice-class.
  - **Elevated** = −10 ≤ RIO < 0.
  - These cell counts are the same formula on the 2×2-coarsened sample grid. They are not cross-checked against WS B's routing mesh.
- **Ice-free detour instead of the naive route (non-hero scenes).** On CMEMS data the naive route is planned as if ice-free (`routing/README.md`), so it is not drawn. Frames 05, 05b and 06 compare dromos with an ice-free detour via the Panama Canal and the Bering Strait (`src/lib/detour.ts`). The detour is *illustrative*: hand-picked waypoints with great-circle legs (≈11,310 nm), and its time and fuel are *estimated* at the open-water per-nm rates of WS B's naive plan, with canal tolls left out. It is marked "*" with a footnote on screen. The dromos numbers come straight from the route GeoJSON.
- **`kpi_basis`** (contract in `data/fixtures/README.md`) is normalised by `prepare-data`: `polarroute_ice_resistance` → `ice`, `ice_free_estimate` → `ice_free`, `null` (blocked) → `null`. Unknown values stop the script. Only files without the property fall back to "naive route from cmems/bremen/osisaf/model = ice-free". The detour takes its per-nm rates from the naive route. When that route is blocked (no KPIs), the detour's time and cost show "—"/"not estimated".
- **All-blocked scenes** (e.g. `nwp_20180917`: no ice-aware route for either class): frames 05/05b say "<class>: only the long way round" with "No safe route through the ice today". Frame 06 says "No safe short way on this day" and "No compliant route" instead of a saving. Nothing renders as zero.
- **Credit and tags:** the data tag lists one credit per ice input. It uses the grid's own `credit` attribute if it has one, otherwise: Copernicus Marine "E.U. Copernicus Marine Service Information"; OSI SAF "Copyright EUMETSAT (OSI SAF sea-ice concentration)"; AI model "AI ice model (dromos U-Net) on AI4Arctic data: ESA Sentinel-1 SAR + AMSR2". The AI4Arctic/Sentinel-1 wording has not been checked against the dataset licence [speculation]. Synthetic data carries "Synthetic fixture · illustrative, not a result" (`PLAN.md` §5).
- **Cost assumptions on non-hero scenes are placeholders:** frame 06 uses bunker price and charter rate placeholders ($600/t, $20,000/day), shown in red as "PLACEHOLDER, source TBD". Set real values and a source in `src/clips.ts` (`COST`).
- **Map orientation:** the map uses a polar stereographic projection centred on the corridor (−97.5°), not EPSG:3413's −45°, so the passage reads left to right. Coastlines are Natural Earth 1:50m (public domain, via `world-atlas`).
- The synthetic fixture routes cross land (no land mask). The CP1 routes use the model's land mask.

## Not in Git

`clips/`, `keyframes/`, `out/`, `node_modules/` and `src/data/` are ignored (`pitch/.gitignore`). Share rendered media through the team's shared storage.
