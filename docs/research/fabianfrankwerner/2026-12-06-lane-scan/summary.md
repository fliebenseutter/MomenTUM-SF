# 2026-12-06 lane scan (fabianfrankwerner)

**Status:** Phase 1 research, run on 2026-12-06 with three parallel Claude Code research agents, one per lane. **This does not select a project.** It is input for the team decision (Phase 2).
**Notes:** [lane A](notes/lane_A_water_climate_land.md) · [lane B](notes/lane_B_maritime_industrial.md) (structured version in [B.md](../../B.md)) · [lane C + Chalk fit](notes/lane_C_physics_and_chalk_fit.md)
**Labels:** **[verified]** means a source was opened or a query was run and its result recorded. **[reported]** means taken from a search snippet or an unopened page. **[speculation]** is our own estimate.

## Bottom line

Three independent scans have now reached the same lead idea: this run, [rhat27's](../../rhat27/2026-12-05-all-lanes/summary.md) and [fliebenseutter's](../../fliebenseutter/2026-12-05-unconventional-scan/summary.md). Sentinel-2 records its colour bands up to about 2 s apart. One "still" image therefore holds each moving ship's speed and heading, which we can check against what the ship reports over AIS. **The lead remains "Rainbow Ghosts", the kinematic AIS check (COMPARISON R1).** This run adds:

- **A fresh, verified scene pair that overlaps in place and time, with no logins** **[verified]**:
  - Sentinel-2 `S2A_MSIL2A_20261128T102311_R065_T32UPG_20261128T151506` (Great Belt, 8.5% cloud, 10:23 UTC) together with DMA `aisdk-2026-11-28.zip`.
  - Sentinel-1 S1C 2026-12-02 05:24 UTC together with DMA `aisdk-2026-12-02.zip`. The DMA archive runs to 2026-12-02, so it is about 4 days behind.
- **How thin the prior validation is** **[verified]**: Heiselberg 2019 checked ship speed against AIS for **3 ships** (15±1 vs 15 kph; 30±4 vs 25 kph; 29±3 vs 30 kph) and says more cases are needed. Checking hundreds of ships, with error bars, is our contribution.
- **One new water candidate**: fossil groundwater pumping at East Oweinat (row R6 in COMPARISON).
- **One data-access conflict to resolve**: Planetary Computer `sentinel-1-rtc` reports `msft:requires_account: true` in lane C's query, yet lane A's signed HEAD request returned 200. Test this before anything depends on RTC.

## What teammates' runs found that this run missed

