# Research C (rhat27): GERD storage through the rainy-season clouds

**Owner:** `rhat27` · **Branch:** `research/rhat27/gerd-lane-file` · **Status:** finalist candidate, researched 2026-12-05
**Focus:** reservoir storage from Sentinel-1 shoreline + pre-flood DEM hypsometry (originally candidate A1 in the rhat27 all-lanes scan)

> Claims are marked **[verified]** (link, command or output), **[reported]** (source not checked) or **[speculation]**.
> Full background: [rhat27 lane A note](rhat27/2026-12-05-all-lanes/lane_A_water_climate_land.md#idea-1-gerd-reservoir-storage-seen-through-the-rainy-season-clouds-finalist). The earlier lane C note (physics observables + Chalk capability checks) is now in [rhat27/2026-12-05-all-lanes/lane_C_physics_and_chalk.md](rhat27/2026-12-05-all-lanes/lane_C_physics_and_chalk.md).

## Idea 1: GERD storage through the rainy-season clouds (S1 shoreline + pre-flood DEM hypsometry)

### Surprising inference and intended user
- **What we infer that people don't expect from satellite data:**
  - The Grand Ethiopian Renaissance Dam (GERD) reservoir fills in July–September, when Sentinel-2 is almost blind: tile 36PYT had **0, 2 and 1** clear scenes in Jul, Aug and Sep 2025 [verified].
  - Sentinel-1 radar sees through the clouds. Combined with a terrain model recorded *before the valley flooded*, every 6-day radar pass becomes a storage estimate in km³, with error bars and no in-situ data.
  - That gives an independent storage ledger in a dispute where Ethiopia, Sudan and Egypt publish conflicting numbers.
- **Who would use it and what decision it changes:** downstream reservoir operators, for example at Roseires and Sennar in Sudan or at the High Aswan Dam, plus Sudan's flood early warning. They need to know how much water is held back this season, and when the dam reaches full supply level and starts spilling.
  - Analysts and journalists need the same numbers, independent of any government.

### Observable → method → output
- **Observable:**
  - Reservoir water extent from Sentinel-1 backscatter (open water is dark).
  - Sentinel-2 NDWI when the sky is clear.
  - Copernicus GLO-30 terrain model (TanDEM-X 2011–2015, before impoundment began in 2020) [reported, standard COP-DEM documentation].
- **Method:**
  1. Build the storage curve, level → area and volume, from the terrain model.
  2. Measure the water area in each Sentinel-1 scene, keeping only water connected to the dam.
  3. Invert area → level → volume.
  4. Calibrate on a reservoir with measured storage (Lake Oroville), then check against the reported GERD milestones.
  5. AI step (planned): a radar water-segmentation model, compared against an Otsu-threshold baseline [speculation until tested].
- **Output:** a storage time series (km³) at a 6-day cadence with an uncertainty band, covering the 2020–2026 filling seasons, plus the date the reservoir reached about 640 m.
- **Assumptions:**
  - The terrain model shows the bare valley. It is a surface model, so tree canopy biases it high.
  - The reservoir is a level water surface.
  - The radar water mask is not degraded by wind roughening or flooded vegetation.

### Evidence
- **Primary papers:**
  - Cooley, Ryan & Smith 2021, *Nature*, [doi:10.1038/s41586-021-03262-3](https://doi.org/10.1038/s41586-021-03262-3). 57% of seasonal surface-water storage variability sits in managed reservoirs [verified: abstract; DOI checked on Crossref].
  - 2026 GERD first-filling paper, https://www.nature.com/articles/s43247-026-04201-8. It reconstructs GERD levels from Sentinel-1, Sentinel-2 and Jason-3 [reported: authors' blog; the paper redirected to a login].
  - EGU26-8732 (https://meetingorganizer.copernicus.org/EGU26/EGU26-8732.html) converts extent to volume for GERD and finds SWOT LakeSP performs poorly there (IoU ≈ 0.33) [reported].
  - *Remote Sensing* 2021, 13(4):711. A Sentinel-1 estimate of +3.584 bcm, Jul–Nov 2020 [reported: search snippet].
- **Prior art, stated openly:** extent→volume for GERD has been done, so this is not a first.
  - **Our angle:** an independent, through-cloud, near-real-time ledger with explicit error bars.
  - **Proof:** the method is calibrated in public on a reservoir with measured storage before it is applied to GERD.
- **Existing implementations:** DAHITI (level and area, no GERD volume), Hydroweb, G-REALM. None found publishes an open DEM-hypsometry GERD volume series at radar cadence [speculation: not searched exhaustively].
- **Our scripts:** in [rhat27/2026-12-05-all-lanes/scripts/](rhat27/2026-12-05-all-lanes/scripts/).
  - `laneA/hyps2.py`: storage curve.
  - `laneA/s1area.py`: S1 area → level → volume.
  - `laneA/s2area.py`: S2 cross-check.
  - `validation/cop.py`: reads the DEM's frozen water line from public COG tiles.
  - `validation/dbf.py`, `validation/rzip.py`: read SWOT lake polygons from Zenodo.

### Datasets
| Dataset | Link | License | Spatial/temporal resolution | Coverage | Volume | Access verified? (how, when) |
|---|---|---|---|---|---|---|
| Sentinel-1 RTC (VV/VH COG) | [Planetary Computer `sentinel-1-rtc`](https://planetarycomputer.microsoft.com/api/stac/v1) | Copernicus open | 10 m; 6-day effective coverage over GERD in 2025 | global land, 2014– | ~1–2 GB per scene at full res; overviews much smaller | **Yes**, 2026-12-05. 129 items in the bbox Jan–Nov 2025, 43 in Jul–Sep 2025; 4 scenes read at 1/8 res with an anonymous SAS token |
| Copernicus DEM GLO-30 | `s3://copernicus-dem-30m` (AWS open), also PC `cop-dem-glo-30` | Copernicus DEM licence (free, attribution) | 30 m, single epoch 2011–15 | global | 4 tiles × ~40 MB for GERD | **Yes**, 2026-12-05. Tiles N09–N11 × E034–E036 read. **No flattened water over GERD** (Blue Nile channel ~507 m), so the whole basin is usable |
| Sentinel-2 L2A | [Earth Search `sentinel-2-l2a`](https://earth-search.aws.element84.com/v1) | Copernicus open | 10–20 m, 5-day | global | 6 tiles per date | **Yes**: dry-season cross-check (2025-12-24 NDWI → 1573 km²) |
| **CDEC Lake Oroville (calibration truth)** | `https://cdec.water.ca.gov/dynamicapp/req/CSVDataServlet?Stations=ORO&SensorNums=6,15&dur_code=D&Start=2025-01-01&End=2025-12-01` | California public data | daily elevation (ft, sensor 6) and storage (AF, sensor 15) | Oroville, decades | tiny CSV | **Yes**, 2026-12-05, anonymous. 2025: 820.4 ft / 2.34 MAF (Jan 1) → 899.4 ft / 3.42 MAF (May 31) → 768.2 ft / 1.77 MAF (Nov 27) |
| USBR RISE Lake Mead (negative control) | `https://data.usbr.gov/rise/api/result?itemId=6123` (elevation), `6124` (storage) | US public | daily | Mead, Powell (508/509) | tiny JSON | **Yes**, anonymous. Mead 2025-01-01: 1063.37 ft, 8.68 MAF |
| SWOT LakeSP via Hydrocron | `https://soto.podaac.earthdatacloud.nasa.gov/hydrocron/v1/timeseries?feature=PriorLake&feature_id=<id>` | NASA open | per pass, 2023– | PLD lakes | tiny | **Yes**, anonymous but 2–5 min per request. IDs: GERD `1720058403`, Lake Nasser `1720056903`, Roseires `1720054503` (from Zenodo HarP v1.1). **GERD series unusable** (see below); Nasser and Roseires look sound |
| DAHITI GERD target 27208 | https://dahiti.dgfi.tum.de/en/27208/water-level-altimetry/ | free for research with registration [reported] | altimetry ~monthly, 2018–2026 | GERD | tiny | **Login required**: every API call without a key returns `403 No api_key found`. No account was created |

### Confounders, uncertainty, validation
- **Storage curve sanity check** [verified, `hyps2.py`, ~120 m]: the DEM gives **1692 km² at 640 m**, against DAHITI's maximum observed area of 1679 km² (0.8% difference).
  - It gives **65.1 km³** against the 74 km³ design volume [reported], which is 12% low. Canopy and resampling probably raise the valley floor, so this needs calibration.
- **Radar test** [verified, `s1area.py`, 80 m, fixed thresholds], level and volume per pass:

  | Date | Level (m) | Volume (km³) |
  |---|---|---|
  | 2025-07-01 | 623 | 40 |
  | 2025-08-18 | 626 | 44 |
  | 2025-08-30 | 631 | 50 |
  | 2025-10-05 | 631–633 | 51–54 |

  At −20 dB the water mask breaks into pieces on two dates (wind roughening).
- **Uncertainty vs signal:**
  - Near full pool, area grows about 25–28 km² per metre of level. A crude threshold spread of 60–110 km² therefore means **2–4 m, or 3–6 km³**.
  - **Fix:** full 10–20 m resolution, per-scene Otsu, a VV+VH rule or a segmentation model.
  - Season gains (tens of km³) and monthly changes (several km³) are the signal. The **disputed daily release figures (~0.17 km³/day apart) are not resolvable** and will not be claimed.
- **Validation plan, in the order it would be run:**
  1. **Lake Oroville calibration** [verified data access]. The DEM froze Oroville's water at **248.0 m (~814 ft)**, and about **26 m of the 2025 swing lies above that line**. Measure radar area → DEM level → change in storage, and compare with CDEC daily storage. Elevation datum offset (NGVD29/NAVD88 vs EGM2008) is about ±1 m [reported].
  2. **Lake Mead negative control.** The DEM froze Mead at 339.0 m (~1112 ft), and all of 2025 (~1050–1066 ft) is below that line. The method should fail there. This shows why a pre-impoundment terrain model is essential.
  3. **GERD milestone check** [reported, physical numbers only].

     | Date | Level | Volume | Source |
     |---|---|---|---|
     | Aug 2022 | 600 m | ~22 bcm | stated by PM Abiy |
     | Sep 2023 | ~625 m | ~41 bcm | Egyptian analysts |
     | Sep 2024 | ~638 m | ~60 bcm | Egyptian analysts |
     | Design | 640 m | 74 bcm | design figure |

     Most volumes after 2022 are Egyptian analysts' satellite estimates, not official Ethiopian figures. They are shown as dots, not as truth. Sources are linked in the validation notes.
  4. **Optional:** DAHITI altimetry levels (needs a free login), and SWOT for downstream Nasser and Roseires.
  5. **Temporal holdout:** fit the calibration on 2020–2023, then test on 2024–2025.
- **SWOT cannot validate GERD** [verified]:
  - All 71 GERD passes in 2024–25 have `quality_f = 1` (suspect).
  - Water surface height jumps between 568 and 617 m, about 25–35 m below the reported levels.
  - The reference polygon covers only 220 km² of the ~1,874 km² reservoir.
- **Confounders:** canopy bias in the terrain model; wind or rain roughening; flooded vegetation; the saddle dam (our dam-cut mask is crude); geoid vs ellipsoid datum when comparing heights.

### Smallest feasibility experiment
- **Done** (about 30 min, all public, no login): the storage curve, 4 Sentinel-1 dates and 1 Sentinel-2 date inverted to level and volume. The pipeline runs end to end.
- **Next** (2–3 h): full-resolution Sentinel-1 over Oroville for the 2025 dates above 814 ft, then all GERD Jul–Oct passes for 2020–2025 (~150 scenes), using a per-scene Otsu threshold.
- **Completion check / kill test:** on Oroville, the error in storage change against CDEC must be below the monthly signal. As a working threshold: level RMS ≤ ~2 m (~3 km³ at GERD scale).
  - If it fails, month-scale GERD claims fail too. Fall back to seasonal totals only, or to the Nile chain (Nasser and Roseires via SWOT).
- **Result:** not yet run at full resolution.

### Demo reveal and Chalk's role
- **The moment that surprises the audience:**
  - A cloud-covered Sentinel-2 image beside the Sentinel-1 water mask for the same week. The mask fills a "bathtub" of terrain contours.
  - A live storage curve (km³) with an error band, plus dots for each official or reported milestone.
  - First the Oroville panel ("our meter vs the official gauge"), then the same, unchanged method applied to GERD.
- **What Chalk computes** (it must do substantive work):
  - A Function fan-out per Sentinel-1 scene: read windowed COGs, mask water, area of the connected component. Concurrency must be set explicitly; the default is 1.
  - A Volume caching the terrain model and storage curves.
  - Features per reservoir and date (`area`, `level`, `volume`, `sigma`) served by the feature engine. This needs a mainline `chalk apply`; no offline store is connected yet.
  - Optionally a GPU segmentation model (`chalk model recipes` lists SAM3; untested on radar).
  - A Scaling Group serving the web UI and API.
- **Fallback:** Sentinel-1 at 40 m for the 2025 season plus the static storage curve. This already works at 80 m.

### Evidence gaps and recommendation
- **Gaps:**
  - Full-resolution error is not yet measured.
  - The 2026 GERD paper was not opened.
  - DAHITI needs a login.
  - Volumes after 2022 are not official figures.
  - Whether a segmentation model beats Otsu on radar is untested.
  - The Chalk offline store, function queue and GPU quota are unverified.
  - Planetary Computer lists `sentinel-1-rtc` with `msft:requires_account: true` (noted in [COMPARISON.md](COMPARISON.md)), although our anonymous signed reads worked on 2026-12-05. Re-test before relying on RTC; `sentinel-1-grd` is the fallback.
- **Recommendation: pursue (provisional).** All core data is open without login. A prototype runs end to end. A same-night calibration against measured storage (Oroville) is possible, and seasonal and monthly storage changes exceed the expected error once full-resolution processing is done. Final selection is a team decision.

---

## Summary for team selection
| Idea | Surprise | Data ready? | Feasible by cutoff? | Chalk role | Recommendation |
|---|---|---|---|---|---|
| GERD storage through clouds (S1 + pre-flood DEM, calibrated on Oroville) | High: optical satellites are blind in the fill season; km³ from pixels in a live dispute | Yes: S1, DEM, S2, CDEC and RISE verified without login; DAHITI needs a login; SWOT unusable for GERD | Yes: the prototype runs at 80 m; full-res plus Oroville calibration takes ~3 h | Per-scene Function fan-out, DEM Volume, served per-date storage features, optional GPU segmentation, Scaling Group UI | **Pursue** (pending team decision) |
