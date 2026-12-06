"""Hero comparison for the pitch: conventional plan (week-old coarse chart) vs dromos (fresh satellite ice).

Reads a collected run (data/cache/routes_<run>.geojson, from `launch_routes.py collect`) and writes
data/cache/compare_<run>.json, one entry per date/class, leading with route length.

Cost assumptions are illustrative and labelled in the output:
  fuel price 600 USD/t (VLSFO, order of magnitude) [assumption]
  ship day rate 25,000 USD/day (time charter, ice-class bulk/general cargo) [assumption]
  CO2 = fuel × 3.114 t/t [unverified]

  uv run python scripts/compare.py --run r2
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

CACHE = Path(__file__).resolve().parents[2] / "data" / "cache"
FUEL_USD_PER_T = 600.0
DAY_RATE_USD = 25_000.0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True)
    args = ap.parse_args()
    fc = json.loads((CACHE / f"routes_{args.run}.geojson").read_text())
    by_key: dict[tuple[str, str], dict[str, dict]] = {}
    for f in fc["features"]:
        p = f["properties"]
        by_key.setdefault((p["date"], p["ship_class"]), {})[p.get("plan", "dromos")] = p
    no_route = {r.get("route_id") for r in fc.get("properties", {}).get("no_route", [])}

    rows = []
    for (date, cls), plans in sorted(by_key.items()):
        d, c = plans.get("dromos"), plans.get("conventional")
        row = {"date": date, "ship_class": cls,
               "dromos": d and {k: d.get(k) for k in ("distance_nm", "duration_h", "fuel_t", "co2_t", "min_rio")},
               "conventional": c and {k: c.get(k) for k in ("distance_nm", "duration_h", "fuel_t", "co2_t", "min_rio")}}
        if not c:
            row["conventional_status"] = "no route: conventional plan finds no safe passage (would wait or divert)" \
                if any(date in r and cls in r and "conventional" in r for r in no_route) else "missing"
        if d and c:
            saved = {
                "distance_nm": round(c["distance_nm"] - d["distance_nm"], 1),
                "distance_pct": round(100 * (c["distance_nm"] - d["distance_nm"]) / c["distance_nm"], 1),
            }
            if d.get("duration_h") is not None and c.get("duration_h") is not None:
                saved["time_h"] = round(c["duration_h"] - d["duration_h"], 1)
            if d.get("fuel_t") is not None and c.get("fuel_t") is not None:
                fuel = c["fuel_t"] - d["fuel_t"]
                saved |= {"fuel_t": round(fuel, 1), "co2_t": round(fuel * 3.114, 1),
                          "fuel_cost_usd": round(fuel * FUEL_USD_PER_T)}
            if "time_h" in saved:
                saved["charter_cost_usd"] = round(saved["time_h"] / 24 * DAY_RATE_USD)
            row["saved"] = saved
        rows.append(row)

    out = CACHE / f"compare_{args.run}.json"
    out.write_text(json.dumps({"run": args.run, "assumptions": {
        "fuel_usd_per_t": FUEL_USD_PER_T, "day_rate_usd": DAY_RATE_USD, "co2_per_t_fuel": 3.114,
        "conventional_plan": "same ship and router on a 7-day-old, 25 km block-max ice grid; avoids elevated-risk cells"},
        "rows": rows}, indent=1))
    for r in rows:
        s = r.get("saved", {})
        dn, cn = (r["dromos"] or {}).get("distance_nm"), (r["conventional"] or {}).get("distance_nm")
        print(f"{r['date']} {r['ship_class']}: conventional {cn} nm vs dromos {dn} nm  ->  saved {s.get('distance_nm')} nm "
              f"({s.get('distance_pct')} %), {s.get('time_h')} h, {s.get('fuel_t')} t fuel  {r.get('conventional_status', '')}")
    print(f"wrote {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