- **DTU OpenOceanWatch already maps ships in Danish waters that send no AIS** ([DTU, 2026-06](https://www.dtu.dk/english/newsarchive/2026/06/free-tool-reveals-hidden-ships-in-danish-waters), found by rhat27 and fliebenseutter). This run's lane B ranked "dark vessels in the Danish straits" #2 without knowing that. **Plain dark-vessel detection there is not new.** It stays useful only as a supporting layer.
- **rhat27's Sentinel-2 ship pilot got 4 clean fits out of 11.** At about 12 kn the shift is roughly 0.6 px, close to the noise. That confirms the kill test matters and should not be skipped. Use larger and faster ships, L1C imagery, and Sentinel-1 Doppler as a second signal.
- **An ONS replication of the truck method got F1 0.25–0.55**, with false detections that followed cloud cover (found by fliebenseutter). Treat trucks as an extension, not the lead.
- **Choice of region:** teammates suggest US waters with NOAA AIS, to stay out of OpenOceanWatch's area. In this run the NOAA MarineCadastre 2025 index returned 404, and a HEAD on a 2024 file also returned 404 **[verified, 2026-12-06]**. fliebenseutter cites daily `.zst` files via [InPort 77594](https://www.fisheries.noaa.gov/inport/item/77594). Confirm the working URL before choosing US waters. Danish AIS works today and can serve as the validation set.

## Ranked view from this run, reconciled with COMPARISON.md

| Rank | Candidate | COMPARISON row | Verdict |
|---|---|---|---|
| 1 | Kinematic AIS check: ship speed and heading from Sentinel-2 band lag vs AIS | R1 | **Lead.** Data verified; kill test starts hour 1, go/no-go by hour 5 (R1) |
| 2 | Dark-vessel layer: Sentinel-1 detections × DMA AIS | R3 | Supporting layer only (DTU prior art) |
| 3 | GERD storage ledger: Sentinel-1 shoreline + pre-flood DEM | R4 | Runner-up. Strong story; error bars and RTC access unresolved |
| 4 | Truck freight index from band-lag streaks | R2 | Extension: "one trick, any moving thing" |
| 5 | Groundwater pumping at East Oweinat (Landsat thermal → ET) | **R6 (new)** | Park. Validation is model against model only (WaPOR) |
| — | Radar damage mapping (PWTT), methane, flaring, NO₂, night lights, aircraft-only, Kelvin-wake currents | — | Dropped for today: low novelty, no ground truth, or too risky |

## Shared kill test (aligned with R1)

1. Take scene `T32UPG` from 2026-11-28 and DMA AIS for 11-28, with AIS interpolated to the image time.
2. Detect ships with a B08 threshold over water.
3. Measure sub-pixel shifts with phase correlation of B02 against B04, B11 and B12 on chips, measuring at the bow. Try L1C from Earth Search as well as L2A.
4. Use about 30 ships longer than 100 m. Moored ships give the noise floor.
5. **Go** if speed RMS is below 2 m/s and heading error is below 20°. **No-go** if RMS is above 3 m/s. On no-go, pivot to aircraft or Sentinel-1 Doppler.

## In plain words

**Top 3**

1. **Ship speed from one photo.** The satellite takes its colour layers about a second apart, so a moving ship lands in slightly different places in each layer and leaves a rainbow fringe. Measuring that fringe tells us how fast the ship is going and where it's heading. We compare this with what the ship broadcasts about itself and flag ships whose story doesn't add up. Played back layer by layer, a still photo becomes a 2-second video.
2. **Ships that don't announce themselves.** Radar satellites see ships through clouds and at night. Any ship the radar sees that isn't broadcasting its position gets flagged. It's simple and reliable, but a Danish university tool already does this, so for us it's an add-on.
3. **How much water the Ethiopian mega-dam holds.** Radar measures the lake's size every few days. Elevation maps from before the valley was flooded turn that size into a volume. That tells us how much water the dam stored and released around Sudan's 2025 floods. It's a big story, but harder to prove accurate in one day, and politically sensitive.

**The rest, in one line each**

- **Trucks:** the same rainbow trick shows moving trucks on motorways, a free gauge of freight activity.
- **War and disaster damage:** compare radar before and after, and buildings whose radar "look" changed for good are likely destroyed.
- **Planes:** planes leave rainbow streaks too, and the spacing between the colours tells you how high and fast they're flying.
- **Power cuts:** night-time light photos show which areas lost power and how quickly it came back.
- **Clouds and lightning:** the rainbow trick measures cloud height, and a weather satellite maps every lightning flash.
- **Desert farms and ancient groundwater:** heat images show how much water Egypt's circular desert farms use, and so how fast they drain water that never refills.
- **Methane leaks:** some satellites can see methane and trace big leaks to the exact oil field or landfill.
- **Gas flares:** the heat of gas flares at oil fields hints at how much oil is being produced.
- **Ground sinking:** radar detects millimetre-scale sinking under buildings and bridges.
- **Ships' reported loading:** ships report how deep they sit in the water, and that can be faked, but nobody can yet check it reliably from space.
- **Ocean currents from wakes:** the spacing of wake waves gives a ship's speed through the water; subtract its reported speed and you get the current.
- **Pollution as an economy gauge:** pollution over factories rises and falls with activity, but the readings are blurry and weather-dependent.
- **Rejected:** data-centre heat, snow on roofs, building heights from shadows. Free images are too blurry for these.

## Proposed workstreams if R1 is chosen

**Proposal only, not agreed by the team.**

- **A (fliebenseutter):** detection, sub-pixel shift measurement, validation against AIS.
- **B (fabianfrankwerner):** Chalk features (`Vessel`, `Detection`), AIS-ingest Sandbox, shift-measurement Function fanned out per tile.
- **C (rhat27):** UI (band animation, arrow overlay, speed scatter) and the pitch.

Agree on this result row first. Mark fixtures as synthetic until real data replaces them.

```json
{"scene_id": "...", "t_utc": "...", "lat": 0.0, "lon": 0.0,
 "speed_ms": 0.0, "speed_sigma": 0.0, "heading_deg": 0.0,
 "mmsi": null, "ais_sog_ms": null, "ais_cog_deg": null,
 "residual_ms": null, "flag": "matched|mismatch|dark", "synthetic": true}
```
