# Research by fliebenseutter

One subfolder per research run: `YYYY-MM-DD-<topic>/` with a `summary.md`. See `../README.md`.

## Runs

- [2026-12-05-unconventional-scan](2026-12-05-unconventional-scan/summary.md): broad agent-assisted scan across all lanes (water, maritime, hidden signals, atmosphere, Chalk fit). 12 candidates ranked, 3 finalists proposed for discussion: Rainbow Ghosts, Dam Heartbeat, Exhaust of AI. Notes per lane in `notes/`. Research done with Claude Code subagents; claims are labelled, and nothing was tested on real data yet.
- [2026-12-05-future-work-chains](2026-12-05-future-work-chains/summary.md): open "future work" items from highly cited papers, merged into multi-step chains (satellite → proxy → model → decision). Recommends "Speed Is the Error" (Sentinel-1 Doppler offset as a ship speedometer checked against AIS), with GERD storage and power-plant on/off as alternates. Includes rules for when a chain's signal survives every step.
- [2026-12-05-arctic-ice-routing](2026-12-05-arctic-ice-routing/summary.md): **current focus.** Satellite sea-ice detection (SAR + passive microwave + thermal) → POLARIS risk grid → ice-aware route optimization → time/fuel/CO2 savings, with Chalk for GPU training, fan-out inference and route serving. Covers prior art to build on (AI4Arctic/MMSeaIce, PolarRoute, DLR FAST-CAST 2), datasets with volumes and access, sensor fusion (corrected thermal rule), technical gaps and open decisions for the grill-me session.
- [2026-12-05-own-satellite](2026-12-05-own-satellite/summary.md): the "future" part of the pitch: why we launch our own satellites (fresh, safe, better, cheaper than buying), the orbit (polar dawn-dusk SSO at 600 km and 97.8°, not GEO; computed in `orbit.py`), the business case (all ice-affected shipping; low/base/high scenarios in `economics.py`) and the outlook (Zhao et al. 2025, *Nat Commun*). Pitch frames 07–09 in `pitch/src/frames/own/`.
