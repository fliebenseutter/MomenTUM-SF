# Route ships through Arctic ice with satellites

**Bottom line:** this concept can be built in 15 hours because the hard parts already exist as open assets. AI4Arctic provides a labeled, CC BY 4.0 Sentinel-1 + AMSR2 + ERA5 training set. MMSeaIce, the AutoICE winner, is a reproducible recipe (about 86% combined score, about 3.5 h on one A100). PolarRoute is an MIT-licensed polar router. IMO POLARIS gives a citable, regulation-grade risk cost. None of these tools connects all the pieces. Nobody turns fresh SAR ice detection into uncertainty-aware, POLARIS-compliant, fuel-optimal routes at fleet scale. DLR's FAST-CAST 2 pilot comes closest and reported no savings. That gap is our pitch, and Chalk fits it naturally: GPU training, fan-out inference per SAR scene, a ScalingGroup route API, and feature classes per grid cell and per route. The user's thermal rule has the right physics (MODIS uses 271.5 K ≈ −1.65 °C), but it only holds in the freeze season under clear sky, and it fails exactly in the summer navigation window. So we present it as uncertainty-gated fusion, not a hard rule. The honest caveats: it is polar night today, recent studies find NSR fuel savings versus Suez small and variant-dependent, and labels cover only Greenland and Canada. We show these as technical gaps, not reasons to stop. Deadline: Dec 6 2026, 13:00 PT (to confirm).

Legend: **[U]** = unverified this session, check before putting it on a slide. Cited numbers without [U] are *reported* (taken from the linked source, not re-checked by us); [U] items are *speculation* or unconfirmed until checked. Per-topic notes with full sources are in [`notes/`](notes/).

---

## 1. One chain from radar pixels to tonnes of CO2

**Concept.** We train a deep network to turn satellite data into ice maps along Arctic shipping corridors (Northwest Passage, Northern Sea Route). The maps cover concentration, stage of development (a proxy for thickness) and floe size, each with a per-pixel uncertainty. The inputs are SAR (all-weather, day and night), passive microwave (coarse but robust), and thermal infrared (applied only where SAR is ambiguous, in the freeze season). Ice drift advects the map forward to the ship's arrival time. Each grid cell gets a cost from POLARIS risk (by ice class) plus ice-resistance speed. A route optimizer then finds the fastest or least-fuel path that complies with the regulation. The output is the ice-aware route against a naive baseline, with time, fuel, CO2 and risk deltas. Chalk runs the whole pipeline: training, scene fan-out, route serving, and per-cell and per-route features.

**Pitch line:** *"IcySea shows you the ice. We compute the safest, fuel-optimal, POLARIS-compliant route through it, and re-plan it every time a new radar pass lands, for a whole fleet at once, on Chalk GPUs."*

| Chain step | Real tonight (prototype) | Vision (oversell allowed, label it) |
|---|---|---|
| Satellite data | AI4Arctic archive scenes (2018–21); 1–3 Sentinel-1 EW scenes from Planetary Computer; CMEMS/AMSR2 grids | NRT S1 + RCM + ICEYE ingestion within hours of a pass |
| Ice maps | U-Net SIC (+SOD) at 80–160 m, short training run | Multi-task, uncertainty-calibrated, SAR+PMW+IST fusion, pan-Arctic |
| Risk/cost grid | POLARIS RIO from SOD/SIC, speed table, land mask, EPSG:3413 10–25 km | RIO plus Colbourne resistance, drift-advected, probabilistic |
| Route optimizer | A* / `route_through_array`; PolarRoute as stretch | Continuous re-planning, fleet-scale batch, onboard low-bandwidth |
| Savings | Ice-aware vs naive great-circle and vs Suez; simplified fuel model | Validated against AIS tracks and noon reports |
| Impact | One historical NWP transit, KPI panel | Insurer/charterer risk scoring, emissions reporting |

## 2. Prior art covers every link but never the whole chain

