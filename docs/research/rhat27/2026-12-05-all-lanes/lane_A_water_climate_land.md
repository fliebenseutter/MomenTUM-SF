# Research A: Water, climate, land, infrastructure

Scripts: [`scripts/laneA/`](scripts/laneA/) (`hyps2.py` DEM hypsometry, `s1area.py` Sentinel-1 area->level->volume, `s2area.py` Sentinel-2 cross-check). Ran on CPython 3.9 with rasterio/scipy/shapely. Catalog responses, the `CRCN`/`P566` GNSS series and the OPERA browse image were not committed; rerun the scripts or refetch them.

Labels: [verified] = I opened it or ran it (command/script named); [reported] = secondary or abstract-only, not checked in full; [speculation].

---

## Idea 1: GERD reservoir storage seen through the rainy-season clouds (finalist)

### Surprising inference and intended user
Reveal: the GERD reservoir fills during Jul-Sep, when Sentinel-2 is almost blind, but Sentinel-1 radar plus a DEM recorded *before the valley flooded* turns every 6-day radar pass into a storage estimate in km³, with no in-situ data. That gives an independent storage ledger in a dispute where Egypt, Sudan and Ethiopia publish conflicting numbers.
Users: downstream reservoir operators (Roseires/Sennar in Sudan, High Aswan Dam), flood early warning in Sudan, journalists and analysts. Decision: how much water was held back or released this season, and when the dam reached full supply level.

### Observable -> method -> output
- Observable: water extent of the reservoir (SAR backscatter: open water is dark; Sentinel-2 NDWI when cloud-free).
- Method: (1) storage curve h -> A(h), V(h) from Copernicus GLO-30 DEM. The DEM radar data are TanDEM-X 2011-2015 [reported, standard COP-DEM documentation], before impoundment began in 2020 [reported], so the DEM shows the empty valley. Flood fill from the dam with a crude dam-cut mask. (2) Area from each S1 RTC scene, using only water connected to the dam. (3) Invert area -> level -> volume. (4) Calibrate and validate the level against independent altimetry (DAHITI, SWOT).
- Output: storage time series, 6-day cadence, with error bars, over 2020-2026 fill seasons.
- Assumptions: the DEM is bare valley (it is a DSM, so canopy height biases it); the reservoir is a level water surface; the SAR water mask is not degraded by wind roughening or flooded vegetation.

### Evidence
- Cooley, Ryan & Smith 2021, *Nature*, doi:10.1038/s41586-021-03262-3. Satellite-altimetry (ICESat-2) storage variability for 227,386 water bodies. 57% of seasonal surface-water storage variability is in managed reservoirs, which average 0.86 m seasonal variation against 0.22 m for natural lakes. [verified: abstract via EuropePMC API]
- GERD first filling, 2026 Nature-portfolio paper (likely *Commun. Earth Environ.*), https://www.nature.com/articles/s43247-026-04201-8. Reconstructs GERD levels from Sentinel-1, Sentinel-2 and Jason-3, plus mHM/CHIRPS inflows and RIBASIM. Actual filling departed from the plan, and downstream impacts were limited, helped by wet years. [reported: from the authors' "Behind the paper" blog https://communities.springernature.com/posts/behind-the-gerd-first-filling-assessing-the-downstream-impacts-without-data-exchange. The paper itself redirected to a login. Check the DOI before citing.]
- Remote Sensing 2021, 13(4):711 (MDPI). Sentinel-1 estimate of +3.584 bcm GERD volume, 9 Jul-30 Nov 2020. [reported: search snippet; MDPI returned 403]
- DAHITI (TUM DGFI), GERD target 27208: https://dahiti.dgfi.tum.de/27208/. Altimetry water level 2018-11-23 to 2026-10-19, 161 points, min/max 548.2/639.5 m. Optical area 2018-12 to 2025-06, 166 points, max 1679.05 km². **No volume and no hypsometry** for GERD. [verified: page fetched 2026-12-05; downloads need a free DAHITI login, which I did not create]
- Twente MSc thesis on GERD volume from SWOT and altimetry: https://essay.utwente.nl/essays/106406. Notes there is no collocated in-situ data for validation. [reported]
- Release dispute, physical claims only: Ethiopia stated mean GERD releases of 154.7 Mm³/day (Aug 2025) and 472 Mm³/day (Sep 2025). Egypt stated outflows were cut from ~280 to ~110 Mm³/day on 8 Sep 2025. Sudan stated GERD reached full capacity on 10 Sep 2025. [reported: news via search results (allafrica.com/stories/202510060064.html, english.ahram.org.eg), not opened]
- Existing implementations: DAHITI (level/area), Hydroweb, G-REALM; GRSAD-style area-based products. None found that publishes an open DEM-hypsometry GERD volume series at SAR cadence. [speculation: not exhaustively searched]

