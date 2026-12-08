# WS A: data and model (runbook)

Owner: `fabianfrankwerner`. Plan: [PLAN.md §2](hackathon/PLAN.md). Output contract: `dromos/ice_grid.py` (docs/hackathon/PLAN.md §3, as merged in #14).

## What exists

| Piece | Where | Status |
|---|---|---|
| AI4Arctic RTT subset: 80 CIS train scenes, spread over 2018–2021 and all seasons, plus the labelled test set (20 scenes + references), 11.4 GB | Chalk Volume `ai4arctic` (`/data/train`, `/data/test`, `manifest.json`) | *verified*: 120/120 files, MD5 checked, volume version 5 |
| Downloader (standard library, idempotent, MD5) | `scripts/ws_a/download_ai4arctic.py` | *verified* |
| Ice-grid format: writer, reader, validator; AI4Arctic SOD → POLARIS mapping | `dromos/ice_grid.py` | *verified*: tests pass; the merged fixture validates |
| Input sets for the context toggle (`sar`, `sar_amsr2`, `sar_amsr2_thermal`) | `dromos/model/variants.py` | *verified*: variable names read from a real scene |
| U-Net (SIC regression + SOD classes), time-budgeted training, test eval (SIC R², SOD weighted F1) | `dromos/model/{unet,data,train}.py` | *verified*: CPU smoke run and 2-minute H100 smoke run |
| Ensemble inference → regular lat/long grid → `ice_<corridor>_<date>_model.nc` | `dromos/model/infer.py` | *verified*: v2 export of `20180917T121813_cis` validates with `dromos.ice_grid.read` (`data/fixtures/ice_nwp_20180917_model.nc`) |
| Launcher (`launch`, `status`, `export` on a CPU sandbox) | `scripts/ws_a/launch_training.py` | *verified* |

## Results: run v2 (2026-12-06, 50 min per member, all 5 on one H100). Quote these.

Same configuration as v1, run on the current trainer: `model.pt` holds the final weights after the fixed time budget, and these are the `final` metrics. No checkpoint was selected on the test set. Held-out AI4Arctic test set, 20 scenes. Score = mean of SIC R² and weighted SOD F1. Source: `chalk://ice-weights/v2/<variant>/seed<k>/metrics.json` (`final`), *verified*. Sandbox `ws-a-train-v2-x5-1c77` succeeded.

| Variant | SIC R² | SOD F1 (w) | Score | v1 score (selection-biased) |
|---|---|---|---|---|
| `sar` seed 0 | 0.771 | 0.716 | **0.744** | 0.755 |
| `sar_amsr2` seed 0 / 1 / 2 | 0.886 / 0.890 / 0.889 | 0.725 / 0.719 / 0.742 | **0.806 / 0.804 / 0.816** (mean 0.809) | 0.814 / 0.812 / 0.815 (mean 0.814) |
| `sar_amsr2_thermal` seed 0 | 0.888 | 0.768 | **0.828** | 0.827 |

- **Context toggle, v2:**
  - Adding AMSR2 gives **+6.5 points** (0.744 → 0.809, 3-seed mean). In v1 it gave +5.9. The gain is stable: the three `sar_amsr2` seeds lie within 1.2 points of each other, and almost all of it is in SIC R² (SOD F1 only 0.716 → 0.729; SIC R² 0.771 → 0.888, 3-seed mean of the unrounded values).
  - Thermal adds **+1.9 points** over the `sar_amsr2` mean (v1: +1.3). Almost all of it is SOD (F1 0.729 → 0.768); SIC R² is unchanged (0.888 for thermal vs a 0.888 mean).
  - The thermal score is above all three `sar_amsr2` seeds, but it comes from one seed. Treat it as a likely gain, not an established one.
  - The story is the same as v1: AMSR2 is the big gain and thermal is a smaller SOD gain. Thermal's margin is slightly larger in v2.
- **How optimistic v1 was:** v2's `best_score` (the maximum over the evals made during training, kept only for comparison) is 1.5–1.9 points above `final` for `sar_amsr2`, 3.4 for `sar` and 0.7 for thermal. Compared member by member, v1's reported scores range from 0.1 below v2 `final` (thermal, `sar_amsr2` seed 2) to 1.1 above it (`sar`); `sar_amsr2` seeds 0 and 1 are 0.8 above. So the selection bias was small, about the size of the spread between seeds. *verified* from `metrics.json`.
- The members ran different numbers of steps in the same 50 minutes. `sar` ran 27,750 steps, because it has fewer input channels. `sar_amsr2` ran about 17,800–18,000 steps and thermal 16,055.

## Results: run v1 (2026-12-06, 50 min per member, all 5 on one H100). Selection-biased, superseded by v2.

Held-out AI4Arctic test set, 20 scenes. Score = mean of SIC R² and weighted SOD F1. Source: `chalk://ice-weights/v1/<variant>/seed<k>/metrics.json` (*verified*). **These scores are optimistic:** v1's trainer saved the best-on-test checkpoint. Quote v2.

| Variant | SIC R² | SOD F1 (w) | Score |
|---|---|---|---|
| `sar` seed 0 | 0.792 | 0.717 | 0.755 |
| `sar_amsr2` seed 0 / 1 / 2 | 0.891 / 0.892 / 0.891 | 0.737 / 0.731 / 0.739 | 0.814 / 0.812 / 0.815 |
| `sar_amsr2_thermal` seed 0 | 0.884 | 0.770 | 0.827 |

- **Context toggle:** adding AMSR2 gives +6 points, stable across 3 seeds. Thermal adds +1.3, mostly on SOD, from one seed only. The thermal channels are the RTT files' `skt`/`t2m` (ERA5 per the AI4Arctic manual, *reported*), a stand-in for satellite IST.
- **Caveat:** v1 ran on the earlier trainer, which saved the best-on-test checkpoint, so these scores are optimistic (selection on the test set). v2 above re-runs the same configuration without that selection.

## Demo grid (v2)

`data/fixtures/ice_nwp_20180917_model.nc`:
- **Provenance:** `model_version` `v2-sar_amsr2-x3`, `scene_ids` `20180917T121813_cis_prep.nc`. A `sar_amsr2` 3-seed ensemble from run v2, exported by sandbox `ws-a-export-v2-2805`.
- **Grid:** 107 × 172 cells at 0.04° × 0.1°, covering 73.1–77.4°N, 87.0–69.9°W (Lancaster Sound into northern Baffin Bay).
- **Coverage:** 54.8 % of cells are observed by the scene (10,083 cells). The rest are nearest-filled with `SIC_std = 100`.
- **SIC:** observed cells average 9.2 % (median 0.1 %), and 23.7 % of them are at or above 15 %. The mean ensemble spread on observed cells is 1.8 % (max 32.9 %).
- **POLARIS classes on observed cells:** 0 (ice-free) 7,656; 1 (new ice) 128; 3 (grey-white) 3; 8 (thick FY) 892; 11 (heavy MY) 1,404.
- The file validates with `dromos.ice_grid.read`. *verified*: all of the above is computed from the file.

Compared with the v1 grid (*verified*, same scene and cells):
- observed SIC mean 10.2 → 9.2 %;
- mean spread 2.4 → 1.8 %;
- POLARIS ≥ 8 cells 2,046 → 2,296, shifting from thick FY to heavy MY (class 8: 1,126 → 892; class 11: 920 → 1,404).

So v2 makes routing through the iced cells somewhat more conservative. Whether that shift is right against the ice chart has not been checked (*speculation* either way).

```bash
uv run python scripts/ws_a/launch_training.py export --run v2 --variant sar_amsr2 --seeds 0 1 2
# export returns once the sandbox starts; wait until it shows "succeeded" (a few minutes), then fetch
uv run python scripts/ws_a/launch_training.py status --run v2   # lists ws-a-train-v2-* and ws-a-export-v2-*
chalk volume cp chalk://ice-weights/v2/grids/ice_nwp_20180917_model.nc data/fixtures/
```

## Run it

```bash
uv run python scripts/ws_a/launch_training.py launch --run v1 --variants sar_amsr2 --seeds 0 1 2 \
    --member sar:0 --member sar_amsr2_thermal:0 --one-sandbox --cpu 8 --memory 32Gi --minutes 50
chalk volume cp chalk://ice-weights/v1/sar_amsr2/seed0/metrics.json - --environment momentum-sf
```

Outputs go to `chalk://ice-weights/<run>/<variant>/seed<k>/` (`model.pt`, `config.json`, `metrics.json`, `train.log`).

## Environment facts (`Default/momentum-sf`, checked 2026-12-06)

- **GPU:** only `nvidia-h100-80gb` scheduled on serverless host compute. T4, A10G, L4, L40S, A100 (40/80) and RTX Pro 6000 returned "capacity unavailable". *verified* (probe sandbox running `nvidia-smi`).
- **Quotas:** 1 GPU, 16 CPU cores and 64 GiB memory across the whole environment. So ensemble members run as parallel processes on one H100 (`--one-sandbox`). Raising the quota is a dashboard request (Settings > Quotas). *verified* (quota errors).
- **Volumes are versioned.** Writes are staged until `<mount>/.chalk-volume/commit` runs, and other sandboxes see only committed versions. The downloader and the trainer commit on their own. *verified*.
- **chalkcompute 2.15.2 on Windows:** `Image.add_local_dir` uploads nested files under backslash names, so subpackages are missing in the container, and `add_local_file` mounts failed container creation (exit 128). The launcher ships `dromos/` as a tarball in a flat folder and unpacks it at start. *verified*.
- The DTU download host is `s3q.ait.dtu.dk:9000`. A hostname-only egress policy blocked it (connection refused), so the downloader runs with default egress. It is our own standard-library code and holds no secrets.

## Decisions to confirm with WS B

- **SOD → POLARIS mapping:** each AI4Arctic class maps to the thickest POLARIS row it spans (young → grey-white, thin FY → thin FY 2nd stage, thick FY → thick FY, old → heavy multi-year), so routing errs on the safe side. Class definitions are *reported* from the AI4Arctic manual (not re-read).
- **Demo scene:** AI4Arctic covers 2018–2021, so a Sept 2024 scene would need the raw Sentinel-1 → RTT preprocessing chain. Two held-out test scenes on the NWP route fit the demo story instead:
  - `20180917T121813_cis`: Lancaster Sound/Barrow Strait, 17 Sept 2018;
  - `20191011T131651_cis`: Queen Maud Gulf/Victoria Strait, 11 Oct 2019.
- **Thermal variant:** uses ERA5 skin and 2 m temperature bundled in AI4Arctic, a reanalysis stand-in for satellite IST (de Loe). Label it that way.
- **Model grid coverage (adds an optional variable to the §3 format):** one scene covers about 400 km. Model grids carry an extra int8 variable `coverage` (1 = observed, 0 = nearest-filled). Filled cells get `SIC_std = 100`, so they read as unknown. Use CMEMS/Bremen where `coverage == 0`. The required variables are unchanged.
- **Land:** RTT inputs have no NaNs, so without `--mask-land` the model also predicts over land. Use `--mask-land` on test scenes (the chart mask), or apply WS B's land mask.
- **`chalk lint --local` on `main`** fails on `scripts/fixtures/make_synthetic.py` (xarray import). This PR leaves that alone because it's WS B's file; adding `scripts/fixtures` to `.chalkignore` is WS B's call.
