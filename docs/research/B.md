# Research B: Maritime and industrial activity

**Owner:** `fabianfrankwerner` · **Branch:** `research/fabianfrankwerner/2026-12-06-lane-scan` · **Status:** Phase 1 done (2026-12-06)
**Focus:** maritime activity, AIS/SAR/optical fusion, logistics, industrial indicators
**Full notes:** [fabianfrankwerner/2026-12-06-lane-scan](fabianfrankwerner/2026-12-06-lane-scan/summary.md)

> Each claim is marked **[verified]** (with a link, command or output), **[reported]** (from a source I did not check) or **[speculation]**.

## Idea 1: Kinematic AIS check ("Rainbow Ghosts"): ship speed and heading from one Sentinel-2 image vs AIS

### Surprising inference and intended user
- **What we infer:** one "still" Sentinel-2 image holds every moving ship's speed and heading, because the bands are captured up to about 2 s apart. Comparing this with AIS flags ships whose broadcast does not match the physics.
- **Users and decision:** coast guards, sanctions analysts and insurers deciding which AIS tracks to distrust and which vessel to inspect.

### Observable → method → output
- **Observable:** Sentinel-2 MSI band offsets from B02 **[verified, [Heiselberg 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6651096/)]**:

| Band | Offset from B02 |
|---|---|
| B08 | 0.263 s |
| B03 | 0.527 s |
| B04 | 1.005 s |
| B11 | 1.468 s |
| B12 | 2.085 s |

- **Method:**
  - Detect ships with a B08 threshold over water.
  - Measure sub-pixel phase correlation between bands on each chip, at the bow to avoid wake bias.
  - Velocity = displacement / Δt.
  - Match to AIS interpolated to the image time.
- **Output:** per ship, speed ± σ and heading, the residual against AIS, and a matched / mismatch / no-AIS flag.

