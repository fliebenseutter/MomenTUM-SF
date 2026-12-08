# PLAN: dromos

> **Archived.** Working document from the MomenTUM SF hackathon (Dec 5–6, 2026), kept as it was at the end of the event. Open questions and owners below are no longer tracked.

*dromos* (working title): satellite ice detection → ice-aware routes for Arctic shipping, running on Chalk.

Agreed in the grill-me session on 2026-12-05. Research basis: [`docs/research/fliebenseutter/2026-12-05-arctic-ice-routing/summary.md`](../research/fliebenseutter/2026-12-05-arctic-ice-routing/summary.md). This is a prototype: the story and Chalk's role come first. Scientific gaps are listed as **technical gaps**, not hidden.

## 1. Scope

**Pitch:** *"Ice charts show you the ice. dromos computes the safest, fuel-optimal, POLARIS-compliant route through it, and re-plans it every time a new radar pass lands."*

**Customer:** Arctic shipowners and operators already sailing in ice (≈100 NSR + ≈40 NWP transits/year, resupply, expedition cruise).

**Chain:** Sentinel-1 SAR + AMSR2 + thermal (IST) → our ice model on Chalk GPUs (concentration, ice type, uncertainty) → POLARIS risk and speed caps per ship class → PolarRoute → route plus time, fuel, CO2 and risk KPIs.

| Decision | Choice |
|---|---|
| Corridors | **NWP** deep demo with our own model (in-distribution: Canadian ice charts in AI4Arctic). **NSR** with Copernicus/Bremen ice grids only (no own model) |
| Date | Historical transit season (Sept 2024 or the best-looking scene), plus a December "closed today" view |
| Baseline | Layered. **Hero:** ice-aware vs naive (great-circle or coarse ice grid). **Context slide:** Arctic vs Suez |
| Ice source | Copernicus Marine / Bremen AMSR2 grids are the proven baseline and the fallback everywhere. Our model is the SAR-resolution refinement on top |
| Model | Multi-task U-Net (MMSeaIce recipe): concentration (SIC) + stage of development (SOD) + per-pixel uncertainty (small ensemble on Chalk GPUs) |
| Thermal fusion | **de Loe approach:** IST and a cloud mask as extra input channels, on a subset of training scenes. **Fallback:** uncertainty-gated thermal rule (see §7) |
| Router | **PolarRoute first** (BAS, MIT). Our own A* only as a fallback |
| Cost model | IMO **POLARIS** (MSC.1/Circ.1519, Tables 1.1–1.2 limits, Table 1.3 standard risk values; decayed Table 1.4 only with on-board confirmation, so not used). **PC1–PC7:** block cells with RIO < −10; in −10 ≤ RIO < 0 (elevated risk, "should be avoided" in planning) add a cost penalty and cap speed (PC3–PC5 = 5 kn, below PC5 incl. PC7 = 3 kn; verified against Circ.1519 Table 1.2). **Non-ice-class (and below PC7):** block any cell with RIO < 0 ("special consideration", avoid in voyage planning). Time and fuel follow from speed. Ship classes: **PC3, PC7, non-ice-class** |
| Live Chalk moment | **"New pass" button:** a new SAR scene arrives → Chalk inference → ice features update → route re-plans |
| Other Chalk proof | A pitch slide with a short clip or animated pipeline (GPU ensemble training, parallel scene fan-out, fleet route batch) plus static metrics/screenshots from real runs |
| Scene choice | Whatever looks best, archive (AI4Arctic) or recent (Sentinel-1 via Planetary Computer) |

**Out of scope:** real AIS validation (no free Arctic AIS), satellite ice thickness in summer, the Baltic, NSR with our own model, a production UI.

## 2. Owners and workstreams

