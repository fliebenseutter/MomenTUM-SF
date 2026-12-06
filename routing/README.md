# routing (workstream B)

Real ice → IMO POLARIS risk layers → PolarRoute → routes in the shared GeoJSON format (PLAN.md §3).

This is a separate uv project so the shared root `pyproject.toml` stays untouched. PolarRoute pins its own scientific stack. Whether it gets merged into the Chalk image is decided at CP2.

## Setup

```bash
cd routing
uv sync
copernicusmarine login     # once; needs a Copernicus Marine account (not CDSE)
```

## CP1 run

```bash
uv run python scripts/cp1_route.py --date 2025-08-20 --classes PC7 none --variants ice_aware naive
```

- Ice: Copernicus Marine `cmems_mod_arc_phy_anfc_6km_detided_P1D-m` (TOPAZ model, daily, 2024-07-19 onward, ≈6 km), cached in `data/cache/`, which is git-ignored.
- Output: `data/cache/routes_<corridor>_<date>_cmems.geojson`.
- Runtime: ≈1.5–2 min per route on a laptop when ice is light, up to ≈13 min for ice-heavy meshes (split depth 6). This is the obvious fan-out job for Chalk at CP2.

## What it does

1. `dromos_routing/ice_cmems.py` converts the model fields to the shared ice grid: `SIC` in %, `SOD` as POLARIS ice-type index 0–11, `thickness` in m, and `land` from the model mask.
   - Ice type is a heuristic from thickness and first-year fraction [speculation]; WS A's model replaces it.
   - `sithick` is treated as the grid-cell mean (r = 0.92 with concentration) [unverified against the product manual].
2. `dromos_routing/polaris.py` computes RIO per cell (Circ.1519 Table 1.3, standard ice), the blocked cells (PC1–PC7: RIO < −10; non-ice-class: RIO < 0) and the elevated-risk cells.
   - **Simplification:** one dominant ice type per cell plus open water.
3. `dromos_routing/route.py` builds the MeshiPhi inputs: SIC, an elevation layer where land and POLARIS-blocked cells are raised to be inaccessible, and zero currents. It then runs `create_mesh` → `add_vehicle` → `optimise_routes` and exports a feature with KPIs, sampling RIO and blocking along the path.
   - **`ice_aware`:** real ice, with POLARIS-blocked cells inaccessible.
   - **`naive`:** planned as if ice-free, then evaluated against the real ice. Its time and fuel are ice-free estimates, and `blocked` and `min_rio` show what it would actually run into.

## With the WS A model grid

```bash
uv run python scripts/make_background.py --date 2018-09-17 --corridor nwp --out ../data/cache
uv run python scripts/cp1_route.py --date 2018-09-17 --background ../data/cache/ice_nwp_20180917_osisaf.nc \
    --model-grid ../data/fixtures/ice_nwp_20180917_model.nc --classes PC7 none --variants ice_aware naive
```

