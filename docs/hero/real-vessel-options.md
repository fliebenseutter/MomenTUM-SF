# Real-vessel comparison: options (postponed to the morning, 2026-12-06)

Goal: compare a **real cargo ship's actual route** with the dromos route on the same ice. This was researched overnight on 2026-12-06 in three parallel searches. Labels: *verified* = opened or downloaded by the researcher; *unverified* = not checked.

## Usable open sources

| Option | Ship | When / where | Data | Access |
|---|---|---|---|---|
| **A (recommended)** | MMSI 373437000, most likely **Nordic Orion** (bulk carrier, first commercial NWP crossing). The name is inferred from route and dates, not confirmed | **Sep 14–25, 2013**, full eastbound crossing: Bering Strait → Point Barrow (16th) → Amundsen Gulf (18th) → Victoria Strait/Peel Sound (20–22nd) → Lancaster Sound (22–23rd) → Baffin Bay (25th) | **853 satellite AIS points** (mmsi, timestamp, lon, lat, heading) *[verified]* | NSF Arctic Data Center, "Pan-Arctic Satellite AIS Data Record 2009–2016", CC0, free, no login: https://arcticdata.io/catalog/view/doi:10.18739/A2GM81P80. Files: `ArcticSea_2013_9_*_ais_*.csv` |
| **B (add-on)** | **Taagborg** (Wagenborg general cargo, call sign PCSZ) | **Aug 8–16, 2024**, eastbound NWP, southern route: 64.3N 165.6W (08-08) → 66.9N 168.2W (08-09) → 69.1N 115.9W (08-13) → 69.0N 106.7W (08-14) → 72.3N 92.1W (08-16) | 5 positions, about daily, 0.1° precision, from the ship's weather reports *[verified]* | NOAA ICOADS preliminary GTS marine obs (IMMA1), free: `https://www.ncei.noaa.gov/data/international-comprehensive-ocean-atmosphere/v3/archive/preliminary/ncei-gtsmarineobs_ncei-imma1_202408.dat.gz`. Columns: year 1-4, month 5-6, day 7-8, hour 9-12, lat 13-17 (1/100°), lon 18-23 (1/100°, 0–360 E), call sign 35-43. Call sign → name via the OceanOPS API |
| C | TORM LAURA (product tanker, OULU2) | Aug 6–Sep 12, 2024, western Arctic resupply (Beaufort ↔ Coronation Gulf), not a full crossing | about daily, ≈28 points | ICOADS, as B *[verified]* |
| – | Fridtjof Nansen (expedition **cruise** ship, not cargo) | Aug 15–28, 2024, full NWP crossing, many landing stops | 5–12 min positions | PANGAEA, CC-BY: https://doi.pangaea.de/10.1594/PANGAEA.973412 *[verified]* |

## Not available for free (checked)
- **Dense 2023–2025 cargo AIS inside the NWP or NSR:**
  - MarineCadastre has no Alaska or Arctic coverage (2024 files top out at ≈51°N) *[verified]*.
  - Global Fishing Watch paused track downloads on 2026-11-03 *[reported]*.
  - Spire, Kpler, MarineTraffic and Datalastic are paid.
  - PAME ASTD and the academic programmes need an application.
- **Kystverket Historic AIS** (https://hais.kystverket.no/) is free with no account, but covers only Svalbard/Barents, not the NWP or NSR *[reported from the page]*.
- **Arctic Data Center aggregates** (Kpler voyages 2013–2021 rounded to whole degrees; Kapsar 2015–2020 hexagons) are too coarse for per-ship routes *[verified]*.

## Plan for option A (≈1.5–2 h)
1. Download `ArcticSea_2013_9_*` and filter MMSI 373437000 (the track runs Bering → Baffin).
2. Ice for Sep 2013: check that CMEMS `ARCTIC_MULTIYEAR_PHY_002_003` (reanalysis) has `siconc`, `sithick` and first-year fraction for those days. Otherwise use the OSI SAF historical background from #27.
3. Run dromos (PC7, or the ship's actual class if known) on the Chalk fan-out for the voyage start date, same waypoints as the ship.
4. Compare the real track's distance and time under way with the dromos route. Make one chart. Label it honestly: "real 2013 voyage vs dromos on the ice of those days".
5. Option B: overlay the Taagborg 2024 points on the hero map ("a real freighter crossed that month"). Too sparse for a route comparison.
