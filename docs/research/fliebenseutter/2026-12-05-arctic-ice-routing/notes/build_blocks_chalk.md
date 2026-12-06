# Implementation Building Blocks + Chalk GPU Plan (15-h prototype: SAR sea-ice maps -> ice-aware routing)

Legend: **[UNVERIFIED]** = from prior knowledge or inference, not confirmed against a fetched source in this session.

## 1. Code to reuse (AutoICE / AI4Arctic, winning solutions, weights, training time)

### Takeaway
Fork **MMSeaIce** (the AutoICE 2023 winner, University of Waterloo), which is built on the official AI4Arctic starter kit. It is a multi-task U-Net (SIC, SOD, FLOE) on 10x-downsampled Sentinel-1 + AMSR2 + ERA5 patches, and trains in about 3.5 h on one A100-40GB. No pretrained weights are published and no license file was found, so plan to train a small, shortened model on Chalk GPU and label it a "technical gap".

### Cited Findings
- The AutoICE challenge had 129 teams. A University of Waterloo team won with MMSeaIce, a multi-task U-Net predicting SIC, SOD and FLOE from Sentinel-1 SAR — [Chen et al., The Cryosphere 2024](https://tc.copernicus.org/articles/18/1621/2024/); [UWaterloo news](https://uwaterloo.ca/water-institute/news/mapping-sea-ice-artificial-intelligence)
- Code: https://github.com/echonax07/MMSeaIce — [TC paper, code availability](https://tc.copernicus.org/articles/18/1621/2024/)
- Hardware: 1x NVIDIA A100-SXM4-40GB, 128 GB RAM, PyTorch 1.12, **about 3.5 h of training on average**, 500 iterations per epoch, cosine annealing with restarts every 20 epochs — [TC paper](https://tc.copernicus.org/articles/18/1621/2024/)
- Scores: leaderboard combined 86.3% (SIC 92.0%, SOD 88.6%). Retrained average on the test set: combined 87.3%, SIC R² 91.7%, SOD F1 88.2%, FLOE F1 76.4% — [TC paper](https://tc.copernicus.org/articles/18/1621/2024/)
- Techniques that drove the gains:
  - SAR and labels downsampled 10x, with 256x256 patches
  - AMSR2 18.7 and 36.5 GHz plus ERA5 inputs (skin temperature excluded)
  - lat/lon and month as input channels
  - MSE loss for SIC, cross-entropy for SOD/FLOE with higher weight
  - separate decoders per task helped FLOE
  
  — [TC paper](https://tc.copernicus.org/articles/18/1621/2024/)
- Repository contents: PyTorch 1.12 / Python 3.9, mmcv 1.7.1 config style, `unet.py` + `swin_transformer.py`. Train with `quickstart.py <config> [--wandb-project] [--workdir]` (winning config `configs/sic_mse/sic_mse.py`), test with `inference.py` (needs a `.pth` you train yourself). The README's interactive Slurm example requests **1x V100, 32 GB RAM, 6 CPUs, 2.5 h**. **No license file and no pretrained weights are linked** — [GitHub echonax07/MMSeaIce](https://github.com/echonax07/MMSeaIce)
- Official starter kit astokholm/AI4ArcticSeaIceChallenge contains `unet.py`, `loaders.py`, `quickstart.ipynb`, `introduction.ipynb`, `functions.py`, `convert_raw_icechart.py` and `test_upload.ipynb`. It was tested with Python 3.9.11 and PyTorch 1.12.1+cu116. No license was visible on the page — [GitHub](https://github.com/astokholm/AI4ArcticSeaIceChallenge)
- Dataset: Ready-To-Train AI4Arctic Sea Ice Challenge Dataset. It has 533 netCDF files (513 train, 20 test). v2 added 20 scenes and was renormalised; a later version removed a scene with a faulty chart. The test set is CC BY 4.0 — [DTU record](https://data.dtu.dk/articles/dataset/Ready-To-Train_AI4Arctic_Sea_Ice_Challenge_Dataset/21316608); [Test set (figshare)](https://figshare.com/articles/dataset/Ready-To-Train_AI4Arctic_Sea_Ice_Challenge_Test_Dataset/21762830); [collection DOI 10.11583/DTU.c.6244065](https://data.dtu.dk/collections/AI4Arctic_Sea_Ice_Challenge_Dataset/6244065)
- Related benchmarks: IceBench (deep-learning sea-ice type classification benchmark), [arXiv 2503.17877](https://arxiv.org/pdf/2503.17877). TinyIceNet (low-power SAR sea-ice segmentation on FPGA), [arXiv 2603.03075](https://arxiv.org/pdf/2603.03075)

### Inferences
- An A10G or L4 has about 1/3 to 1/2 of A100 throughput **[UNVERIFIED]**. A full MMSeaIce run is likely 7–10 h there, which is too long. Hackathon budget: about 1.5–2 h on 1x L4/A10G with fewer epochs, SIC-only or SIC+SOD, and 10x-downsampled patches. Expect a degraded but demo-able model. An A100 (`nvidia-tesla-a100`) would allow something near a full run if the quota permits.
- Porting from PyTorch 1.12 to a current torch on python3.12 should be minor, but mmcv 1.7.1 may not build on py3.12 **[UNVERIFIED]**. Run training in an NVIDIA PyTorch container image, or strip the mmcv config dependency and use the plain starter-kit `unet.py` and `loaders.py`.
- Download size: the full ready-to-train set is reported to be tens of GB **[UNVERIFIED; the DTU page returned 403]**. Pull a 50–100 scene subset into a Chalk Volume early, in hour 0–1.
- Foundation models: no sea-ice-specific Prithvi or TerraMind fine-tune was found in this session. Treat it as a "future work" slide, not a dependency.

### Gaps
- Exact dataset size in GB: the DTU page blocked the fetch.
- Licenses for MMSeaIce and the starter-kit code were not found. Check the repos before redistributing; using them in a hackathon demo is low risk.
- Names and repos of the 2nd and 3rd place AutoICE teams were not found in this session.
- No published pretrained AutoICE weights were found.
- No found sea-ice fine-tunes of Prithvi or TerraMind.

## 2. Routing code (PolarRoute/MeshiPhi, custom SIC raster, alternatives)

### Takeaway
PolarRoute (BAS) is pip-installable and has a 3-step CLI (mesh, vehicle, route), with SIC fed via MeshiPhi "scalar" dataloaders (`amsr`, `icenet`, `baltic_sic`, `visual_iced`, ...). A custom U-Net raster needs a small custom scalar loader, or a NetCDF made to mimic a supported one. For a 15 h build, the safer primary path is a **custom A\* / least-cost path on an EPSG:3413 grid** (skimage `route_through_array` or networkx). Keep PolarRoute as a stretch or credibility item.

### Cited Findings
- Install with `pip install polar-route`. MeshiPhi installs automatically and some features need GDAL — [PyPI polar-route](https://pypi.org/project/polar-route/)
- MeshiPhi is also standalone (`pip install meshiphi`). It includes data-driven vehicle models that compute speed limits and fuel per grid cell — [PyPI meshiphi](https://pypi.org/project/meshiphi/)
- CLI pipeline — [PolarRoute docs](https://bas-logist.github.io/PolarRoute):
  ```bash
  create_mesh examples/environment_config/grf_example.config.json -o mesh.json
  add_vehicle examples/vessel_config/SDA.config.json mesh.json -o vessel_mesh.json
  optimise_routes examples/route_config/traveltime.config.json vessel_mesh.json examples/waypoints_example.csv -o routes.json
  ```
  The pipeline has three stages: a non-uniform environmental mesh, mesh-optimal paths, then physics-informed smoothing. Gaussian Random Field data can be generated for testing. Reference pages: [CLI](https://bas-logist.github.io/PolarRoute/cli/), [config overview](https://bas-logist.github.io/PolarRoute/config/overview/), [vessel config](https://bas-logist.github.io/PolarRoute/config/vessel_performance/), [route config](https://bas-logist.github.io/PolarRoute/config/route_planning/), [outputs](https://bas-logist.github.io/PolarRoute/output/)
- MeshiPhi scalar dataloaders handle "a single value per lat/long(/time)", with sea ice concentration as the example. Data can be NetCDF, CSV or anything castable to a pandas DataFrame or xarray Dataset. A custom loader subclasses the scalar base class and implements `import_data(bounds)`: open with xarray, rename coordinates to `lat`/`long`, trim to bounds. Projection is set via `in_proj` in `add_default_params`. Built-in config names include `amsr`, `icenet`, `baltic_sic` and `visual_iced`, and SIC loaders rename their variable to `SIC`. `visual_iced` reads NetCDF and TIFF, single files only — [MeshiPhi scalar docs](https://bas-amop.github.io/MeshiPhi/dataloaders/scalar); [overview](https://bas-amop.github.io/MeshiPhi/dataloaders/overview); [AMSR loader](https://antarctica.github.io/MeshiPhi/html/sections/Dataloaders/scalar/implemented/AMSR.html); [Visual_iced](https://antarctica.github.io/MeshiPhi/html/sections/Dataloaders/scalar/implemented/visual_iced.html)

### Inferences
- **Fastest custom-raster hack:** write the U-Net SIC output as a NetCDF on a lat/lon (or EPSG:3413 with `in_proj`) grid with variable `SIC` in percent, and point a `visual_iced`-style or custom scalar loader at it **[UNVERIFIED exact config keys]**. Budget at least 2 h for PolarRoute config debugging.
- **Primary path (robust, about 150 LOC)** **[UNVERIFIED API details, standard libs]**:
  - Reproject SIC to a 10–25 km EPSG:3413 grid.
  - Cost per cell = distance / speed(SIC, ice class), using a POLARIS-like speed table; for example speed drops sharply above 30–70% SIC, and cells above about 90% are impassable for a non-icebreaker.
  - Solve with `skimage.graph.route_through_array(cost, start, end, fully_connected=True, geometric=True)` or `networkx.astar_path` on an 8-connected grid.
  - Mask land with a coastline raster such as Natural Earth or GSHHG.
- **Baseline route:** the `searoute` Python package (`pip install searoute`, `sr.searoute(origin, dest)` returns GeoJSON, about 1-line) for an "ice-unaware" shortest sea path, or the Suez/Panama alternative for the NSR/NWP-vs-traditional story **[UNVERIFIED API]**.
- Savings model: fuel (t) = Σ segment time × SFOC × power(speed, SIC). CO2 = fuel × 3.114 tCO2/t for HFO (the IMO default Cf) **[UNVERIFIED in this session]**. Compare (a) ice-aware vs. naive great-circle-through-ice (which gets stuck, or slows or detours), and (b) NSR vs. Suez.

### Gaps
- The exact PolarRoute route-config schema and the waypoints CSV columns were not fetched. Check `examples/waypoints_example.csv` in the repo.
- Whether output is GeoJSON or a custom JSON: see the [outputs page](https://bas-logist.github.io/PolarRoute/output/), not fetched.

## 3. Chalk mapping (official docs, exact APIs)

### Takeaway
Chalk Compute provides everything needed:
- `chalkcompute.Volume` holds data and weights.
- A GPU `Sandbox` (or the `@chalkcompute.training` decorator with checkpoints and the Model Registry) runs training.
- `@chalkcompute.function(gpu=...)` plus `.defer()` / `chalkcompute.gather()` fans out per-scene inference. **Default concurrency is 1, so raise it.**
- `chalkcompute.ScalingGroup` serves the route API (`sg.call`, `web_url`).
- `@features` / `@online` classes such as `IceCell` and `Route` give the feature-store story.

GPU types available in the `momentum-sf` cluster are unverified. Run a 1-minute probe Sandbox at hour 0.

### Cited Findings
- **GPU strings (AWS):** `nvidia-tesla-t4, nvidia-a10g, nvidia-l4, nvidia-l40s, nvidia-tesla-v100, nvidia-tesla-a100, nvidia-a100-80gb, nvidia-h100-80gb, nvidia-h100-mega-80gb, nvidia-h200-141gb, nvidia-rtx-pro-6000, nvidia-b200`.
  - Syntax: `"type:count"`, `"type"` or `"count"`.
  - Schedulable types depend on the cluster's GPU node pools, and **each GPU host provides one GPU**.
  - CPU must be `250m`, `500m` or a power of 2. Memory must be at least 2Gi per core. Defaults are 250m CPU / 512Mi.
  - A request that doesn't fit gives "Unschedulable: no configured host pool can satisfy ...".
  - A `k8s` sandbox doesn't support `exec`.
  
  — [Resources & GPUs](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md)
- **GPU Sandbox** — [Resources & GPUs](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md):
  ```py
  sandbox = Sandbox(image="nvcr.io/nvidia/pytorch:24.01-py3", gpu="nvidia-l4", cpu="8", memory="64Gi", compute_class=ComputeClass.K8S).run()
  ```
  The default is `compute_class=ComputeClass.HOST`. `exec` / `exec_stream` / `exec_start` work only on `host` — [Sandbox overview](https://docs.chalk.ai/docs/compute/sandbox.md). Basic form: `from chalkcompute import Image, Sandbox; Sandbox(image=Image.debian_slim()).run()`
- **Volumes** — [Volumes](https://docs.chalk.ai/docs/compute/volumes.md):
  ```py
  vol = chalkcompute.Volume("my-data")            # CLI: chalk volume create chalk://my-data
  vol.put_file("models/latest.bin", model_bytes); vol.read_file(...); vol.listdir("data/")
  with vol.batch_upload() as batch: batch.put("data/train.csv", train_csv)
  chalkcompute.Sandbox(image=..., volumes=[("my-data", "/data")]).run()
  # CLI: chalk volume cp ./local-model.bin chalk://my-data/models/latest.bin
  ```
  Writes are buffered. To commit, run `/data/.chalk-volume/commit` (blocking), or use `sync` / `fsync`, or terminate (about 10 s grace). To see newer commits, run `/data/.chalk-volume/reload`. Volumes are versioned (`vol.versions()`, `vol.at_version(id)`, `.fork("name")`, URIs `chalk://my-data@3`) and have no live coordination between sandboxes.
- **Functions** — [Configuring functions](https://docs.chalk.ai/docs/functions/configuring-functions.md); [Defining a function](https://docs.chalk.ai/docs/functions/defining-a-function.md):
  - Supported params: `gpu="nvidia-l4"`, `cpu="2"`, `memory="4Gi"`, `volumes=[("model-cache", "/models")]`, `secrets=[chalkcompute.Secret.from_chalk_env("HF_TOKEN")]`, `retries=3`, `image=chalkcompute.Image.base("python:3.12-slim").run_commands("pip install ...")`, `Image.debian_slim().add_local_python_source("helpers")`.
  - **Deploy by running the defining script**: `uv run python deploy.py` or `uv run python -m mypkg.pipeline`. Running a package file by path errors.
- **Calling / fan-out** — [Calling & fan-out](https://docs.chalk.ai/docs/functions/calling-and-fan-out.md):
  ```py
  handle = add.defer(3, 5); result = handle.get(timeout=5.0)
  add = chalkcompute.RemoteFunction.from_name("add")
  handles = [classify.defer(text) for text in texts]
  results = chalkcompute.gather(handles, timeout=30.0)   # await chalkcompute.gather(handles) inside an event loop
  divide.remote(1.0, 0.0)  # raises chalkcompute.RemoteExecutionError
  ```
  Deferred calls still obey the function's concurrency and rate-limit policies. **Concurrency "defaults to `1` per function"** — [Functions overview](https://docs.chalk.ai/docs/compute/functions.md). It can be set via `with_policies(concurrency={'max_concurrent': 25}, ...)` (documented in the SQL form). Functions have no HTTP route; they are also callable from SQL as `functions.extract_entities(memo)`.
- **ScalingGroup** — [Scaling groups](https://docs.chalk.ai/docs/compute/scaling-groups.md); [Resources & GPUs](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md):
  ```py
  img = chalkcompute.Image.debian_slim("3.12")...entrypoint(["python", "/app/app.py"])
  sg = chalkcompute.ScalingGroup(image=img, name="hello-api", port=8080, min_replicas=1, max_replicas=3,
        startup_probe=chalkcompute.StartupProbe.http("/health")).deploy()
  resp = sg.call("/health", method="GET"); print(resp.status, resp.text())
  # GPU variant: ScalingGroup(..., gpu="nvidia-l4:1", cpu="8", memory="32Gi")
  ```
  The entrypoint is set on the image. `sg.web_url` gives a DNS name over HTTPS. CLI form: `chalk scaling-group create --image=... --name=... --port=8080 --gpu=nvidia-l4:1 --min-replicas ... --max-replicas ...`
- **Training + Model Registry** — [Model training](https://docs.chalk.ai/docs/model_training.md):
  ```py
  @chalkcompute.training(data="sms_spam_v3", cpu="8", memory="32Gi", gpu="nvidia-a10g", max_retries=2)
  run = train_fn.run_training(config=Cfg(...)); run.wait(); run.latest_checkpoint()   # train_fn.local(...) for in-process
  from chalk.ml.chalk_train import checkpoint, log_metrics   # checkpoint(model, metadata={"epoch": e}) -> model.safetensors
  ChalkClient().promote_model_artifact(name="IceNet", run_id=run.run_id, aliases=["latest"])
  ChalkGRPCClient().download_model_artifact(name, version).downloaded_model_files
  ```
  `data=` must name an existing Chalk **Dataset**, created via an offline query with `dataset_name`. Guard `checkpoint()` and `log_metrics()` with the `CHALK_TRAINING_RUN_ID` env var. The `TrainingRunHandle` has `run_id`, `status()`, `wait()`, `latest_checkpoint()` and `cancel()`.

### Inferences (proposed concrete usage)
1. **Hour 0 probe:** for each GPU type, try `Sandbox(image="nvcr.io/nvidia/pytorch:24.01-py3", gpu="nvidia-l4", cpu="4", memory="16Gi", compute_class=ComputeClass.K8S).run()` and record which types schedule. Try `nvidia-a10g`, `nvidia-l4`, `nvidia-tesla-a100` and `nvidia-l40s`.
2. **Data:** `Volume("ai4arctic")`. Populate it from a CPU Sandbox that downloads a subset of DTU netCDFs, then commit. Store weights in `Volume("ice-weights")`.
3. **Training:**
   - **Pragmatic:** a GPU Sandbox (K8S) with `volumes=[("ai4arctic","/data"),("ice-weights","/w")]` running the MMSeaIce or starter-kit training script, then writing `/w/unet.pt` and running `/w/.chalk-volume/commit`.
   - **Chalk-native showcase:** wrap the same loop in `@chalkcompute.training(...)` + `checkpoint()` + `promote_model_artifact(name="sea-ice-unet")`. It needs a Chalk Dataset as `data=`, which is awkward for netCDF rasters **[UNVERIFIED fit]**. A workaround is a tiny Dataset of scene IDs or paths, with the loop reading the actual arrays from the Volume.
4. **Inference fan-out:** `@chalkcompute.function(gpu="nvidia-l4", volumes=[("ice-weights","/w"),("ai4arctic","/data")], image=...)`, then `def infer_scene(scene_id) -> bytes/path`. Driver: `chalkcompute.gather([infer_scene.defer(s) for s in scenes])`. **Raise concurrency** (see the rate & concurrency limits page; the SQL form `max_concurrent`), otherwise the calls run serially. Each GPU host has one GPU, so N parallel calls need N GPU hosts in quota.
5. **Route API:** a FastAPI app in a `ScalingGroup` (CPU only; routing doesn't need a GPU), with `/route?from=&to=&ship_class=`. It loads the latest SIC grid from the Volume, runs A\*, and returns GeoJSON plus savings. The UI calls `sg.web_url`.
6. **Feature layer (Chalk core; Python resolver skills are available in the repo)** **[UNVERIFIED exact syntax, standard chalkpy]**:
   ```py
   from chalk.features import features, DataFrame
   from chalk import online
   @features
   class IceCell:
       id: str            # h3 or "x_y" on EPSG:3413 grid
       lat: float; lon: float
       concentration: float   # 0-1 from U-Net
       stage_of_development: str
       floe_size: str
       passable_speed_kn: float
   @features
   class Route:
       id: str
       origin: str; destination: str; ship_class: str
       distance_nm: float; eta_h: float
       fuel_t: float; fuel_saved_t: float; co2_saved_t: float
   @online
   def cell_speed(c: IceCell.concentration) -> IceCell.passable_speed_kn: ...
   @online
   def route_savings(r: Route.fuel_t, ...) -> Route.fuel_saved_t: ...
   ```
   Query with `ChalkClient().query(input={Route.id: ...}, output=[Route.fuel_saved_t, Route.co2_saved_t])`. Optionally the resolver calls the inference function or route API.

### Gaps
- The exact Python kwarg for function concurrency (e.g. `max_concurrency=`) was not shown on the fetched pages. See https://docs.chalk.ai/docs/functions/rate-and-concurrency-limits.md and the autoscaling page (not fetched).
- Whether `@chalkcompute.function` mounts Volumes the same way as Sandbox: shown in the configuring page as `volumes=[("model-cache","/models")]`, so yes, but persistence semantics are documented only for Sandbox.
- GPU quotas and types in env `momentum-sf` must be probed live.
- Serving a registered model inside a resolver is documented under "Model Deployments" (not fetched); see also https://docs.chalk.ai/docs/model_registry.md.

## 4. Demo UI building blocks

### Takeaway
Use an EPSG:3413 polar map, either OpenLayers + proj4 (most mature for custom polar CRS) or a pre-rendered PNG overlay in a Streamlit/Leaflet app. Show the SIC raster as a colored overlay plus two route lines (naive vs. ice-aware) and a KPI panel.

### Cited Findings
- EPSG:3413 is "WGS 84 / NSIDC Sea Ice Polar Stereographic North": `+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`. NSIDC deprecates 3411/3412 in favour of 3413/3976 — [epsg.io/3413](https://epsg.io/3413); [NSIDC guide](https://nsidc.org/ru/node/52236)
- The official OpenLayers reprojection example registers EPSG:3413 through `proj4.defs` + `register(proj4)` — [OpenLayers example](https://openlayers.org/en/latest/examples/reprojection.html); [vector tiles reprojected](https://openlayers.org/en/latest/examples/vector-tiles-reprojected.html)
- An AOOS guide covers building web polar-projected maps — [AOOS](https://legacy.aoos.org/creating-a-web-based-polar-projected-map)

### Inferences
- **Fastest:** Streamlit + `pydeck`/folium in Web Mercator is acceptable up to about 80°N, but distorts the NWP/NSR. Better: pre-render SIC and routes with cartopy `NorthPolarStereo(central_longitude=-45)` to PNG, and show it in Streamlit beside KPIs (fuel/time/CO2 saved). This is low risk **[UNVERIFIED but standard]**.
- **Nicer:** OpenLayers in EPSG:3413 with NASA GIBS EPSG:3413 WMTS basemap tiles (GIBS publishes Arctic-polar-stereo layers) **[UNVERIFIED in this session]**. Overlay the U-Net SIC as a georeferenced PNG `ImageStatic` with an extent in 3413 metres, and the routes as GeoJSON transformed to 3413.
- Story visuals: SAR scene, then predicted SIC, then routes (searoute baseline / naive vs. ice-aware). Add a slider over dates to show the ice opening, and a Chalk dashboard screenshot (training run, functions fan-out, scaling group).

### Gaps
- No ready-made open-source "ice + route" web demo was found to copy.

## 5. Suggested 15-hour plan (3 people)

### Takeaway
Run three parallel workstreams with hard checkpoints at H3, H7, H11 and H13. Build the fallback first: CMEMS/OSI-SAF/AMSR2 SIC drives routing from hour 3. The U-Net only replaces the input once it works.

### Cited Findings
- About 3.5 h on an A100 is the full-quality training reference — [TC paper](https://tc.copernicus.org/articles/18/1621/2024/). The README's interactive example is a 2.5 h V100 session — [MMSeaIce repo](https://github.com/echonax07/MMSeaIce)
- The default concurrency of 1 means fan-out runs serially until it is raised — [Chalk functions](https://docs.chalk.ai/docs/compute/functions.md)

### Inferences (plan)
**People:** A = data and model on Chalk GPU. B = routing and savings, plus the Chalk features/API. C = UI, story and pitch.

| Hour | A (ML / Chalk GPU) | B (Routing / Chalk API) | C (UI / Story) |
|---|---|---|---|
| 0–1 | Probe GPU types via Sandbox. Create Volumes. Start the DTU subset download (about 50–100 scenes plus test) into `ai4arctic` | Pick the corridor (e.g. Bering Strait to Barents via NSR, or Baffin to Beaufort via NWP). Fetch AMSR2/OSI-SAF SIC for 1 date (fallback input) **[UNVERIFIED source choice]** | Build the storyboard and KPIs. Set up the map skeleton (cartopy PNG or OpenLayers 3413) |
| 1–3 | Port the starter-kit/MMSeaIce loader + U-Net to a py3.12 torch image. Do a 5-min smoke train on GPU | Build the EPSG:3413 grid, land mask, speed(SIC) table and A\* (`route_through_array`). Add the `searoute` baseline | Draw the SIC overlay and routes from B's GeoJSON. Draft the slides |
| **H3 checkpoint** | The training loop runs on the Chalk GPU | Ice-aware route on fallback SIC works | Map renders real data |
| 3–7 | Full training run (about 1.5–3 h, SIC-first, SOD if time). Meanwhile write the `@chalkcompute.function` inference + `gather` fan-out | Fuel/CO2 model (SFOC, power-speed, ice penalty). Chalk `@features IceCell/Route` + `@online` resolvers. FastAPI route service | Wire the UI to the route API. Add the date slider and KPI panel |
| **H7 checkpoint** | Checkpoint saved to Volume/Registry. Inference produces a SIC GeoTIFF/NetCDF | `ScalingGroup` deployed and the UI calls it | End-to-end demo on fallback SIC |
| 7–11 | Fan-out inference over N scenes into a mosaic SIC grid. Optional: `@chalkcompute.training` + `promote_model_artifact` for the "registry" story | Swap the U-Net SIC into routing. Compare U-Net vs. AMSR2 routes. Optional: PolarRoute run on the same NetCDF | Polish. Record a backup screen video |
| **H11 checkpoint** | Freeze the model | Freeze the numbers (savings table) | Content-complete deck |
| 11–13 | Metrics slide (R² vs. charts on test scenes). Label the "technical gaps" | Sensitivity analysis (ship class, date) | Rehearse the pitch |
| 13–15 | Buffer and bug fixes | Buffer | Final video and submission before the 13:00 PT Dec 6 cutoff |

**Fallbacks:**
1. GPU unavailable or quota too small: train on `nvidia-tesla-t4` or CPU with a tiny U-Net for a few epochs, or skip training. Run only inference with a model trained earlier, or use AMSR2 SIC directly and show the Chalk GPU pipeline "wired but small".
2. Training underperforms: route on AMSR2/CMEMS SIC and show U-Net output side-by-side as "SAR-resolution refinement (WIP)".
3. PolarRoute is too fiddly: use the custom A\*, which is the default anyway.
4. Fan-out quota is 1 GPU: keep `concurrency=1` and run sequential `.defer()` calls over 3–5 scenes. The story is unchanged.
5. ScalingGroup issues: run FastAPI locally and call Chalk Functions via `.remote()`.

Technical gaps to label in the pitch:
- Short training budget compared with the 3.5 h A100 reference.
- AI4Arctic covers Greenland/Canadian waters (DMI/CIS charts) **[UNVERIFIED in this session]**, so generalisation to the NSR is untested.
- Ice drift is not modelled, and the speed(SIC) table is heuristic rather than POLARIS-certified.
- The fuel model is simplified.

### Gaps
- The availability and latency of near-real-time Sentinel-1 for the chosen dates (Copernicus Data Space) were not researched here; another researcher covers data sources.
- Real GPU quotas in `momentum-sf` are unknown and must be checked at H0.