- `dromos_routing/ice_model.py` puts the model grid on top of the background. Where the model's `coverage == 1` (observed by the SAR scene) and the cell is sea, the model's SIC, SOD, SIC_std and thickness replace the background. Elsewhere, and on all land, the background stays. The result keeps the background's grid and land mask and adds `model_coverage`. Routes are tagged `ice_source: model`.
- **Historical background (2018–2021 model dates):** the CMEMS forecast above starts on 2024-07-19, so `scripts/make_background.py` builds `ice_<corridor>_<date>_osisaf.nc` from OSI SAF sea-ice concentration (`dromos_routing/ice_osisaf.py`). `fuse` refuses mismatched dates.
  - Product: OSI-450-a (climate data record v3, to 2020) or OSI-430-a (interim CDR, 2021 onward), daily, 25 km EASE2 grid. Downloaded over plain HTTP from `https://thredds.met.no/thredds/fileServer/osisaf/met.no/reprocessed/ice/conc_450a_files/YYYY/MM/ice_conc_nh_ease2-250_cdr-v3p0_YYYYMMDD1200.nc` (or `conc_cra_files/…_icdr-v3p0_…`), no login, cached in `data/cache/osisaf/` [verified 2026-12-06: both files fetched or listed, variables `ice_conc`, `total_standard_uncertainty`, `status_flag`, `lat`, `lon`]. Licence (file attribute `license`): free of charge; show "Copyright EUMETSAT" with the product.
  - Grid: 0.04° × 0.1° over the corridor, aligned with the WS A model grid. Each cell takes the nearest valid OSI SAF pixel, so the field is blocky (25 km) and coastal cells borrow from the nearest offshore pixel (`src_distance_km`; > 25 km for about 1 % of NWP sea cells on 2018-09-17).
  - `SIC_std` = the product's `total_standard_uncertainty` (1σ, %). `thickness` = nominal thickness of the SOD row, not observed.
  - Land: Natural Earth 10 m land polygons (public domain, downloaded to `data/cache/naturalearth/`; needs geopandas, present in this env as a PolarRoute dependency). `--land osisaf` uses the 25 km product flag instead, which closes narrow straits.
  - **SOD is a heuristic [speculation]:** OSI SAF has no stage of development. Its ice-type product OSI-403 shows only open water, "ambiguous" and unclassified pixels in the NWP box on 2018-09-17 [verified], so it is not used. Every ice cell gets `--ice-sod` (default 11, heavy multi-year): ice left near the September minimum has mostly survived the melt, and 11 is the safe-side row, as in WS A's mapping of AI4Arctic "old ice". This makes the background conservative outside the SAR footprint.
