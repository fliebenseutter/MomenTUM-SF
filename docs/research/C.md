# Research C: Physics-based inference and Chalk capabilities

Lane C, written 2026-12-05. Chalk platform checks were out of scope for this lane; the "Chalk role" lines are proposals only.
Scratch files are in `docs/research/rhat27/2026-12-05-all-lanes/scripts/laneC/` (scripts only; data, PDFs and query outputs were not committed): the papers as PDF/TXT, `s2crop.py`, `ash.py`, the PNG crops and `s2.json`.
Labels: [verified] means I opened the source or ran the check, with the link or command given. [reported] means a secondary source I did not check. [speculation] means my own guess.

---

## Idea 1: "Sentinel-2 is a speed camera": moving trucks and aircraft from the inter-band time offset  (FINALIST)

### Surprising inference and intended user
Sentinel-2 records its bands at slightly different times. A moving truck or aircraft therefore shows up as a small blue-green-red "rainbow" smear, and the smear gives both a count and a speed or heading. With one free archive we could build a road-freight activity index for any country, including places with no traffic counters, plus aircraft speed and altitude.
- Users: freight and economic nowcasters (logistics, central banks, development agencies in data-poor countries), and people who check aviation data.
- Decision it improves: weekly or monthly freight-activity nowcasts before official statistics come out.

### Observable -> method -> output
- Observable: the MSI band acquisition times relative to B02, from the Table 1 that Heiselberg 2021 cites from ESA: B08 0.263 s, B03 0.527 s, B04 1.005 s, up to B09 2.586 s [verified, `laneC/papers/heis2021.txt`]. A truck at 80 km/h moves about 11 m between B02 and B03 and about 22 m by B04 [verified, Fisser 2022 text].
- Trucks: mask the L2A B02/B03/B04 10 m pixels to OSM roads, run a random forest on spectral features, then a recursive neighbourhood search extracts objects shaped blue->green->red. Speed comes from the B02->B04 displacement divided by 1.01 s. Minimum detectable speed is about 54 km/h for a 3-pixel signature [verified, Fisser 2022 §2].
- Aircraft: fit position against band time across up to 13 bands. The apparent velocity is real motion plus altitude parallax. Altitude can be separated from speed when the heading is known, for example from the contrail direction [verified, Heiselberg 2021 §3.2].
- Output: truck density per road segment and date (relative index), a speed histogram per segment, and per-aircraft speed, heading and altitude.

### Evidence
- Fisser, Khorsandi, Wegmann, Baier 2022, *Remote Sensing* 14(7):1595, doi:10.3390/rs14071595, peer-reviewed [verified, PDF via mdpi-res.com].
  - RF overall accuracy 84%. Detection mean F1 0.74 on 350 labelled boxes, ranging from Kenya 0.36 to Poland 0.88.
  - Against 26 BASt German count stations on 390 dates: Pearson r 0.82, RMSE 43.7. Absolute counts were too low on 81% of dates.
  - The authors conclude the method suits relative abundance, not absolute counts.
- Heiselberg & Heiselberg 2021, *Remote Sensing* 13(15):3016, doi:10.3390/rs13153016, peer-reviewed [verified, DTU Orbit PDF].
  - English Channel scenes, fall 2020: 112 aircraft in ADS-B, about 90% found by manual inspection, 73% average recall for the automatic green-blue parallax method.
  - Apparent-velocity uncertainty is about 4 m/s. Example retrieval: 1043 km/h at 10.2 km altitude, "in good agreement with ADS-B".
  - Only one aircraft was found without an ADS-B signal.