### Datasets
| Dataset | Link | License | Res | Coverage | Volume | Access verified? |
|---|---|---|---|---|---|---|
| Copernicus DEM GLO-30 (COG) | s3://copernicus-dem-30m (AWS open), also PC `cop-dem-glo-30` | Copernicus DEM licence (free, attribution) | 30 m, single epoch | global | 4 tiles x 40 MB for GERD | **yes** 2026-12-05: listed bucket, read tiles N09-N11 x E034-E036 at 1/4 res (`hyps2.py`). The ACM file for N11E035 gives LE90 abs vertical accuracy 1.551 m from 2,863 ICESat points |
| Sentinel-1 RTC (gamma0 VV/VH COG) | https://planetarycomputer.microsoft.com/api/stac/v1 coll. `sentinel-1-rtc` | Copernicus open (RTC by MS PC) | 10 m, 6-day effective full coverage Jul-Sep 2025 | global land | ~1-2 GB per scene at full res; overviews much less | **yes**: 129 items in bbox Jan-Nov 2025; 43 items Jul-Sep 2025. Full-reservoir passes: S1C rel. orbit 50 (97% cover) every 12 days, plus S1A orbit 50 (two frames) offset by 6 days. Read the VV of 4 scenes at 1/8 res using an anonymous SAS token (no account) |
| Sentinel-2 L2A | https://earth-search.aws.element84.com/v1 `sentinel-2-l2a` | Copernicus open | 10-20 m, 5-day | global | 6 tiles per date | **yes**: tile 36PYT in 2025 had 53 of 101 scenes under 20% cloud, but **0 in Jul, 2 in Aug, 1 in Sep**. Read green/NIR of 6 tiles for 2025-12-24 at 1/8 res |
| SWOT L2 HR LakeSP (Prior/Obs) D | CMR C3233942291-POCLOUD | NASA open, **Earthdata login (free) required for files** | ~10 cm WSE (requirement-level, [reported]) per pass, about 2-4 passes per 21-day cycle | 2023+ | continent-pass zips | **partially**: CMR lists granules over GERD Jul-Oct 2025 (URLs are protected). The **Hydrocron API is public without login** (example lake 6350036102 returned 4 WSE/area rows). GERD and Lake Nasser `lake_id` **not found** without the PLD file |
| DAHITI GERD / Lake Nasser | https://dahiti.dgfi.tum.de/27208/ | free for research with registration | altimetry ~monthly | 2018-2026 | tiny | metadata page yes; data download needs a login (TUM teammate can register) |
| Hydrocron | https://soto.podaac.earthdatacloud.nasa.gov/hydrocron/v1/timeseries | NASA open | per pass | SWORD reaches and PLD lakes | tiny | **yes** (see above) |

### Confounders, uncertainty, validation
- **Feasibility result** [verified, `hyps2.py`, COP-DEM at ~120 m, crude dam cut `LON<35.095 & LAT>11.0`]:

  | h (m) | 560 | 580 | 600 | 620 | 630 | 640 | 650 |
  |---|---|---|---|---|---|---|---|
  | Area (km²) | 166 | 373 | 689 | 1138 | 1416 | **1692** | 1976 |
  | Volume (km³) | 2.9 | 8.1 | 18.6 | 36.6 | 49.5 | **65.1** | 83.5 |

  Independent checks: DAHITI's max optical area is 1679 km² at max level 639.5 m [verified page]. The DEM gives 1692 km² at 640 m (0.8% difference). The commonly reported design storage is 74 km³ at 640 m [reported]. The DEM gives 65 km³ (-12%), plausibly because the DSM canopy and the 120 m resampling raise the valley floor. This needs calibration.
- **SAR test** [verified, `s1area.py`, 80 m, fixed thresholds]. S1C orbit 50, inverted level (m) / volume (km³):
  - 2025-07-01: 623 / 40
  - 2025-08-18: 626 / 44
  - 2025-08-30: 631 / 50
  - 2025-10-05: 631-633 / 51-54

  These use the -18 / -16 dB thresholds. At -20 dB the connectivity breaks on two dates (wind-roughened surface), so threshold choice matters.
