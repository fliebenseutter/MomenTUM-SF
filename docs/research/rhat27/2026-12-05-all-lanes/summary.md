# Research synthesis: ranked comparison and three finalists

**Status:** Phase 1 research done on 2026-12-05. **No project has been selected.** This is a recommendation for the team to grill and decide on (Phase 2).
**Inputs:** [lane A](lane_A_water_climate_land.md) (water/climate/land), [lane B](lane_B_maritime_industrial.md) (maritime/industrial), [lane C](lane_C_physics_and_chalk.md) (physics observables + Chalk checks). All three lanes were researched in one session by rhat27 with Claude Code and parallel research agents, so the A and B owners should review their lane notes and correct them.

> **Update (2026-12-05, after reading [Ferdinand's scan](../../fliebenseutter/2026-12-05-unconventional-scan/summary.md)).**
>
> **Prior art for #1 [verified].** DTU's **OpenOceanWatch** already maps ships in Danish waters that do not transmit AIS ([DTU news, 2026-06-03](https://www.dtu.dk/english/newsarchive/2026/06/free-tool-reveals-hidden-ships-in-danish-waters)). It was built by Peder Heiselberg, the author of the Sentinel-2 ship/aircraft velocity papers we cite. Plain "dark vessels in the Danish straits" is therefore **not novel**. Lane B missed this.
>
> **What survives** is the physics check: measure each ship's speed and heading from the image (Sentinel-2 band lag, Sentinel-1 Doppler) and flag ships whose AIS disagrees. Per Ferdinand's notes, OpenOceanWatch colour-codes detection vs AIS but does not test kinematics. That is the same idea as Ferdinand's independent **Finalist 1, "Rainbow Ghosts"**. Two separate scans converging on it is a useful signal.
>
> **Revised recommendation.** Lead with the kinematic AIS check (our #1 + #2 merged, his Finalist 1). Prefer US waters (NOAA AIS) or another region outside OpenOceanWatch's coverage, and keep Danish AIS as a validation set. Our dark-vessel and Danish-straits framing drops to a supporting layer. The ranking table below is the original pre-update ranking.

## Independent spot-checks

The lane researchers' own [verified] labels were re-checked separately on 2026-12-05:

- **Papers:** All 8 finalist DOIs resolve on Crossref to the cited title, first author and year: Fisser 2022, Heiselberg 2019 and 2021, Paolo 2024, Ojha 2019 and 2020, Murray 2018, Cooley 2021.
- **DMA AIS:** the anonymous S3 listing works. `aisdk-2026-12-02.zip` is 629,233,918 B, which matches B.md.
- **Sentinel-1 RTC:** Planetary Computer returns Nov 2026 S1C scenes over the Danish straits.
- **Sentinel-2 vehicle streaks:** the A9 crop shows multicoloured streaks on the motorway ([img](img/s2_a9_vehicle_rainbow.png)).

## Ranked comparison (lane finalists)

| Rank | Idea (lane) | The reveal | Data access (verified) | Ground truth for validation | Uncertainty vs signal | Prior art / our contribution | Chalk role |
|---|---|---|---|---|---|---|---|
| **1** | **Dark vessels in the Danish straits**: Sentinel-1 SAR detections × DMA AIS (B1) | Ships the radar sees but AIS cannot explain, in Europe's chokepoint for Baltic traffic (cables, shadow fleet), refreshed daily | **Immediate, no login.** DMA AIS to 2026-12-02 (~630 MB/day); S1C/S1D daily scenes on Planetary Computer | AIS itself (matched vs unmatched); GFW labelled SAR tiles (figshare, 143 MB) | The Doppler azimuth shift (~110 m per m/s of radial speed) must be corrected or matching fails. False positives from wind turbines and bridges are unmeasured | Paolo et al., *Nature* 2024 did this globally (code public). We add a new region, daily refresh, a served "unexplained score", and physics-based speed (merge B2) | GPU detection fanned out over ~130 scenes/month; AIS ingest into features; match/dark score served per detection |
| **2** | **Sentinel-2 as a speed camera**: inter-band timing gives the speed of trucks and aircraft (C1, overlaps B2) | An imaging satellite is secretly a speed sensor: count and clock trucks on every motorway in Germany from space, as a freight-activity index | **Immediate, no login.** S2 L2A COGs (Earth Search); BASt hourly counting stations 2025 (268 MB zip; column layout **unverified**) | BASt counting stations; ADS-B for aircraft; **AIS for ships** (strongest truth) | Fisser 2022: r = 0.82 vs stations, but undercounts on 81% of dates, so it is a relative index. Ship speed from a single image is near noise at 12 kn (B2 pilot run: 4 of 11 clean) | S2TD (Fisser) exists; its pickled model is untrusted and predates baseline 04.00, so we re-implement. Contribution: national scale, a validated index, a falsification demo | Tile fan-out over COG windows, road-segment × date features, joins to counts, served index |
| **3** | **GERD storage through the rainy-season clouds**: S1 shoreline + pre-flood DEM hypsometry (A1) | km³ of water in Africa's most disputed reservoir, measured in the months when optical satellites are blind | **Immediate** for S1, S2 and Copernicus DEM; DAHITI/SWOT need **free logins** (not created) | DAHITI altimetry levels (login); reported design volume | 2–4 m (3–6 km³) threshold sensitivity at 80 m pixels. This must drop below ~2 m at full resolution, or monthly storage changes are not resolvable. Daily release disputes (~0.17 km³/day) are **not** resolvable | Area-volume methods are published; the 2026 first-filling paper could not be opened. Contribution: through-cloud, near-real-time km³ with honest error bars | Per-scene SAR processing, hypsometry features, served calibration |
| backup | Central Valley subsidence as a groundwater meter (A2) | The ground sank 1.16 m at GNSS station CRCN, 2016–24, and nearly stopped after the 2023 wet year | OPERA DISP-S1 needs an Earthdata login; GNSS verified | GNSS stations | Strong signal (dm to m) | Well studied (Ojha, Murray); low novelty | Batch per-pixel rate features |

Dropped or demoted with reasons in the lane notes: contrails→flights (C2; Google already did most of it, and attribution has no ground truth), S1 RFI map, VIIRS outages, GLM lightning, steel SWIR hotspots, port queues (an add-on to #1), laden/ballast (no physical basis), NO2/methane, ECOSTRESS, and dam InSAR.

## Recommendation

1. **Lead candidate: #1 dark vessels, with #2's physics as its signature move.** It is the only finalist where every essential dataset is open without login **and** independent ground truth (AIS) is dense, current and free. The "speed camera" physics (S2 band timing, S1 Doppler) estimates each ship's speed **from the image alone**. AIS then grades it, and the same speed is how we explain an unmatched ship. That one fusion is surprising, it can be checked, and it gives Chalk real work (scene fan-out, feature joins, a served score).
2. **#2 alone** is the most surprising demo, with a clean disproof test (the German Sunday truck ban). Choose it if the team prefers land and roads. Risk: the BASt file layout is unverified and the method yields a relative index only.
3. **#3 GERD** has the strongest story and geopolitical pull. Its error bars are currently too wide, and its validation depends on a DAHITI login. Choose it only if someone creates the free Earthdata and DAHITI accounts in the first hour and the full-resolution run brings error below ~2 m.

**Framing rule for #1:** "not explained by AIS" is a **physical observation**. Intent ("sanctions evasion", "sabotage") is an interpretation the demo must not assert.

## What must be decided in Phase 2 (grill-me)

- User and decision: coast guard or maritime analyst (#1), freight economist (#2), water negotiator or downstream planner (#3)?
- Validation standard: what match rate, speed RMSE or km³ error makes the demo credible?
- Scope: one strait × 1–2 weeks (#1) or one motorway corridor × one summer (#2)?
- Chalk: who owns the first mainline deploy? None exists yet; see the Chalk checks in [lane C](lane_C_physics_and_chalk.md#chalk-capability-checks). Which GPU types does **Settings > Quotas** show?

## Open blockers (all lanes)

- **Chalk:** no mainline deployment exists, so branch deploys are blocked until the demo owner runs `chalk apply`. GPU quota is unread (dashboard Settings > Quotas). The GPU smoke test has not run.
- **Accounts not created (free):** NASA Earthdata (for OPERA and SWOT), DAHITI, and the Global Fishing Watch API token. One person should create them only if #3, A2 or GFW is chosen.
- **Unverified:** BASt CSV columns (#2), and false-positive rates from wind farms and bridges (#1).