| WS | Owner | Responsibility | Chalk parts |
|---|---|---|---|
| **A: Data and model** | Fabian (`fabianfrankwerner`) | AI4Arctic subset (figshare), IST matching for the thermal channel, U-Net training and ensemble, inference function, ice-grid export | GPU Sandbox/Function training, Volumes (data and weights), fan-out inference `.defer()`/`gather()` (set concurrency), model registry if it fits |
| **B: Routing and API** | Ferdinand (`fliebenseutter`) | PolarRoute + MeshiPhi setup, POLARIS layers (RIO block + speed caps), baseline routes, fuel/CO2 model, NSR via Copernicus/Bremen, route API, "new pass" re-plan flow | ScalingGroup route API, fleet route batch, `IceCell`/`Route` features, **demo deployment owner** |
| **C: UI and story** | rhat27 | Polar map (EPSG:3413), route and ice layers, KPI panel, re-plan button, Chalk pipeline clip/animation, slides, backup video, submission | Calls the route API; records the Chalk clip |

The **demo deployment** (first mainline `chalk apply`) is owned by Ferdinand, with Fabian as backup. Everyone else uses `chalk apply --branch <github-user>-<topic>`.

## 3. Shared formats (agree first, then build in parallel)

**Ice grid** (A → B; B also produces it from Copernicus/Bremen):
- NetCDF, one file per corridor and date: `ice_<corridor>_<YYYYMMDD>_<source>.nc`, where `source` ∈ `model`, `cmems`, `bremen`.
- Coordinates `lat`, `long` (WGS84 degrees, MeshiPhi naming; regular grid ≤ 5 km in the corridor) and `time`.
- Variables:
  - `SIC`: float, percent 0–100 (PolarRoute/MeshiPhi convention, e.g. `max_ice_conc: 80`);
  - `SOD`: int, POLARIS ice-type index 0–11 (row order of Circ.1519 Table 1.3; lookup in `data/fixtures/README.md`);
  - `SIC_std`: float, ensemble spread in percent. Required for `model`; for `cmems`/`bremen` it may be missing or NaN ("not provided");
  - `thickness`: m, optional, derived from SOD or CMEMS;
  - `land`: int8 (lat, long), optional, 1 = land. Only on land cells may `SIC` be NaN and `SOD` be −1 (WS B's CMEMS grids);
  - `coverage`: int8, optional, model grids only. 1 = observed by the SAR scene, 0 = nearest-filled, with `SIC_std = 100` there. Routing uses the background (CMEMS/Bremen) where `coverage == 0` (`routing/dromos_routing/ice_model.py`).
- Global attributes: `source`, `model_version`, `scene_ids`, `created_utc`, `synthetic` (true/false).
- Reference implementation and validator: `dromos/ice_grid.py`.

**Route** (B → C), GeoJSON FeatureCollection, one LineString per route.
- Properties: `route_id`, `corridor`, `date`, `ship_class` (`PC3` / `PC7` / `none`), `variant` (`ice_aware` = dromos on fresh satellite ice / `conventional` = same router on a 7-day-old 25 km ice picture, cautious / `naive` / `suez`), `plan` (`dromos` / `conventional` / `naive`), `ice_source`, `distance_nm`, `duration_h`, `fuel_t`, `co2_t`, `min_rio`, `blocked` (bool), `model_version`, `kpi_basis` (`polarroute_ice_resistance` / `ice_free_estimate` / `null` when blocked), `synthetic` (bool), `blocked_nm` (distance in POLARIS-blocked cells, measured against the variant's own no-go mask: for `conventional` that mask also includes elevated-risk cells; `blocked` = `blocked_nm` > 5 nm tolerance for path-smoothing artifacts, so a compliant route can still show `min_rio` below the limit: label such routes "special consideration"), `speed_capped_nm` (distance sailed under POLARIS Table 1.2 caps; `duration_h` includes the caps, `fuel_t` does not; `null` when caps do not apply: naive variant, non-polar class; run r1 records still carry `0` there, so treat `0` and `null` alike until a rerun), `compute_s` (job runtime on Chalk, API only).
- Collection-level `properties.no_route` (route API): list of `{route_id, status, error, seconds}` for routes with no compliant path (`status: "no_path"`). `properties.failed` has the same shape for jobs that crashed (`status: "failed"`): the route is unknown there, so the UI must not show it as "no route".
- KPIs (`duration_h`, `fuel_t`, `co2_t`) are `null` when `blocked` is true; details in `data/fixtures/README.md`. A route that does not exist (no compliant path) is absent from the collection; the UI shows "no route".

**Units:** nautical miles, hours, tonnes. CO2 = fuel × 3.114 t/t [U, verify]. Fuel model: consumption (t/day) × duration, a simple speed-dependent curve, noted as indicative.

**Fixtures:** within the first hour, B commits a **synthetic** ice grid and two routes under `data/fixtures/` (flag `synthetic=true`, < 1 MB), so C can build the UI immediately.

## 4. Timeline (Pacific time; cutoff Sun Dec 6 13:00, confirm on site)

| Checkpoint | Time | Definition of done |
|---|---|---|
| **H0** | Sat 19:30 | GPU probe in `momentum-sf` (which types schedule) · figshare subset download started · Copernicus Marine and Earthdata accounts · `pip install polar-route` works · formats above agreed · synthetic fixtures committed |
| **CP1: first real end-to-end** | Sat 22:00 | NWP, one date: Copernicus/Bremen SIC → POLARIS layers → PolarRoute route for 1 ship class → GeoJSON → shown on the UI map |
| **CP2** | Sun 02:00 | Model v1 (SIC+SOD) trained on a Chalk GPU and exported as an ice grid · **thermal go/no-go** (IST channel working on the subset, otherwise the gated rule) · route API live on a ScalingGroup · 3 ship classes and naive/ice-aware KPIs |
| **CP3** | Sun 06:00 | Model ice grid drives the routes · uncertainty ensemble · "new pass" button wired end to end · context-toggle variants (SAR / +AMSR2 / +thermal) routed · NSR via Copernicus/Bremen · Arctic vs Suez numbers · Chalk clip recorded |
| **Freeze** | Sun 10:00 | Feature freeze on `main`; demo deployment fixed |
| **Rehearse** | Sun 10:00–12:30 | Pitch runs ×3, backup video, slides final |
| **Submit** | Sun ≤ 12:45 | Submission done before 13:00 |

Merge to `main` every 30–90 minutes (the team's PR review and auto-merge flow). Agree the sleep shifts as a team.

## 5. Pitch: our answers to the four judging criteria

Build the slides and the demo around these. Numbers marked *reported* come from the research summary's sources; ours get measured in the demo.

**1. Impact: how useful is it?**
- **Who:** every ship already sailing in ice: ≈100 NSR and ≈40 NWP transits a year (*reported*: CHNL 2025, Belfer 2023/24), plus Arctic resupply, expedition cruise and research vessels.
- **What:** routes that comply with IMO POLARIS, with fewer hours, less fuel and CO2, and hull risk avoided. The ice-aware vs naive delta is computed live; Arctic vs Suez is context.
- **Gap we fill:** DLR's FAST-CAST 2 pilot (≈€1.4 M) automated ice routing but published no savings figures (*reported*). dromos quantifies them, and re-plans with every new satellite pass.

**2. Data: how does context improve the result?** *(our strongest answer)*
- **SAR alone is ambiguous:** wind-roughened water looks like ice. Each context layer fixes a known failure:
  - **Passive microwave (AMSR2):** a SAR-only model was 6.9% worse on concentration and 12.1% worse on ice type than the AutoICE winner's fused model (*reported*: Chen et al. 2024).
  - **Thermal channels (de Loe):** reduce errors where radar is unsure, in the freeze season (*reported, qualitative*: de Loe 2025 thesis).
  - **Location and month:** the lat/lon/month encoding added ≈4.0 points to the winner's combined score (*reported*).
  - **Ship class and POLARIS:** turn an ice map into a decision for this ship.
  - **Uncertainty and drift:** make the route hold until arrival.
- **Demo proof, the context toggle:** same ship, same day, layers switched on one by one: SAR only → + AMSR2 → + thermal → + ship class/POLARIS. The route visibly changes and the KPIs update at each step. This turns "context improves the result" from a claim into a measured effect.
  - Needs model variants per input set (WS A), run in parallel as Chalk GPU jobs. That is a Chalk story too.

**3. Demo: what does the working example prove?**
- **End to end:** a raw satellite pass becomes an ice map, a POLARIS risk grid and a compliant route with KPIs, in minutes.
- **It reacts:** the "new pass" button re-plans live.
- **It discriminates:** the PC7 ship gets a route, the non-ice-class ship is blocked, and in December the system says "closed".
- **Measured, not asserted:** every number on screen comes from a real computation on real satellite data. Synthetic fixtures are for development only and never shown as results.

**4. Chalk: what real job does it do?** Chalk is the engine, not a wrapper:
- **GPU training** of the ice-model ensemble and the context variants, which produces the uncertainty map and the toggle ablation.
- **Parallel fan-out** of SAR scenes and tiles into ice features.
- **Per-cell ice features** with point-in-time queries, so a historical replay uses only the data available then.
- **The route API** on a ScalingGroup.
- **A fleet batch:** corridors × ship classes × dates in one call.
- **On stage:** the re-plan button runs live on Chalk; the clip shows training, fan-out and the batch.
- **Pitch line:** without Chalk there is no continuous re-planning at fleet scale.

## 6. Demo script (draft)

1. **Problem:** Arctic routes are short but ice is deadly; ice charts are coarse and stale.
2. **NWP, Sept 2024:** SAR scene → dromos ice map (concentration, type, uncertainty heatmap).
3. **Context toggle:** SAR only → + AMSR2 → + thermal → + ship class. Watch the route and KPIs change (criterion 2).
4. POLARIS risk for PC7 vs non-ice-class. The naive route runs into blocked ice, while the ice-aware route goes around it. KPI panel: hours, fuel, CO2, min RIO.
5. **Live: "new pass" button.** A new scene arrives, Chalk runs inference, and the route re-plans.
6. **Chalk slide:** clip/animation of GPU ensemble training, parallel scene fan-out and a fleet batch (corridors × ship classes × dates), with real metrics.
7. **NSR + Suez context:** distance and days saved, with honest framing (value = risk and fuel in ice).
8. **December "today":** the route is closed for non-icebreakers. The system also says no.
9. Technical gaps and roadmap (de Loe thermal fusion at scale, live NRT ingestion, AIS validation, NSR model).

## 7. Fallbacks

| Risk | Fallback |
|---|---|
| No or small GPU quota | Tiny U-Net / T4, short training; show the pipeline as "wired, small" |
| Model weak | Route on Copernicus/Bremen; show the model map as "SAR refinement (WIP)" |
| IST matching too slow (no-go at CP2) | **Uncertainty-gated thermal rule:** only where model entropy is high, freeze season, clear sky; IST > ≈ −1 °C → water, < ≈ −5 °C → ice; otherwise keep the model output. de Loe moves to the roadmap |
| PolarRoute integration stuck by CP1+2 h | Own A* (`skimage.graph.route_through_array`) on the same grid and cost |
| POLARIS cannot be expressed in PolarRoute | Per ship class, pre-mask blocked cells (PC: RIO < −10; non-ice-class: RIO < 0) as inaccessible and pass speed caps as a scalar layer; if that fails, use own A* with POLARIS cost |
| Function concurrency stays 1 / few GPU hosts | Sequential `.defer()` over 3–5 scenes; the story is unchanged |
| ScalingGroup issues | Local FastAPI calling Chalk Functions |
| Live scene ugly or broken | Use the best archive scene for the "new pass" |

## 8. Technical gaps (say them, don't hide them)

Polar night now (historical demo date) · no free Arctic AIS for validation · no summer satellite thickness (SOD as proxy) · training labels only Canada/Greenland (NSR uses Copernicus/Bremen) · weak new-ice/thin-ice classes · short training budget · thermal contrast vanishes in summer · Arctic vs Suez fuel savings are small and scenario-dependent per recent studies · decayed-ice risk values (Table 1.4) not used without on-board confirmation · simplified fuel model.