- Heiselberg 2019, *Sensors* 19(13):2873, doi:10.3390/s19132873, covers aircraft and ship velocity, checked against ADS-B and AIS [reported, abstract seen in search only].
- ESA/EC COVID-19 EO dashboard used S2 truck counts: EU truck traffic fell 11% on average versus the 2017-19 median [reported, https://www.esa.int/Applications/Observing_the_Earth/Monitoring_trucks_and_trade_from_space]. Prior art therefore exists.
- Implementation: https://github.com/hfisser/S2TD, MIT licence, last push 2022-03-31 [verified via GitHub API].
  - Includes `src/S2TD/detect_trucks/rf_model.pickle` and a test GeoTIFF.
  - The pickle is untrusted code. Load it only inside an isolated sandbox (a natural Chalk sandbox use), or retrain.

### Datasets
| Dataset | Link | License | Spatial/temporal res | Coverage | Volume | Access verified? |
|---|---|---|---|---|---|---|
| Sentinel-2 L2A COGs (Earth Search) | https://earth-search.aws.element84.com/v1 , `s3://sentinel-cogs` | Copernicus open | 10 m (B02/B03/B04), revisit 2-5 d | global land, 2015- | about 100 MB per band per tile; a road-buffer read is about 1% of that | **Yes, 2026-12-05.** STAC search over the Munich bbox, Jun-Sep 2026, cloud <5%, returned 37 items. Read 120x120 px windows of B02/B03/B04 from `S2A_32UPU_20260926_0_L2A` with rasterio over HTTP range requests, no full download. The A9 crop ([`rhat27/2026-12-05-all-lanes/img/s2_a9_vehicle_rainbow.png`](rhat27/2026-12-05-all-lanes/img/s2_a9_vehicle_rainbow.png)) shows multicoloured vehicle speckles on the motorway that are absent off-road. Item properties: `s2:processing_baseline 05.13`, `earthsearch:boa_offset_applied: True`, raster offset -0.1. |
| BASt hourly counts per station (motorways) | https://www.bast.de/videos/2025_A_S.zip (also `YYYY_B_S.zip`, 2003-2025) | attribution to BASt requested; no formal licence found | hourly, about 1,900 permanent stations [reported] | Germany | 2025 A: 267.5 MB | **HEAD only:** 200 OK, 267,533,108 bytes, last-modified 2026-12-02. Contents not opened; truck-class columns [reported]. |
| OSM roads | Overpass / Geofabrik | ODbL | vector | global | small per AOI | not checked (standard) |
| ADS-B for aircraft validation: adsb.lol daily globe history | https://github.com/adsblol/globe_history_2026/releases | ODbL [reported] | 1 s-ish | global, volunteer receivers | about 3.5 GB/day (2 tar parts) | **Release listing verified** (tag v2026.12.04, parts of 2.0 GB + 1.5 GB). Not downloaded. |

Fusion overlap: S2 overpasses Germany around 10:30 local. BASt hourly data covers the same hour, which gives a perfect temporal match, and 2025 is complete. ADS-B covers the overpass second.

### Confounders, uncertainty, validation
- Confounders:
  - Only vehicles above about 54 km/h are seen, so congested or slow trucks are missed and a traffic jam reads as "no trucks".
  - Buses and other large vehicles; cloud and cloud shadow; bright roofs or vehicles beside roads.
  - Sun-angle and season effects.
  - Processing-baseline change in 2022 (+1000 BOA offset). S2TD was trained on 2018-2020 data, so the harmonisation must be checked first. The Earth Search flags above show this needs attention.
- Uncertainty vs signal:
  - At single-scene, single-station level, RMSE 43.7 with chronic undercounting, so it is useless for exact counts.
  - The signal that matters (week-on-week freight change of a few %) is smaller than the per-scene noise. It has to be aggregated over many road km and scenes. The COVID-scale 11% drop was detectable in aggregate [reported].
  - Germany's Sunday truck ban (>7.5 t, 0-22 h) is a large built-in natural experiment. Expect a drop well above 50% [speculation on magnitude]. It falsifies the method if Sunday counts are not clearly lower.
- Aircraft: about 4 m/s apparent-speed error. The altitude error is not quantified in the paper beyond "good agreement", so altitude must be validated against ADS-B ourselves.

### Smallest feasibility experiment
1. **Done:** the S2 window read and visual rainbow check on the A9 (`python -I laneC/s2crop.py <item> 11.628 48.31 a9b.png 600`).
2. 2 h: run S2TD (or our re-implementation: road mask + band-offset blob detector) on about 20 cloud-free 2025 dates for 5-10 BASt motorway stations. Correlate with that hour's truck counts.
   - Completion check: r > 0.6, and the Sunday/weekday ratio is below 0.5.
   - Baseline: a constant per-station mean, or OSM road class.
   - Holdout: train or calibrate on stations in southern Germany, test on northern ones. Separately, train on 2024 and test on 2025.
3. Aircraft stretch: one S2 scene near a busy corridor plus one adsb.lol day. Compare speed and altitude (MAE in m/s and m).

### Demo reveal and Chalk's role
- Reveal: a zoom into a motorway where coloured streaks appear on cars. Click a streak to get "truck, 87 km/h, northbound".
- Then a map of a country or region with an S2 freight index over time next to official counts. Show the Sunday-ban dip, then apply the same model to a country with no counting stations.
- Optional layer: aircraft with computed altitude next to their ADS-B track.
- Chalk role (proposed):
  - Fan out per (tile, date) jobs that range-read road-buffer windows from COGs, run the detector, and write features keyed by road_segment × date.
  - Feature store joins detections to BASt counts at the same hour.
  - Serve the calibrated model: given a road segment and date range, return the index and a confidence interval.
  - Sandbox isolates the third-party pickle.
  - The compute is genuinely parallel: about 20 k tiles a year for Europe.
- Fallback scope: one corridor (A9 Munich-Nuremberg) for one year, validated at 5 stations.

### Evidence gaps and recommendation
- Not yet run: S2TD itself, the Sunday-ban test, opening the BASt CSV columns, and the aircraft check.
- Recommend **PURSUE**: data is immediate and public, physics and validation are strong, and the visual is clear.
- Honest framing: a replication of Fisser 2022 plus a new application (cross-country freight nowcast with uncertainty, and an aircraft altitude layer).
- Possible overlap with Lane B (industrial activity): coordinate.

---

## Idea 2: Contrails from geostationary IR, attributed to flights  (FINALIST)

### Surprising inference and intended user
Every 10 minutes, GOES-19 thermal channels show which flights are creating persistent contrails right now. Contrails are a non-CO2 warming effect that some studies estimate as comparable to aviation's CO2 effect [reported]. Linking contrails to individual flights gives a live "warming contrail" map and a per-route opportunity list for contrail avoidance.
- Users: airlines and dispatchers (contrail avoidance), climate researchers, and carbon accounting or MRV for non-CO2 effects.

### Observable -> method -> output
- Observable: thin, cold, linear features in the split-window brightness-temperature differences, 2 km at nadir. "Ash" false colour: R = C15-C13 (12.3-10.3 µm), G = C14-C11 (11.2-8.4 µm), B = C13.
- Method:
  1. A CNN segmentation model (U-Net-class) trained on OpenContrails human labels.
  2. Line extraction from the mask.
  3. Attribution: advect ADS-B flight tracks with ERA5/GFS winds, then match by geometry and time (Sarna et al. 2025 approach).
- Output: contrail mask and segments per frame, a contrail-to-flight table, and "% of flights producing persistent contrails" per region and hour.

### Evidence
- Ng et al. 2024, "Contrail Detection on GOES-16 ABI With the OpenContrails Dataset", IEEE TGRS 62:1-14. arXiv:2304.02122 [verified, PDF read].
  - 20,544 train and 1,866 validation human-labelled examples (4 labellers each).
  - Uses temporal context of 5 frames before and 2 after.
  - Evaluated with AUC-PR and line-segment PR.
  - Confirms diurnal contrail coverage (about 0.1% at midnight, about 0.21% at the morning peak over the domain) and a COVID-era drop.
- Sarna et al. 2025, "Benchmarking and improving algorithms for attributing satellite-observed contrails to flights", AMT 18:3495, https://amt.copernicus.org/articles/18/3495/2025/ [reported via search summary; full paper not opened].
  - Synthetic benchmark; about 25% precision improvement claimed.
- Meijer et al. 2024, AMT 17:6145, contrail altitude from GOES-16 trained on CALIOP collocations: RMSE 570 m [reported, search snippet].
- arXiv:2510.16891 notes there is no large human-labelled contrail-to-flight dataset [reported].
- Implementations: the Kaggle "Google Research - Identify Contrails to Reduce Global Warming" (2023) solutions are public [reported, not checked]. Colab loader is linked from the dataset README [verified, link present].

### Datasets
| Dataset | Link | License | Res | Coverage | Volume | Access verified? |
|---|---|---|---|---|---|---|
| OpenContrails labels and imagery | `gs://goes_contrails_dataset/20250305/tfrecords/` | CC BY 4.0 (LICENSE file) | 2 km, 10 min, GOES-16 2019-2020 | GOES-16 disk | train shards about 2.5-2.7 GB each, 100 shards (about 260 GB) | **Yes:** anonymous JSON listing, README and LICENSE read 2026-12-05. Shard sizes listed; no shard downloaded. |
| GOES-19 ABI L2 CMIP (current GOES-East) | `s3://noaa-goes19/ABI-L2-CMIPC/` (CONUS), `ABI-L2-MCMIPF` (full disk) | NOAA open data | 2 km IR, 5 min CONUS / 10 min full disk | Americas | CONUS single band about 3.6 MB; MCMIPF about 364 MB per frame | **Yes:** downloaded C11/C13/C14/C15 CONUS for 2026-12-04 15:01 UTC (`laneC/goes/`). Read with h5py: shape 1500x2500, C13 BT 204-308 K. Rendered ash RGB (`laneC/goes/ash_crop.png`); thin dark linear features are visible, consistent with contrails [speculation until a model or labeller confirms]. |
| ADS-B (adsb.lol) | see Idea 1 | ODbL [reported] | ~1 s | global | ~3.5 GB/day | release listing verified |
| ERA5 / GFS winds for advection | CDS (account) or `s3://noaa-gfs-bdp-pds` | open | 0.25° hourly | global | small subsets | not checked |

Domain shift: OpenContrails is GOES-16, 2019-20, while live data is GOES-19. The ABI instruments are the same design, so the shift is expected to be small [speculation]. It should be tested.

### Confounders, uncertainty, validation
- Confounders:
  - Cirrus streaks, cloud streets and ship tracks (low and warm).
  - Contrails that are too young or narrow for 2 km pixels: GOES sees only spread, persistent ones, which are the climate-relevant ones.
  - Advection error dominates attribution.
- Validation:
  - Pixel or segment: the OpenContrails validation split.
  - Attribution: no human ground truth exists. Use Sarna's synthetic benchmark, a manual check of about 50 contrails, or the S2 cross-check in the Idea 1 combo: Heiselberg shows S2 contrails form "rainbows" anchored to the visible aircraft.
- Signal vs uncertainty: a per-flight attribution claim is weak. An aggregated "share of flights in region X at hour Y forming persistent contrails" is more robust.

### Smallest feasibility experiment
1. **Done:** live GOES-19 IR access and ash render.
2. 3-4 h on a GPU: train a small U-Net on 2-3 OpenContrails shards (about 8 GB). Evaluate on the validation split.
   - Completion check: Dice or AUC-PR within reach of the paper baseline (numbers to be taken from the paper or Kaggle).
3. Run the model on one day of GOES-19 CONUS frames (288 x 4 bands x 3.6 MB, about 4 GB). Overlay one adsb.lol day, with advection by constant wind as a baseline.
4. Holdout: train on 2019 months, test on 2020 months; test generalisation to GOES-19 2026 by spot-labelling.

### Demo reveal and Chalk's role
- Reveal: a live US map of contrails detected in the last hour. Click a contrail to see the candidate flight(s) and the % of flights in this corridor forming persistent contrails right now.
- Chalk role (proposed):
  - GPU functions for training and batch inference over every 5-minute frame.
  - Streaming or scheduled resolvers pulling new GOES-19 objects.
  - Feature store keyed by flight_id (contrail_formed, length) and by region-hour.
  - Served inference endpoint.
- Fallback scope: detection only, with no attribution, as a contrail coverage timeline versus flight density.

### Evidence gaps and recommendation
- Contrail detection is crowded: Google Research has the dataset, the models and an attribution paper. Our contribution would be a live replication plus an open per-flight view, which is less surprising.
- Recommend **MAYBE**. Pursue only if the team wants a GPU-heavy Chalk story and climate impact. The combination with Idea 1 (S2 parallax gives contrail and aircraft altitude) is the distinctive angle, but it is unproven: no paper found doing S2 contrail-altitude retrieval specifically [speculation].

---

## Idea 3: Map of the invisible radio spectrum: C-band RFI in Sentinel-1  (candidate)
- **Inference:** ground C-band emitters (air-defence and weather radars, some telecom) imprint bright stripes or bursts on Sentinel-1 data. From these we can map where powerful C-band transmitters operate, and when. Users: spectrum regulators, SAR data-quality teams, and OSINT.
- **Observation vs interpretation:** a stripe is a physical RFI observation. Attributing it to a military system is an interpretation, and Bellingcat warns about this explicitly.
- **Evidence:**
  - Monti-Guarnieri et al. 2017, *Remote Sensing*, proposed S1-based global RFI monitoring and produced a European RFI map [reported, DOAJ listing only].
  - Bellingcat Radar Interference Tracker (2022, Google Earth Engine) [reported, https://bellingcat.gitbook.io/toolkit/more/all-tools/radar-interference-tracker].
- **Data:** the Planetary Computer `sentinel-1-grd` STAC search works anonymously [verified 2026-12-05: two S1D IW GRDH items over the Negev, 2026-11-28; assets vv/vh/thumbnail/noise; anonymous SAS token endpoint returned a token]. Sentinel-1D is operating in 2026.
- **Gaps:**
  - Prior art is mature: Bellingcat's tool already exists.
  - Validation needs a list of known radar sites, for example the national weather-radar network (OPERA, the EUMETNET programme networking European weather radars).
  - Ethical and political sensitivity.
- **Recommendation: maybe-drop.** A nice side layer, but the novelty is low and the "insight" drifts into military interpretation.

## Idea 4: Night-light outages and recovery (VIIRS Black Marble VNP46A2)  (candidate, overlaps Lane A)
- **Inference:** daily lunar- and BRDF-corrected night radiance drop or recovery per neighbourhood after storms or grid failures.
- **Evidence:** Román et al. 2019 (Puerto Rico, Hurricane Maria) [reported].
- **Data:** LAADS DAAC requires a free NASA Earthdata login, which a teammate would need to create; it is also on Google Earth Engine [reported]. Not checked by me (no account).
- **Assessment:** well-trodden, and Lane A covers infrastructure.
- **Recommendation: drop for Lane C**, or hand to Lane A.

## Idea 5: GOES GLM lightning as an ignition and severe-weather precursor  (candidate, short)
- **Data:** GLM L2 LCFA files every 20 s, about 260 KB each, on `s3://noaa-goes19/GLM-L2-LCFA/` [verified listing and HEAD 2026-12-05].
- **Possible reveal:** a lightning "jump" before severe weather, or lightning-ignited wildfires (GLM × FIRMS).
- **Assessment:** prior art is strong (lightning-jump literature) and wildfire overlaps Lane A.
- **Recommendation: drop**, but keep GLM as a cheap extra layer.

## Dropped quickly
- **SAR coherence loss for damage or activity:** needs SLC pairs and an interferometric pipeline; heavy to download; ASF needs an Earthdata login. Not feasible to validate by cutoff.
- **Shadow length -> building or tree height:** too close to the inspiration (oil-tank shadows).
- **Sun-glint sea state:** maritime, Lane B.
- **Starlink streaks:** low decision value.

---

## Summary for team selection
| Idea | Surprise | Data ready? | Feasible by cutoff? | Chalk role | Recommendation |
|---|---|---|---|---|---|
| 1 S2 "speed camera" (trucks + aircraft) | High: band timing turns an imaging satellite into a velocity sensor | Yes: S2 COGs read; BASt 2025 hourly zip (268 MB) available; ADS-B listed | Yes: corridor-scale with Sunday-ban falsification test | Tile fan-out over COG windows, road-segment × date features, joins to counts, served index, sandbox for untrusted pickle | **PURSUE** |
| 2 GOES contrails -> flights | Medium (Google did much of it) | Yes: GOES-19 read; OpenContrails CC BY listed | Detection yes; attribution partial | GPU train and inference every 5 min, flight-keyed features | MAYBE (or as a layer of 1) |
| 3 S1 RFI spectrum map | Medium-high visually | Yes (PC STAC + SAS) | Yes | per-scene stripe detector at scale | maybe-drop (prior art, sensitivity) |
| 4 VIIRS outages | Low (known) | Needs Earthdata login | Yes | per-tile time series | drop for Lane C |
| 5 GLM lightning | Low-medium | Yes | Yes | streaming ingest | drop / extra layer |

Blockers:
- The truck-class column layout in the BASt CSV is not yet verified.
- S2TD's pickled model is untrusted and was trained on the pre-2022 processing baseline; plan to retrain or re-implement.
- There is no ground truth for contrail-to-flight attribution.

## Chalk capability checks

Checked 2026-12-05 from rhat27's machine with Chalk CLI v1.59.0 (`chalk whoami`, `chalk environment --json`, `chalk user list`, `chalk branch list`, `chalk features list`) and the current docs. Nothing was deployed or changed.

| Question | How checked | Result | Date |
|---|---|---|---|
| Can all three members log in to the team space? Which project/environment? | `chalk user list`, `chalk environment --json` | **[verified]** Team `Cretaceous`. Environment **`momentum-sf`** (id `crtcc97c7d38`), Chalk **Serverless** on GCP `us-east4`. All three emails are listed in the team. `chalk.yaml` says `project: Default` and the local CLI shows *no active environment*, so each of us should select it once with `chalk environment momentum-sf`. | 2026-12-05 |
| Each member's role | `chalk user list` | **[verified]** All three have environment role **owner**; Ferdinand is also `team_owner`. rhat27's team permissions include `sandbox.manage`, `scaling_group.manage`, `training.manage`, `volume.manage/write`, `secrets.write`, `workflow.run`. Role is not a blocker. | 2026-12-05 |
| Does a mainline deployment exist (needed before branch deploys)? | `chalk features list`, `chalk branch list` | **[verified] No.** `invalid_argument: no deployment ID provided and no active deployment found for environment 'crtcc97c7d38'`; no branches. The demo owner must do the first mainline `chalk apply` before anyone can `chalk apply --branch`. Sandboxes, scaling groups and functions (`chalkcompute`) do not need a feature deployment. | 2026-12-05 |
| Available GPU types and counts; quotas; max runtime | Docs: [resources-and-gpus](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus), [serverless](https://docs.chalk.ai/docs/serverless) | **Not yet verified.** Serverless: host pools are not configurable; GPU types are "limited to the GPU types available on serverless clusters". Quotas (CPU, memory, GPUs, concurrent sandboxes/scaling groups, functions, model deployments) are shown in the dashboard under **Settings > Quotas**. If "Other GPU types" shows limit 0, each GPU request must name a listed type. Host-class sandboxes fail immediately when no capacity (waits ≤5 min if scaling); k8s-class waits ~5 min then fails; scaling groups wait. GPU `k8s` sandboxes cannot `exec` (pass an `entrypoint`). **TODO:** read Settings > Quotas in the dashboard. | 2026-12-05 |
| Storage for large rasters | `chalk environment --json`, [volumes](https://docs.chalk.ai/docs/compute/volumes) | **[verified]** Environment has GCS buckets for datasets, plan stages, source bundles and model registry (Chalk-managed). Chalk volumes exist (we have `volume.manage/write`), billed per GiB-month. Size limits not checked. Simplest pattern: stream COGs from public S3/GCS (Earth Search, Planetary Computer) directly inside sandboxes rather than staging. | 2026-12-05 |
| "Unlimited credits": actual limits | [serverless billing](https://docs.chalk.ai/docs/serverless) | **Not verified.** Serverless bills per second (GPU-seconds, vCPU-s, GiB-s, egress). Quotas cap concurrency regardless of credits. Ask Chalk staff on site. | 2026-12-05 |
| Smallest GPU job runs end-to-end (sandbox/function) | — | **Not run.** Needs `chalkcompute` (Python ≥3.11). rhat27's machine has Python 3.9 and no `uv`. Next step: `uv sync`, then a `Sandbox(image="nvcr.io/nvidia/pytorch:24.01-py3", gpu="nvidia-l4", compute_class=ComputeClass.K8S, entrypoint=["nvidia-smi"])`, or whatever GPU type the Quotas page lists. | 2026-12-05 |