- **S2 cross-check** [verified, `s2area.py`]: on 2025-12-24, NDWI>0 gives 1573 km², i.e. 635.7 m and 58 km³. Both sensors at 80 m likely **underestimate area** in narrow arms, so the absolute level is biased low by several metres.
- Sensitivity: near full pool dA/dh is about 25-28 km²/m. A 1% area error (~15 km²) is ~0.6 m of level, or ~1 km³. Our crude threshold spread of 60-110 km² is 2-4 m, or 3-6 km³. That is too large today; the fix is full 10-20 m resolution, Otsu or bimodal thresholds per scene, and a VV+VH texture rule.
- Signal that matters: season gains of tens of km³ and monthly changes of several km³ are detectable. **Daily release claims are not.** The 170 Mm³/day Egypt-vs-Ethiopia difference is about 0.17 km³/day, far below the per-scene error. Once the reservoir is full, storage stays flat and release equals inflow, which we cannot measure. Be honest: we can test "how much was stored, when it reached about 640 m, and whether it drew down in Oct", not "who is lying about daily outflow".
- Confounders: DSM canopy bias; wind or rain roughening; flooded vegetation; the saddle dam (our dam-cut mask is crude); geoid vs ellipsoid datum when comparing to altimetry; DAHITI and SWOT heights must be in the same datum as COP-DEM (EGM2008).
- Validation: (a) area-level pairs against DAHITI altimetry levels (independent sensor); (b) SWOT LakeSP WSE via Hydrocron once the lake_id is known; (c) holdout years 2020-2023 vs 2024-2025; (d) a temporal holdout on Sentinel-2 dry-season dates.

### Smallest feasibility experiment
- Done (about 30 min): DEM hypsometry gives 1692 km² at 640 m against DAHITI's 1679 km² max area; 4 S1 dates and 1 S2 date inverted to level and volume. **Completion check met**: the pipeline runs end-to-end on public, no-login data.
- Next (2-3 h): full-res S1 for all 2020-2025 Jul-Oct passes (~150 scenes). Otsu threshold. Fit level bias against DAHITI's 161 altimetry heights (needs a DAHITI login). **Disproof criterion**: if the residual RMS of SAR-derived level vs altimetry exceeds ~2 m (~3 km³), month-scale storage claims fail.

### Demo reveal and Chalk's role
- Visual: side by side, a cloud-covered Sentinel-2 RGB and a Sentinel-1 water mask for the same week. The water mask paints a "bathtub" of DEM contours, plus a live storage curve (km³) with error band and dots for each official claim (announced fill dates and volumes).
- Interaction: scrub through the 2020-2026 fill seasons. Click a date to see the mask, the inverted level, and the DAHITI/SWOT comparison.
- Chalk: a sandbox or GPU function per S1 scene (reproject, threshold, connected component, area), using scaling groups over ~150-600 scenes. A hypsometry feature (area -> level -> volume) and a per-date storage feature served by the Chalk feature engine. Calibration as a served model (SAR area -> altimetry level bias, with uncertainty). Context (DEM, altimetry, SWOT) turns pixels into km³.
- Fallback: S1 at 40 m for the 2025 season only, plus the static hypsometry. That is already working at 80 m.

### Evidence gaps and recommendation
Gaps: the 2026 GERD paper was not opened (paywall or redirect); the GERD PLD lake_id is unknown; DAHITI and SWOT file downloads need free logins (Earthdata and DAHITI), which a teammate must create; daily-release claims are below resolution. **Recommendation: pursue.** Data are accessible now, a working prototype exists, and the uncertainty is below the seasonal and monthly signal.

---

## Idea 2: Sinking farmland as a groundwater meter, and does a wet winter actually stop it? (finalist)

### Surprising inference and intended user
Reveal: the ground under Corcoran, CA dropped **~1.16 m between Aug 2016 and Aug 2024**. The sinking nearly stopped after the 2023 wet year: about -29 cm in 2021-22 vs about -4 cm in 2022-23 at GNSS station CRCN [verified, see below]. Wall-to-wall OPERA DISP-S1 maps show where subsidence restarts. Users: SGMA groundwater sustainability agencies, which set subsidence minimum thresholds, and CA DWR / aqueduct and canal operators (loss of freeboard and capacity). Decision: which areas violate subsidence thresholds and which canal reaches to prioritise.

