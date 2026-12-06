# Speaker script (3 min)

This is what the presenter says over each frame of [`STORYBOARD.md`](STORYBOARD.md), about 130–140 words a minute. Words in **bold** are the beat to hit. "→" marks a click.

Each spoken number has a status, listed in the sources table at the end:
- *verified*: checked in the repo or against the live API;
- *assumed*: our modelling choice or a placeholder rate;
- *reported*: from a source we did not check.

---

> **Feedback round 2 (current):** order in `STORYBOARD.md`, "Feedback round 2". Beats:
> 0. **Title:** dromos, built on Chalk. (Silent or one line.)
> 1. **Ship:** Arctic sea routes carry fewer than 2,000 voyages today; by 2050 it's **over 12,000** (Zhao et al. 2025, pessimistic scenario). This ship doesn't know where the ice is; its chart comes once a week.
> 2. **Satellites:** the data already exists, 700 km up. Radar sees through clouds and the polar night; a thermal sensor adds temperature.
> 3. **Papers:** five pieces of research, merged into one fusion model, trained on Chalk.
> 3c. **Context:** every input we add makes the ice map better: SAR alone 0.744, **plus microwave 0.809**, plus temperature 0.828 (temperature: one run, ERA5 stand-in for satellite thermal).
> 4. **Live demo:** get this ship to the harbour. *[Start live demo]* The same job on Chalk's H100 and on a laptop.
> 5. **Chalk:** 5 models trained in parallel, over 4 hours of training done in 50 minutes. *[Chalk clock stops when the lines reach the ship]*
> 6. **Result:** Chalk is done, the laptop is still running. Weekly chart: round via Panama, 11,567 nm. dromos: straight through, 1,167 nm.
> 7. **Savings:** 10,400 miles, up to 90 % shorter; 1.4 million dollars; 2,800 tonnes of CO₂ (assumed rates).
> 8. Team, then the final frame: the code and the model are on GitHub. Backups only on questions.
>
> **The clocks are staged for the pitch and the screen no longer says so: never call them a measurement.** If asked: "the clocks illustrate the difference; the real numbers are 4 h+ of training done in 50 min".
> **Feedback round 2026-12-06:** the frame order changed (see `STORYBOARD.md`, "Feedback round"). Story beats to speak:
> 1. **Ship:** this ship is crossing the Northwest Passage, one of many carrying [value, source TBD] of goods. It doesn't know where the ice is: its ice chart comes once a week, so it can't take the short route.
> 2. **Satellites:** the information already exists, 700 km up. Radar sees through clouds and the polar night; a second sensor adds thermal infrared.
> 3. **Papers:** we built on five pieces of research and merged their findings into one fusion model, trained on Chalk.
> 4. **Live demo:** imagine you're this ship and need to get to the flag. *[Start live demo]* Two clocks: the same job on Chalk's H100 and on a laptop.
> 5. **Chalk:** what Chalk does for us: 5 ice models trained side by side on one H100, 50 minutes each; the routes come out of the same pipeline. *[→: the Chalk clock stops]* Chalk is done; the laptop is still running.
> 6. **Result:** with the weekly ice chart, you go round via Panama: 11,567 nm. With dromos, straight through: 1,167 nm.
> 7. **Savings:** 10,400 miles, 1.4 million dollars, 2,800 tonnes of CO₂ on one voyage (assumed rates, see sources below).
> 8. Team, thank you. Backups only on questions.
>
> Do not call the clocks a measurement: they are staged for the pitch ("timing illustrative" on screen).

### 1 · 01 Ship (≈20 s) · Impact
This ship is a Polar Class 7 cargo vessel in Baffin Bay, and its operator has **one decision to make today**: go through the Northwest Passage, or go around via Panama. Through is ten times shorter. But the ice moves every day, and in autumn the window closes. Get it wrong, and you're stuck in the ice or paying for weeks at sea. →

### 2 · 02 Satellite (≈10 s) · Data
Satellites see the ice: Sentinel-1 radar, day and night, **through clouds**. →

### 3 · 03 Radar (≈10 s) · Data
But radar sees **roughness, not thickness**. Smooth new ice looks like open water. Wind-roughened water looks like ice. →

### 4 · 03b Context (≈15 s) · Data
So we add **context**. Passive microwave removes the false ice. Surface temperature sharpens the edges. On top go the IMO's POLARIS rules for this ship class: go, caution, blocked. On held-out data, adding microwave alone improves our model by **6.5 points**. →

