# Lane C notes (fabianfrankwerner): unconventional physics-based inference and Chalk fit

Cross-lane notes from fabianfrankwerner's 2026-12-06 run, made with Claude Code research agents. Lane C belongs to rhat27; these notes add to [C.md](../../../C.md) and do not replace it. The Chalk section is read from the docs only; nothing was deployed. Labels: figures with an opened link or a query shown are **[verified]**; **[reported]** means taken from a search snippet or a page that was not opened.

Research pass on 2026-12-06. Browsing worked. Links below were opened unless marked **[reported]**. MDPI and DOAJ returned HTTP 403.

## Part 1: candidates

### 1. Truck counts from the Sentinel-2 band time offset (top pick for this lane)

- **What it reveals:** Sentinel-2's push-broom sensor captures each colour band at a slightly different moment, so a moving truck appears as a blue-green-red "rainbow" streak. Counting those streaks along a highway gives a freight-activity index without any road sensors.
- **Users and decision:** freight and economic nowcasters, port and corridor planners, and state transport departments where count stations are sparse. It shows where and when freight demand shifts, checked against official data.
- **Physics:** band offsets are B02 0 s, B08 0.263 s and B04 1.005 s. Over about 1 s, a truck at 80 km/h moves about 22 m, which is about 2 pixels at 10 m.
- **Reported accuracy:** Fisser et al. 2022, *Remote Sensing* 14(7):1595, peer-reviewed **[reported; confirm from the PDF before using on slides]**.
  - Random forest overall accuracy 84%.
  - Mean F1 0.74 across 350 validation boxes, ranging from 0.36 in Kenya to 0.88 in Poland.
  - Against 26 German count stations over 390 dates: r = 0.82, RMSE 43.7.
  - It underestimates counts on 81% of dates. The authors recommend it for relative traffic, not absolute counts.
  - Sources: [UTM record](https://libmast.utm.my/Record/doaj.art-6f00db68e1d44a4385cc43ffd27df7e4) and [PDF](https://opus.bibliothek.uni-wuerzburg.de/files/26717/remotesensing-14-01595-v3.pdf).
- **Code:** [hfisser/S2TD](https://github.com/hfisser/S2TD) (MIT, opened). No trained model file was found in the repository.
- **Band-offset reference:** [Heiselberg 2019, *Sensors*](https://pmc.ncbi.nlm.nih.gov/articles/PMC6651096/) (peer-reviewed, opened).
- **Confounders:**
  - Clouds and cloud shadow.
  - Cars and coloured roofs that produce false streaks.
  - Congestion: trucks that are stopped do not streak.
  - Only one pass at about 10:30 local time, every 2–5 days.
- **What would be new:** a per-road-segment time series with uncertainty, compared with ground truth in Chalk using only data available as of each date. Detection by a GPU model (a small CNN or YOLO trained on S2TD-style labels) or by the S2TD random forest.
- **Smallest experiment that could disprove it:** one German Autobahn segment next to a BASt count station, with about 20 clear dates.
  - The idea fails if image counts do not correlate with the station, or if streaks appear in parking lots.
  - Current BASt open-data access was not verified. The US equivalent, PeMS, needs registration (not verified).
- **Demo:** zoom into a highway and the trucks turn into rainbow ghosts. Then show a 52-week truck-index sparkline next to the count-station line.

### 2. War or disaster damage from a pixel-wise t-test on Sentinel-1 radar

- **What it reveals:** a lasting change in radar backscatter flags destroyed buildings, using free data.
- **Users:** humanitarian responders and insurers deciding where to send aid or adjusters.
- **Method:** a t-statistic for each pixel, comparing VV/VH image stacks from before and after the event (per orbit), averaged over each building footprint. The default threshold is T > 3.3.
- **Accuracy:** building-level AUC 0.88 in Ukraine and 0.81 in Gaza, over more than 500,000 labelled footprints in 12 cities. Source: [Ballinger, arXiv:2405.06323](https://arxiv.org/abs/2405.06323) (preprint, opened).
- **Code:** [PWTT](https://raw.githubusercontent.com/oballinger/PWTT/main/readme.md) runs on Google Earth Engine **[reported]**.
- **Confounders:** construction and demolition, seasonal moisture, orbit geometry, and rubble that still reflects radar.
- **Novelty is limited:** an open dashboard already exists, and a [Red Cross paper, arXiv:2406.02506](https://arxiv.org/pdf/2406.02506) **[reported]** reports beating the method. A new angle would be re-implementing it on Planetary Computer terrain-corrected (RTC) data instead of Earth Engine, or applying it to US wildfire or tornado tracks.
- **Data:** Planetary Computer `sentinel-1-rtc`, CC-BY-4.0. It **requires a Planetary Computer account for SAS tokens** (`msft:requires_account: true`). A possible fallback is `sentinel-1-grd` on Planetary Computer or Copernicus Data Space (untested).
- **Smallest experiment:** Mariupol, Jan–Feb 2022 against Jun 2022, checked against UNOSAT labels.

### 3. Aircraft altitude and speed from Sentinel-2 parallax

- **Physics:** H = (V / V_S2) · H_S2, with H_S2 = 786 km and V_S2 = 7.44 km/s.
- **Evidence:** [Heiselberg 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6651096/).
  - Altitude 1,764 m computed against 1,875 m from ADS-B.
  - Altitude 11,231 m computed against 11,582 m.
  - Speed within about 5–10% after correction.
  - Proof of principle only; very few validation cases.
- **Prior work:** about 80% detection in the English Channel ([Heiselberg 2021, *Remote Sensing* 13:3016](https://mdpi.com/2072-4292/13/15/3016) **[reported]**). Global mapping over 2.31 million images ([Liu et al. 2020, RSE](https://doi.org/10.1016/j.rse.2020.111867) **[reported]**).
- **Assessment:** well covered already, with no clear user or decision. Best used as a visual extra.

### 4. Power-outage restoration from VIIRS Black Marble night lights (VNP46A2)

- **Prior result:** in Puerto Rico after Hurricane Maria, 41% of rural municipalities had prolonged outages against 29% of urban ones (Román et al. 2019, *PLoS One*) **[reported; via NASA, e.g. [svs.gsfc.nasa.gov/4658](https://svs.gsfc.nasa.gov/old/4658)]**.
- **Confounders:**
  - NASA calls the neighbourhood-scale maps experimental and not valid for individual buildings.
  - Diesel generators keep lights on during outages.
  - Clouds delay usable imagery by 48 hours or more.
- **Data and evidence:** NASA Earthdata (free login). No validation accuracy figures were found.

### 5. Cloud-top height from parallax; GOES GLM lightning (NOAA AWS open data)

- Plausible, but no primary sources were opened. Unverified.

### Rejected

- **VIIRS Nightfire:** the Earth Observation Group requires registration, and the licence is unverified.
- **Data-centre heat from Landsat:** no validated source, and the thermal pixels are 100 m, too coarse.
- **Snow-on-roof and building shadows:** need resolution below 1 m; Sentinel-2's 10 m is far too coarse.

## Data access verified (small samples only)

- **Earth Search (no authentication, public S3 COGs)**
  - Query: `https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&bbox=8.40,49.95,8.50,50.05&datetime=2026-06-01T00:00:00Z/2026-08-31T00:00:00Z&limit=2`
  - Result: 27 matches, including `S2B_32UMA_20260826_0_L2A` (29% cloud) and `S2A_32UMA_20260823_1_L2A`.
  - Assets are public, e.g. `https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/U/MA/2026/8/S2B_32UMA_20260826_0_L2A/B02.tif`, plus B04 and B08.
  - Passing a `query=` cloud filter as a GET parameter returned HTTP 400. Use POST for filters.
- **Planetary Computer Sentinel-2 L2A (Bay Area, Nov 2026)**
  - Returned `S2A_MSIL2A_20261111T185821_R113_T10SFG_...` (0.001% cloud) and two more, with B02/B03/B04 10 m COGs.
  - The asset URLs need `planetary_computer.sign()`.
  - The licence field says "proprietary", meaning the Copernicus Sentinel terms (free and open).
- **Planetary Computer `sentinel-1-rtc` (Mariupol, 2022)**
  - Returned 3 items with VV/VH in both orbit directions, e.g. `S1A_IW_GRDH_1SDV_20220628T152026_..._rtc` (ascending, relative orbit 43).
  - Reading the data needs an account.
- **No pixels were opened.**

## Part 2: how Chalk fits (from the Chalk docs; nothing deployed)

- **GPU inference Function**
  - Example decorator: `@chalkcompute.function(image=Image.debian_slim("3.12").pip_install([...]), gpu="nvidia-l4", cpu="4", memory="16Gi", max_batching_size=25, max_buffer_duration=2000, retries=3)`.
  - The handler must accept a batch (`list[...]` or `pyarrow.Table`); otherwise each row is a separate call ([batched-embeddings](https://docs.chalk.ai/docs/compute/batched-embeddings.md)).
  - GPU strings take the forms `"type:count"`, `"type"` or `"count"`.
  - AWS GPU types: t4, a10g, l4, l40s, v100, a100, a100-80gb, h100-80gb, h100-mega, h200, rtx-pro-6000, b200. On GCP, whatever GKE node pools exist.
  - On Chalk Serverless (`ComputeClass.HOST`), each GPU host has one GPU, and Chalk support has to be asked which types are available. **Confirm GPU availability in our environment first** ([resources-and-gpus](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md)).
  - CPU must be 250m, 500m or a power of two, with at least 2Gi memory per core.
- **Calling the Function from features**
  - Use `F.catalog_call("function.detect_trucks", _.tile_href, output_type=pa.string())` inside an `@online(static=True)` or `@offline(static=True)` resolver, or call `.remote_run()` on a chalkdf DataFrame.
  - It takes effect only after `chalk apply`, and the Function and resolver must be in the same environment ([calling-from-a-dataframe](https://docs.chalk.ai/docs/functions/calling-from-a-dataframe.md)).
- **Data model**
  - `RoadSegment` (id, geometry, nearest_station) has many `Observation` rows: segment_id, scene_id, `observed_at` (the FeatureTime), truck_count, clear_fraction and detector_conf.
  - Windowed feature: `windowed("7d", "30d", "90d", expression=_.observations[_.truck_count, _.observed_at > _.chalk_window, _.observed_at < _.chalk_now].mean())`.
  - `std` (needs at least 2 values), `count` and `approx_percentile(quantile=...)` are also available. Query with `RoadSegment.trucks_mean["30d"]` ([aggregations](https://docs.chalk.ai/docs/aggregations.md)).
  - An expression feature can compute the anomaly z-score: (7-day mean − 90-day mean) / 90-day std, with `n_clear_obs` reported as the uncertainty.
- **Ingest**
  - `ChalkGRPCClient.upload_features`: `write_offline` defaults to False, so set it.
  - `ChalkClient.multi_upload_features` writes to both online and offline stores.
  - `upload_features_bulk` fills the materialized aggregates. Records need a FeatureTime column ([upload-features](https://docs.chalk.ai/docs/upload-features.md)).
- **Point-in-time demo:** `offline_query` with past input times returns what was knowable on each date, which allows a backtest against count-station data.
- **Optional pieces**
  - A ScalingGroup serving the detector, following [gpu-tutorial](https://docs.chalk.ai/docs/scaling-groups/gpu-tutorial.md) (T4, `readiness_probe`, `authenticated=True`, `group.call(...)`). Deployment takes about 3–8 minutes, and `min_replicas=1` bills for the GPU even when idle.
  - A Sandbox for the bulk STAC backfill.

## Gaps

- Chalk's docs have no geospatial feature types, so store geometry as strings or IDs.
- The docs give no concurrency or timeout limits for Functions.
- The Fisser et al. accuracy figures need confirming from the PDF.
