# Research B: Maritime and industrial activity

Researcher: Lane B. Date: 2026-12-05 (checks run ~22:40 UTC). Scratch: [`scripts/laneB/`](scripts/laneB/) (scripts only; data, PDFs and query outputs were not committed) (scripts `cog.py`, `find_ships.py`, `shift.py`, `rtcscan.py`, `peek_zip.py`, `tiffpeek.py`; query outputs `s1_dk.json`, `s2_dk.json`, `dma_2025.xml`, `dma_readme.txt`).

**Headline data finding [verified]:** Denmark gives us the rare combination we need for maritime fusion. It has free, full-rate AIS that is **current to 2026-12-02** and can be listed and range-read anonymously. Sentinel-1C and 1D cover the same waters **every day** (134 GRD scenes over the Danish straits in Nov 2026), and Sentinel-2 L2A COGs are public. AIS ground truth plus SAR/optical overlap is ready today with no accounts.

---

## Idea 1: Who is dark in the Danish straits? SAR vessel detections vs. live AIS (FINALIST)

### Surprising inference and intended user
On each Sentinel-1 pass, a vessel-sized radar target that no AIS track can explain is either (a) a vessel not broadcasting AIS, or (b) a quantified detector error. Our nightly map gives the count, size and location of non-broadcasting vessels in one of the world's busiest chokepoints, and each one carries a calibrated probability. The users are maritime authorities, cable and pipeline protection teams, insurers and researchers. The decision it improves is where to send patrol or inspection effort. Physical observation: "radar target of length L, at position x, with no AIS match". Interpretation of motive (shadow fleet, sanctions, sabotage) is out of scope and must be kept separate [speculation that users want it].

### Observable -> method -> output
- Sentinel-1 IW VV/VH backscatter. A ship is a bright point on dark sea. Detection uses CFAR (two-parameter, as in GFW) plus a CNN false-positive and length filter.
- DMA AIS positions are interpolated to the SAR timestamp. **The match must correct the SAR moving-target azimuth shift.** A ship's radial velocity v_r shifts it along the azimuth by about (R/V)*v_r. For S1, R/V is roughly 110-125 s [speculation: my calculation from nominal R≈800-950 km and V≈7.5 km/s], so 3 m/s of radial speed shifts the target about 350 m. AIS gives us v_r, so we can predict the shift.
- Output: per detection {matched MMSI or "dark"}, match score, SAR length estimate, plus persistence (fixed infrastructure such as wind turbines recurs at the same place on every pass and gets filtered). Aggregated into dark-vessel density maps and time series.

### Evidence
- Paolo et al. 2024, *Nature* 625:85-91, https://doi.org/10.1038/s41586-023-06825-8 [verified: opened the PDF, peer-reviewed]. Findings: 72-76% of industrial fishing vessels and 21-30% of transport/energy activity are not publicly tracked. Recall is >95% for vessels >50 m, ~80% for 25-50 m, and falls steeply below 25 m. The CFAR uses a 600 m window and recall drops for vessels <1 km apart. The presence/length CNN reached F1 0.97 and length R² 0.84 (RMSE 21.9 m). Azimuth "ghost" ambiguities a few km away are a known false-positive source. The paper reports that its probabilistic AIS-SAR matching beats speed/course interpolation.
- Kroodsma et al. 2022, *Sci. Rep.* 12:21004, "Revealing the global longline fleet with satellite radar" [reported: cited in Paolo, not opened]. It describes the matching algorithm. Code: https://github.com/GlobalFishingWatch/paper-longline-ais-sar-matching [verified: HTTP 200].
- xView3-SAR (Paolo et al., NeurIPS 2022 Datasets & Benchmarks, arXiv 2206.00897) [reported]: 991 S1 scenes, 243,018 labelled objects. The 1st-place model is https://github.com/BloodAxe/xView3-The-First-Place-Solution [verified repo exists; holdout score 0.6177 is reported].
- GFW detection code: https://github.com/GlobalFishingWatch/paper-industrial-activity [verified: HTTP 200].

