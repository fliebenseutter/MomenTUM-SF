# Pitch storyboard (3 min)

Signed off by rhat27 on 2026-12-06. This file says what the audience sees and when it changes. What the presenter says, and the sources for each spoken number, are in [`SPEAKER-SCRIPT.md`](SPEAKER-SCRIPT.md).

## Rules

- **One customer, one voyage:** the operator of a Polar Class 7 ship decides today whether to go through the Northwest Passage or around via Panama. Every data frame uses the hero scene, **NWP 2024-08-25, PC7** (`docs/hero/2024-08-25/`, decision log 2026-12-06).
- **Almost no text on screen.** Allowed:
  - the two savings figures;
  - map and route legends;
  - the labels for dromos, Chalk and the satellite data layers;
  - source credits;
  - "*" markers for assumed values.
  Headlines, captions and explanations are spoken.
- **Logos:** dromos and Chalk at the top right of every frame. Chalk is also large on 04b and on the closing frame.
- **Transitions are manual:** each frame loops (or holds) until the presenter clicks → or presses space.
- **Every number is real or marked.** On screen, "*" means assumed rates. Spoken numbers carry their status in the speaker script.

## Jury criteria → frames

| Criterion | Question | Answered by |
|---|---|---|
| Impact | How useful is it? | 01 (the decision), 06 (savings per voyage), 08 (outlook) |
| Data | How does context improve the result? | 03b (context layers, measured gain), 04 (week-old chart closed → fresh chart open) |
| Demo | What does the working example prove? | 04 → 05 → live API call → 06, all on the real hero route |
| Chalk | What real job does it do? | 04b (train on H100 → route fan-out → route API), 06 ("computed on Chalk"), live API call |

## Feedback round 2 (current deck order)

Order in `player/manifest.json`. No centre dots on screen anywhere (dash, comma or "|" instead).

| # | Frame | What you see | Click |
|---|---|---|---|
| 1 | **00 Title** | The ship scene with the big dromos \| Chalk lockup. No headline, no number | → |
| 2 | **01 Ship** | "The Northwest Passage." and **<2,000 → 12,218** Arctic sea route voyages, today → 2050 (Zhao et al. 2025, Nat Commun 16:8431, pessimistic scenario, *reported*) | → camera rises to orbit |
| 3 | **02 Satellites** | "The ice data already exists, / 700 km up." "Day and night. Through clouds." Sensor 1 - SAR and Sensor 2 - Thermal both ping the ship (no number) | → |
| 4 | **03 Papers** | Five first pages → icon chips half-way down each arrow → the circle, filled with an ASCII "model at work" animation; label under it: "dromos fusion model, trained on Chalk". Layouts a–d (`?papers=`, **V**) | → |
| 5 | **03c Context** | "More context, better ice maps." Test score: SAR 0.744 → + microwave 0.809 → + thermal (ERA5) 0.828 (*verified*, `docs/ws_a_model.md` run v2; thermal is one seed) | → |
| 6 | **04 Live demo** | "Get this ship across." Finish flag on land at Tuktoyaktuk harbour. Flashing **Start live demo** button (or **S**) | → |
| 7 | **04b Chalk** | Satellite data → GPU tiles → a drawn ship. 5 ice models trained in parallel, 4 h+ of training done in 50 min, H100 80 GB (*verified*). **The Chalk clock stops when the lines reach the ship** | → |
| 8 | **05 Result** | Split frame: top, framed map with the ship sailing the route; bottom, bars to scale (weekly chart via Panama 11,567 nm* vs dromos 1,167 nm). Opens with the Chalk clock's "done" animation | → |
| 9 | **06 Savings** | Big card: 10,399 nm saved, up to 90 % shorter*. Small cards: $1.38M* fuel and charter, 2,836 t CO₂* not emitted | → |
| 10 | **Team** | Black-and-white photos; Fabian Frank Werner (TUM, M.Sc. Information Systems), Ferdinand Lieben-Seutter (TUM, B.Sc. Aerospace Engineering), Rupert Hatschek (TUM, B.Sc. Mechanical Engineering) | → |
| 11 | **Final** | dromos, "The short way, safely.", repo link (full code and the fusion model computed on Chalk), "Built on Chalk at MomenTUM SF", ship behind a veil | → backups |
| 12–15 | **Backups** | 08 polar orbit not GEO, 09 ice data pays, market (TAM $1.8B Marketintelo, SAM $965M HTF MI, SOM ≈$19M* our estimate), competitors. 07 is removed | |

**Demo clocks are staged, not measured.** Two large clocks top right (frames keep x ≥ 1130 px, y 100–215 px free); no on-screen disclaimer since round 2, so the presenter must not call them a measurement. They hide after the final frame. **R** resets them.

## Feedback round 2026-12-06 (superseded by round 2)


This round replaces the frame table below; the table further down is kept for its history. Order in `player/manifest.json`:

