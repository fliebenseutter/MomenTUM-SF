# Animation brief: dromos pitch opener

Owner: rhat27 (WS C: UI and story). Agreed in a grill-me session on 2026-12-05. Context: [`PLAN.md`](../../PLAN.md) §5 (pitch answers to the judging criteria) and §6 (demo script).

Claim labels: *verified* (checked, with a link), *reported* (from a source we did not check ourselves), *speculation*. Tool facts come from a web research pass on 2026-12-05. Check prices and features on the vendor pages before you buy.

## 1. Decisions

| Topic | Decision |
|---|---|
| Role | A 60–90 s opener that tells the story before the **live demo**, which proves it. The cost frame comes back after the demo with the real numbers |
| Honesty | Frames 1–3b are illustrative and show **no numbers**. Frames 4–6 use real WS B outputs (`data/fixtures` route GeoJSON fields `distance_nm`, `duration_h`, `fuel_t`, `co2_t`). Until those exist, the frame shows an "illustrative" tag |
| Text | All text, labels and numbers are rendered by **code** (Remotion overlay), never inside AI clips |
| Frames | 8: 1 ship · 2 satellite · 3 radar cross-section · 3b context layers · 4 ice map · 4b Chalk fan-out · 5 routes · 6 cost |
| Connection | One continuous camera move: each transition starts on frame N's rest keyframe and ends on frame N+1's rest keyframe |
| Playback | Each frame has an **idle loop** (4–8 s, first frame = last frame) and a **transition clip**. A web player waits for the arrow key, finishes the current loop, then plays the transition. **As built:** the deck plays the scenes live in the browser (no videos), and → starts the transition at once |
| Style | Flat vector illustration with a soft grain texture. Reference: Instagram account `belltakesocial`. **Unverified:** nobody on the team has confirmed its exact style; watch a few Reels and adjust §3 |
| Palette | The dromos palette, shared with the app (§2) |
| Type | IBM Plex Sans (labels), IBM Plex Mono with tabular figures (numbers), lowercase wordmark "dromos" in `ice-300` with "powered by chalk" in small mono `ice-500` below it, no logo mark |
| Format | 16:9, 1920×1080, 24 or 30 fps (pick one and keep it). 9:16 only if time remains |
| Sound | Presenter speaks live. Quiet ambient bed, a soft ping for radar and a whoosh on transitions. The backup video gets a recorded voice-over later |
| Tools | **Remotion** for everything, including the illustrated frames 1–3b and their transitions (code-built since 2026-12-05, `pitch/src/frames/intro/`). **Higgsfield** (image keyframes, then Kling 3.0 or Veo 3.1 with start + end frame) is optional: an AI clip with the same file name replaces the code-built one |

## 2. Palette and type tokens

Use the same tokens in the AI prompts (as color words and hex), in Remotion, in the app and in the slides.

| Token | Hex | Use |
|---|---|---|
| `ocean-900` | `#0B1D2E` | Deep sea, night sky, background |
| `ocean-700` | `#14324A` | Mid-depth water, map ocean |
| `ocean-500` | `#25557A` | Shallow water, wave highlights |
| `ice-100` | `#F2F7FA` | Sea ice, snow |
| `ice-300` | `#C9DCE6` | Ice shadow, thin ice |
| `ice-500` | `#8FB3C7` | Old ice ridges, underwater ice |
| `accent` | `#FFB020` | dromos route, ship hull stripe, satellite ping. **Only** for dromos |
| `danger` | `#E5484D` | Blocked ice (RIO below the class limit). **Only** for danger |
| `risk-hatch` | `#E5484D` at 35% opacity, diagonal hatch | Elevated risk. Hatch, not amber, so it can't be confused with the accent |
| `neutral-400` | `#7A8A99` | Naive route (dashed), secondary labels |
| `text` | `#EAF2F7` | Overlay text |

Type: IBM Plex Sans 500/600 for labels, IBM Plex Mono 500 with `font-variant-numeric: tabular-nums` for every number. Both are open source (OFL) and on Google Fonts.

