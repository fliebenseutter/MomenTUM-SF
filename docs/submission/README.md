# Submission visuals

| File | What |
|---|---|
| `overview.png` / `overview.html` | System overview: data → Chalk pipeline (train on H100, fuse, POLARIS, route fan-out, results volume, live route API) → decision, plus the hero result |
| `app.png` / `app.html` | App-style route planner view: the hero voyage, a ship-class and ice-data toggle (today · 6 km / 7 days old · 25 km), KPIs and **live routes from the Chalk route API** |

Serve locally (the app fetches the live API; images come from `../pitch-backup/img/`):

```bash
cd docs && python -m http.server 8765 --bind 127.0.0.1
# http://127.0.0.1:8765/submission/overview.html
# http://127.0.0.1:8765/submission/app.html
```

Both pages are 1920×1080. Numbers come from `docs/hero/2024-08-25/` (detour and rates are assumed and marked with *).