| # | Frame | What you see | Click |
|---|---|---|---|
| 1 | **01 Ship** | "The Northwest Passage." and one big number: value of goods through the passage a year. **Placeholder until sourced** (`src/lib/story.ts` `NWP_GOODS`; no published figure found, only transit counts) | → camera rises to orbit |
| 2 | **02 Satellites** | "The ice data already exists, 700 km up." · "Day and night. Through clouds." Two satellites: Sensor 1 · SAR, Sensor 2 · Thermal infrared (no Sentinel-1 branding) | → |
| 3 | **03 Papers** (replaces 03 radar + 03b layers) | Five paper first pages → arrows with icons (training data, SAR model, microwave, thermal, ship rules) → the dromos fusion model, "trained on Chalk". **Layouts a–d to choose from**: `?papers=b` or **V** in the deck. Default: `PAPERS_DEFAULT` in `src/clips.ts` | → |
| 4 | **04 Live demo** | The ship, a destination flag (end of the dromos route), "Get this ship across." **Start live demo** button (or **S**) starts two clocks top right: Chalk · NVIDIA H100 and Laptop · CPU | → |
| 5 | **04b Chalk** | Satellite data → GPU tiles → one ship. Row: Chalk logo, 5 ice models trained at once, 50 min per model, H100 (*verified*, `docs/ws_a_model.md` run v2) | → Chalk clock stops |
| 6 | **05 Result** | dromos route on the map. "Weekly ice chart says Panama. We go through." Bars to scale: weekly chart via Panama 11,567 nm* vs dromos 1,167 nm | → |
| 7 | **06 Savings** | Three numbers only: −10,399 nm, $1.38M*, −2,836 t CO₂* | → |
| 8 | **Team** | Three names and roles | → |
| 9 | **Thank you** | "Thank you." and the dromos \| Chalk lockup | → backups |
| 10–14 | **Backups** | 07 why own satellites, 08 polar orbit not GEO, 09 ice data pays, market (TAM/SAM/SOM **placeholders**), competitors (2 axes) | |

**Demo clocks are staged, not measured.** The Chalk clock stops when the presenter opens frame 05; the laptop clock runs to the end of the deck. The overlay says "timing illustrative". **R** resets them.

**Dropped from the flow:** 05b (last week's chart; the weekly chart is now the grey bar on 05), 03/03b (still in Remotion Studio).

## Frames (sign-off version, superseded by the table above)

| # | Frame | What you see | Click | Criterion | ~s |
|---|---|---|---|---|---|
| 1 | **01 Ship** | Illustrated PC7 ship at the ice edge. Logos at the top right. | → camera rises to orbit | Impact | 20 |
| 2 | **02 Satellite** | Sentinel-1 passes over the ice cap; radar ping on the ship. No text. | → radar cross-section | Data | 10 |
| 3 | **03 Radar** | Cross-section: thin ice, first-year floes, wind-roughened water, multi-year ridge. The beam returns from each surface. No text. | → layers | Data | 10 |
| 4 | **03b Context** | Layers stack bottom-up: radar (false ice) → + AMSR2 (false ice goes) → + thermal (edges sharpen) → + ship class (go / caution / blocked). Layer labels only. | → map | Data | 15 |
| 5 | **04 Ice map** | Hero day, 2024-08-25. **First the week-old, coarse chart:** the passage is blocked for PC7. **Click: the fresh 6 km chart replaces it,** the passage opens and the dromos route draws through it. Legend and credits only. | → (1) fresh chart (2) Chalk | Data, Demo | 20 |
| 6 | **04b Chalk** | Chalk logo at the centre of the real pipeline: **train** (Sandbox, H100: ice model) → **route fan-out** (one Sandbox per date × ship class) → **route API** (ScalingGroup) → ship. Pipeline labels only. | → routes | Chalk | 15 |
| 7 | **05 Routes** | dromos route through the passage vs the detour via Panama and the Bering Strait. Legend only. **Alt-Tab** to the open browser tab: the live Chalk route API returns the 1,167 nm route; Alt-Tab back. | → savings | Demo | 30 |
| 8 | **06 Savings** | Two figures: **−10,399 nm (−90 %)** and **USD 1.38 M\* per voyage**. Chalk logo next to them with "computed on Chalk". \*assumed fuel and charter rates. | → outlook | Impact, Chalk | 25 |
| 9 | **08 Orbit** | Own polar-orbit satellites (SSO vs GEO). No text. | → close | Impact | 20 |
| 10 | **Close** | The ship from 01 sails a free channel along the dromos route. dromos and Chalk logos. | end | — | 10 |
| | | | | | **≈175** |

**Cut from the current deck:**
- **05b (non-ice-class):** run r2 has no route for this ship class on the hero day (*verified*, live API 2026-12-06), so it is not mentioned.
- **07 and 09 (own satellites, text-heavy):** replaced by one sentence on 08.

**Not built:** the freeze-up timelapse and a separate problem beat. The seasonal window is explained verbally.

## Live API call (frame 05)

Before the pitch, open this in a browser tab:

```
https://crtcc97c7d38-dromos-route-api.mdwje5.svls.customers.gcp.chalk.ai/routes?run=r2&date=2024-08-25&ship_class=PC7
```

*Verified 2026-12-06:* it returns one feature, `ship_class: PC7, variant: ice_aware, distance_nm: 1167.4, duration_h: 92.2, blocked: false`. Reload it once just before going on stage, so the ScalingGroup is warm.

## Fixes this storyboard needs in the current frames

- **03:** fix the misplaced thin-ice bracket and the beam target. Remove all text.
- **03b:** stack the layers so they do not intersect, and put the go/caution/blocked colouring on the top (ship class) layer. Each label points at its own layer, and the legend sits clear of land.
- **04:**
  - switch to the hero scene;
  - mask the ice to the sea, so it does not end at a straight data-box edge;
  - add the week-old → fresh click;
  - remove the headline.
- **04b:** redraw as the real pipeline. The current frame claims "parallel GPU inference per pass", but the environment has one H100.
- **05:** hero scene. Remove the headline and KPI card text except the legend.
- **06:** show only the two savings figures and the "computed on Chalk" marker.
- **All frames:** the Chalk logo goes top right, replacing "powered by chalk".
- **New:** a closing frame.
