<img src="docs/assets/logo.jpeg" alt="dromos" width="96" align="right" />

# dromos

**Fresh satellite ice maps turned into safe Arctic shipping routes, computed on [Chalk](https://chalk.ai).**

We built this in 24 hours at **MomenTUM SF** (December 5–6, 2026), and it took **2nd place in the Chalk challenge**.

▶ **[Watch the pitch deck](https://fliebenseutter.github.io/MomenTUM-SF/deck/)**. It runs in the browser; use the arrow keys.

## The idea

Ships in the Arctic plan around ice charts that are often a week old and coarse (about 25 km). The ice moves faster than that. dromos takes a fresh ice picture, applies the IMO's **POLARIS** risk rules for the ship's ice class, and finds the shortest route the ship is actually allowed to sail.

Our hero example is the Northwest Passage on **25 August 2024**, for a PC7 ship:

| | Ice picture | Route |
|---|---|---|
| Conventional planning | 7 days old, ~25 km | No safe passage, so the ship detours via Panama: **11,567 nm** |
| dromos | Same day, ~6 km | Straight through the passage: **1,167 nm** (90 % shorter) |

Both routes come from the same router on real Copernicus Marine ice data. The conventional ship's choices (plan on the week-old chart, then go around) are our modelling assumption, not a recorded voyage. [docs/hero/2024-08-25](docs/hero/2024-08-25/README.md) explains which parts are real and which are assumed.

## How it works

```
Sentinel-1 SAR + AMSR2 + thermal ──► U-Net ice model ──► ice grid ──► POLARIS risk per ship class ──► PolarRoute ──► route + KPIs
       (AI4Arctic)                   (SIC, ice type,     (NetCDF)     (blocked cells, speed caps)                    (GeoJSON)
                                      uncertainty)
```

Chalk does the heavy lifting:

- **Training.** It trains five U-Nets (three input sets, three seeds for the best one) on one H100 in a Chalk Sandbox, and the three seeds form the uncertainty ensemble. The data and weights live on Chalk Volumes.
- **Routing.** It fans route jobs out in parallel, one sandbox per date × ship class × variant.
- **Serving.** It serves the routes from an HTTP API on a Chalk ScalingGroup.

The ice model learns from radar plus context. On the held-out AI4Arctic test set, adding passive microwave (AMSR2) to radar alone raised the score from 0.744 to 0.809, and the thermal channels raised it to 0.828. Details are in [docs/ws_a_model.md](docs/ws_a_model.md).

## Repository map

| Path | What's inside |
|---|---|
| [`dromos/`](dromos) | The ice-grid format and the ice model (U-Net, training, ensemble inference) |
| [`routing/`](routing/README.md) | POLARIS risk layers, PolarRoute routing, the route API. A separate uv project |
| [`scripts/`](scripts) | Chalk launchers: data download, training, the route fan-out, API deploy |
| [`pitch/`](pitch/README.md) | The pitch deck: React/Remotion scenes drawn from the real data |
| [`deck/`](deck) | Built deck, served by GitHub Pages |
| [`data/fixtures/`](data/fixtures/README.md) | Small sample ice grids and routes |
| [`docs/`](docs) | Hero example, research notes, and the [hackathon plan and decision log](docs/hackathon/PLAN.md) |

## Run it

```bash
uv sync && uv run pytest -q          # ice-grid format and model code
cd routing && uv sync                # routing stack (PolarRoute)
uv run python scripts/cp1_route.py --date 2025-08-20 --classes PC7 none --variants ice_aware naive
```

The routing step needs a free [Copernicus Marine](https://marine.copernicus.eu) account (`copernicusmarine login`). Running the training and the fan-out on Chalk needs a Chalk environment. [`routing/README.md`](routing/README.md) and [`docs/ws_a_model.md`](docs/ws_a_model.md) have the full commands.

## Honest limits

This is a hackathon prototype, not navigation software. The fuel and cost figures are estimates from an example ship model. We had no free Arctic AIS data, so routes are not validated against real voyages. The ice model was trained only on Canadian and Greenland charts.

## Team

[Ferdinand Lieben-Seutter](https://github.com/fliebenseutter) (routing, Chalk deployment) · [Fabian Frank Werner](https://github.com/fabianfrankwerner) (data and ice model) · [rhat27](https://github.com/rhat27) (UI and pitch)

Data: E.U. Copernicus Marine Service, EUMETSAT OSI SAF, the AI4Arctic dataset (ESA Sentinel-1, AMSR2). Routing: [PolarRoute](https://github.com/bas-logist/PolarRoute) by the British Antarctic Survey.

## License

Copyright 2026 Ferdinand Lieben-Seutter, Fabian Frank Werner and Rupert Hatschek.

This project is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). You may use, study and modify it for noncommercial purposes, such as personal projects, research and education. **Commercial use is not permitted.** For a commercial license, we kindly ask you to contact the team.
