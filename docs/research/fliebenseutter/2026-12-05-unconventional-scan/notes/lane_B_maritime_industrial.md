# Lane B: Maritime activity, AIS/SAR/optical fusion, logistics and industrial indicators

Scope: unconventional, physics-grounded hackathon ideas buildable in about 15 h (Dec 5 evening to Dec 6 13:00 PT) on data reachable tonight, with Chalk doing substantive compute. Source labels: [PR] peer-reviewed, [PP] preprint, [PROJ] project/industry/news, [SPEC] our speculation or derivation. Facts I could not verify in this session are marked "unverified" and repeated under Gaps.

## Q1. Which 4–6 candidates are credible, surprising and buildable?

### Takeaway
The strongest ideas use physics already in free imagery to give an independent estimate of what a ship's AIS transponder claims: **(1) "Rainbow Ghosts"**, ship velocity from the Sentinel-2 inter-band time lag in a single image, cross-checked against AIS; and **(2) "Doppler Displacement"**, where Sentinel-1 SAR shifts moving ships away from their true position by an amount set by their radial speed, which makes a physics-based AIS lie detector. Both have a signal larger than the measurement error, unlike the oil-tank shadow idea. Industrial thermal hotspots and TROPOMI ship plumes are credible but well-trodden or too coarse for a 15 h demo.

