# Fixtures

Small development files for the UI (WS C) and routing (WS B). There are two kinds; check the flag in each file:

- **Synthetic** (`*_synthetic.*`, flag `synthetic=true`): invented. Never present these as real ice or real savings.
- **Real samples** (`*_cmems*`, flag `synthetic=false`): derived from Copernicus Marine model data by `routing/` (credit: E.U. Copernicus Marine Service Information).
- **Model output** (`*_model.nc`, flag `synthetic=false`): WS A predictions from AI4Arctic Sentinel-1/AMSR2 scenes (AI4Arctic Sea Ice Challenge dataset).
- **Historical background** (`*_osisaf.nc`, flag `synthetic=false`): OSI SAF sea-ice concentration, built by `routing/scripts/make_background.py` (credit: Copyright EUMETSAT).

Regenerate with `uv run scripts/fixtures/make_synthetic.py`. Its dependencies are declared inline, so the shared `pyproject.toml` is untouched.

| File | Format | For |
|---|---|---|
| `ice_nwp_20240915_synthetic.nc` | Ice grid in the shared format (docs/hackathon/PLAN.md §3) | WS A/B/C: the shape of a real ice grid |
| `ice_nwp_20240915_synthetic_sic.csv` | `lat,long,SIC` (SIC in %) | MeshiPhi `scalar_csv` loader (PolarRoute input) |
| `routes_nwp_20240915_synthetic.geojson` | Route FeatureCollection (docs/hackathon/PLAN.md §3) | WS C: map and KPI panel. **`duration_h`, `fuel_t` and `co2_t` are `null` when `blocked` is true**, so the UI must handle null KPIs. A PC7 route with `min_rio` < −10 is "special consideration" under POLARIS: label it as such, not as normal |
| `currents_zero_nwp.csv` | `lat,long,uC,vC`, all zero | PolarRoute requires current fields |
| `routes_nwp_20250820_cmems.geojson` | **Real.** Route FeatureCollection, NWP 2025-08-20 (PC7 ice-aware, PC7 naive, non-ice-class naive) | WS C: real demo routes. The non-ice-class ice-aware route is **absent because no compliant route exists**; show "no route" |
| `ice_nwp_20180917_model.nc` | **Real.** Shared ice grid from the WS A U-Net: v2 `sar_amsr2` 3-seed ensemble (final weights, no test-set checkpoint selection) on the held-out AI4Arctic test scene `20180917T121813_cis` (Lancaster Sound), 0.04° × 0.1°, land masked from the ice chart | WS B: `cp1_route.py --model-grid`, with `--background ice_nwp_20180917_osisaf.nc`. WS C: model ice layer. `coverage = 0` cells (45 %) are outside the SAR scene, nearest-filled with `SIC_std = 100`; draw them as "no model data". Regenerate with `scripts/ws_a/launch_training.py export` |
| `routes_nwp_20180917_model.geojson` | **Real.** Route FeatureCollection, NWP 2018-09-17, WS A model grid (v2; re-run 2026-12-06, identical geometry and KPIs to the v1 run, only `model_version` changed, plus `speed_capped_nm` from the CP2 code. This file comes from CP2 (#26) and has no `blocked_nm` (added in CP3 #35); readers must treat it as optional) fused over `ice_nwp_20180917_osisaf.nc` (`ice_source: model`): PC7 naive and non-ice-class naive, both `blocked: true` (min RIO −30 / −80, KPIs `null`) | WS C: "passage closed" demo for the model date. Both ice-aware routes are **absent because no compliant route exists**; show "no route". Outside the SAR footprint the ice type is the conservative OSI SAF heuristic (see next row) |
| `ice_nwp_20180917_osisaf.nc` | **Real.** Shared ice grid (historical background) from OSI SAF OSI-450-a SIC, 2018-09-17, 0.04° × 0.1° (aligned with the model grid), Natural Earth 10 m `land`, `SIC_std` = product uncertainty, extra `src_distance_km`. Credit: **Copyright EUMETSAT** (OSI SAF, free of charge with this credit, per the file's `license` attribute); land: Natural Earth (public domain) | WS B: `cp1_route.py --background` for the 2018-09-17 model grid. WS C: background ice layer for that date. SIC is 25 km data resampled by nearest neighbour (blocky). **SOD is a heuristic** (every ice cell = 11, heavy multi-year) [speculation]; `created_utc` empty. Regenerate from `routing/` with `uv run python scripts/make_background.py --date 2018-09-17 --out ../data/fixtures` |
| `ice_nwp_20191011_model.nc` | **Real.** Shared ice grid from the WS A U-Net, v2 `sar_amsr2` 3-seed ensemble, on the held-out AI4Arctic test scene `20191011T131651_cis` (Queen Maud Gulf / Victoria Strait, 67.9–71.5°N, 104.5–91.4°W), 0.04° × 0.1°, land masked from the ice chart | WS B: `cp1_route.py --model-grid` with `--background ice_nwp_20191011_osisaf.nc`. WS C: model ice layer of the **demo scene**. `coverage = 0` cells (53 %) are nearest-filled with `SIC_std = 100`; draw them as "no model data". Regenerate with `scripts/ws_a/launch_training.py export --run v2 --scene /data/test/20191011T131651_cis_prep.nc` |
| `ice_nwp_20191011_osisaf.nc` | **Real.** Historical background, OSI SAF OSI-450-a SIC, 2019-10-11; same build as `ice_nwp_20180917_osisaf.nc`. Credit: **Copyright EUMETSAT**; land: Natural Earth | WS B: `--background` for the 2019-10-11 model grid. WS C: the "coarse 25 km passive microwave" comparison layer. **SOD is the heuristic** (every ice cell = 11) [speculation]. Regenerate with `make_background.py --date 2019-10-11` |
| `routes_nwp_20191011_model.geojson` | **Real.** Route FeatureCollection, demo leg Dease Strait (68.9, −106.0) → James Ross Strait (71.0, −96.5), 2019-10-11, model grid fused over OSI SAF (`ice_source: model`): PC7 ice-aware (301.7 nm, 53.8 h, min RIO −6, `speed_capped_nm` 13.5), PC7 naive (`blocked: true`, −15), non-ice-class naive (`blocked: true`, −51) | WS C: **demo routes "with the AI map"**. The non-ice-class ice-aware route is absent (no compliant route); show "no route". See `routing/README.md` (demo scene) for the ice-type caveat; compare the maps on compliance, not on hours or fuel (the KPI gap has an unchecked cause) |
| `routes_nwp_20191011_osisaf.geojson` | **Real.** Same leg and date, OSI SAF background only (`ice_source: osisaf`): PC7 ice-aware (294.1 nm, 70.3 h, min RIO 0), PC7 naive (not blocked, ice-free estimate), non-ice-class naive (`blocked: true`, −36) | WS C: the **"coarse map" comparison**. The PC7 ice-aware route planned here is blocked (min RIO −24, 19.2 nm in blocked cells) when evaluated on the AI-fused map [verified in `routing/README.md`]; that value is not stored in this file |
| `ice_nwp_20250820_cmems_coarse.nc` | **Real.** Shared ice grid, 2×2-coarsened from CMEMS (≈0.125° × 0.16°) plus a `land` mask | WS C: ice layer for the map. Deviations from docs/hackathon/PLAN.md §3: ≈14 km grid (coarsened for size), no `SIC_std` (the model has no spread), empty `created_utc`, `SOD = -1` on land, plus a `land` mask variable |

**Route KPI contract:**
- `duration_h`, `fuel_t` and `co2_t` are `null` when `blocked` is true.
- `kpi_basis` says how the KPIs were computed:
  - `polarroute_ice_resistance` for ice-aware routes;
  - `ice_free_estimate` for naive routes (planned as if there were no ice, so label the numbers as estimates);
  - `null` when blocked.

## Ice grid format (as built here)

- Coordinates `time`, `lat`, `long`. WGS84 degrees, 0.25° grid, NWP box 67–78°N, 135–60°W.
- `SIC`: sea-ice concentration in **percent, 0–100**. PolarRoute/MeshiPhi use percent (e.g. vessel `max_ice_conc: 80`), so the shared format should use percent rather than 0–1.
- `SOD`: stage of development as a **POLARIS ice-type index 0–11**, the row order of Circ.1519 Table 1.3 (table below).
- `SIC_std`: ensemble spread in %.
- `thickness`: metres, derived from SOD via the nominal values below.
- Global attributes: `source`, `model_version`, `scene_ids`, `created_utc`, `synthetic`, `corridor`, `crs`. NetCDF attributes cannot be booleans, so `synthetic` is the string `"true"`/`"false"` there; GeoJSON uses a real boolean.

| SOD | POLARIS ice type (Table 1.3 row) | Nominal thickness used here (m) |
|---|---|---|
| 0 | Ice free | 0 |
| 1 | New ice | 0.05 |
| 2 | Grey ice | 0.15 |
| 3 | Grey-white ice | 0.25 |
| 4 | Thin first-year ice, 1st stage | 0.4 |
| 5 | Thin first-year ice, 2nd stage | 0.6 |
| 6 | Medium first-year ice, < 1 m | 0.9 |
| 7 | Medium first-year ice | 1.2 |
| 8 | Thick first-year ice | 1.6 |
| 9 | Second-year ice | 2.0 |
| 10 | Light multi-year ice | 2.5 |
| 11 | Heavy multi-year ice | 3.5 |

Nominal thicknesses are rough midpoints for the fixture only [speculation]. WS A maps the 6 AI4Arctic SOD classes onto these rows.

## PolarRoute smoke test (verified 2026-12-05, polar-route 1.2.0 / meshiphi 2.3.1, Windows, Python 3.12)

Install in a separate venv, not the shared project env:

```bash
uv venv .venv-pr --python 3.12
uv pip install --python .venv-pr polar-route
```

Run the three CLI steps with the configs below:

```bash
create_mesh env.json -o mesh.json            # ~4 s
add_vehicle vessel.json mesh.json -o vessel_mesh.json
optimise_routes route.json vessel_mesh.json waypoints.csv -o routes.json   # ~25 s
```

Result on the synthetic grid: Baffin Bay (74.0, −66.0) → Beaufort (71.0, −128.0), 34 points, 3.3 days, 117.7 t fuel (SDA vessel model). The route stays at or below 74°N, around the synthetic heavy ice.

Lessons learned:
- The region must divide evenly by `cell_width`/`cell_height`; for 67–78°N use `cell_height: 1`.
- The key is `value_fill_types`, with an s.
- The route planner **requires current fields `uC`/`vC`**. Use a zero-current `vector_csv` (`lat,long,uC,vC`) if none are available.
- **No land mask yet:** add GEBCO (or a land shapefile) for real runs.

`env.json`:

```json
{"region": {"lat_min": 67, "lat_max": 78, "long_min": -135, "long_max": -60,
  "start_time": "2024-09-14", "end_time": "2024-09-16", "cell_width": 5, "cell_height": 1},
 "data_sources": [
  {"loader": "scalar_csv", "params": {"files": ["data/fixtures/ice_nwp_20240915_synthetic_sic.csv"],
    "data_name": "SIC", "value_fill_types": "parent", "aggregate_type": "MEAN",
    "splitting_conditions": [{"SIC": {"threshold": 35, "upper_bound": 0.9, "lower_bound": 0.1}},
                             {"SIC": {"threshold": 80, "upper_bound": 0.9, "lower_bound": 0.1}}]}},
  {"loader": "thickness", "params": {"data_name": "thickness", "value_fill_types": "parent", "aggregate_type": "MEAN"}},
  {"loader": "density", "params": {"data_name": "density", "value_fill_types": "parent", "aggregate_type": "MEAN"}},
  {"loader": "vector_csv", "params": {"files": ["data/fixtures/currents_zero_nwp.csv"], "data_name": "uC,vC",
    "value_fill_types": "parent", "aggregate_type": "MEAN"}}
 ],
 "splitting": {"split_depth": 4, "minimum_datapoints": 5}}
```

`vessel.json` (BAS example vessel; POLARIS classes come later as extra layers):

```json
{"vessel_type": "SDA", "max_speed": 26.5, "unit": "km/hr", "beam": 24.0, "hull_type": "slender",
 "force_limit": 96634.5, "max_ice_conc": 80, "min_depth": 10}
```

`route.json`:

```json
{"objective_function": "traveltime", "path_variables": ["fuel", "traveltime"], "vector_names": ["uC", "vC"]}
```

`waypoints.csv`:

```
Name,Lat,Long,Source,Destination
Baffin,74.0,-66.0,X,
Beaufort,71.0,-128.0,,X
```

`routes.json` output: top-level keys `config`, `cellboxes`, `neighbour_graph`, `meshiphi_version`, `waypoints`, `paths`. `paths` is a GeoJSON FeatureCollection whose properties hold per-point `traveltime` (days) and `fuel` (t) arrays; take the last element for totals.
