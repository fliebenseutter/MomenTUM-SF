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

## Frames

| # | Frame | What you see | Click | Criterion | ~s |
|---|---|---|---|---|---|
| 1 | **01 Ship** | Illustrated PC7 ship at the ice edge. Logos at the top right. | → camera rises to orbit | Impact | 20 |
| 2 | **02 Satellite** | Sentinel-1 passes over the ice cap; radar ping on the ship. No text. | → radar cross-section | Data | 10 |
| 3 | **03 Radar** | Cross-section: thin ice, first-year floes, wind-roughened water, multi-year ridge. The beam returns from each surface. No text. | → layers | Data | 10 |
| 4 | **03b Context** | Layers stack bottom-up: radar (false ice) → + AMSR2 (false ice goes) → + thermal (edges sharpen) → + ship class (go / caution / blocked). Layer labels only. | → map | Data | 15 |
| 5 | **04 → 04o Ice map** | Hero day, 2024-08-25. **04, the week-old, coarse chart:** the attempted way ends at a red ✕ where that chart closes it for PC7. **Click → 04o: the fresh 6 km chart replaces it,** the passage opens and the dromos route draws through it. Legend, chart tag ("7 days old · 25 km" / "today · 6 km") and credits only. | → (1) 04o (2) Chalk | Data, Demo | 20 |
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
- **03b:** stack the layers so they do not intersect. Each label points at its own layer, and the legend sits clear of the sheets. *As built:* the go/caution/blocked colouring stays on the bottom map sheet, because POLARIS is applied to the fused map; its label points at that sheet.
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