### Observable -> method -> output
- Observable: line-of-sight displacement time series (Sentinel-1 InSAR, OPERA DISP-S1, 30 m, 6-12 day cadence, 2016-present over North America).
- Method: convert to vertical (ascending and descending, or an LOS-only vertical assumption in the Central Valley); compute per-pixel annual rates and seasonal amplitude; split elastic (seasonal) from inelastic (long-term) motion; map rates against drought or wet water years; overlay infrastructure (aqueduct centerlines).
- Output: subsidence rate maps per water year, a "recovery after wet year" map, and canal-segment rankings.
- Assumptions: vertical motion dominates; compaction reflects groundwater head decline (aquitard delay causes lagged response).

### Evidence
- Murray & Lohman 2018, *Sci. Adv.*, doi:10.1126/sciadv.aar8144. Sentinel-1 2014-2017 over the Tulare Basin. The 2017 wet winter caused a marked decrease or reversal in subsidence, but rates returned to drought levels within months. [verified: abstract via EuropePMC]
- Ojha, Werth & Shirzaei 2019, *JGR Solid Earth*, doi:10.1029/2018JB016083. GRACE gives 6.1±2.3 km³/yr groundwater loss in the San Joaquin Valley (2011-2015); GPS deformation gives 29.25±8.7 km³ total, consistent with GRACE. [verified: abstract via EuropePMC]
- Ojha et al. 2020, *J. Hydrol.*, doi:10.1016/j.jhydrol.2020.124943 (aquifer recovery after the 2012-15 drought). [reported: title via Crossref only]
- Staniewicz et al. 2025/2026, arXiv:2511.12051, the method behind OPERA DISP-S1. Reports "millimeter-level agreement" of velocities with GPS. [verified: abstract page] OPERA requirement: 5 mm/yr (or 3 mm/yr; sources conflict) over 0.1-50 km. [reported: https://github.com/OPERA-Cal-Val/calval-DISP via search]
- Implementations: OPERA-Cal-Val/calval-DISP (GNSS comparison notebooks); CA DWR TRE Altamira InSAR (100 m points, 2015-2024+). [reported: https://catalog.data.gov/dataset/tre-altamira-insar-subsidence-data]

### Datasets
| Dataset | Link | License | Res | Coverage | Volume | Access verified? |
|---|---|---|---|---|---|---|
| OPERA L3 DISP-S1 V1 | CMR C3294057315-ASF; ASF Vertex | NASA open; **Earthdata login (free) for .nc/zarr** | 30 m, 6-12 days | North America, 2016- | **235,648 granules** total; 858 at point (-119.75, 36.3) | **partially**, 2026-12-05: CMR query OK (latest granule 2026-11-30, frame F36542). BROWSE PNG downloaded without login (2443x2048). The data .nc and the STACK zarr return 302 to URS login |
| NGL GNSS daily tenv3 | https://geodesy.unr.edu/gps_timeseries/IGS20/tenv3/IGS20/CRCN.tenv3 | open | daily, point | global | KB | **yes**: CRCN Aug-mean up: 2016 27.136, 2020 26.615, 2021 26.343, 2022 26.054, **2023 26.010**, 2024 25.974 m (data end 2025-07). P566: steady ~-1.5 to -2.5 cm/yr |
| CA DWR TRE Altamira InSAR | https://catalog.data.gov/dataset/tre-altamira-insar-subsidence-data | public (terms not stated) | 100 m | CA basins, 2015-2024/25 | GB | no (catalog only) |
| Canal centerlines (CA aqueduct) | CA open data | open | vector | CA | small | no |

### Confounders, uncertainty, validation
- Signal is about 3-30 cm/yr against product accuracy of a few mm/yr, so signal >> noise [reported accuracy; signal verified at CRCN].
- Confounders: tropospheric delay (mostly corrected in the product), unwrapping errors in fast-subsiding areas (the high-rate Tulare/Corcoran bowl at >20 cm/yr is a known risk), decorrelation in crop fields (seasonal), horizontal motion, reference-point drift.
- Validation: GNSS stations (CRCN, LEMA, P566 plus about 30 other Central Valley sites) as an independent truth; TRE Altamira as a cross-product check (also InSAR, not independent); temporal holdout of WY2023 (wet) vs WY2021-22 (dry).

### Smallest feasibility experiment
Pull DISP-S1 for one frame over Corcoran (needs a free Earthdata login). Extract the pixel time series at CRCN/LEMA/P566. **Disproof criterion**: if DISP vertical rate differs from GNSS by more than 2 cm/yr at those stations, or fails to show the 2023 slowdown that CRCN shows, the product cannot support the reveal. Not run (login).

### Demo reveal and Chalk's role
- Visual: an animated map of the San Joaquin Valley turning red in drought years and fading in 2023. A GNSS dot "drops 1 m"; an aqueduct line coloured by sinking rate.
- Chalk: batch over hundreds of DISP granules and frames (zarr chunks to rates); features per pixel and per canal segment (annual rate, seasonal amplitude, post-wet-year rebound); served query "subsidence risk for parcel or segment X".
- Fallback: a single frame plus 3 GNSS stations.

### Evidence gaps and recommendation
Less novel (well-studied science) and less tied to the Nile narrative; it needs an Earthdata login. **Recommendation: maybe or pursue as the "safe" option.** The data are massive and high-quality, and validation is trivial with GNSS.

---

## Idea 3: Nile water ledger downstream: desert irrigation expansion (Toshka / New Delta / East Owainat) (candidate)
- Reveal: count newly irrigated desert hectares (center pivots and NDVI) from Sentinel-2, multiply by ET (Landsat thermal / SSEBop-type), and compare km³/yr of new Egyptian withdrawals with GERD storage. Users: Nile basin negotiators and analysts.
- Data: Sentinel-2 L2A (open, verified accessible over Ethiopia, same STAC) and Landsat C2 L2 ST on Planetary Computer (open) [catalog not checked for Egypt].
- Uncertainty: ET for irrigated crops is ±20-30% [speculation: typical literature range, not sourced]. Area detection is easy; the water attribution (Nile vs Nubian aquifer) is ambiguous.
- Evidence: not opened (Crossref hits weak). **Maybe**: good add-on panel for Idea 1, weak as a standalone.

## Idea 4: SWOT river and lake heights downstream of GERD (Roseires, Blue Nile reaches, Lake Nasser) via Hydrocron (candidate, add-on to Idea 1)
- Hydrocron is public without login [verified, example lake]. SWOT provides WSE and area per pass, plus a discharge field in RiverSP [reported]. Blocker: reach and lake IDs need SWORD or PLD lookup (SWORD on Zenodo; PLD via Earthdata or Hydroweb). Use it as an independent level check for Idea 1 and to see the Sep-Oct 2025 flood wave at the Sudanese reservoirs. **Maybe.**

## Idea 5: Crop water stress from ECOSTRESS / Landsat thermal (dropped)
ECOSTRESS needs LP DAAC login; ISS overpass times vary; this overlaps with Idea 3. Validation (flux towers) is sparse in the target regions. Drop for this timeline.

## Idea 6: Dam and bridge deformation via InSAR, EGMS / OPERA (dropped)
Structural signals are mm/yr, near the product noise; there is no independent ground truth to check within 20 h; EGMS needs a Copernicus account. Urban heat and glacier ideas were also dropped (well-trodden, weak surprise). Not researched in depth.

---

## Summary for team selection
| Idea | Surprise | Data ready? | Feasible by cutoff? | Chalk role | Recommendation |
|---|---|---|---|---|---|
| 1 GERD storage through clouds (S1 + pre-flood DEM + altimetry) | High: optical blind in fill season; km³ from pixels in a live dispute | Yes, S1/S2/DEM public no-login, verified; DAHITI/SWOT need free login | Yes, prototype already runs at 80 m | Per-scene parallel SAR processing, hypsometry features, served calibration model | **Pursue** |
| 2 Central Valley subsidence as groundwater meter (OPERA DISP-S1 + GNSS) | Medium: 1.16 m drop, wet-year pause | Catalog + GNSS verified; DISP files need Earthdata login | Yes, if login obtained early | Batch zarr/NetCDF to rate features per pixel and canal segment | Maybe (safe backup) |
| 3 Egypt desert irrigation ledger | Medium | S2 yes; ET model needed | Partial | Pivot detection at scale | Maybe (panel for 1) |
| 4 SWOT downstream heights | Medium | Hydrocron public; IDs missing | Partial | Time-series features | Add-on to 1 |
| 5 ECOSTRESS crop stress | Low-med | Login | Weak | - | Drop |
| 6 Dam/bridge InSAR | Med | Account; mm-level signal | No | - | Drop |
