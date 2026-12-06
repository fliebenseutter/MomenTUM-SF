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
WAYPOINTS = {"nwp": ([-68.0, 73.5], [-130.0, 71.0])}  # [lon, lat], same as route_job.py
# Same vessel model in open water (PolarRoute SDA run, CP1 naive): 1164.6 nm in 90.2 h, 102.6 t fuel.
OPEN_WATER_KN = 1164.6 / 90.2
FUEL_T_PER_H = 102.6 / 90.2


BERING = [-168.8, 65.8]
# searoute's network has no Chukchi/Beaufort coastal path (it returns an antimeridian artefact across land), so the
# last leg uses hand-placed offshore waypoints along the Alaskan north coast [approximation]:
# Bering Strait, off Point Hope, off Icy Cape, off Point Barrow, off Prudhoe Bay, Beaufort Sea.
ALASKA_LEG = [BERING, [-168.4, 67.2], [-167.6, 68.6], [-163.2, 70.6], [-156.5, 71.8], [-149.5, 71.0], [-140.0, 70.7]]


def _nm(a, b) -> float:
    import math
    la1, lo1, la2, lo2 = map(math.radians, (a[1], a[0], b[1], b[0]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(h)) / 1.852


def detour(corridor: str = "nwp") -> dict:
    """Conventional fallback when the passage looks closed: the open-sea route around via Panama.

    Leg 1: searoute (Baffin Bay → Atlantic → Panama Canal → Pacific → Bering Strait).
    Leg 2: hand-placed offshore waypoints along northern Alaska to the Beaufort Sea end point.
    """
    import searoute as sr

    start, end = WAYPOINTS[corridor]
    leg1 = sr.searoute(start, BERING, units="naut")
    c1 = [list(map(float, p)) for p in leg1.geometry["coordinates"]]
    # searoute snaps to its own network: connect the real start point to its first node explicitly.
    lead_in = _nm(start, c1[0]) if c1[0] != start else 0.0
    c1 = [list(start)] + c1 if lead_in else c1
    leg2 = ALASKA_LEG + [end]
    coords = c1 + leg2[1:]
    if any(abs(lon) >= 179.9 for lon, _ in coords):
        raise RuntimeError("detour crosses the antimeridian: check the waypoints")
    nm = lead_in + float(leg1.properties["length"]) + sum(_nm(leg2[i], leg2[i + 1]) for i in range(len(leg2) - 1))
    r = type("R", (), {"geometry": {"type": "LineString", "coordinates": coords}})()
    hours = nm / OPEN_WATER_KN
    fuel = hours * FUEL_T_PER_H
    return {"geometry": r.geometry, "distance_nm": round(nm, 1), "duration_h": round(hours, 1),
            "fuel_t": round(fuel, 1), "co2_t": round(fuel * 3.114, 1), "min_rio": None,
            "basis": "searoute to the Bering Strait via the Panama Canal plus hand-placed offshore Alaska waypoints, "
                     "at the same vessel's open-water speed and fuel rate (no canal fees or waiting; Alaska leg "
                     "assumed ice-free, not checked against the ice grid)"}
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
        plan = {"ice_aware": "dromos", "conventional": "conventional"}.get(p.get("variant"))
        if plan:  # key on variant; naive/other features are ignored here
            by_key.setdefault((p["date"], p["ship_class"]), {})[plan] = p
    no_route = {r.get("route_id") for r in fc.get("properties", {}).get("no_route", [])}

    rows = []
    for (date, cls), plans in sorted(by_key.items()):
        d, c = plans.get("dromos"), plans.get("conventional")
        row = {"date": date, "ship_class": cls,
               "dromos": d and {k: d.get(k) for k in ("distance_nm", "duration_h", "fuel_t", "co2_t", "min_rio", "blocked", "blocked_nm")},
               "conventional": c and {k: c.get(k) for k in ("distance_nm", "duration_h", "fuel_t", "co2_t", "min_rio")}}
        if not c and any(date in r and cls in r and "conventional" in r for r in no_route):
            # The week-old coarse picture shows no safe passage: the conventional ship diverts around the continent.
            det = detour()
            c = {k: v for k, v in det.items() if k != "geometry"}
            row["conventional"] = c
            row["conventional_status"] = "no safe passage on week-old coarse ice data -> detour via Panama Canal"
            row["_detour_geometry"] = det["geometry"]
            row["_dromos_geometry"] = next((f["geometry"] for f in fc["features"]
                                            if f["properties"]["date"] == date and f["properties"]["ship_class"] == cls
                                            and f["properties"].get("variant") == "ice_aware"), None)
        elif not c:
            row["conventional_status"] = "missing"
        if d and d.get("blocked"):
            # dromos must be POLARIS-compliant to be a hero: never present a blocked dromos route as the answer.
            row["dromos_status"] = "dromos route not compliant (blocked) - excluded from savings"
            row.pop("_detour_geometry", None); row.pop("_dromos_geometry", None)
            rows.append(row)
            continue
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

    # Hero GeoJSON per row for the UI: dromos route + conventional route/detour with comparison KPIs.
    for r in rows:
        if "_detour_geometry" in r and r.get("_dromos_geometry"):
            hero = {"type": "FeatureCollection", "properties": {k: r[k] for k in ("date", "ship_class", "saved", "conventional_status") if k in r},
                    "features": [
                        {"type": "Feature", "geometry": r.pop("_dromos_geometry"), "properties": {"plan": "dromos", **(r["dromos"] or {})}},
                        {"type": "Feature", "geometry": r.pop("_detour_geometry"), "properties": {"plan": "conventional", **r["conventional"]}},
                    ]}
            (CACHE / f"hero_{args.run}_{r['date']}_{r['ship_class']}.geojson").write_text(json.dumps(hero))
        r.pop("_detour_geometry", None)  # never leak internal keys into compare_<run>.json
        r.pop("_dromos_geometry", None)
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
