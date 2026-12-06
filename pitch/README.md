# pitch/: dromos pitch animation (WS C)

Remotion project and clip player for the pitch opener described in [`docs/ui/animation-brief.md`](../docs/ui/animation-brief.md). It is a self-contained Node project: it doesn't touch the Python/Chalk setup (`pyproject.toml`, `uv.lock`).

## What's here

| Path | What |
|---|---|
| `src/frames/intro/` | Illustrative intro, code-built in the brief's style (flat vector, grain, dromos palette, no numbers): **01** ship, **02** satellite, **03** radar cross-section, **03b** context layers, and the transitions 01→02→03→03b→04 |
| `src/frames/` | Code-built frames: **04** ice map, **04b** Chalk fan-out, **05** routes + KPI card (PC7), **05b** same day for a non-ice-class ship, **06** voyage cost, and the transitions between them |
| `src/lib/` | Theme tokens (brief §2), polar projection, cached map bitmap, route map, shared UI |
| `scripts/prepare-data.mjs` | Reads the ice grid (`.nc`, NetCDF4 via `h5wasm`) and route GeoJSON from the fixtures, computes POLARIS risk per cell and ship class, and writes `src/data/scene.json` (git-ignored) |
| `scripts/render.mjs` | Renders clips to `clips/*.mp4` and rest keyframes to `keyframes/rest_*.png` (video export; the deck doesn't need it) |
| `src/clips.ts` | One table of all 18 clips (id, component, duration, props), used by Remotion (`src/Root.tsx`) and by the live deck |
| `src/deck/`, `scripts/build-deck.mjs` | The live deck: the same React scenes played in the browser with `@remotion/player`, bundled by esbuild to `player/deck.js` (git-ignored). No videos |
| `player/` | Deck page. `manifest.json` lists the 9 frames; frames marked `once` (03b, 06) play a single time and hold their last frame |

Frames 01–03b are code-built too (`src/frames/intro/`), so the whole deck renders from this project. How they connect:
- **One camera move.** Each transition starts on the previous loop's frame 0 and ends on the next loop's frame 0. All eight hand-off frames (01→02 … 03b→04) match the loops they join pixel for pixel (checked on PNG stills).
- **Exact landing on frame 04.** 03b→04 lands on frame 04's real map, so the illustrative intro hands over to the data frames without a cut.
- **Seamless loops.** Every loop moves in whole cycles, so its last frame steps into frame 0 like any other frame.
- **One-shot frames.** 03b adds its context layers once (6.5 s) and holds the full stack; 03b→04 starts from that held picture. 06 grows its bars and counts up the saving once (4 s) and holds.

**Live deck.** The deck plays the scenes live, not as videos: one always-running timeline, each clip mounted in its own layer.
- **→ starts the transition at once.** You don't wait for the loop to end. The intro transitions (01→02→03→03b) pick up the loop at the frame where you pressed; the others cross-fade from the current loop frame over 10 frames. → during a transition jumps to the next loop.
- **No blink at the loop wrap**, because nothing reloads: the loop's frame counter wraps.
- **Preloading.** The next transition and loop are drawn once at opacity 0.002 while the current loop runs, so their first frame doesn't stall.
- **Only transform and opacity animate.** Everything else (blur, masks, patterns, shadows, tile layout) is static or cross-faded, so the browser doesn't re-raster per frame.
- **Smoothness is measured, not judged by eye.** Open `/player/?perf=1`: it runs every loop and transition and prints the frame times (target: no frame over 25 ms). On an Intel Iris Xe laptop GPU (headless Chrome, 2026-12-05): every transition 0 slow frames except 01→02 (3 frames, up to 117 ms, first draw) and 05b→06 (1 frame, 33 ms); each loop has at most 1–2 slow frames in its first seconds, while the next clip preloads.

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

Deck keys: → / space / Enter / PageDown = next, ← / PageUp = back (cut), 1–9 = jump, Home = first frame, F = fullscreen, H = hide the status bar. URL: `?frame=5` starts at a frame, `?clip=loop-04b` loops one clip, `?perf=1` runs the frame-time test.

## Data and honesty

**Which data.** `prepare-data` looks in `DROMOS_FIXTURES` (default `../data/fixtures`) and prefers **real** route files over synthetic ones. It pairs the routes with the ice grid of the same corridor and date (`ice_<corridor>_<YYYYMMDD>_*.nc`).
- The current renders use **WS B's CP1 sample** (PR #17, not merged yet): `routes_nwp_20250820_cmems.geojson` + `ice_nwp_20250820_cmems_coarse.nc`, i.e. Copernicus Marine ice for 20 Aug 2025.
- Until #17 is on `main`, point the script at a folder holding those two files:
  ```powershell
  $env:DROMOS_FIXTURES = "C:\path\to\cp1-files"; npm run render
  ```
- After the merge, plain `npm run render` picks them up. Override single files with `DROMOS_ROUTES` / `DROMOS_ICE`.

**What's real and what's derived.**
- **Route numbers:** every dromos number on frames 05, 05b and 06 comes straight from the route GeoJSON (`distance_nm`, `duration_h`, `fuel_t`, `co2_t`, `min_rio`, `blocked`); the detour numbers are estimates (see below). Null KPIs render as "—".
- **Risk hatching** is computed per cell from the ice grid's `SIC` and `SOD`. It uses the same POLARIS model as WS B's `routing/dromos_routing/polaris.py`: Circ.1519 Table 1.3, one dominant ice type per cell.
  - **Blocked** = RIO < −10 for polar classes, RIO < 0 for non-ice-class.
  - **Elevated** = −10 ≤ RIO < 0.
  - These cell counts are the same formula on the 2×2-coarsened sample grid. They are not cross-checked against WS B's routing mesh.
- **Ice-free route instead of the naive route.** On CMEMS data the naive route is planned as if ice-free (`routing/README.md`), so it is not drawn. Frames 05, 05b and 06 compare dromos with an ice-free route through the same map, south via Peel Sound, Franklin Strait, Queen Maud Gulf, Dease Strait, Coronation Gulf and Amundsen Gulf (`src/lib/detour.ts`, ≈1,537 nm, 300 nm longer than dromos). It is *illustrative*, marked "*" with a footnote on screen:
  - found by a shortest-path search on the CP1 ice grid over cells < 15 % ice with a one-cell margin, then straightened and re-checked every 0.5 nm (no sample in drawn ice);
  - the 2×2-coarsened grid masks the narrow straits on this passage as land, so the search was allowed to cross land at 30× cost; the route crosses about 13 nm of masked cells. This is probably why WS B's router doesn't take it (*speculation*);
  - its time and fuel are *estimated* at the open-water per-nm rates of WS B's naive plan. At those rates it comes out faster and cheaper than dromos (≈5 vs 11 days), because dromos's numbers include slow-downs in ice. See the open question below.
  The dromos numbers come straight from the route GeoJSON.
- **Credit and tags:** real data carries the credit "E.U. Copernicus Marine Service Information" and the model id. Synthetic data carries "Synthetic fixture · illustrative, not a result" (`PLAN.md` §5).
- **Cost assumptions are placeholders:** frame 06 uses bunker price and charter rate placeholders ($600/t, $20,000/day), shown in red as "PLACEHOLDER, source TBD". Set real values and a source in `src/Root.tsx` (`cost`).
- **Map orientation:** the map uses a polar stereographic projection centred on the corridor (−97.5°), not EPSG:3413's −45°, so the passage reads left to right. Coastlines are Natural Earth 1:50m (public domain, via `world-atlas`).
- The synthetic fixture routes cross land (no land mask). The CP1 routes use the model's land mask.

## Open question

Frame 06 compares voyage cost against the ice-free route. With the estimates above, the ice-free route is cheaper, so the frame currently shows a **negative** saving. Don't change the numbers to fix this; decide how to compare (for example distance only, or a different baseline from WS B).

## Not in Git

`clips/`, `keyframes/`, `out/`, `node_modules/` and `src/data/` are ignored (`pitch/.gitignore`). Share rendered media through the team's shared storage.