The field is fragmented. ML papers stop at the ice map, and the MMSeaIce authors put thickness and drift out of scope ([Chen et al. 2024](https://tc.copernicus.org/articles/18/1621/2024/)). Routers take in coarse gridded products. Commercial tools treat ice as an overlay on a weather router. A 2019 review of 11 ice-routing tools found that **most lack published full validation** ([Lehtola et al. 2019](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/170A6F251146BA86B9E30A05F9DF64E3/S0373463319000651a.pdf/sea_captains_views_on_automated_ship_route_optimization_in_icecovered_waters.pdf)). The AutoICE organizers explicitly ask for **uncertainty estimates "for maritime navigation"** and for a per-source fusion ablation ([Stokholm et al. 2024](https://tc.copernicus.org/articles/18/3471/2024/)). Those two requests are our clearest "better" hooks.

| Item | What it does | License / access | What we reuse | Our "better" angle |
|---|---|---|---|---|
| **AutoICE / AI4Arctic challenge** ([Stokholm 2024](https://tc.copernicus.org/articles/18/3471/2024/)) | ESA benchmark: 129 teams, 34 submitting teams; SIC (R²), SOD and FLOE (F1) | Data CC BY 4.0; starter kit [astokholm/AI4ArcticSeaIceChallenge](https://github.com/astokholm/AI4ArcticSeaIceChallenge) (no license visible) | Loaders, U-Net, metric | Answer their stated open problems: uncertainty for navigation, fusion ablation |
| **MMSeaIce** ([paper](https://tc.copernicus.org/articles/18/1621/2024/), [code](https://github.com/echonax07/MMSeaIce)) | Winner: multi-task U-Net, 86.3% leaderboard (SIC 92.0%, SOD 88.6%); retrained test averages SIC R² 91.7%, SOD F1 88.2% | No license file, **no published weights**; PyTorch 1.12 + mmcv 1.7.1 | Recipe: 10× downsample, 256 px patches, AMSR2 18.7/36.5 GHz, lat/lon/month channels, MSE for SIC | Do not claim higher accuracy. Add MC-dropout/ensemble uncertainty and connect it to routing |
| **PWGSN (2nd, 82.5%)** ([Stokholm 2024](https://tc.copernicus.org/articles/18/3471/2024/)) | CoaT-Lite + DAFormer, 10-model ensemble | Paper only | Ensemble idea | Heterogeneous ensemble across Chalk GPUs (suggested in the paper, never pursued) |
| **Ice-FMBench** ([arXiv 2503.22516](https://arxiv.org/abs/2503.22516v2)) | 10 RS foundation models on AI4Arctic; most pretrained on IW, not EW | Preprint | Evidence that FMs don't win yet | Future-work slide only |
| **IceNet** ([Andersson 2021](https://nora.nerc.ac.uk/529437/1/s41467-021-25257-4.pdf), [code](https://github.com/tom-andersson/icenet-paper)) | Monthly 25 km SIC forecast, 6 months ahead, beats SEAS5 | Code public | "Will the passage open this season" context | Our layer is days ahead and SAR-resolution; IceNet works at seasonal scale |
| **Palerme et al. 2024** ([TC](https://tc.copernicus.org/articles/18/2161/2024/tc-18-2161-2024.pdf)) | DL post-processing of TOPAZ4, days 1–10: **RMSE −41% vs TOPAZ4, −29% vs persistence**, about 4 min inference | Paper | Short-term forecast concept for the vision | We advect with OSI SAF drift in the prototype; a Palerme-style net is the stretch |
| **PolarRoute + MeshiPhi** (BAS; [GitHub](https://github.com/bas-amop/PolarRoute), [docs](https://bas-logist.github.io/PolarRoute/), [JAIR 2025](https://doi.org/10.1613/jair.1.16746)) | Quadtree mesh → mesh-optimal path → physics smoothing; SDA vessel model with Colbourne ice resistance f(speed, SIC, thickness) | **MIT**, `pip install polar-route` | Vessel resistance model; custom scalar dataloader for our SIC NetCDF | No satellite detection built in; we feed fresh SAR maps, POLARIS layers, uncertainty and fleet batches |
| **IMO POLARIS** ([MSC.1/Circ.1519](https://www.pame.is/images/03_Projects/POLARIS/MSC.1_Circ.1519.pdf)) | RIO = Σ Cᵢ(tenths) × RIVᵢ(class, ice type); RIO < −10 → avoid | Public regulation | Full RIV tables (standard and decayed) as the cost function | "Regulation-aware" routing, which judges can check |
| **DLR FAST-CAST 2 / Drift+Noise IcySea** ([DLR](https://www.dlr.de/en/latest/news/2024/pilot-project-provides-automated-shipping-routes-through-drifting-sea-ice-for-first-time), [IcySea](https://marine.copernicus.eu/services/use-cases/icysea-new-ice-information-app-navigation-polar-regions)) | First automated routes through drifting ice: TerraSAR-X/S1 ice age + drift, 160 m, 72 h; Polarstern test Sept 2024 | Research pilot (about €1.4 M); IcySea commercial, pricing private | Closest prior art, our validation that the concept is sound | **They reported no savings figures**; we lead with quantified time/fuel/CO2/risk and fleet-scale re-planning |
| **NAVTOR, StormGeo+KSAT, Kongsberg** ([NAVTOR](https://marine.copernicus.eu/services/use-cases/ship-routing-ice-covered-areas-navtor-services), [StormGeo](https://www.stormgeo.com/solutions/oil-and-gas/articles/european-space-agency-funds-stormgeo-ksat/)) | Weather routing; ice as manual-planning layer (NAVTOR on about 3,000 vessels) | Commercial | — | They draw waypoints over an ice layer; we optimize automatically |
| **ICEYE** ([ICEYE](https://www.iceye.com/applications/sea/iceberg-monitoring)) | X-band SAR microsats, daily or several revisits a day | Commercial | — | Vision: extra input source (revisit) |
| **NRC Canada ice routing** ([NRC](https://nrc.canada.ca/en/stories/breaking-ice-safer-more-efficient-arctic-navigation)), **Chalmers ASPM** ([Chalmers](https://research.chalmers.se/en/publication/?id=515742)) | Routing from CIS charts; Dijkstra fuel-min with an Arctic ship performance model validated on the NSR | Gov / academic | Fuel-model sanity check | Satellite-native rather than chart-native |
| **de Loe 2025** ([UWSpace](https://uwspace.uwaterloo.ca/items/39260c3c-68ce-4d62-bb5e-8d2c16b41df8)) | VIIRS IST + AI4Arctic U-Nets, 84 scenes; IST cuts errors on all three tasks | Thesis | Thermal-fusion design | Uncertainty-gated variant (sec. 4) |

## 3. Under 10 GB of open data gets us to a demo

Every critical input is free and reachable tonight. AI4Arctic is the only labeled set we need, and it downloads per file from figshare without an account. Note that data.dtu.dk returns 403 to scripts. Routing inputs for one route-day total **under 1 GB**.

| Dataset | Volume | Resolution | Latency | Labels | License / access tonight | Prototype role |
|---|---|---|---|---|---|---|
| **AI4Arctic Ready-To-Train v3** ([figshare API](https://api.figshare.com/v2/articles/21316608)) | 60.2 GB; 512 train + 20 test scenes, 27–146 MB each | 80 m | Archive 2018-01 → 2021-12 | SIC/SOD/FLOE from DMI + CIS charts | CC BY 4.0, anonymous `ndownloader.figshare.com/files/<id>` | **Training.** Pull 40–80 scenes (4–8 GB), favoring `_cis_` (Canadian Arctic = NWP) |
| AI4Arctic RTT test set with labels ([figshare](https://figshare.com/articles/dataset/Ready-To-Train_AI4Arctic_Sea_Ice_Challenge_Test_Dataset/21762830)) | Size not checked | 80 m | Archive | Yes | CC BY 4.0 | **Validation** (R² slide) |
| AI4Arctic raw ([figshare](https://api.figshare.com/v2/articles/21284967)) | 261 GB | 40 m | Archive | Yes | CC BY 4.0 | Not needed |
| **Sentinel-1 EW GRD** ([PC STAC](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-1-grd), [Planet docs](https://docs.planet.com/data/public-data/copernicus/sentinel-1-grd/)) | About 0.3–1 GB/scene [U] | About 40 m | NRT hours [U] | None | Planetary Computer anonymous (EW listed; RTC is IW-only); ASF/CDSE free login | **Demo inference**, 1–3 scenes. Needs denoising and dB conversion to match AI4Arctic |
| **CMEMS ARC 002_001 (TOPAZ5)** ([CMEMS](https://data.marine.copernicus.eu/product/ARCTIC_ANALYSISFORECAST_PHY_002_001)) | 10–50 MB per NWP route-day | 6 km | Daily, **10-day forecast** | Model SIC, thickness, drift, type | Free instant account, `copernicusmarine` | **Routing input / fallback**; reanalysis `ARCTIC_MULTIYEAR_PHY_002_003` for historical dates. Variable names [U]; page's temporal extent looks stale |
| **Bremen AMSR2 ASI** ([archive](https://seaice.uni-bremen.de/data-archive)) | About 5–10 MB/day [U] | 3.125 km | About 1 day [U] | — | Anonymous HTTP, GeoTIFF/HDF | **Routing input / baseline map** |
| OSI SAF SIC/type/drift ([CMEMS 011_001](https://data.marine.copernicus.eu/product/SEAICE_GLO_SEAICE_L4_NRT_OBSERVATIONS_011_001/description), [OSI-405-d](https://osi-saf.eumetsat.int/products/osi-405-d)) | Small | SIC 10 km; drift 62.5 km/48 h (target 5 km std) | Daily NRT | — | CC BY 4.0, THREDDS anonymous | **Drift advection**, type cross-check |
| RCM/S1 Sea Ice Motion ([open.canada.ca](https://open.canada.ca/data/en/dataset/22aa3b41-425f-4f67-9747-f097c00e3eb1)) | Small | Gridded | — | — | Open Government | Higher-resolution drift (stretch) |
| MASIE-NH ([NSIDC G02186](https://nsidc.org/data/g02186)) | About 1 MB | 4 km / 1 km | Nightly | Analyst extent | Anonymous HTTPS | **Validation** (ice edge) |
| CIS SIGRID-3 charts ([NSIDC G02171](https://nsidc.org/data/G02171), [CIS live](https://ice-glaces.ec.gc.ca/prods/sigrids/)) | Small shapefiles | Polygons (egg code) | Weekly, 2006– | Expert truth | Open | **Validation**; egg-code stages map directly to POLARIS |
| CS2SMOS thickness ([AWI](https://spaces.awi.de/display/CS2SMOS)) | Small | 25 / 12.5 km | Weekly, **Oct–Apr only**; ops ended 15 Apr 2025, 2025/26 unclear | — | Anonymous FTP | Winter thickness layer (maybe) |
| MODIS MOD29 v61 / VIIRS IST ([NSIDC](https://nsidc.org/data/MOD29/versions/6)) | Swaths, a few hundred MB | 750 m–1 km | NRT | — | Earthdata login | Thermal fusion demo on a shoulder-season date |
| ERA5, IBCAO/GEBCO, Natural Earth | Subsets under 200 MB | 0.25°, 100–200 m | — | — | ERA5 bundled in AI4Arctic; others free [U] | Wind, depth mask (NSR straits about 13 m [U]), land mask |
| Arctic AIS | — | — | — | — | **None free tonight**: MarineCadastre 2024+ excludes Alaska ([NOAA](https://www.fisheries.noaa.gov/inport/item/73064)); PAME ASTD needs an application and fees ([PAME](https://pame.is/ourwork/arctic-shipping/astd/)) | Synthetic or hard-coded baseline transit |

**Minimal volumes:** about 4–8 GB of AI4Arctic for a 1–2 h fine-tune, plus under 1 GB of routing inputs (about 1–3 GB with live SAR scenes). These come from note inferences and are not benchmarked. Reproject everything to **EPSG:3413** ([epsg.io](https://epsg.io/3413)) and handle the NSR's antimeridian crossing.

## 4. Fusion pays off, and the thermal rule needs four guardrails

Each sensor fixes a different blind spot. **SAR** (S1 EW, about 40 m, 400 km swath) works through cloud and polar night. It still confuses wind-roughened water with ice, suffers from incidence-angle dependence, and its HV noise floor is "equivalent to or close to" the backscatter of thin ice ([Lohse et al. 2020](https://doi.org/10.1017/aog.2020.45); [Park et al. 2018](https://repository.kopri.re.kr/bitstream/201206/10818/1/2018-0427.pdf)). **Passive microwave** is coarse (3–25 km) but physically robust. In MMSeaIce, AMSR2 18.7/36.5 GHz brought **+4.3% combined score**, and dropping it cost **6.4% SIC and 2.8% SOD**. A SAR-only model was **6.9% (SIC) and 12.1% (SOD) worse** ([Chen et al. 2024](https://tc.copernicus.org/articles/18/1621/2024/)). That is the hard evidence that fusion helps. **Thermal IR** separates warm water from cold ice in winter, but clouds block it and its resolution is 1 km. **Optical** needs daylight, so it is useless now, in polar night. **Altimetry** (CS2SMOS, ICESat-2) provides the thickness ships care most about, but only in winter or along profile tracks ([ESA ATBD](https://earth.esa.int/eogateway/documents/d/earth-online/dt4-cryosat-2-smos-atbd-pdf)). **Drift** (OSI SAF, 62.5 km) moves the map to arrival time.

**The user's rule is physically correct in direction and has an operational precedent.** MODIS MOD29 labels pixels below **271.5 K (−1.65 °C)** as ice and those at or above it as open water, but only for "cold-period", clear-sky scenes ([Hall et al. 2004](https://stratus.ssec.wisc.edu/jk-papers/hall_modis-IST_TGARS2004.pdf)). As a hard switch it breaks in four ways:

1. MODIS IST error (**bias 2.1 K, RMS 3.7 K**) is larger than any margin around the threshold.
2. Undetected cloud and fog read cold, which gives false "ice".
3. New ice, nilas and refrozen leads sit near freezing, which gives false "water", though these are usually passable.
4. Most important: the ice skin in the melt season is about 0 °C, warmer than −1.8 °C seawater, so **the contrast vanishes or inverts exactly in the July–October transit season**.

**Corrected rule for the build:** apply thermal only when all four conditions hold:

- (a) freeze season (about Oct–May);
- (b) a cloud mask (MOD35/VIIRS) marks the pixel clear;
- (c) the pixel falls outside a margin band, so IST > about −1 °C supports water and IST < about −5 °C supports ice (the band is our heuristic from the 3–4 K RMS, not from a paper);
- (d) **SAR softmax entropy is high**, meaning SAR is ambiguous.

Treat a cold IST as strong evidence and a warm IST as weak evidence. Better still, feed IST plus the cloud mask as network channels, which is de Loe's approach. It reduced errors across SIC, SOD and FLOE and helped most on **open water at low incidence angle and under wind roughening**, exactly the SAR-ambiguous cases ([de Loe 2025](https://uwspace.uwaterloo.ca/items/39260c3c-68ce-4d62-bb5e-8d2c16b41df8), thesis, qualitative). We would present "SAR-uncertainty-gated thermal fusion" plus a small ablation (SAR → +AMSR2 → +IST). That directly answers AutoICE's call for per-source ablation. No published SAR+AMSR2+IST three-way fusion with numbers was found, which makes this both novel and unproven.

## 5. Chalk carries training, fan-out and serving

Each step below maps to a documented Chalk primitive, so the infra story stays substantive and visible in the demo.

| Stage | Chalk primitive | Concrete use |
|---|---|---|
| H0 probe | `Sandbox(image="nvcr.io/nvidia/pytorch:24.01-py3", gpu="nvidia-l4", compute_class=ComputeClass.K8S)` ([docs](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md)) | Try `nvidia-a10g`, `nvidia-l4`, `nvidia-tesla-a100`, `nvidia-l40s`; "Unschedulable" means the type isn't in the pool. One GPU per host |
| Data and weights | `chalkcompute.Volume("ai4arctic")`, `Volume("ice-weights")` ([docs](https://docs.chalk.ai/docs/compute/volumes.md)) | A CPU sandbox pulls the figshare subset, then `/data/.chalk-volume/commit`. Volume versions (`chalk://ai4arctic@3`) give data lineage for the pitch |
| Training | GPU Sandbox running starter-kit/MMSeaIce code. Showcase version: `@chalkcompute.training(..., gpu=...)` + `checkpoint()` + `log_metrics()` + `promote_model_artifact(name="sea-ice-unet")` ([docs](https://docs.chalk.ai/docs/model_training.md)) | `data=` must be a Chalk Dataset, so use a tiny dataset of scene IDs and read rasters from the Volume (fit [U]). Train an uncertainty ensemble of N models in parallel GPU runs |
| Fan-out inference | `@chalkcompute.function(gpu="nvidia-l4", volumes=[...])`, then `gather([infer_scene.defer(s) for s in scenes])` ([docs](https://docs.chalk.ai/docs/functions/calling-and-fan-out.md)) | One call per SAR scene or tile, mosaicked into a route-corridor SIC/SOD grid. **Concurrency defaults to 1 per function** ([docs](https://docs.chalk.ai/docs/compute/functions.md)), so raise `max_concurrent` (Python kwarg [U], see rate-and-concurrency page). N parallel calls need N GPU hosts |
| Route API | `chalkcompute.ScalingGroup(image=..., port=8080, min_replicas=1, max_replicas=N)` ([docs](https://docs.chalk.ai/docs/compute/scaling-groups.md)) | FastAPI `/route?from=&to=&ship_class=&date=` returns GeoJSON plus KPIs, CPU only. The UI calls `sg.web_url`. Demo a fleet batch: OD pairs × ice classes × dates fan out live |
| Feature layer | `@features IceCell` (concentration, SOD, uncertainty, RIO per class, speed) and `Route` (distance, ETA, fuel, CO2, min RIO, savings); `@online` resolvers | `ChalkClient().query(input={Route.id: ...}, output=[Route.co2_saved_t, ...])`. "Ice is a feature, routes are queries" |

**Demo-able Chalk moments:** a live dashboard showing a training run with checkpoints, a fan-out of N scenes completing in parallel, and the ScalingGroup answering route queries. Then a "new SAR pass arrives" button: we re-run inference for one tile, the IceCell features update, and the route re-plans.

## 6. A September NWP transit makes the strongest demo

Pick a **historical late-August to early-October date** (for example September 2024, inside the S1C-restored revisit era) on the **Northwest Passage**, for example Baffin Bay to the Beaufort Sea. The reason is that CIS charts and `_cis_` AI4Arctic scenes cover the Canadian Arctic, so the region stays in-distribution.

**Story beats:**
1. SAR scene.
2. Predicted ice map with an uncertainty heatmap.
3. POLARIS RIO layer for a PC7 vs a non-ice-class ship.
4. Naive great-circle route (blocked, or forced through RIO < −10) vs ice-aware route.
5. KPI panel: hours, tonnes of fuel, tonnes of CO2, minimum RIO.
6. Date slider showing the passage opening.
7. Close with a December "today" view showing why the route is closed for non-icebreakers, which shows the system also says no.

For the map, use cartopy `NorthPolarStereo(central_longitude=-45)` PNGs in Streamlit for safety, or OpenLayers with EPSG:3413 ([example](https://openlayers.org/en/latest/examples/reprojection.html)) for polish.

**Workstreams, with checkpoints at H3, H7, H11 and H13:**
- **A (ML/Chalk GPU):** GPU probe, Volumes, figshare subset, port the loader and U-Net to current torch (drop mmcv if it won't build [U]), train SIC-first for about 1.5–2 h on L4/A10G (or near-full on A100), then the `.defer` fan-out and registry.
- **B (routing/Chalk API):**
  - EPSG:3413 grid, land and depth mask;
  - POLARIS RIV lookup plus speed caps;
  - `skimage.graph.route_through_array` A*, with a `searoute` baseline [U API];
  - fuel/CO2 model, `IceCell`/`Route` features, ScalingGroup.

  B builds on CMEMS/AMSR2 SIC first, so routing works from H3, independent of the model.
- **C (UI/story):** map, KPI panel, slides, sensor-fusion explainer, backup video, submission.

**Fallbacks:**
- **No GPU quota:** use a T4 or a tiny U-Net and show the pipeline as "wired, small".
- **Model underperforms:** route on AMSR2/CMEMS and show the U-Net as "SAR-resolution refinement (WIP)".
- **PolarRoute too fiddly:** use custom A*, which is the default anyway.
- **Concurrency stays at 1:** run sequential `.defer` over 3–5 scenes; the story is unchanged.
- **ScalingGroup breaks:** run FastAPI locally and call Chalk Functions via `.remote()`.

## 7. Technical gaps we disclose rather than hide

| Gap | Why it matters | How we frame it |
|---|---|---|
| **Polar night now** (Dec) | Optical and thermal are useless today; the passages are closed | Historical demo date; SAR+PMW work year-round |
| **No free Arctic AIS** | No real baseline tracks to validate against | Hard-coded transit; ASTD as the production path |
| **No summer satellite thickness** (CS2SMOS Oct–Apr only) | Thickness is the key safety number | SOD class as thickness proxy, as ice services do; CMEMS model thickness biased in thin ice ([ARC MFC](https://cmems.met.no/ARC-MFC/V3Validation/SeaIceThick/index.html)) |
| **Labels only Greenland/Canada** ([Ice-FMBench](https://arxiv.org/abs/2503.22516v2)) | NSR is out-of-distribution | Demo on NWP; NSR is the "generalization" roadmap |
| **Weak classes**: new ice 19%, thin FYI 31% accuracy ([Chen 2024](https://tc.copernicus.org/articles/18/1621/2024/)) | These classes are near the POLARIS decision boundaries | Uncertainty feeds into the risk cost |
| **HV thermal noise** in raw EW | Live-scene inference degrades | Use [nansencenter/sentinel1denoised](https://www.github.com/nansencenter/sentinel1denoised); AI4Arctic is pre-denoised |
| **Short training budget** | Below the 86% reference | Report R² honestly on the test scenes |
| **Thermal contrast vanishes in summer** | The fusion barely helps in the transit season | Shoulder-season and ice-class/winter story |
| **Savings small vs Suez** ([arXiv 2512.01076](https://arxiv.org/abs/2512.01076v1)); sea-only feasibility adds about 10% length, and no continuous safe trans-Arctic route existed with ice+depth constraints in the tested season ([arXiv 2512.08434](https://arxiv.org/html/2512.08434v1)) | Undercuts "40% savings" | Lead with ice-aware vs naive and risk avoided; Suez comparison as context |
| **POLARIS Table 1.2 speed caps** (PC1 11 kn, PC2 8, PC3–5 5, below PC5 3) | Extracted PDF columns were misaligned | **Verify against the circular** before showing it; standard vs decayed-table choice is also unclear |
| Fuel model simplified; CO2 factor 3.114 t/t HFO [U] | Absolute numbers are indicative only | Show sensitivity ranges |
| Drift crudely modelled | Ice moves before arrival | OSI SAF 48 h advection; Palerme-style forecast is the vision |

## 8. A small market with real stakes, framed honestly

The headline geography is real:
- **Distance:** Rotterdam–Yokohama via the NSR is quoted as **about 40% shorter** than via Suez ([gCaptain](https://gcaptain.com/schudi-shipping-northern-sea-route/)), with other sources ranging down to 27% ([trans.info](https://trans.info/en/northern-sea-route-393940)), and **12–15 days saved** Asia–Northern Europe ([FreightWaves](https://www.freightwaves.com/news/arctic-passage-presents-unique-opportunities-environmental-risks)).
- **NSR volumes,** tiny but growing: **103 transits in 2025** (counted to 30 Nov 2025) (record 15 container transits, about 3.2 Mt transit cargo) ([CHNL](https://chnl.no/news/main-results-of-nsr-transit-navigation-in-2025/)) and **104 by 30 Sep 2026**, already above 2025 ([gCaptain](https://gcaptain.com/northern-sea-route-transits-surpass-2025-total-as-arctic-shipping-gains-momentum/)).
- **Northwest Passage:** **41 complete transits in 2023 and 38 in 2024** ([Belfer Center](https://www.belfercenter.org/research-analysis/explainer-northwest-passages-shipping-potential-legal-status-and-whats-stake)).
- **Icebreaker escort:** Russian escort is quoted at about **RUB 52 M (~$612 k) per day** ([Interfax](https://interfax.com/newsroom/top-stories/112067/); figure context unclear [U]). Avoiding escort-heavy ice therefore has an obvious price tag.

The responsible framing is not "open the Arctic to shortcut traffic":
- The IMO Arctic HFO ban (July 2024) is fully effective only from **2029** because of waivers ([WWF Canada](https://wwf.ca/stories/reducing-black-carbon-in-the-arctic/)).
- Arctic HFO use rose **75% over 2015–19** ([ICCT](https://theicct.org/publication/the-international-maritime-organizations-proposed-arctic-heavy-fuel-oil-ban-likely-implications-and-opportunities-for-improvement/)).
- The NSR is wrapped in sanctions and Russian jurisdiction.

The defensible pitch is *every ship already in ice*: about 100 NSR and about 40 NWP transits a year, Canadian Arctic resupply, expedition cruise, research vessels, and Baltic winter traffic. Baltic winter traffic is likely the largest and least geopolitical market, though no traffic count was retrieved. For all of them, ice-aware routing means **less hull risk, POLARIS compliance, and lower fuel and black carbon from avoiding heavy ice**. The literature backs this: fuel-optimal ice routes are detours around heavy ice, not shortcuts through it ([Yamaguchi & Matsuzawa](https://nipr.repo.nii.ac.jp/record/15422/files/IA_Yamaguchi_00281_01.pdf)).

## 9. Open decisions for the grill-me session

1. **Corridor and date:** NWP September 2024 (in-distribution, CIS labels) or NSR (bigger story, out-of-distribution, geopolitics)? And do we add a December "closed" view?
2. **Hero baseline:** ice-aware vs naive great-circle (big, honest deltas) or Arctic vs Suez (headline-friendly but contested by 2025 studies)? Or both?
3. **Model scope:** SIC-only (safe), or SIC+SOD (needed for real POLARIS RIO by ice type)? And do we build uncertainty via MC-dropout or a multi-GPU ensemble (better Chalk story, more quota)?
4. **Thermal fusion:** a live component on a shoulder-season date, or a pitch slide plus the corrected rule only? If live, do we gate by entropy or add an input channel?
5. **Router:** custom A* only, or also PolarRoute for credibility (at least 2 h config risk)?
6. **Cost function:** POLARIS RIO hard block plus speed caps, Colbourne resistance, or a blend? Which ship classes do we show (PC7, IA, non-ice-class)?
7. **Chalk showcase depth:** which three moments go live on stage (training run, fan-out, ScalingGroup, feature query, re-plan button)? And do we use `@chalkcompute.training` plus the registry despite the Dataset-fit friction?
8. **Live data:** do we attempt one real Sentinel-1 EW scene from Planetary Computer, which needs denoising, or stay on AI4Arctic test scenes?
9. **Customer persona:** Arctic shipowner, expedition cruise, insurer/charterer, or Baltic winter operator? This drives the KPI panel and the business slide.
10. **Logistics:** confirm the 13:00 PT Dec 6 cutoff, GPU types and quota in `momentum-sf`, and who owns the backup video.

## Conclusion

The novelty is not a better ice classifier. The literature says don't claim one. The novelty is the **coupling**: the ice-mapping community asks for navigation-grade uncertainty and fusion ablations, the routing community asks for fresh, validated inputs, and commercial tools stop at overlays. A prototype that turns per-pixel uncertainty into POLARIS risk and quantified savings fills a seam that DLR's €1.4 M pilot left open. Chalk gets a genuinely load-bearing role because the workload is naturally parallel: scenes, tiles, ensemble members, OD pairs, ship classes.

The most persuasive move is to turn the caveats into features. The thermal rule becomes "the system knows when not to trust thermal." Polar night becomes "the system also tells you the route is closed." The small Suez savings become "the value is risk and fuel in ice, not shortcuts." Judges reward that honesty, and it costs nothing in ambition.
