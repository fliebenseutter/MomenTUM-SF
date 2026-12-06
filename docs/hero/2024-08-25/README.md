# Hero example: Northwest Passage, 2024-08-25, ship class PC7

**Pitch line:** *"With last week's chart, the Northwest Passage looks closed: 11,600 nm via Panama. dromos sees it open today: 1,167 nm. 90 % shorter."*

## Result

| | Conventional ship | dromos |
|---|---|---|
| Ice information | 7 days old (2024-08-18), coarse (≈25 km) | fresh (2024-08-25), ≈6 km |
| Route | no safe passage found → detour via Panama | through the Northwest Passage |
| Distance | 11,567 nm | **1,167 nm** |
| Saved by dromos | | **10,399 nm (90 %)**, ≈33 days, 911 t fuel, 2,836 t CO2 |

![Ice pictures and dromos route](map_nwp.png)

![dromos vs detour](map_detour.png)

## What is real and what is assumed (plain words)

**Real:**
- **Ice data:** real Copernicus Marine Arctic data for those exact days. This is model data, not raw satellite pixels.
- **Ship rules:** the official IMO POLARIS risk rules.
- **dromos route:** the **1,167 nm** route is a real calculation (PolarRoute, run on Chalk).
- **"No safe passage" on the week-old, coarse ice picture:** also a real calculation.

**Assumed by us:**
- A ship without dromos plans on week-old, coarse ice charts, and stays cautious. This is inspired by how ice charts are actually published: weekly, coarse *[verified, see `routing/README.md` "Why the baseline is defensible"]*. It is not a recorded voyage *[speculation: modelling choice]*.
- It then sails around via Panama (**11,567 nm**) instead of waiting for a newer chart.
- Ship speed and fuel use come from an example research vessel model.
- Fuel price (600 USD/t), charter rate (25,000 USD/day) and CO2 factor (3.114 t per t fuel).
- The Alaska leg of the detour is assumed ice-free, and canal fees are not included.

**So:**
- "90 % shorter" compares one real calculation with one scenario we built.
- 33 days, 911 t fuel and the costs are **estimates from that scenario**, not measured savings.
- If the ship simply waited for a newer chart, it would lose about **7 days** *[speculation: estimate, weekly chart cadence]*. Say "up to".

**Safe phrasing:** "Calculated on real ice data with the official IMO rules: with last week's chart the passage looks closed; dromos finds it open, saving up to 90 % of the distance."

## Files

| File | What it is |
|---|---|
| `fixtures/ice_fresh_cmems_coarse.nc` | Ice the dromos plan used (CMEMS, 2024-08-25), 2×2-coarsened for size |
| `fixtures/ice_conventional_coarse.nc` | Ice the conventional plan used (CMEMS 2024-08-18, 25 km block-max), 2×2-coarsened |

The two `.nc` files are **for illustration only**: they are coarsened, so routing on them will not reproduce 1,167 nm exactly. Use the reproduce steps below for the exact numbers. They sit in `fixtures/` here, next to the example, because `*.nc` is git-ignored outside `fixtures/` folders.
| `hero.geojson` | dromos route + detour line + savings |
| `compare.json` | All hero dates of run r2, with the assumptions |
| `map_nwp.png`, `map_detour.png` | The charts above |

Sources and evidence for the baseline: `routing/README.md`, section "Why the baseline is defensible".

## Reproduce

```bash
cd routing
uv run python -c "import sys; sys.path.insert(0,'.'); from dromos_routing import baseline; baseline.save_baseline('2024-08-25')"
cd .. && uv run python scripts/ws_b/launch_routes.py launch --run r2 --dates 2024-08-25 --classes PC7 --variants ice_aware --source cmems
uv run python scripts/ws_b/launch_routes.py launch --run r2 --dates 2024-08-25 --classes PC7 --variants conventional --source baseline
uv run python scripts/ws_b/launch_routes.py collect --run r2
cd routing && uv run python scripts/compare.py --run r2
uv run --with matplotlib python scripts/hero_example.py --date 2024-08-25 --ship-class PC7 --run r2
```

Run r2 records are also on the Chalk Volume `dromos-routes` (`/r2/`) and the live API: `/routes?run=r2&date=2024-08-25`.
