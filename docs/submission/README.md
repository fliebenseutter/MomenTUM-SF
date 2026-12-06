# Submission visuals (Chalk brand)

Styled per `docs/ui/animation-spec.md` (Fabian's Chalk restyle, #43): chalkboard green with mint glows, lime only for dromos, coral only for danger, Inter and JetBrains Mono, the official Chalk wordmark, minimal text. 1920×1080.

| File | What |
|---|---|
| `overview.png` / `overview.html` | System overview: satellite data → ice model (Sandbox · H100) → POLARIS risk → route fan-out (Sandboxes) → route API (ScalingGroup) → ship, plus three hero figures |
| `app.png` / `app.html` | Route planner, today's ice: the dromos route, with **live data from the Chalk route API** |
| `app_weekold.png` (`app.html?ice=old`) | Same voyage on last week's chart: no route, detour via Panama* |
| `app_routes.png` (`app.html?view=routes`) | dromos vs detour via Panama* |
| `img/` | Hero maps in the brand palette (`make_maps.py`, transparent PNGs) |

Serve locally:
```bash
cd docs && python -m http.server 8765 --bind 127.0.0.1
# http://127.0.0.1:8765/submission/overview.html
# http://127.0.0.1:8765/submission/app.html   (?ice=old, ?view=routes)
```
\* modelled detour. Ice: E.U. Copernicus Marine Service Information.
