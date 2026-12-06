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
- **Result, 2018-09-17** (model fused over OSI SAF; 3.4 % of corridor cells from the model, all in Lancaster Sound/N Baffin Bay): **no POLARIS-compliant route for PC7 or the non-ice-class ship.** Both naive plans (1154 nm) are blocked: PC7 min RIO −30, non-ice-class min RIO −80; KPIs `null` per the contract. PC7 blocking lies west of ≈100°W (Viscount Melville Sound, M'Clure Strait, the Beaufort pack near the end waypoint; 53–73 % of sea cells blocked per 10° band west of 110°W vs ≤ 2 % east of 80°W), where only the background applies. For PC7 the old-ice rows 9–11 all have RIV −3, so the result does not depend on which old-ice row the heuristic picks, but it would change if that ice were first-year. The OSI-only background (no model grid) gives identical routes and KPIs, because the model footprint is mostly open water in both (mean SIC there: 4.5 % OSI SAF, 10.4 % v1 model) and lies east of the blocked area. Whether MeshiPhi's MAX aggregation also closes narrow straits on the southern route was not checked. Sample: `data/fixtures/routes_nwp_20180917_model.geojson` (the two naive routes; ice-aware ones are absent because no path exists). Each route took ≈6 min. Re-run with the v2 model grid (2026-12-06): same two blocked naive routes, same geometry, min RIO and `null` KPIs; only `model_version` changed (`v2-sar_amsr2-x3+osisaf`) [verified by diffing the GeoJSON]. Re-run again with the CP2 routing code (#26): unchanged apart from the new `speed_capped_nm: null` key.
- Demo candidates (held-out AI4Arctic test scenes on the NWP route): `20180917T121813_cis` (Lancaster Sound, 17 Sept 2018) and `20191011T131651_cis` (Queen Maud Gulf, 11 Oct 2019).

### Demo scene: 2019-10-11, Queen Maud Gulf → James Ross Strait (southern route)

```bash
uv run python scripts/make_background.py --date 2019-10-11 --corridor nwp --out ../data/cache
# leg inside the SAR footprint; --bbox crops the grid so each route takes ≈1–2 min
uv run python scripts/cp1_route.py --date 2019-10-11 --background ../data/cache/ice_nwp_20191011_osisaf.nc \
    --model-grid ../data/fixtures/ice_nwp_20191011_model.nc --classes PC7 none --variants ice_aware naive \
    --waypoints 68.9,-106.0 71.0,-96.5 --bbox 67.5 72.0 -108 -93
# same without --model-grid for the OSI SAF-only comparison
```

- **Scene choice [verified, screening run in a CPU sandbox over the ice charts of all 20 test scenes]:** only two test scenes touch the NWP corridors. `20180917T121813_cis` covers Lancaster Sound (above: mostly open water, no effect on routes). `20191011T131651_cis` (SAR footprint 67.3–71.7°N, 104.5–91.5°W; the exported model grid with land masked spans 67.9–71.5°N, 104.5–91.4°W) covers Queen Maud Gulf, Victoria Strait and James Ross Strait, with partial ice: ice on 41 % of the charted pixels in that box, mean 23 % SIC, new/young ice plus some old ice. The other 18 scenes are in Hudson Bay, Baffin Bay/Davis Strait, Labrador or East Greenland.
- **Why a leg, not the whole passage [verified]:** on the OSI SAF background, Parry Channel is closed for PC7 on 2019-10-11 (87 % of sea cells blocked in Barrow Strait/Viscount Melville Sound, 100 % in M'Clure Strait) and Peel Sound is 45 % blocked. The full Baffin → Beaufort route would be "no route" with or without the model. So the demo routes the southern-route leg Dease Strait (68.9, −106.0) → James Ross Strait (71.0, −96.5), which crosses the SAR footprint; 21 % of the cropped routing grid comes from the model.
- **Result (model grid v2 `sar_amsr2` ×3 fused over OSI SAF vs OSI SAF only; routing code as of CP3 #35, i.e. grid thickness, POLARIS speed caps, 5 nm blocked tolerance):**

| Ice map | Ship / plan | Distance | Time | Fuel | Min RIO | Blocked |
|---|---|---|---|---|---|---|
| AI model + OSI SAF | PC7 ice-aware | 301.7 nm | 53.8 h | 78.6 t | −6 | no |
| AI model + OSI SAF | PC7 naive | 281.2 nm | – | – | **−15** | **yes** |
| AI model + OSI SAF | Non-ice-class ice-aware | **no route found** | | | | |
| AI model + OSI SAF | Non-ice-class naive | 281.2 nm | – | – | −51 | yes |
| OSI SAF only | PC7 ice-aware | 294.1 nm | 70.3 h | 117.2 t | 0 | no |
| OSI SAF only | PC7 naive | 281.2 nm | 27.1 h* | 30.8 t* | −6 | no |
| OSI SAF only | Non-ice-class ice-aware | **no route found** | | | | |
| OSI SAF only | Non-ice-class naive | 281.2 nm | – | – | −36 | yes |

  \* Ice-free estimates (`kpi_basis: ice_free_estimate`).
- **What the model changes [verified by sampling both grids along the routes]:** the OSI SAF map shows 0–50 % ice in a band at ≈69.1–69.35°N, 100.6–99.5°W (Victoria Strait, east of Jenny Lind Island); the model shows 81–93 % there. The PC7 route planned on the OSI-only map crosses that band: evaluated on the AI-fused map it is **blocked (min RIO −24, 19.2 nm in blocked cells, above the 5 nm `BLOCKED_TOLERANCE_NM`)**. The PC7 naive line has 7.6 nm in AI-blocked cells, only just above that tolerance. The PC7 route planned on the AI-fused map takes a different line and is compliant on both maps (min RIO −6 on both; 13.5 nm under the Table 1.2 speed cap). The v1 ensemble gave the same decision (PC7 ice-aware compliant at min RIO −6, PC7 naive blocked at −15; run with the pre-CP2 routing code).
- **Do not read the KPI gap as a model benefit [speculation on the cause]:** the AI route is 7.6 nm longer but 16.5 h faster and uses 38.6 t less fuel than the OSI-only route. The cause was not checked. A plausible one is thickness: every OSI ice cell gets the heuristic's 3.5 m (heavy multi-year), while the model mixes ice types (in the Victoria Strait/Queen Maud Gulf box ≈ 60 % of its ice cells are still row 11, the rest thinner), so the two routes cross different nominal thicknesses. The pitch claim should be about compliance, not hours saved.
- Before CP2 (#26: grid thickness, speed caps) the same runs gave PC7 ice-aware 286.9 nm / 33.2 h (AI) vs 285.8 nm / 28.7 h (OSI); the blocked/compliant pattern was the same.
- **Caveat on ice type [verified against the CIS ice chart of the scene]:** the ice chart confirms the concentration in that band (half of the charted pixels at 90 %) but labels it new/young ice. The model calls it thick first-year/old ice (POLARIS rows 8/11), so the PC7 blocking comes from a safe-side SOD error. With the chart's grey-white ice at 90 %, PC7 RIO would be +21 (not blocked), the non-ice-class ship −6 (blocked). The robust claim is "the AI map sees a 90 % ice band that the 25 km product misses"; "a PC7 must avoid it" holds only with the model's ice type.
- Non-ice-class ship: no compliant route on either map (start near Cambridge Bay is in a blocked cell on the OSI background, outside the SAR footprint); a start inside the footprint (68.7, −103.5) also gave no route on either map.
- Fixtures: `data/fixtures/ice_nwp_20191011_model.nc`, `ice_nwp_20191011_osisaf.nc`, `routes_nwp_20191011_model.geojson`, `routes_nwp_20191011_osisaf.geojson`. Routes keep `corridor: nwp`; the leg is the waypoints above.

## Known gaps (CP2+)

- Since CP2 (#26), POLARIS speed caps (Table 1.2) are applied in elevated-risk cells (see below). Outside those cells, PolarRoute's own ice-resistance speed model (Colbourne, BAS research-vessel example) sets the speed for all classes.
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

## CP3: conventional plan vs dromos (pitch hero comparison)

**Story:** the same ship and the same router. The only difference is the ice information.
- **Conventional:** plans on a **7-day-old, coarse (≈25 km block-max) ice picture** and stays cautious: elevated-risk cells are treated as no-go. This is `dromos_routing/baseline.py`, route variant `conventional`.
- **dromos:** plans on **fresh satellite-derived ice** (CMEMS today; the WS A SAR model where available), variant `ice_aware`.
- **Lead KPI:** route length. Time, fuel, CO2 and cost follow (`scripts/compare.py`; assumptions are stated in its output).

**Date choice:** a scan of 13 summer dates (share of Parry Channel blocked for PC7, fresh vs conventional picture) picked 2025-08-20 (0.00 vs 0.41), 2026-08-12 (0.00 vs 0.58), 2025-08-06 (0.03 vs 0.56) and 2024-08-25 (0.00 vs 0.15). On 2025-08-06 dromos also found no path, so it is not a hero date.

### CP3 results: run r2 (Chalk, PC7, Baffin Bay → Beaufort Sea)

On every hero date, the **conventional plan finds no safe passage** through the Northwest Passage *[verified: PolarRoute "no path", runs r2 and r3]*. This also holds for a milder variant that does not avoid elevated-risk cells (run r3), so the result is not caused by the conservative rule alone. The conventional ship must then **wait** for a newer chart or **divert**. We model the divert case *[speculation: modelling choice]*.

| Date | Conventional (week-old, coarse) | dromos (fresh) | Distance saved |
|---|---|---|---|
| **2024-08-25 (hero)** | no passage → **11,567 nm** detour via Panama | **1,167 nm**, 92 h, min RIO 18, no caps | **10,399 nm (90 %)** |
| 2025-08-20 | no passage → 11,567 nm | 1,316 nm, 504 h, min RIO −10 | 10,250 nm (89 %) |
| 2026-08-12 | no passage → 11,567 nm | 1,203 nm, 300 h, min RIO −12 (2.4 nm in blocked cells, within the 5 nm tolerance; label "special consideration") | 10,364 nm (90 %) |

- **Detour:** `searoute` 1.6.2 to the Bering Strait (via the Panama Canal; 10,445 nm), then hand-placed offshore waypoints along northern Alaska to the end point. searoute's own last leg crossed land at the antimeridian, so it is not used.
  - Costed at the same vessel's open-water speed (12.9 kn) and fuel rate (1.14 t/h) from the PolarRoute run.
  - Canal fees and waiting are not included, and the Alaska leg is assumed ice-free (not checked against the ice grid) *[speculation: estimate]*.
  - The line includes the lead-in from the start point to searoute's first network node.
- **2024-08-25 savings:**
  - 804 h (≈33 days);
  - 911 t fuel, 2,836 t CO2;
  - ≈ USD 546k fuel + 837k charter, at assumed prices of 600 USD/t and 25k USD/day *[speculation: assumptions]*.
- **If the conventional ship waits instead:** it loses about 7 days until the next weekly chart, not 33. Say "up to" in the pitch, or show both.
- **UI files:** `data/fixtures/hero_nwp_20240825_PC7.geojson` (dromos route + detour line + savings) and `data/fixtures/compare_r2.json` (all dates).
- **Live API:** `GET /routes?run=r2`.
- **Pitch line:** *"With last week's chart, the Northwest Passage looks closed: 11,600 nm via Panama. dromos sees it open today: 1,167 nm. 90 % shorter."*

### Why the baseline is defensible (speaker notes; not shown on screen)
Labels follow AGENTS.md: *verified* = we read the source text ourselves; *reported* = from a source we could not open in full.
- **Weekly, coarse charts:**
  - Canadian Ice Service regional Arctic ice charts are **weekly**, "valid on Mondays", built from imagery "collected over a few days" *[verified]* ([CIS chart descriptions](https://www.canada.ca/en/environment-climate-change/services/ice-forecasts-observations/latest-conditions/products-guides/chart-descriptions.html)).
  - The US NIC publishes ice type/thickness only in its weekly analysis *[reported]* ([USNIC analyst procedures](https://usicecenter.gov/Resources/AnalystProcedures)).
- **Bandwidth:**
  - A full-resolution SAR scene is "> 50 MB" over shared Iridium links, where 1 MB takes about an hour at 2.4 kbps *[reported; PDF text not machine-readable]* (Fleming, BAS/Polar View, ESA presentation, about 2012, [PDF](https://business.esa.int/sites/business/files/Fleming%20-%20ESA%20-%20IAP%20-%20Copenhangen%20-%20Low%20Bandwidth%20Solutions.pdf)). Dated: Starlink and Certus are faster now.
  - ESA IcySea: ships "often have low bandwidth connections, which prohibits the use of huge space data files" *[reported]* ([ESA InCubed](https://incubed.esa.int/portfolio/esa-incubed-icysea/)).
- **Manual, conservative routing:**
  - In a study of **Baltic winter navigation**, captains plan by hand from charts and icebreaker advice ("Better stay away from the ridged ice"; "I'd follow a big and strong ship").
  - "none of the participants used these [SAR] images" *[verified]* ([Lehtola, Montewka & Salokannel, J. Navigation 2020, doi:10.1017/S0373463319000651](https://www.cambridge.org/core/product/170A6F251146BA86B9E30A05F9DF64E3/core-reader)). The study is Baltic, not Arctic.
- **Cost of rough information:** a Polarstern navigating officer said that before SAR they "relied on rough, imprecise estimates of ice coverage", which "often led to longer journey times, increased fuel burn" *[verified]* ([Copernicus success story](https://sentinels.copernicus.eu/web/success-stories/-/how-satellite-data-enable-greener-polar-exploration)).
- **Upside:** ice information "can reduce travel time by up to 34% for a VR of 2 km" (VR = visual range; simulated, compared with navigating by visual range only) *[verified, abstract]* ([Schmitz et al., Annals of Glaciology 2024, doi:10.1017/aog.2024.28](https://www.cambridge.org/core/product/85B8EA351E10E6B500F40BA4B7224F70/core-reader)).

**Caveats to know if asked:**
- The exact "7 days, 25 km, avoid elevated risk" parameters are our modelling choice, inspired by the weekly-chart cadence. They are not a measured fleet average *[speculation]*.
- We found no source that measures how old charts are when they reach the bridge.
- The r2 conventional plan also forbids elevated-risk cells, which dromos does not. The milder r3 run shows the "no passage" result holds without that rule.
