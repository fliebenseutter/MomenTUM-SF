# Pitch backup deck (static PDF)

**`dromos-pitch-backup.pdf`**: an 11-page static backup of the signed-off storyboard (10 frames; frame 04 is split into the week-old and today's chart) (`pitch/STORYBOARD.md`, 2026-12-06). It has no animations and opens anywhere. Use it if the live Remotion deck fails. The speaker text stays in `pitch/SPEAKER-SCRIPT.md`.

Page numbers below are PDF pages. The small footer on each slide shows the storyboard frame instead.

| Page | Storyboard frame |
|---|---|
| 1 | 01 Ship: the decision |
| 2 | 02 Satellite |
| 3 | 03 Radar: roughness, not thickness |
| 4 | 03b Context layers (+6.5 points with microwave, *verified*, `docs/ws_a_model.md` run v2) |
| 5 | 04 Week-old 25 km chart: the planned way ends at ✕ (hero 2024-08-25, PC7) |
| 6 | 04o Today's 6 km chart: the dromos route |
| 7 | 04b Chalk pipeline: train (Sandbox, H100) → route fan-out (Sandboxes) → route API (ScalingGroup) → ship |
| 8 | 05 Routes: dromos 1,167 nm vs detour via Panama 11,567 nm* (live API call: `/routes?run=r2&date=2024-08-25&ship_class=PC7`) |
| 9 | 06 Savings: −10,399 nm (−90 %), USD 1.38 M* per voyage, computed on Chalk |
| 10 | 08 Own polar-orbit satellites |
| 11 | Close |

\* Assumed values. Real-vs-assumed details: `docs/hero/2024-08-25/README.md`.

**Rebuild (≈1 minute), PowerShell from the repo root:**
```powershell
cd routing; uv run --with matplotlib --with cartopy python ../docs/pitch-backup/make_maps.py; cd ..   # maps (needs data/cache grids)
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf="$PWD\docs\pitch-backup\dromos-pitch-backup.pdf" "$PWD\docs\pitch-backup\deck.html"
```
The IBM Plex fonts load from Google Fonts, so build online. The PDF embeds them.
Colours, fonts and logos come from `pitch/src/lib/{theme,logos,ui}.tsx`.