### Datasets
| Dataset | Link | License | Spatial/temporal res | Coverage | Volume | Access verified? how, when |
|---|---|---|---|---|---|---|
| DMA AIS (Denmark) | http://aisdata.ais.dk (S3 `aisdata.ais.dk.s3.eu-central-1.amazonaws.com`) | Free, Danish PSI terms. DMA gives no accuracy guarantee [reported: dma.dk policy page] | Full message rate, all classes. 26 columns incl. MMSI, SOG, COG, heading, ship type, length/width, **Draught**, destination | Danish waters plus Skagerrak/Kattegat/W. Baltic, 2006 to 2026-12-02 | ~480-630 MB zip per day (2026-12-02: 629,233,918 B) | **Yes**. Anonymous S3 ListObjectsV2 (prefix `aisdk-2026`: 336 keys, last `aisdk-2026-12-02.zip`). Range-read the first 256 KB of that zip and inflated it in Python: 15,791 CSV rows covering 00:00:00-00:01:11 UTC, header and values parse. README fetched (`dma_readme.txt`). 2026-12-05 |
| Sentinel-1 GRD (S1C, S1D) | Planetary Computer `sentinel-1-grd` | Copernicus free/open | 10 m pixel (~20 m resolution), several passes per day | Global coastal; over DK every day | ~134 scenes over bbox 10-13E, 54.5-57.8N in Nov 2026; each 26715×16679 uint16 per pol | **Yes**. STAC search, then anonymous SAS token, then a 16 KB range read of `S1C_IW_GRDH_1SDV_20261202T052402..._0152E9` iw-vv.tiff. Parsed IFDs: 26715×16679 with 5 overviews, tiled 1024, **ZSTD** compression (needs `zstandard`/GDAL) |
| Sentinel-1 RTC | PC `sentinel-1-rtc` | Free (PC terms) | 10 m UTM float32, deflate + predictor 3 | Same; lags ~10 days (latest seen 2026-11-25) | 28938×20602 per pol | **Yes**. Decoded full-res tiles in pure Python from `S1C..._20261125T053150..._rtc` VV. Sea median -17 to -20 dB. Bright local maxima (>13 dB above median) per 512² tile: 0/27/81/149 depending on tile. These are raw pixel maxima, not clustered vessels |
| GFW SAR training tiles | https://doi.org/10.6084/m9.figshare.24309469 | Not stated in figshare API (null). GFW data is generally CC BY-NC 4.0 [reported] | 80×80 px dual-pol tiles with labels | Global | `detection_tiles.zip` 143 MB, `feature_tiles.zip` 18.6 GB | Listing verified via figshare API, files not downloaded |
| GFW API SAR presence (`public-global-sar-presence`) | https://globalfishingwatch.org/our-apis/ | CC BY-NC 4.0, non-commercial, **token required** | Per-detection, 72 h latency [reported] | Global coast | n/a | **Application required** (free registration by a human teammate; we did not create an account). Useful only as an independent comparison |
| NOAA MarineCadastre AIS (US) | https://coast.noaa.gov/htdata/CMSP/AISDataHandler/2024/ | US public domain [reported] | 1-min downsampled | US EEZ | ~300 MB zip per day | Listing verified: full 2024 (`AIS_2024_12_31.zip` 305,885,964 B). `/2025/` path returns 404 (2025 data may be elsewhere, InPort 77594). **Fallback only**: older and downsampled |
| AISHub | aishub.net | Data-sharing membership (must contribute a receiver) [reported] | Live | Volunteer | n/a | Not usable in time |

### Confounders, uncertainty, validation
- Confounders: (1) wind turbines, bridges (Great Belt, Øresund), buoys and platforms. Remove with a persistence mask built from many passes plus coast/OSM masks. (2) Azimuth ghosts from bright targets, km-scale and fixed per sub-swath [verified in Paolo]. (3) Vessels <15 m are mostly undetected and are not required to carry AIS, so "dark" must be restricted to length >25-30 m. (4) Doppler azimuth shift breaks naive nearest-neighbour matching (Idea 2 turns this into a signal). (5) AIS gaps from DMA shore-station coverage, and Class B. (6) High sea state lowers small-vessel detection.
- Uncertainty vs. signal: the quantity that matters is the count of unmatched vessels >30 m per pass. Calibrate the false-positive rate on AIS-dense lanes, where nearly all large ships broadcast (SOLAS). The dark fraction is credible only if it exceeds the false-unmatched rate measured on held-out AIS-heavy areas.
- Independent validation: (a) the recall-vs-length curve on AIS-matched ships, compared against Paolo's >95% for >50 m; (b) **mask-out test**: hide 10% of MMSIs from the AIS feed, and the pipeline must flag those detections as dark; (c) spatial holdout (calibrate in Kattegat, test in W. Baltic); (d) optional comparison against GFW API detections if a teammate registers.