### Evidence
- **Heiselberg 2019, *Sensors* 19:2873** (doi:10.3390/s19132873) **[verified]**: image speed vs AIS for 3 ships: 15±1 vs 15 kph; 30±4 vs 25 kph (after wake correction); 29±3 vs 30 kph. The author says many more cases are needed. **Our contribution: hundreds of ships, with error bars.**
- **Global Fishing Watch** calls its Sentinel-2 speed estimates "rough" ([docs](https://globalfishingwatch.github.io/GFW_technical_documentation/files/s2-vessel-detections.html)) **[verified]**. Ai2/Skylight estimate speed with machine learning ([arXiv 2312.03207](https://arxiv.org/abs/2312.03207), preprint) **[reported]**.
- **rhat27 pilot:** 4 of 11 clean fits; the one example clean fit was about 27 kn and is unvalidated. rhat27 separately estimates the shift at 12 kn as only ~0.62 px **[speculation, theoretical]** ([lane B](rhat27/2026-12-05-all-lanes/lane_B_maritime_industrial.md)). The signal is near the noise for slow ships.

### Datasets
| Dataset | Link | License | Spatial/temporal resolution | Coverage | Volume | Access verified? (how, when) |
|---|---|---|---|---|---|---|
| Sentinel-2 L2A | Planetary Computer STAC `sentinel-2-l2a` | Copernicus open | 10 m; every 2–5 days | Great Belt `T32UPG` | ~1 GB/scene; read COG windows | **[verified]** 2026-12-06: `S2A_MSIL2A_20261128T102311_R065_T32UPG_20261128T151506` (8.5% cloud), S2B 2026-11-21 (2.5%) |
| Sentinel-2 L1C | Earth Search `sentinel-2-l1c` | Copernicus open | 10 m | global | same | **[verified]** item `S2A_32UPF_20250612_0_L1C` exists; not on Planetary Computer |
| DMA AIS | `http://aisdata.ais.dk.s3.eu-central-1.amazonaws.com/` (`?list-type=2&prefix=aisdk-2026-11`) | **not checked** | 2–10 s per ship; daily zips | Danish waters, 2006 → 2026-12-02 | ~570–630 MB/day | **[verified]** listing 2026-12-06; daily files Nov 20 – Dec 2 present; 26 columns incl. SOG, COG, Heading, Length, Draught |
| NOAA MarineCadastre AIS | `coast.noaa.gov/htdata/CMSP/AISDataHandler/` | public domain **[reported]** | 1 min | US waters | ~daily zips | **Not working:** 2025 index 404, a 2024 file HEAD 404 (2026-12-06). Check [InPort 77594](https://www.fisheries.noaa.gov/inport/item/77594) |

### Confounders, uncertainty, validation
- **Confounders:**
  - The wake pulls the measured hull centre in a different direction per band.
  - Slow ships shift less than a pixel.
  - Currents (AIS reports speed over ground).
  - Clouds.
  - Errors matching a detection to the wrong AIS track.
- **Uncertainty:** each ship gets a σ from the spread across band pairs, and moored ships give the measured noise floor.
- **Validation:** independent AIS speed and heading at 2–10 s rate. Use a held-out scene date and a second tile.

### Smallest feasibility experiment
- **Experiment:** scene `T32UPG` from 2026-11-28 and DMA AIS for 11-28. Measure about 30 ships longer than 100 m.
- **Completion check:** a scatter of image speed against AIS speed, with RMS and heading error.
- **Go / no-go:** go if speed RMS is below 2 m/s and heading error is below 20°. No-go if RMS is above 3 m/s; then pivot to aircraft or Sentinel-1 Doppler.
- **Result:** not run yet.

### Demo reveal and Chalk's role
- **Demo moment:** play the bands in time order on one ship, and the still image moves over about 2 seconds. Then show image arrows next to AIS arrows, with mismatches in red.
- **Chalk's role:**
  - Feature classes `Vessel(mmsi)` and `Detection(id)`. AIS is joined point-in-time at the exact image time using `offline_query` with input times.
  - A `chalkcompute` Function measures shifts per tile, fanned out with `.defer()` / `gather()`.
  - A Sandbox streams and filters the DMA zips.
  - Expression features: residual, heading error, flag. A windowed 30-day mismatch count per vessel.
  - An online query, "inspect this vessel?" (Chalk docs, not deployed; see [lane C notes](fabianfrankwerner/2026-12-06-lane-scan/notes/lane_C_physics_and_chalk_fit.md#part-2-how-chalk-fits-from-the-chalk-docs-nothing-deployed)).

### Evidence gaps and recommendation
- **Gaps:**
  - DMA licence not checked.
  - Whether L1C keeps more sub-pixel detail than L2A is untested.
  - The novelty of using band lag as an AIS-consistency check is unverified.
- **Recommendation: pursue (lead).** Three independent scans reached this idea. The data is open and overlaps in time and place. The ground truth is dense and independent. The kill test can start in hour 1; COMPARISON R1 sets the go/no-go deadline at hour 5.

---

## Idea 2: Dark-vessel layer: Sentinel-1 SAR detections × DMA AIS

### Surprising inference and intended user
- **What we infer:** ships that the radar sees but that send no AIS.
- **Users and decision:** maritime authorities deciding whom to hail. **Not new in Danish waters** (DTU OpenOceanWatch, [DTU 2026-06](https://www.dtu.dk/english/newsarchive/2026/06/free-tool-reveals-hidden-ships-in-danish-waters)) **[reported here, verified by rhat27]**.

### Observable → method → output
- **Observable:** Sentinel-1 GRD IW VV/VH backscatter.
- **Method:** pretrained xView3 detector ([1st place, code + weights](https://github.com/BloodAxe/xView3-The-First-Place-Solution)), mask fixed structures (wind turbines, bridges) with a median over several dates, match to AIS. The Doppler azimuth shift must be corrected before matching (rhat27).
- **Output:** each detection labelled matched or unmatched, with length.

### Evidence
- **Paolo et al. 2024, *Nature* 625:85** ([doi:10.1038/s41586-023-06825-8](https://www.nature.com/articles/s41586-023-06825-8)) **[verified]**: about 75% of industrial fishing and about 25% of other vessel activity is not publicly tracked.

### Datasets
| Dataset | Link | License | Spatial/temporal resolution | Coverage | Volume | Access verified? (how, when) |
|---|---|---|---|---|---|---|
| Sentinel-1 GRD | Planetary Computer `sentinel-1-grd` | Copernicus open | 10 m; ~daily over DK | global | ~1 GB/scene | **[verified]** 2026-12-06: S1C 12-02 05:24, S1D 12-01 05:32, S1C 11-30 05:40 and 16:52 |
| DMA AIS | see Idea 1 | not checked | | | | **[verified]** 12-02 file present |

### Confounders, uncertainty, validation
- **Confounders:** small boats not required to carry AIS, wind turbines and bridges, azimuth ghosts.
- **Validation:** the AIS match rate; GFW labelled SAR tiles.

### Smallest feasibility experiment
- **Experiment:** S1C 2026-12-02 scene against DMA AIS for 12-02.
- **No story if:** nearly all detections match AIS within about 1 km and ±10 min after masking.
- **Result:** not run.

### Demo reveal and Chalk's role
- **Demo moment:** a radar map with matched ships in green and unmatched in red. It works best as a layer under Idea 1, where the image-derived speed helps explain the unmatched ships.
- **Chalk's role:** GPU detection fanned out per scene, and an unmatched score served per detection.

### Evidence gaps and recommendation
- **Gaps:** false-positive rate unmeasured; GFW dataset IDs unconfirmed.
- **Recommendation: maybe, as a supporting layer only** (prior art).

---

## Ideas reviewed and dropped
- **Kelvin-wake current meter:** wake wavelength λ = 2πV²/g gives speed through water; subtracting AIS speed over ground gives the current ([Haakman et al. 2024, RSE](https://repository.tudelft.nl/record/uuid:78621047-5aa1-40a5-8acd-853e6c8b5800), abstract only). Wakes are often not visible, so this is risky in one day.
- **AIS draught honesty:** no validated satellite method to estimate draught **[reported]**.
- **NO₂ / SWIR hot pixels as an activity index:** about 5.5 km resolution, weather-dominated, low novelty.

## Summary for team selection
| Idea | Surprise | Data ready? | Feasible by cutoff? | Chalk role | Recommendation |
|---|---|---|---|---|---|
| 1 Kinematic AIS check | High | Yes (S2 + DMA, verified 2026-12-06) | Yes, if the kill test passes | Fan-out Function, point-in-time AIS join, served residual | **Pursue (lead)** |
| 2 Dark-vessel layer | Medium (prior art) | Yes | Yes | GPU detection fan-out | Supporting layer |
| Kelvin wakes, draught, NO₂ | — | Mixed | No | — | Drop |