### Cited Findings
- Sentinel-2 MSI acquires its 10 high-resolution bands at different times, with offsets from 0 to about 2.085 s (one secondary summary says up to 2.6 s). Velocity = band-to-band displacement / time offset. Ship estimates are harder than aircraft estimates because wakes move the apparent centroid differently in each band; Heiselberg corrects this by measuring at the bow (half a ship length forward). Validated against AIS. [PR] Heiselberg 2019, *Sensors* 19(13):2873, doi:10.3390/s19132873 — [MDPI](https://www.mdpi.com/1424-8220/19/13/2873), [PMC6651096](https://pmc.ncbi.nlm.nih.gov/articles/PMC6651096/), [DTU Orbit](https://orbit.dtu.dk/en/publications/aircraft-and-ship-velocity-determination-in-sentinel-2-multispect/)
- The Sentinel-2 blue-to-red lag is about 1 s, and it has been used to estimate surface currents — [TU Delft repository](https://repository.tudelft.nl/file/File_f812201f-5c89-42ed-8734-46da2334c419)
- Kelvin-wake wavelengths in Sentinel-2 give ship speed *through water*. Subtracting it from AIS speed *over ground* gives the sea-surface current (Haakman et al. 2024: Strait of Gibraltar, 2 months of imagery, 81 usable Kelvin wakes in 25 images, limited by clouds, revisit time and wake visibility). Deep-water transverse wavelength λ = 2πV²/g. [PR/thesis] — [TU Delft record](https://repository.tudelft.nl/record/uuid:78621047-5aa1-40a5-8acd-853e6c8b5800), [research.tudelft.nl](https://research.tudelft.nl/en/publications/sea-surface-current-estimation-using-optical-satellite-imagery-of/); formula also in [USPTO patent 8437509](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8437509) [PROJ]
- In SAR, a moving ship's Doppler shift moves its image in azimuth away from its wake. The offset ≈ slant range × radial (range-direction) speed / platform speed. AIS-to-SAR matching has to correct for it, and offsets over 2 km are impossible for ships under 40 kn — [MDPI Sensors 2026, 26(3):832](https://www.mdpi.com/1424-8220/26/3/832); Kraemer et al. IEEE TGRS 2018 [PR] [PDF](https://data-ww3.ifremer.fr/BIB/Kraemer_etal_IEEETGRS2018.pdf). A CNN trained on about 30,000 AIS-annotated Sentinel-1 ship chips estimates offset and heading; it is unreliable within 2.5° of the azimuth direction — [DTU Orbit, RSE](https://orbit.dtu.dk/en/publications/ship-velocity-estimation-in-sar-images-using-multitask-deep-learn/) [PR]. Azimuth-offset and Doppler-centroid velocity estimates agree at r = 0.85 (0.97 without outliers) — [CNR working paper](https://iris.cnr.it/retrieve/2543330c-9b3a-4936-9d6a-df410d6eea4a/prod_487541-doc_203022.pdf) [PROJ]
- Steel: Sentinel-2 20 m SWIR thermal-anomaly indices (TAI, NHI) at ArcelorMittal Asturias show R² ≈ 0.7–1.0 against annual crude steel and pig-iron output, 2016–2024 — [preprints.org 202602.1291](https://www.preprints.org/manuscript/202602.1291/v1) [PP]. TransitionZero/Climate TRACE already scale S2/Landsat hotspots to output for 345 BF-BOF plants, calibrated to worldsteel totals; there is no facility-level ground truth — [TransitionZero](https://transition-zero.vercel.app/insights/steel-data-explainer), [S&P Global](https://www.spglobal.com/energy/en/news-research/latest-news/metals/090221-china-steel-output-may-rise-4-7-this-year-missing-co2-emissions-curb-target-transitionzero) [PROJ]. NBER w33619 predicts steel-plant output from pollutants, night lights and temperature at plant-level R² > 0.8 — [NBER](https://www.nber.org/system/files/working_papers/w33619/w33619.pdf) [WP]
- Ship NO2: TROPOMI plumes from individual ships can be attributed with AIS, wind and ship length; mostly the largest container ships — Georgoulias et al. 2020, *Environ. Res. Lett.* [PR] [KNMI](https://www.knmi.nl/research/publications/detection-of-no2-pollution-plumes-from-individual-ships-with-the-tropomi-s5p-satellite-sensor-02980c1a-c757-4c7e-9054-4e5b08ed9a26), [DOAJ](https://doaj.org/article/a209a1823dad477d88e4061b65003b1f). 130 plumes from 119 ships in the eastern Mediterranean in 2019; ozone and effective wind control detectability — [EGU24-16869](https://meetingorganizer.copernicus.org/EGU24/EGU24-16869.html). Automated plume segmentation: Kurchaba et al. — [arXiv 2203.06993](https://arxiv.org/pdf/2203.06993v3.pdf)
- Ship draft or load from satellite: I found no literature. All draft-reading work uses close-range camera images of draft marks (e.g., [Sensors 2024, doi:10.3390/s24175580](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11398030/); [arXiv 2310.07212](https://arxiv.org/abs/2310.07212)).

### Candidate shortlist (one-line reveal → scientific basis → buildability)

| # | Name | Reveal (who needs it, what decision) | Physics | Signal vs. error | 15 h feasibility |
|---|---|---|---|---|---|
| 1 | **Rainbow Ghosts** (S2 band-lag velocimetry + AIS check) | One "still" photo contains motion: we measure every ship's speed and heading from colour fringes and flag ships whose AIS speed or position disagrees. For coast guards, sanctions analysts and insurers: which AIS tracks to distrust. | Band time offset Δt ~1–2 s → displacement → velocity [PR Heiselberg 2019] | 12 kn ≈ 6 m/s → ~6–12 m shift (0.6–1.2 px at 10 m) on a 15–30 px hull; feasible with sub-pixel registration [SPEC estimate] | High: S2 COGs + AIS CSV, CPU/GPU cross-correlation |
| 2 | **Doppler Displacement** (S1 SAR "ship off its own wake" + AIS residual) | SAR physically misplaces moving ships by hundreds of metres. Predict that shift from AIS velocity; a ship whose shift doesn't match was lying about speed or position (spoof check). For enforcement and sanctions screening. | Δaz ≈ R·v_r/V_sat [PR Kraemer 2018; MDPI 2026] | R ≈ 850 km, V ≈ 7.5 km/s ⇒ ~110 m per 1 m/s radial; a 10 kn ship ≈ 300–600 m vs 10–20 m pixels [SPEC derived] | Medium: S1 GRD access + matching; wakes not always visible |
| 3 | **Ships as current meters** (S2 Kelvin-wake STW minus AIS SOG, or minus #1's band-lag SOG with no AIS at all) | Every passing ship is a free ocean-current gauge; useful for routing/fuel and for search-and-rescue drift. | λ_transverse = 2πV²/g [PR Haakman 2024] | λ ≈ 85 m at 12 kn; error depends on wake visibility (only 81 wakes in 25 images) | Medium-low: wakes are rare; a good stretch on top of #1 |
| 4 | **Hidden-fleet confirmation**: GFW unmatched SAR detections re-imaged by S2 within hours + band-lag velocity | A dark detection that is *moving* (not a rock or platform) is far more actionable; confidence for IUU patrol tasking. | #1 + GFW SAR | As #1 | Medium (S1/S2 same-day overlap is rare) |
| 5 | **Furnace Pulse** (SWIR hotspot index at steel/smelter sites, monthly) | Plant-level activity months before official statistics; for commodity desks and sanctions. | SWIR thermal anomaly (TAI/NHI) [PP] | Annual R² 0.7–1.0 but weak monthly ground truth | High, but **not unconventional**: TransitionZero/Climate TRACE already do it |
| 6 | **Ship NO2 fingerprint** (TROPOMI plume + AIS → per-ship NOx proxy, scrubber/fuel-switch compliance) | Which ships emit more than their size predicts. | Plume + wind + AIS [PR] | Only the largest ships; 3.5×5.5 km pixels | Low-medium; heavy, mostly done already |

Rejected: satellite draft/Plimsoll waterline (no literature; at 10 m pixels a freeboard change of a few metres is invisible from nadir; the same trap as the tank-shadow example). Container stack counting and car counting need sub-metre commercial imagery.

### Inferences
- #1 and #2 pass the "uncertainty smaller than the signal" test that killed the oil-tank idea, because ship speeds (5–10 m/s) produce displacements at or above pixel scale. In #2 the displacement is tens of pixels.
- #1 is the most "unexpected": a static photo contains motion. It needs no SAR, and the colour ghosts show the result directly on screen.

### Gaps
- Exact per-band offsets (B2/B3/B4/B8) and Heiselberg's reported ship-velocity RMS vs AIS could not be retrieved (MDPI/PMC/Ifremer blocked fetches). Read Table 1 of the paper before coding. Offsets also differ slightly by detector module (unverified).
- Haakman 2024 accuracy numbers were not retrieved.

## Q2. What free AIS / SAR / optical data can be accessed tonight?

### Takeaway
US AIS (MarineCadastre, daily .zst through 2025) and Danish AIS (aisdata.ais.dk, daily CSV) are free with no account. GFW's API gives global SAR vessel detections, including an AIS-matched flag, after a free token registration. Sentinel-2/-1 have overlapping dates for any 2024–2025 day. Don't bulk-download: pull one AIS day and a few S2 tiles.

### Cited Findings
- **NOAA MarineCadastre nationwide AIS 2025**: daily files, Zstandard (.zst) compressed from 2025, with slightly changed file and field names; AccessAIS tool for date/area subsets; public domain (US gov) — [InPort 77594](https://www.fisheries.noaa.gov/inport/item/77594), [marinecadastre.gov/ais](https://marinecadastre.gov/ais), [data.gov](https://catalog.data.gov/dataset/nationwide-automatic-identification-system-2025), tooling [GitHub ocm-marinecadastre/ais-vessel-traffic](https://github.com/ocm-marinecadastre/ais-vessel-traffic). 2024: [InPort 73064](https://www.fisheries.noaa.gov/inport/item/73064). 1-minute national AIS: [data.gov](https://catalog.data.gov/dataset/national-ais-at-1-minute-intervals).
- **Danish Maritime Authority AIS**: free historical CSV in zip, "continuously updated", at http://aisdata.ais.dk/ — [DMA](https://www.dma.dk/safety-at-sea/navigational-information/ais-data). Free use with source attribution; continued availability not guaranteed — [conditions](https://dma.dk/safety-at-sea/navigational-information/download-data/conditions-for-the-use-of-data). Daily files are about 1.5–1.8 GB (2023, `aisdk-YYYY-MM-DD.csv`) — [blog](https://jordanbell2357.github.io/blog/2023/03/27/Danish-Maritime-Authority-AIS-data-ODV.html). Live AIS web access requires a paid subscription (same DMA pages).
- **Global Fishing Watch API** `public-global-sar-presence:latest` (v5.0/v4.0): Sentinel-1 deep-learning detections of industrial vessels, 2017 to 5 days ago, via 4Wings (`gateway.api.globalfishingwatch.org/v3/4wings/...`, Bearer token). Filter `matched='true'/'false'` separates AIS-matched from dark detections. Length and presence/matching/fishing scores are only in the Data Download Portal — [4Wings docs](https://globalfishingwatch.org/our-apis/documentation/docs/v3/4wings), [interaction example](https://globalfishingwatch.org/our-apis/documentation/docs/examples/interaction/interaction-example2), [product differences PDF](https://globalfishingwatch.org/our-apis/assets/APIs_gfwr_and_Data_Downloads_Products_Differences.pdf), [gfwr](https://github.com/GlobalFishingWatch/gfwr).
- **Paolo et al. 2024**, *Nature* 625:85–91, doi:[10.1038/s41586-023-06825-8](https://www.nature.com/articles/s41586-023-06825-8) [PR]: 2017–2021 S1+S2+AIS+DL; about 72–76% of industrial fishing activity is not publicly tracked, vs 21–30% for other vessel activity. Author correction to the SAR methods: [s41586-024-07123-7](https://www.nature.com/articles/s41586-024-07123-7.pdf).
- **xView3-SAR**: 991 full Sentinel-1 scenes (~29,400×24,400 px), 243,018 verified objects; labels from AIS matching plus analysts; NeurIPS 2022 [PR] — [arXiv 2206.00897](https://arxiv.org/abs/2206.00897v4), download via iuu.xview.us (account; license not stated in results). SARFish extends it with SLC products — [HF](https://huggingface.co/datasets/ConnorLuckettDSTG/SARFishSample/blame/main/README.md), [WACVW 2024](https://openaccess.thecvf.com/content/WACV2024W/CDL/papers/Luckett_The_SARFish_Dataset_and_Challenge_WACVW_2024_paper.pdf). Too large for tonight; use pretrained detectors instead.
- **Pretrained detectors**: Ai2 Skylight Sentinel-1/-2/VIIRS vessel models, open source under permissive licenses, offline F1 80%+ (S1, S2) and 90%+ (VIIRS) — [arXiv 2312.03207](https://arxiv.org/html/2312.03207v2), [Ai2 blog](https://allenai.org/blog/protecting-marine-life-with-ai-192529f8aa15); repos `allenai/vessel-detection-sentinels` (older) and `allenai/rslearn_projects` docs/sentinel2_vessels.md (current, per a 2025 slide; not opened).
- **Prior work, Denmark**: DTU's OpenOceanWatch (3 June 2026) maps satellite ship detections vs AIS in Danish waters (green = matched, red = no AIS, yellow = AIS with no ship); no accuracy figures; code availability unknown — [DTU news](https://www.dtu.dk/english/newsarchive/2026/06/free-tool-reveals-hidden-ships-in-danish-waters).

### Inferences
- Access tonight (from prior knowledge, **unverified this session**): Sentinel-2 L2A COGs via Element84 Earth Search STAC (`https://earth-search.aws.element84.com/v1`, no account) or Microsoft Planetary Computer (`sentinel-2-l2a`, `sentinel-1-grd`, anonymous SAS tokens). Sentinel-1 GRD also via ASF (NASA Earthdata login) and Copernicus Data Space (free account). CC-BY-SA-like Copernicus open licence. Use STAC windowed COG reads, not full tiles.
- Best AIS + S2 overlap: pick a clear-sky 2024–2025 date over a busy US lane (Santa Barbara Channel / LA–Long Beach approaches, Chesapeake, NY Bight) or the Danish straits (Øresund, Great Belt, Skagen). S2 overpass is about 10:30 local; interpolate AIS to the tile sensing time.
- Denmark has a known reference (OpenOceanWatch), so US waters with MarineCadastre are cleaner for novelty. Denmark is fine for validation density.

### Gaps
- AISHub requires contributing a receiver feed (unverified; not researched). Live AIS is not needed anyway.
- Exact aisdata.ais.dk file listing for 2025–2026 could not be fetched (connection reset).
- GFW token: registration is quick but "instant" approval is unverified. Register first thing.

## Q3. Deep dive #1: "Rainbow Ghosts", single-image ship velocimetry from Sentinel-2 band lag, used as an AIS truth check

### Takeaway
The best candidate. Physically, a moving ship lands in a slightly different place in each band, so one image gives speed and heading. That is an AIS-independent measurement. Validate it against AIS for honest ships, then rank ships by AIS-vs-physics disagreement. The demo shows colour-fringed hulls with velocity arrows next to AIS arrows.

### Cited Findings
- Method and validation basis: Heiselberg 2019 (above), [PR], doi:10.3390/s19132873. Offsets 0–2.085 s across the 10 m/20 m bands; the wake biases the centroid, so use a bow or leading-edge estimate — [MDPI](https://www.mdpi.com/1424-8220/19/13/2873).
- Prior authors note that satellite ship speeds were previously available only where Kelvin wakes were visible — same source, via [Kelvin search summary](https://repository.tudelft.nl/record/uuid:78621047-5aa1-40a5-8acd-853e6c8b5800).
- Detector for candidate chips: Ai2 S2 vessel model (F1 80%+) — [arXiv 2312.03207](https://arxiv.org/html/2312.03207v2).

### Inferences (design, [SPEC])
- **Observable → inference → output**: per-band hull position (sub-pixel) → displacement / Δt → velocity vector (SOG proxy) with a covariance → compare with AIS SOG/COG interpolated to the sensing time → residual z-score → flags: (a) AIS speed/heading inconsistent, (b) AIS position offset (possible spoofing, or wrong MMSI matched), (c) no AIS (dark) but moving.
- **Assumptions**: band co-registration error much smaller than the ship displacement; constant velocity over ~2 s; correct per-detector Δt; wake/foam not dominating the centroid.
- **Confounders**: wake and foam (use the B8 NIR bow edge and a masked hull), sun glint, clouds and shadows, moored ships (velocity ≈ 0, a useful null control), small boats (< 30 m: too few pixels), heading near the along-track direction (still fine: the offset is 2-D).
- **Error budget**: 10 m pixels; sub-pixel phase correlation on a 20–30 px hull might reach 0.1–0.2 px ≈ 1–2 m, so with Δt ≈ 1–2 s the speed error is ≈ 0.5–2 m/s (1–4 kn) vs typical 10–20 kn transits. Signal-to-noise ≈ 3–10. **Moored ships give an empirical noise floor for free.**
- **Smallest falsifying experiment (2–3 h)**: one S2 tile over a busy lane plus that day's AIS. Detect about 30 ships > 100 m, estimate velocity, match by nearest AIS (time-interpolated). Pass if the speed RMS vs AIS is < 2 m/s, heading error is < 20°, and moored ships read ≈ 0. If the RMS is > 3 m/s, pivot to Kelvin wakes or to #2.
- **Validation target**: AIS SOG/COG for matched ships (n ≥ 50 across 3–5 tiles); moored/anchored ships as the zero reference.
- **Demo**: map with S2 true colour; click a ship → zoomed RGB showing the "rainbow ghost" fringes, measured velocity arrow (with uncertainty cone) vs AIS arrow; a sidebar ranking "physics disagrees with transponder" cases. Stretch: Kelvin-wake speed-through-water → surface-current vectors (#3).
- **Chalk role**: a feature pipeline over a batch of S2 tiles × dates (STAC query → windowed COG reads → detection on GPU functions → per-chip sub-pixel registration of up to 10 bands → AIS join, a heavy pandas/duckdb interpolation of about 1 GB/day of AIS). A scaling group fans out per tile/date. Detection inference, band registration and AIS interpolation are each substantive compute.
- **Fallback**: if band-lag noise is too high, show aircraft (much faster, an obvious effect; Heiselberg did aircraft too) as proof of physics, and keep ships for long, fast vessels only.
- **Opportunity**: Heiselberg showed feasibility; I found nobody using it at scale as an **AIS consistency/spoofing check**. Separate observation (kinematic mismatch) from motive (spoofing vs bad GPS vs wrong MMSI match).

### Gaps
- Heiselberg's quantitative ship accuracy and exact Δt per band pair are unverified here.
- L2A resampling may smear sub-pixel information; L1C may be better (unverified).

## Q4. Deep dive #2: "Doppler Displacement", a SAR physics AIS lie detector

### Takeaway
Sentinel-1 places a moving ship hundreds of metres from where it actually is, with the shift set by its radial speed. Predict that shift from the AIS-reported velocity and compare it with where the SAR detection is. Honest ships line up and inconsistent ones stand out. Dark ships (no AIS) still get a radial-speed estimate when their wake is visible. Larger signal than #1, but heavier data handling.

### Cited Findings
- Offset ≈ slant range × radial speed / platform speed; must be compensated for AIS–SAR matching; > 2 km impossible for ships under 40 kn — [MDPI Sensors 2026](https://www.mdpi.com/1424-8220/26/3/832), [Kraemer et al. 2018 PDF](https://data-ww3.ifremer.fr/BIB/Kraemer_etal_IEEETGRS2018.pdf) [PR].
- CNN on 30k AIS-annotated S1 chips estimates offset and heading; fails within 2.5° of azimuth — [DTU Orbit](https://orbit.dtu.dk/en/publications/ship-velocity-estimation-in-sar-images-using-multitask-deep-learn/) [PR].
- AIS–SAR matching uncertainty grows with the time gap; AIS data is often wrong or lost — [search summary of matching literature](https://www.mdpi.com/1424-8220/26/3/832).
- GFW SAR detections (with matched/unmatched flag) give a ready-made detection layer — [4Wings](https://globalfishingwatch.org/our-apis/documentation/docs/v3/4wings).

### Inferences ([SPEC])
- **Signal**: R ≈ 800–950 km (IW), V ≈ 7.5 km/s ⇒ ≈ 110–125 m of azimuth shift per 1 m/s radial speed. A 10 kn ship moving fully in range shifts ≈ 600 m, versus a 10 m GRD pixel and roughly tens of metres of detection error. Signal-to-noise ≫ 10.
- **Pipeline**: S1 GRD scene → CFAR or Ai2/xView3 detector → AIS interpolated to the burst time → predicted displaced position = AIS position + R·v_r/V along azimuth → Hungarian matching → residual. Wake-line Radon transform on chips gives the "true" track for the dark-ship radial speed.
- **Falsifier**: on one scene, show that matching with the Doppler correction raises the match rate or cuts the median residual by > 3× vs naive matching. If not, the physics or timing is wrong.
- **Confounders**: AIS timestamp latency, burst timing, ships turning, the GRD geolocation (~10 m), azimuth ambiguities ("ghost" copies near bright ships; a nice second-order physics reveal), wakes visible only in calm, low-wind seas.
- **Demo**: an animation sliding each ship from its AIS position to its "radar-seen" position; outliers highlighted. **Chalk**: SAR scene tiling + GPU detection + large AIS interpolation/matching jobs fanned out per scene.
- **Fallback**: use GFW's precomputed detections (lat/lon only) + MarineCadastre AIS; still compute predicted Doppler offsets from AIS velocity and scene geometry (needs orbit/heading from the scene metadata).
- **Opportunity**: Doppler compensation is known as a nuisance correction for matching. Reframing it as a **consistency test for transponder honesty** is the contribution. GFW/Paolo 2024 classify matched/unmatched but don't test kinematic consistency.

### Gaps
- Whether GFW detections are reported at the SAR-displaced or corrected location is unknown; this matters for the fallback.
- S1 GRD tonight: Planetary Computer/ASF access is from prior knowledge, unverified. Scenes are ~1 GB; use windowed COG reads (Planetary Computer GRD is COG, unverified).
- No direct accuracy figure for Doppler-based radial speed from GRD retrieved.

## Q5. Recommendation and risks

### Takeaway
Build #1 (Rainbow Ghosts) as the core: lowest data friction, an intuitive visual, a physics-only validation against AIS, and a moored-ship null test. Add the #2 Doppler check or the #3 Kelvin current map as a stretch layer if time allows. Avoid draft/load estimation, which repeats the tank-shadow failure.

### Cited Findings
- Band-lag feasibility [PR] — [Heiselberg 2019](https://www.mdpi.com/1424-8220/19/13/2873); SAR Doppler offset [PR] — [Kraemer 2018](https://data-ww3.ifremer.fr/BIB/Kraemer_etal_IEEETGRS2018.pdf); dark-fleet context [PR] — [Paolo 2024](https://www.nature.com/articles/s41586-023-06825-8); closest deployed product (detection vs AIS colour-coding, no kinematics) [PROJ] — [OpenOceanWatch/DTU](https://www.dtu.dk/english/newsarchive/2026/06/free-tool-reveals-hidden-ships-in-danish-waters).

### Inferences
- Timeline: h0–2 data plumbing (STAC + one AIS day); h2–5 detection + band registration on one tile, then the falsifier; h5–10 scale out on Chalk over 5–20 tiles and the AIS join; h10–14 UI + flags; h14–15 pitch. Go/no-go at h5 on the speed RMS.
- Claims language: report "kinematic inconsistency between physics and transponder", not "spoofing". Motive interpretation is out of scope.

### Gaps
- No direct confirmation of how many clear S2 scenes with dense AIS exist on a single 2025 date; check the STAC cloud-cover filter first.