### Smallest feasibility experiment
One S1 pass (e.g. 2026-12-01 05:32 UTC S1D descending) plus `aisdk-2026-12-01.zip`, filtered to ±10 min. Run CFAR, match with the Doppler correction, and report the matched fraction for AIS ships >50 m. **Disproof**: if fewer than ~85% of AIS ships >50 m get matched, the pipeline is not reliable enough to call anything "dark". Completion check: a printed table of matched/unmatched by length bin. **Run so far:** data access for both sources is verified, and the RTC full-res decode and bright-target pass ran (see table). The end-to-end match has not been run (needs one full 630 MB AIS day plus clustering).

### Demo reveal and Chalk's role
- Reveal: a map of the Danish straits with AIS tracks in grey, SAR detections snapped to tracks in blue, and red "unexplained" targets with a length estimate. A slider moves through each S1 pass in Nov-Dec 2026. Clicking a target shows its SAR chip, the nearest AIS candidates with the Doppler-predicted offset arrow, and its match probability.
- Chalk: (1) a scaling group or GPU functions run tile-level detection (CFAR plus CNN from the GFW tiles or the xView3 model) over ~130 scenes per month at ~1-2 GB/scene; (2) sandboxes stream-decompress daily DMA AIS (~4-5 GB CSV/day [speculation: estimated from the compression ratio]) into per-pass windows; (3) the feature engine holds per-detection features (interpolated AIS candidates, predicted azimuth shift, length agreement, persistence count, distance to lane) and serves the match/dark score. Extra context such as AIS ship type, length, persistence and lane geometry is exactly what turns a "bright pixel" into a calibrated "dark vessel".
- Fallback: a single strait (Great Belt or Øresund) and one week of passes; RTC (deflate) instead of GRD.

### Evidence gaps and recommendation
**Pursue.** Primary methods and code are verified, and data access is verified for both sources. It is a replication of GFW in a new place, with near-real-time currency and fully open AIS (GFW uses commercial ORBCOMM/Spire). Our contribution is an open, reproducible, current pipeline plus the Doppler-aware matching and an honest error budget. Gap: Danish-water false-positive rate (turbines, bridges) is still unquantified.

---

## Idea 2: Orbital speed trap. Ship velocity from physics in the imagery, checked against AIS (FINALIST; best merged into Idea 1)

### Surprising inference and intended user
A single satellite image contains the vessel's **speed and heading**, from three independent physical effects: (a) Sentinel-2 bands are recorded up to ~1-2.6 s apart, so a moving ship sits at a different place in each band; (b) in SAR, a moving ship is displaced from its wake by Doppler; (c) S2A/S2B/S2C now sometimes image the same tile ~10 minutes apart. This lets us give dark vessels a velocity and destination, and **audit AIS** (AIS says 0 kn but the image shows motion, or the reported SOG/COG disagrees, which points to spoofing or errors). Users are the same as Idea 1, plus enforcement of speed-reduction zones (emissions or marine mammals).

### Observable -> method -> output
- S2 parallax: centroid of the ship in B02 (t=0), B08 (0.263 s), B03 (0.527 s), B04 (1.005 s). A linear fit of position vs. time gives the velocity vector. Delays are from Table 1 of Heiselberg & Heiselberg 2021 (S2-B MSI) [verified: PDF text; the table parse was garbled but the ordering is consistent with the stated 0.527 s green-blue gap and the 2.586 s full span].
- S1: the ship-to-wake (or ship-to-AIS-predicted position) azimuth offset ≈ (R/V)·v_r gives the radial velocity.
- Multi-satellite tandem: S2B at 10:25:44 and S2A at 10:35:56 UTC on 2026-09-22 over tile 32UPF [verified: STAC timestamps], giving a ~612 s baseline.
- Output: per-ship (v, heading, σ_v) compared with AIS SOG/COG.