## 3. Global style prompt

Paste this block at the start of **every** image and video prompt, unchanged. Also upload the frame-1 rest keyframe as the style reference once you approve it.

```
Flat vector illustration in the style of a modern animated educational explainer video.
Bold simple geometric shapes, clean silhouettes, no outlines or very thin outlines,
limited palette: deep navy ocean #0B1D2E, mid blue #14324A, steel blue #25557A,
sea-ice white #F2F7FA, pale ice blue #C9DCE6, ice shadow #8FB3C7,
one warm accent signal orange #FFB020 used sparingly.
Subtle paper grain / risograph noise texture over everything, soft flat shading with
one level of shadow, gentle gradients only in the sky. Calm, clear, friendly, precise.
No text, no letters, no numbers, no logos, no watermarks, no UI.
16:9 widescreen composition, generous negative space for overlay text.
```

Negative prompt (where the tool offers one):

```
photorealistic, 3D render, glossy, lens flare, cinematic grading, text, captions,
letters, numbers, logos, watermark, busy detail, cluttered, extra ships, red hull,
neon glow, blur, distortion, morphing shapes
```

## 4. Production pipeline

1. **Rest keyframes (images).** Generate one rest keyframe per AI frame (1, 2, 3, 3b) in a Higgsfield image model that accepts a style reference. Which image models Higgsfield offers is *unverified*: pick one that accepts a reference image. Generate frame 1 first, approve it, then use it as the style reference for the rest. Keep the horizon, ship scale and light direction (top left) consistent.
2. **Data rest keyframes (stills from Remotion).** Render the rest frames for 4, 4b, 5 and 6 from Remotion as PNG stills in the same style. Frame 4's still is the **end frame** for the 3b→4 AI transition, so the hand-off matches exactly.
3. **Loops (AI video).** Use image-to-video with **start frame = end frame = the rest keyframe**. Kling 3.0 and Veo 3.1 both support first + last frame conditioning (*verified*: [Kling 3.0 on Runway](https://runway.com/product/models/kling-3.0), [Veo in the Gemini API](https://ai.google.dev/gemini-api/docs/veo)). Higgsfield offers Start & End Frame on its Plus plan and up (*reported*, about $49–59/month, [Higgsfield pricing](https://higgsfield.ai/blog/higgsfield-pricing-explained)). Expect a small hitch at the seam (*reported*). Fix it in Remotion with a 6–8 frame cross-fade from the clip's end into its start.
4. **Transitions (AI video).** Start frame = rest N, end frame = rest N+1, with the camera move described in §5. Veo's last-frame mode may need 8 s clips (*reported*); trim in Remotion.
5. **Overlays and data frames (Remotion, in [`pitch/`](../../pitch/README.md)).** Labels, numbers, routes from GeoJSON, the Chalk fan-out and the cost chart. Remotion has an official Claude Code skill (*verified*: [remotion.dev/skills](https://www.remotion.dev/skills)).
6. **Player.** A web page that plays `loop_N` until the arrow key is pressed, then plays `trans_N` once at the end of the current loop cycle, then `loop_N+1`. Preload the next two clips. Keys: → next, ← previous (cut, no transition), `F` fullscreen. Export H.264 MP4 per clip; also export one linear MP4 as the backup video.

Generate 3–4 variants per clip and keep the best. Budget: about 12 AI clips (4 loops + 4 transitions + retries). The other 4 frames and their transitions are code.

**Fallback (if a transition looks bad):** zoom in Remotion (scale the rest frame towards the hand-off point) plus a 12-frame cross-fade into the next rest frame. It's less magical but always clean.

## 5. Frame prompts

Each frame lists: rest keyframe prompt, loop prompt, transition prompt to the next frame, and the overlay (code). Add the global style block (§3) to every prompt.

### Frame 1: the ship (AI)

**Rest keyframe**
```
Three-quarter side view, slightly elevated camera. A single ice-class cargo ship,
dark navy hull #0B1D2E with one bright signal-orange stripe #FFB020 along the hull,
white superstructure at the stern, a reinforced bow, pushes through broken Arctic sea ice
under a dusky twilight sky. Flat white and pale-blue ice floes of many sizes float around it,
some cracked open by the bow, a dark water channel behind the ship.
Low sun near the horizon, top-left light, long soft shadows on the ice.
Ship occupies the left-center third; open sky in the upper right for text.
```

**Loop (start = end = rest keyframe, 6 s)**
```
The ship holds its position in frame while the world moves gently past it:
ice floes drift slowly from right to left, the bow wave pulses softly,
small ice pieces bob, a thin plume of exhaust drifts from the funnel.
Camera locked, no zoom. Seamless loop, the last frame matches the first frame exactly.
```

**Transition 1→2 (start = rest 1, end = rest 2, 8 s)**
```
Continuous camera pull-back and rise: the camera lifts straight up from the ship,
the ship shrinks to a tiny orange-striped dot in a white ice field, clouds pass the lens,
the coastline and the curve of the Earth appear, and the camera settles in orbit
looking at the satellite above the Arctic. Smooth ease-in-out, one continuous move.
```

**Overlay:** wordmark "dromos" top right during the loop, small. Optional one-line caption: "Arctic routes are short. Ice makes them dangerous."

### Frame 2: the satellite (AI)

**Rest keyframe**
```
Space view. A simple flat-vector radar satellite (rectangular body, one long flat
radar antenna panel, two solar wings) in the upper-left third, above the curve of
the Earth. Below, the Arctic seen from orbit: navy ocean, white sea ice, a pale coastline.
A faint orange dot on the ice marks the ship. Deep navy space with a few small stars.
```

**Loop (start = end = rest keyframe, 6 s)**
```
The satellite drifts very slightly and its solar wings catch the light.
Every two seconds a thin signal-orange radar ping ring expands from the antenna
down towards the ice and fades. The Earth below rotates imperceptibly.
Camera locked. Seamless loop, the last frame matches the first frame exactly.
```

**Transition 2→3 (start = rest 2, end = rest 3, 8 s)**
```
Continuous camera move: the camera follows a radar ping down from the satellite to
the sea surface, then dips through the waterline and turns sideways, revealing
a side cross-section of the sea with ice floating on top and dark water below.
The satellite stays visible, small, high in the sky at the upper left.
```

**Overlay:** small label "Sentinel-1 · C-band radar" next to the satellite; caption "A radar satellite passes every few days, through clouds and polar night." The revisit frequency is *reported*: verify it with WS A before you show it.

### Frame 3: radar cross-section (AI)

**Rest keyframe**
```
Side cross-section of the Arctic sea like a textbook diagram. Upper third: twilight sky
with the small satellite at the upper left. Middle: the sea surface with three kinds of ice
floating left to right: thin smooth new ice, flat first-year ice floes, and thick ridged
multi-year ice with a deep keel below the waterline. Small patches of open water between them,
one patch roughened by wind into small waves. Lower half: dark navy water, ice keels visible
below the surface in lighter blue. Clean, flat, diagram-like.
```

**Loop (start = end = rest keyframe, 6 s)**
```
A slanted radar beam sweeps from the satellite across the surface from left to right,
drawn as thin signal-orange lines at an angle (side-looking, not straight down).
Where the beam hits rough ridged ice, bright echoes bounce back towards the satellite;
smooth new ice and calm water reflect the beam away, with almost no echo.
The wind-roughened water patch also sends a bright echo back. Water ripples gently.
Seamless loop, the last frame matches the first frame exactly.
```

**Transition 3→3b (start = rest 3, end = rest 3b, 6 s)**
```
The cross-section flattens and tilts back into an angled view of the sea surface from above,
and three transparent horizontal layers rise from it like stacked glass sheets.
Smooth continuous camera move.
```

**Overlay:** labels "thin ice", "first-year", "multi-year" with thickness bands ("thickness inferred from ice type"). An arrow at the rough water patch reads "wind-roughened water looks like ice". Do **not** say the satellite measures thickness: Sentinel-1 doesn't (see `PLAN.md` §7).

### Frame 3b: context layers (AI background + code layers)

**Rest keyframe**
```
Angled overhead view of a stretch of Arctic sea with ice floes and open water.
Above it float three thin translucent rectangular layers stacked like glass sheets,
evenly spaced, each tinted a different pale shade of blue, empty and clean.
Calm, diagrammatic, lots of space around the stack.
```

**Loop (start = end = rest keyframe, 6 s)**
```
The stacked translucent layers hover and bob very slightly, a soft shimmer passes
across each sheet in turn from bottom to top. Ice below drifts slowly.
Seamless loop, the last frame matches the first frame exactly.
```

**Code layers (Remotion), in sequence on each arrow press or on a timer:**
1. Radar-only ice map on the bottom sheet, with the rough-water patch wrongly shown as ice (red question mark).
2. "+ passive microwave (AMSR2)" slides in; the false ice patch fades.
3. "+ thermal (surface temperature)" slides in; the edges sharpen.
4. "+ ship class (POLARIS)" turns the map into go / caution / blocked.

This mirrors the live context toggle (`PLAN.md` §5, criterion 2). Show no percentages here: the measured effect comes in the demo.

**Transition 3b→4 (start = rest 3b, end = Remotion still of frame 4, 6 s)**
```
The stacked layers merge downwards into one sheet as the camera tilts up to a straight
top-down view, the sheet becomes a flat map of the sea ice.
```

### Frame 4: bird's-eye ice map (code, AI optional)

**Remotion rest frame:** top-down polar map of the Northwest Passage. Ocean `ocean-700`, ice concentration as a ramp from `ocean-700` (0%) to `ice-100` (100%), land in `ocean-900` with a thin `ice-500` coastline. Source: the ice grid (`ice_nwp_<date>_<source>.nc`); `synthetic` fixtures get an "illustrative" tag. Ship as a small orange-striped arrow at the route start.

**Loop:** the ice texture drifts 1–2 px per second with a seamless noise offset; the ship arrow pulses gently.

**As built:** frame 03b (the layer stack before this frame) plays **once** and holds the full stack instead of looping; → then starts 03b→4 from that held picture.

**Transition 4→4b (code):** the map splits into a grid of tiles that lift apart slightly in 3D.

**Overlay:** "Northwest Passage · <date>", legend "ice concentration 0–100%".

### Frame 4b: Chalk fan-out (code)

**Rest frame:** the map tiles hover in a grid. On the left, a stack of satellite-pass thumbnails. On the right, a column of small ship icons (PC3, PC7, non-ice-class).

**Loop (6 s):** a new pass card slides in at the left, fans out into one thin orange line per tile, each tile shows a small "GPU" chip that fills, then the tiles flash and ice cells update; lines converge on the right into one route per ship icon. Repeat.

**Overlay:** "Chalk: every satellite pass → parallel GPU inference → ice features → routes for the whole fleet", then "re-plans with every pass". Real numbers (scenes, tiles, run time) only from measured Chalk runs; otherwise no numbers.

**Transition 4b→5 (code):** the tiles fall back into the map; one ship's route stays highlighted.

### Frame 5: routes (code)

**Rest frame:** frame 4's map plus:
- the **naive route** (great-circle or coarse-grid route, `variant: naive`) as a `neutral-400` dashed line that runs straight into a `danger` red-hatched blocked zone;
- the **dromos route** (`variant: ice_aware`) in `accent`, 4 px, bending around the zone;
- elevated-risk cells as `risk-hatch`.

**Loop (6 s):** a small ship arrow travels along the dromos route and fades at the end; the naive route's dashes march and stop at a red "✕" at the edge of the blocked zone.

**Overlay (from route GeoJSON, ship class PC7):** deviation label on the bend "+<Δ distance_nm> nm". KPI card: time `duration_h`, fuel `fuel_t`, CO2 `co2_t`, min RIO `min_rio`, each naive vs dromos with Δ. If the naive route is `blocked: true`, show "naive route: blocked for PC7" instead of its KPIs.

**As built (2026-12-05):** frames 4b, 5 and 5b are zoomed in on the route box (`ZOOM` in `src/lib/projection.ts`). The naive route is replaced by an **ice-free route** through the same map that detours south (Peel Sound → Franklin Strait → Queen Maud Gulf → Dease Strait → Coronation Gulf → Amundsen Gulf; `src/lib/detour.ts`, illustrative, ≈1,537 nm). It was found on the CP1 grid over cells < 15 % ice with a margin; it crosses about 13 nm of straits that the coarsened grid masks as land. The card sits right of the routes and shows dromos vs ice-free **distance only**, and how much shorter dromos is (300 nm). Days are left out: the ice-free route's time would be an open-water estimate and would not compare like for like with dromos's ice-slowed time.

**Transition 5→6 (code):** the map shrinks into the top-left corner and the KPI card grows into the cost chart.

### Frame 6: cost (code)

**Rest frame:** two horizontal stacked bars, naive vs dromos. Each bar = fuel cost + ship-time cost.

**Formulas:**
- fuel cost = `fuel_t` × bunker price (USD/t);
- time cost = `duration_h` / 24 × daily charter rate (USD/day);
- cost per nm = (fuel cost + time cost) / `distance_nm`;
- savings per voyage = naive total − dromos total.

Bunker price and charter rate are **assumptions**: put the value, the source and the date in small text under the chart. Nobody has picked them yet; WS B or C picks and sources them. If the naive route is blocked, compare against the next feasible baseline that WS B provides, and say so.

**As built (2026-12-05):** decided to compare **distance only**, not cost. At open-water rates the ice-free route from frame 5 would be cheaper than dromos (its time and fuel are estimates, dromos's include ice slow-downs), so a cost comparison would not be like for like. The frame shows two distance bars (ice-free route*, dromos) and "300 nm shorter with dromos, per voyage". No bunker or charter assumptions are needed. The clip plays **once** (bars grow, the number counts up) and holds.

**Loop (6 s):** the bars grow from zero, the savings number counts up (tabular figures), holds, then reverses smoothly to zero for a seamless loop. Or hold static after the first play: the player can freeze the last frame.

**Overlay:** "cost per nm", "saved per voyage", ship class and corridor. After the live demo, the same frame comes back with the numbers from the demo run.

## 6. Files and naming

Keep rendered media **out of Git**. It's large, and `.gitignore` does not ignore `.mp4` or `.png` (checked 2026-12-05; it ignores `*.nc`). Add ignore rules for the media folders before the first render, and say so in the PR, since `.gitignore` is shared. Put it on shared storage (to be decided in `docs/PROJECT.md` open questions) and commit only the Remotion source and this brief.

```
keyframes/  rest_01_ship.png  rest_02_satellite.png  rest_03_radar.png  rest_03b_layers.png
            rest_04_map.png  rest_04b_chalk.png  rest_05_routes.png  rest_06_cost.png
clips/      loop_01.mp4  trans_01_02.mp4  loop_02.mp4  trans_02_03.mp4 ...
```

## 7. Open items

- [ ] Watch `belltakesocial` Reels and adjust the global style prompt (§3) if the style differs from flat vector with grain.
- [ ] Optional now that 1–3b are code-built: buy or confirm a Higgsfield plan with Start & End Frame (the user's decision; check the price on the site).
- [ ] Bunker price and charter rate, with sources (frame 6).
- [ ] Sentinel-1 revisit frequency over the NWP for the frame 2 caption (ask WS A).
- [ ] Shared storage for clips and keyframes.
- [ ] Frame 4–6 numbers from real WS B outputs before the freeze (Sun 10:00 PT).
- [ ] App-UI questions parked from the design-language session: overall tone, map-first layout, motion only on re-plan.