- **Result, 2018-09-17** (model fused over OSI SAF; 3.4 % of corridor cells from the model, all in Lancaster Sound/N Baffin Bay): **no POLARIS-compliant route for PC7 or the non-ice-class ship.** Both naive plans (1154 nm) are blocked: PC7 min RIO −30, non-ice-class min RIO −80; KPIs `null` per the contract. PC7 blocking lies west of ≈100°W (Viscount Melville Sound, M'Clure Strait, the Beaufort pack near the end waypoint; 53–73 % of sea cells blocked per 10° band west of 110°W vs ≤ 2 % east of 80°W), where only the background applies. For PC7 the old-ice rows 9–11 all have RIV −3, so the result does not depend on which old-ice row the heuristic picks, but it would change if that ice were first-year. The OSI-only background (no model grid) gives identical routes and KPIs, because the model footprint is mostly open water in both (mean SIC there: 4.5 % OSI SAF, 10.4 % model) and lies east of the blocked area. Whether MeshiPhi's MAX aggregation also closes narrow straits on the southern route was not checked. Sample: `data/fixtures/routes_nwp_20180917_model.geojson` (the two naive routes; ice-aware ones are absent because no path exists). Each route took ≈6 min.
- Demo candidates (held-out AI4Arctic test scenes on the NWP route): `20180917T121813_cis` (Lancaster Sound, 17 Sept 2018) and `20191011T131651_cis` (Queen Maud Gulf, 11 Oct 2019).

## Known gaps (CP2+)

- POLARIS speed caps (Table 1.2) are not yet applied. PolarRoute's own ice-resistance speed model (Colbourne, BAS research-vessel example) sets the speed for all classes.
- One vessel model for all classes.
- PolarRoute currently gets MeshiPhi's built-in climatological `thickness`/`density` layers, not the CMEMS thickness, so speed and fuel ignore the real thickness. Feed the CMEMS thickness in CP2 (done: see CP2 below).
- `ice_grid()` caches by date only: delete `data/cache/ice_*` after changing the conversion code.
- The real fixtures in `data/fixtures/` were copied from `data/cache/` and coarsened by hand (no script yet).
- Route KPIs follow the contract in `data/fixtures/README.md`: `null` when blocked, with `kpi_basis` on each route.
- No currents (zero field) and no drift.
- Fuel and CO2 are indicative (3.114 t CO2/t fuel [unverified]).

## Date scan (share of sea cells blocked by POLARIS, CMEMS model)

| Date | Parry Channel PC3 / PC7 / none | Southern route (Peel/Victoria) PC7 / none |
|---|---|---|
| 2024-09-15 | 0 / 0 / 0 (route open for all, so no contrast) | – |
| 2025-08-20 | 0.00 / 0.00 / 0.39 | 0.00 / 0.07 |
| 2025-10-10 | 0.00 / 0.11 / 0.44 | 0.00 / 0.00 |
| 2026-12-05 ("today") | 0.00 / 0.20 / **1.00** | 0.00 / **1.00** |

## CP1 result: 2025-08-20, Baffin Bay (73.5, −68) → Beaufort Sea (71, −130)

| Ship / plan | Distance | Time | Fuel | Min RIO | Blocked |
|---|---|---|---|---|---|
| PC7 ice-aware | 1237 nm | 269.5 h | 414.6 t | −10 (edge of elevated risk) | no |
| PC7 naive (planned ice-free) | 1165 nm | 90.2 h* | 102.6 t* | −10 | no |
| Non-ice-class ice-aware | **no route found** (PolarRoute: no path; inferred cause: POLARIS-blocked passages; both endpoints are unblocked) | | | | |
| Non-ice-class naive | 1165 nm | – (blocked) | – (blocked) | **−42** | **yes** |

\* Ice-free estimates (`kpi_basis: ice_free_estimate`). The naive plan does not account for the ice it would meet.

These numbers were computed before the mesh input averaged SIC over each 2×2 block. They used the block maximum, which overstates the concentration in mixed cells, so ice-aware time and fuel are probably somewhat high [speculation; not yet re-run]. The POLARIS-blocked cells are unchanged, because blocking still takes the block maximum. The ice-aware path itself may shift slightly.

Samples for the UI (real data, CMEMS-derived): `data/fixtures/routes_nwp_20250820_cmems.geojson` and `data/fixtures/ice_nwp_20250820_cmems_coarse.nc` (2×2-coarsened grid). The PC7 ice-aware route took ≈13 min to compute because the mesh is ice-heavy.

**2025-08-20** gives the clearest contrast: PC7 can take Parry Channel, while the non-ice-class ship is pushed south or blocked. **2026-12-05** is the "closed today" view for non-ice-class ships.

## CP2: Chalk fan-out and route API

**Model changes**
- PolarRoute now gets the grid's real ice `thickness` (CMEMS, or the WS A model grid) through `scalar_csv` instead of MeshiPhi's climatology table.
  - Land and NaN cells count as 0 m in the 2×2 mean coarsening (SIC is treated the same way), so thickness in coastal cells is biased low.
- POLARIS Table 1.2 speed caps are applied per route segment in elevated-risk cells for polar classes. The new property `speed_capped_nm` gives the distance sailed under a cap.
  - **Gap:** route *choice* does not see the caps yet. They only stretch the time. Each segment is sampled at 20 points, and the elevated-risk share of those samples sets how much of the segment is capped (approximation). Fuel is not rescaled for capped segments. `speed_capped_nm` is null when caps do not apply (naive variant, non-polar class).

**Chalk fan-out** (`scripts/ws_b/launch_routes.py`, root env):
- One CPU sandbox per (date, ship class, variant) runs `routing/scripts/route_job.py`. The image is `python:3.12-slim` + `libexpat1` + the PolarRoute stack.
- Each job writes one JSON record to the Chalk Volume **`dromos-routes`** under `/<run>/` and commits the volume.
- The environment quota is 16 CPU cores shared with WS A training. `--wait-minutes N` queues jobs and retries on quota errors.

```bash
uv run python scripts/ws_b/launch_routes.py launch --run r1 --dates 2025-08-20 2026-12-05 --wait-minutes 30
uv run python scripts/ws_b/launch_routes.py status --run r1
uv run python scripts/ws_b/launch_routes.py collect --run r1     # → data/cache/routes_r1.geojson
```

- Verified: smoke job `smoke2` ran in 85.8 s on Chalk with the same result as locally (PC7 naive, 1164.6 nm, 90.2 h).
- The image builds in ≈50 s on the first launch and is cached afterwards.

**Route API** (`routing/api/server.py`, standard library only):
- Endpoints: `GET /health`, `GET /runs`, `GET /routes?run=r1[&date=][&ship_class=][&variant=]`. The last returns the shared GeoJSON plus `properties.no_route` (no compliant path) and `properties.failed` (job crashed, route unknown). CORS is open.
- Deploy as the Chalk ScalingGroup `dromos-route-api` with `uv run python scripts/ws_b/deploy_route_api.py deploy`. It mounts `dromos-routes` (read access only by convention; the mount is not enforced read-only); redeploy after new runs, because a mount shows the volume version from replica start.
- Local: `python routing/api/server.py --root <folder with run/*.json> --port 8765`.

**Live:** `dromos-route-api` at https://crtcc97c7d38-dromos-route-api.mdwje5.svls.customers.gcp.chalk.ai (`/health`, `/runs`, `/routes?run=r1&date=2025-08-20`). Deployed 2026-12-06 by fliebenseutter, the demo deployment owner. That build predates `properties.failed`: it returns `no_route` only, and puts crashed jobs there too, until the API is redeployed.

**Volume gotcha (verified):** each sandbox commits a version based on the snapshot it mounted at start, so concurrent jobs overwrite each other in `main` (last commit wins). Every record survives in its own version.
- `collect` therefore merges across all versions.
- `collect --publish` writes the merged set back to `main` in one commit, so the API sees everything.
- Run r1 lost 3 of 12 records this way; they were rerun.

## CP2 results: run r1 (12 jobs on Chalk, 72–641 s each)

*Verified* 2026-12-06 against the live API (`/routes?run=r1`): 9 routes and 3 no-path records, values as below (rounded).

| Route | Distance | Time | Fuel | Min RIO | Blocked | Capped |
|---|---|---|---|---|---|---|
| 2025-08-20 PC3 ice-aware | 1373 nm | 470.5 h | 746 t | −2 | no | 21 nm |
| 2025-08-20 PC7 ice-aware | 1320 nm | 553.1 h | 868 t | −10 | no | 209 nm |
| 2025-08-20 PC3 / PC7 naive | 1165 nm | 90.2 h* | 103 t* | 22 / −10 | no | 0 (naive: not applied) |
| 2025-08-20 non-ice-class naive | 1165 nm | – | – | **−42** | **yes** | – |
| 2025-08-20 non-ice-class ice-aware | **no path** | | | | | |
| 2026-12-05 PC3 ice-aware | 1183 nm | 581.3 h | 944 t | 10 | no | 0 |
| 2026-12-05 PC3 naive | 1165 nm | 90.2 h* | 103 t* | 10 | no | 0 (naive: not applied) |
| 2026-12-05 PC7 / non-ice-class naive | 1165 nm | – | – | **−30 / −70** | **yes** | – |
| 2026-12-05 PC7 ice-aware | **no path** (closed today for PC7) | | | | | |
| 2026-12-05 non-ice-class ice-aware | **no path** (start waypoint itself inaccessible) | | | | | |

\* `kpi_basis: ice_free_estimate`.

Run r1 predates two later changes: mean-coarsened SIC (#21), and the 20-sample segment capping, which replaced a single midpoint sample. A rerun may shift the Time and Capped columns (*speculation*: not rerun yet). In r1, naive and non-polar routes show `speed_capped_nm: 0`; new runs give null there.

**Story gap for CP3:** ice-aware times (470–581 h) look worse than naive ones (90 h), because the naive estimate ignores ice. CP3 should re-cost each naive path through the real ice (the same speed model), so that the comparison is like for like. The ice-aware times come from the BAS research-vessel model in thick multi-year ice (≈2–3 kn average; *speculation*: an artefact of that vessel model, not checked against real transit speeds).