### Evidence
- Heiselberg 2019, *Sensors* 19(13):2873, https://doi.org/10.3390/s19132873, "Aircraft and ship velocity determination in Sentinel-2 multispectral images". Validated against AIS/ADS-B, and the paper notes that ship wakes complicate the velocity estimate [reported: abstract via search; MDPI/PMC returned 403/captcha].
- Heiselberg & Heiselberg 2021, *Remote Sens.* 13:3016, https://doi.org/10.3390/rs13153016 [verified: PDF from orbit.dtu.dk]. Band delays as above. Within-band position scatter <~10 m over 2.586 s gives ~4 m/s velocity uncertainty for aircraft. That is fine for planes at 100-300 m/s but **comparable to ship speeds**, which is the key honest constraint.
- Kang & Kim 2019, IEEE JSTARS, "Ship velocity estimation from ship wakes detected using CNNs" (azimuth offset vs AIS and ATI) [reported].
- DTU, *Remote Sensing of Environment*, "Ship velocity estimation in SAR images using multitask deep learning": 30,000 AIS-annotated S1 chips, 1.1 m/s accuracy, fails within 2.5° of azimuth [reported: search snippet, not opened].

### Datasets
Same as Idea 1, plus S2 L2A COGs: Earth Search `sentinel-2-l2a` (`sentinel-cogs` S3, public, CC-BY-SA-like Copernicus terms). 185 L1C scenes with <5% cloud over 10.5-12.8E, 55-56.5N for Apr-Sep 2026 [verified: STAC `numberMatched`]. Dec scenes over Denmark will be cloudy, so use summer/autumn 2026, where DMA AIS also exists. L1C on S3 is requester-pays [reported]; L2A works for parallax.

### Confounders, uncertainty, validation
- **Signal vs. uncertainty (the inspiration-style check)**: a 12 kn ship (6.2 m/s) moves 6.2 m = **0.62 px** between B02 and B04. Centroid noise of ~0.1-0.3 px for a 100 m ship gives σ_v ≈ 1-3 m/s (2-6 kn) [speculation: my estimate]. That resolves "moving vs stopped" and "fast ferry vs tanker" but **not** 1-2 kn speed-limit compliance from a single S2 image. Tandem (612 s): 10 m positional error gives σ_v ≈ 0.02 m/s, which is easily enough. S1 Doppler: ~110 m per m/s of radial velocity, which is a large signal.
- Confounders: wakes and whitecaps shift visible-band centroids (Heiselberg 2019). NIR (B08) sees the hull/superstructure differently from the visible bands. Wind turbines are static (good null test). Cloud. Only the radial component is visible in SAR.
- Validation: DMA AIS SOG/COG interpolated to the image time. Static-object null test (turbines and bridge pylons must give 0 ± σ).

### Smallest feasibility experiment (partly run)
Run on S2C L2A tile 33UUB, 2026-09-27 10:25 UTC (Øresund/Køge Bay): `find_ships.py` (B08 overview, 80 m) gave 33 isolated bright-on-water candidates. `shift.py` measured intensity-weighted centroids in B02/B08/B03/B04 on full-res tiles fetched by HTTP range. **Result (11 candidates):** about 4 gave clean, self-consistent linear fits (residual 0.7-8 m), e.g. one target moved -1.37 px in B04 with residual 0.7 m, i.e. 13.9 m/s (27 kn, fast-ferry-like, *unvalidated*). Several others gave implausible 45-210 kn with 20-66 m residuals, which means multi-object chips, wake contamination, or B08 morphology bias. **Conclusion:** the naive method is noisy. A robust version needs chip cross-correlation in visible bands only (B02/B03/B04), wake masking, and an AIS check. AIS comparison not yet run (needs `aisdk-2026-09-27.zip`, ~600 MB). Disproof test: if the median |v_S2 - SOG_AIS| > 3 m/s for ships >100 m, drop single-image S2 speed and keep only tandem/SAR.

### Demo reveal and Chalk's role
Clicking a ship shows a "rainbow" ghost: the B02/B03/B04 positions as coloured dots, the fitted arrow, and the AIS arrow beside it, with σ shown. Chalk: GPU function for chip extraction and sub-pixel registration across thousands of ships and scenes. The feature engine joins image-velocity features to AIS-track features. An AIS-consistency score (|Δv|/σ) is served as a feature. Fallback: tandem pairs plus SAR Doppler only.

