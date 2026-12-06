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

## Known gaps (CP2+)

- POLARIS speed caps (Table 1.2) are not yet applied. PolarRoute's own ice-resistance speed model (Colbourne, BAS research-vessel example) sets the speed for all classes.
- One vessel model for all classes.
- PolarRoute currently gets MeshiPhi's built-in climatological `thickness`/`density` layers, not the CMEMS thickness, so speed and fuel ignore the real thickness. Feed the CMEMS thickness in CP2.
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
| Non-ice-class naive | 1165 nm | – (blocked) | – | **−42** | **yes** |

\* Ice-free estimates (`kpi_basis: ice_free_estimate`). The naive plan does not account for the ice it would meet.

Samples for the UI (real data, CMEMS-derived): `data/fixtures/routes_nwp_20250820_cmems.geojson` and `data/fixtures/ice_nwp_20250820_cmems_coarse.nc` (2×2-coarsened grid). The PC7 ice-aware route took ≈13 min to compute because the mesh is ice-heavy.

**2025-08-20** gives the clearest contrast: PC7 can take Parry Channel, while the non-ice-class ship is pushed south or blocked. **2026-12-05** is the "closed today" view for non-ice-class ships.
