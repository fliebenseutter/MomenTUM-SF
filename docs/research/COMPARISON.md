# Candidate comparison

One row per candidate, from all lanes. Merge duplicates (same physics, different targets) into one row with variants. Scores 1–5 (5 = best); explain anything ≥ 4 or ≤ 2 in the lane file.

| # | Candidate | Lane / owner | Surprise | Credibility (signal ≫ error?) | Data tonight | Chalk role | Demo | Risk (5 = low) | Kill test & go/no-go time | Link |
|---|---|---|---|---|---|---|---|---|---|---|
| R1 | **Kinematic AIS check**: ship speed/heading from Sentinel-2 band lag (and S1 Doppler) vs AIS; flag disagreement | rhat27 B2 + C1. **Same physics as fliebenseutter Finalist 1 "Rainbow Ghosts"** (merged here) | 5 | 3: rhat27 pilot gave 4 of 11 clean S2 fits; ~0.6 px at 12 kn is near noise; S1 Doppler and S2 tandem pairs carry more signal | 5: S2 COGs + DMA/NOAA AIS open, verified | 4: per-tile fan-out, chip registration, served residual feature | 5 | 3 | ~30 ships >100 m vs AIS: go if speed RMS < 2 m/s, hour 5 | [rhat27 summary](rhat27/2026-12-05-all-lanes/summary.md), [fliebenseutter summary](fliebenseutter/2026-12-05-unconventional-scan/summary.md) |
| R2 | **S2 speed camera for trucks**: motorway freight index from band-lag streaks | rhat27 C1 | 5 | 3: r = 0.82 vs counting stations (Fisser 2022) but undercounts, so a relative index only | 4: S2 verified; BASt column layout unverified | 4 | 4 | 3 | German Sunday truck ban must show a clear drop, hour 4 | [lane C](rhat27/2026-12-05-all-lanes/lane_C_physics_and_chalk.md) |
| R3 | **Dark vessels, Danish straits**: S1 detections unmatched by DMA AIS | rhat27 B1 | 2: DTU OpenOceanWatch already does this ([DTU](https://www.dtu.dk/english/newsarchive/2026/06/free-tool-reveals-hidden-ships-in-danish-waters)) | 4: Paolo et al. Nature 2024 method | 5: verified | 5 | 4 | 4 | one day S1 × AIS match rate | [lane B](rhat27/2026-12-05-all-lanes/lane_B_maritime_industrial.md) |
| R4 | **GERD storage through clouds**: S1 shoreline + pre-flood DEM hypsometry | rhat27 A1 | 4 | 2: 2–4 m threshold sensitivity vs ~2 m needed | 4: S1/DEM verified; Oroville daily storage (CDEC) verified as anonymous calibration truth; DAHITI needs a login; SWOT unusable for GERD | 4 | 4 | 3 | Oroville: radar-derived storage change vs CDEC, level RMS ≤ ~2 m, hour 3 | [C.md](C.md) |
| R5 | **Central Valley subsidence as a groundwater meter** (OPERA DISP-S1 + GNSS) | rhat27 A2 | 2 | 5: 1.16 m at GNSS station CRCN | 3: Earthdata login | 3 | 3 | 4 | OPERA vs GNSS at 3 stations | [lane A](rhat27/2026-12-05-all-lanes/lane_A_water_climate_land.md) |
| R6 | **Fossil groundwater pumped at East Oweinat**: Landsat thermal energy balance → ET ≈ abstraction (no rain) per pivot, 2013–2026 | fabianfrankwerner (lane A notes) | 3 | 2: model-vs-model only (WaPOR AETI); irrigation efficiency unknown | 4: Landsat C2 L2 `lwir11` verified (20 scenes 2026, 29 in 2013); WaPOR API no key, 2025 raster is 10.1 GB | 3: per-pivot fan-out | 3 | 3 | pivot ET vs WaPOR AETI, hour 3 | [notes](fabianfrankwerner/2026-12-06-lane-scan/notes/lane_A_water_climate_land.md) |

### Notes from fabianfrankwerner (2026-12-06)

- **R1:** a fresh co-located pair is verified, no login needed. Sentinel-2 `S2A_MSIL2A_20261128T102311_R065_T32UPG_20261128T151506` (Great Belt, 8.5% cloud) with DMA `aisdk-2026-11-28.zip`. Prior ship validation (Heiselberg 2019) covers **3 ships** only, so validating hundreds is the contribution. Details: [B.md](B.md).
- **R1 region:** the NOAA MarineCadastre 2025 index returned 404, and so did a HEAD on a 2024 file (2026-12-06). Confirm the InPort `.zst` URL before choosing US waters. DMA works today.
- **R3/R4:** Planetary Computer `sentinel-1-rtc` reports `msft:requires_account: true`, but a signed HEAD returned 200 in another query. Test once before relying on RTC; `sentinel-1-grd` is the fallback.
- **R2:** mean F1 0.74 and r = 0.82 (Fisser 2022) are **[reported]**; the MDPI page returned 403. Read the PDF before quoting.

## Finalists for discussion

1.
2.
3.

## Team decision

Record the final choice in the decision log in `docs/hackathon/PROJECT.md`.