### Evidence gaps and recommendation
**Maybe, as a module of Idea 1** (gives dark vessels a velocity, and the AIS-audit angle is the surprise). May overlap Lane C ("unconventional physics observables"), so coordinate. As a standalone, the single-image S2 speed is the weak link (signal ~ noise for slow ships).

---

## Idea 3: Blast-furnace heartbeat. SWIR hotspots as plant-level steel output (candidate)
- **Inference/user:** a plant's operating rate from Sentinel-2 B11/B12 (and Landsat 8/9 SWIR) hot-pixel counts over BF/BOF units, ahead of official statistics. Users: commodity analysts, emissions MRV.
- **Evidence:** a 2026 preprint (Preprints.org 202602.1291; ES/FR/DE BF-BOF plants 2016-2024; R² ~0.7-1.0 vs annual crude-steel output) [reported: page returned 403, not peer-reviewed]. TransitionZero/Climate TRACE methodology uses S2/Landsat SWIR hotspots [reported]. NBER w33619 uses ML on pollutants, night lights and temperature, with plant-level R² > 0.8 [reported].
- **Data:** S2 L2A B11/B12 on Earth Search (verified B12 COG header: 5490² px, deflate, for 33UUB 2026-09-27; generic access only). Ground truth is only annual plant or monthly national (worldsteel) data, which makes **monthly plant-level validation weak**.
- **Uncertainty vs. signal:** 5-day revisit with clouds gives a handful of clear looks per month. Detecting a furnace being idled (on/off) is credible; ±5% monthly output is likely not.
- **Recommendation: maybe.** Visually strong, but the result is hard to check within 20 h and the method is already commercial (TransitionZero, Kayrros).

## Idea 4: Port queue / anchorage congestion index from S1 (candidate; reuses Idea 1)
- Count stationary vessels in anchorage polygons per S1 pass and validate against AIS nav-status "At anchor" in the DMA data. Reveal: waiting-time and queue index as a trade-flow proxy. Data verified (same as Idea 1). Prior work: many commercial AIS-based indices [reported]. Danish ports have modest congestion, so the economic signal is weak here. **Maybe**, as a second tab of the Idea 1 demo.

## Idea 5: Laden vs ballast from imagery (dropped)
- Freeboard changes of a few metres are below S2's 10 m pixel. SAR length/shape does not encode draft credibly [speculation]. DMA AIS has a self-reported **Draught** field [verified column], but checking it would need a physical method we could not find evidence for. **Drop.**

## Idea 6: TROPOMI NO2 / methane plumes as activity proxies (dropped for this lane)
- NO2 port/industrial activity proxies are well established (COVID lockdown studies) [reported]. They are 3.5-5.5 km resolution, weather-confounded and low surprise. Methane plumes (EMIT, Carbon Mapper) are heavily covered by existing portals and closer to Lane A/C. **Drop** in favour of Ideas 1-2.

---

## Summary for team selection
| Idea | Surprise | Data ready? | Feasible by cutoff? | Chalk role | Recommendation |
|---|---|---|---|---|---|
| 1 Dark vessels, Danish straits (S1 × DMA AIS) | High (live "unexplained" ships, calibrated) | **Yes, verified**: DMA AIS to 2026-12-02 (anonymous S3), S1C/S1D daily (PC, no account) | Yes for 1 strait × 1-2 weeks; the GFW method and code exist | GPU/scaling detection over ~130 scenes/mo; AIS streaming; feature engine for match/dark score served | **Pursue (top)** |
| 2 Orbital speed trap (S2 parallax, S1 Doppler, tandem) | High (AIS audit, velocity of dark ships) | Yes (S2 L2A COG + AIS verified) | As a module: yes. Single-image S2 speed is noisy (prelim run) | Sub-pixel chip registration at scale; AIS-consistency feature | **Maybe, merge into 1** (check Lane C overlap) |
| 3 Steel SWIR hotspots | Medium | S2 yes; ground truth weak (annual) | Partly | Hotspot extraction over plants × years | Maybe |
| 4 Anchorage queue index | Low-medium | Yes (same as 1) | Yes | Same pipeline | Add-on to 1 |
| 5 Laden/ballast | — | — | No physical basis | — | Drop |
| 6 NO2 / methane | Low | Yes | Yes | Light | Drop (lane overlap/low surprise) |