### 5 · 04 Ice map (≈20 s) · Data, Demo
This is the real Northwest Passage on **25 August 2024**. A conventional operator plans on last week's coarse ice chart, and on that chart **the passage is closed**. → On today's fresh chart the passage is open, and dromos finds a safe route through it. →

### 6 · 04b Chalk (≈15 s) · Chalk
**Chalk runs all of it.** We trained the ice model on an H100 in a Chalk Sandbox. Every route, for every date and ship class, is computed in parallel Sandboxes. A Chalk ScalingGroup serves the routes to the ship over an API. →

### 7 · 05 Routes (≈30 s) · Demo
dromos: **1,167 nautical miles** through the passage, about four days. The alternative is more than **11,500 miles** via Panama. And this isn't a mock-up.
*[Alt-Tab to the browser tab and reload]*
That's our **live route API on Chalk**, right now: PC7, 25 August, 1,167 miles, not blocked.
*[Alt-Tab back]* →

### 8 · 06 Savings (≈25 s) · Impact, Chalk
On this one voyage, that's **10,400 miles and about a month** saved. That's **1.4 million dollars** in fuel and charter, and around 2,800 tonnes of CO₂, all computed on Chalk. Fuel price and charter rate are our assumptions. →

### 9 · 08 Orbit (≈20 s) · Impact
Next, we stop renting the eyes our safety depends on. **Our own polar-orbit radar satellites** would give a fresh look at the Arctic every hour, not every few days. The Arctic will be navigable for more days each year, and every one of them needs a fresh chart. →

### 10 · Close (≈10 s)
dromos: **the short way, safely.** Built on Chalk. Thank you.

---

## Sources for spoken numbers

| Spoken | Value | Status | Source |
|---|---|---|---|
| "ten times shorter" | 1,167 vs 11,567 nm | *verified* (dromos) and *assumed* (detour scenario) | `data/fixtures/hero_nwp_20240825_PC7.geojson` |
| "fewer than 2,000 → over 12,000 voyages" | <2,000 today, 12,218 by 2050 (PTS; 23,205 OTS) | *reported* | Zhao et al. 2025, Nat Commun 16:8431, Results (PMC12480068) |
| "0.828 with temperature" | +1.9 pts, one seed | *verified* (single run) | `docs/ws_a_model.md`, run v2 |
| "+6.5 points" (microwave) | 0.744 → 0.809, 3-seed mean, 20 held-out scenes | *verified* | `docs/ws_a_model.md`, run v2 |
| "closed on last week's chart" | PolarRoute finds no path on the 2024-08-18, 25 km chart | *verified* (runs r2, r3) | `routing/README.md` CP3, `docs/hero/2024-08-25/README.md` |
| "1,167 nm, about four days" | 1,167.4 nm, 92.2 h | *verified*, live API 2026-12-06 | `/routes?run=r2&date=2024-08-25&ship_class=PC7` |
| "more than 11,500 miles via Panama" | 11,566.7 nm | *assumed* scenario (searoute + hand-placed waypoints; Alaska leg assumed ice-free, no canal fees) | hero geojson `basis` |
| "10,400 miles" | 10,399.3 nm (89.9 %) | dromos *verified*, detour *assumed* | hero geojson `saved` |
| "about a month" | 803.7 h ≈ 33 days | *assumed* (vessel model, open-water speed) | hero geojson `saved` |
| "1.4 million dollars" | 546,360 fuel + 837,188 charter = 1,383,548 USD | *assumed* rates: 600 USD/t fuel, 25,000 USD/day charter | hero geojson `saved`, `docs/hero/2024-08-25/README.md` |
| "2,800 tonnes of CO₂" | 2,835.6 t | *assumed* (factor 3.114) | hero geojson `saved` |
| "a look every hour" | ~1 h mean revisit with 6 satellites in 3 planes | *speculation* (design study) | `docs/research/fliebenseutter/2026-12-05-own-satellite/summary.md` |
| "more navigable days" | 197 (2030) → 247 (2100) days | *reported* | same summary |

**Q&A fallbacks:**
- *"Isn't the detour a strawman?"* The ship could also wait for a newer chart. That costs up to about 7 days *(assumed: weekly chart cadence)*, so say "saves up to 90 %".
- *"Is the 6 km chart satellite data?"* It's the Copernicus Marine model analysis, which assimilates satellite data. Our own U-Net map covers the SAR footprint (frame 03b).
