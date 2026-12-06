// The long way round for frames 05–06.
//
// HERO SCENES (scene.hero, e.g. nwp_20240825): the conventional ship from docs/hero/<date>/README.md. It plans on a
// week-old, 25 km chart, finds no safe passage (a real routing result) and detours via Panama (a SCENARIO: searoute
// track plus hand-placed Alaska waypoints, open-water speed and fuel of the same vessel, no canal fees or waiting,
// Alaska leg assumed ice-free). Line, distance, time and fuel come straight from the hero GeoJSON.
//
// OTHER SCENES: the ice-free alternative. On 2025-08-20 no path through the corridor stays in water with
// under 15 % ice (checked with a shortest-path search on the CP1 ice grid), so a voyage that avoids ice
// completely must go round the continent: Baffin Bay → Panama Canal → Bering Strait → Beaufort Sea.
// ILLUSTRATIVE: hand-picked waypoints joined by great-circle legs, not a routed track.
// Time, fuel and CO2 use the open-water rates (per nm) of WS B's ice-free plan for the same ship
// (the `naive` route, kpi_basis "ice_free"). Panama Canal tolls and waiting time are not included.
import { findRoute, scene, type LonLat, type ShipClass } from "./scene";

const D2R = Math.PI / 180;

const hero = scene.hero;

/** Hand-picked ice-free detour (non-hero scenes), from the dromos start to the dromos end (lon, lat). */
const ICE_FREE_WAYPOINTS: LonLat[] = [
  [-68, 73.5], // Baffin Bay (dromos start)
  [-58.5, 68.5], // Davis Strait
  [-53, 60], // Labrador Sea
  [-50, 47], // off Newfoundland
  [-66, 32], // western Atlantic
  [-73.8, 20], // Windward Passage
  [-79.9, 9.4], // Colón, Panama Canal (Atlantic side)
  [-79.5, 8.8], // Balboa, Panama Canal (Pacific side)
  [-88, 10],
  [-118, 23], // off Baja California
  [-164.8, 54.4], // Unimak Pass, Aleutians
  [-168.8, 65.8], // Bering Strait
  [-156.5, 71.8], // off Point Barrow
  [-140, 70.6],
  [-130, 71], // Beaufort Sea (dromos end)
];

const gcNm = ([lon1, lat1]: LonLat, [lon2, lat2]: LonLat) => {
  const p1 = lat1 * D2R;
  const p2 = lat2 * D2R;
  const dp = p2 - p1;
  const dl = (lon2 - lon1) * D2R;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * 3440.065 * Math.asin(Math.sqrt(h));
};

/** The detour line: the hero's conventional track, else the illustrative ice-free waypoints. */
export const DETOUR_WAYPOINTS: LonLat[] = hero ? hero.conventional.coords : ICE_FREE_WAYPOINTS;

export const DETOUR_NM = hero
  ? hero.conventional.distance_nm
  : DETOUR_WAYPOINTS.slice(1).reduce((t, p, i) => t + gcNm(DETOUR_WAYPOINTS[i]!, p), 0);

export type Kpis = { distance_nm: number; duration_h: number | null; fuel_t: number | null; co2_t: number | null };

/**
 * Detour KPIs for a ship class. Hero scenes: the conventional ship's numbers from the hero GeoJSON (for the hero's
 * ship class only). Other scenes: at the open-water rates of WS B's ice-free plan for that class.
 */
export const detourKpis = (shipClass: ShipClass): Kpis => {
  if (hero) {
    const c = hero.conventional;
    return shipClass === hero.ship_class
      ? { distance_nm: c.distance_nm, duration_h: c.duration_h, fuel_t: c.fuel_t, co2_t: c.co2_t }
      : { distance_nm: c.distance_nm, duration_h: null, fuel_t: null, co2_t: null };
  }
  const ref = findRoute(shipClass, "naive");
  const per = (v: number | null | undefined) => (ref?.distance_nm && v != null ? (v / ref.distance_nm) * DETOUR_NM : null);
  return { distance_nm: DETOUR_NM, duration_h: per(ref?.duration_h), fuel_t: per(ref?.fuel_t), co2_t: per(ref?.co2_t) };
};

// Where the detour leaves and re-enters the map (the first and last legs, as drawn on frames 05–05b). The hero
// track is cut where it leaves the Arctic: up to the first point south of 58°N, and from the last point south of 62°N.
const heroExit = (c: LonLat[]) => c.slice(0, c.findIndex((p) => p[1] < 58) + 1 || c.length);
const heroEntry = (c: LonLat[]) => {
  let i = c.length - 1;
  while (i > 0 && c[i]![1] >= 62) i--;
  return c.slice(i);
};
export const DETOUR_EXIT: LonLat[] = hero ? heroExit(DETOUR_WAYPOINTS) : DETOUR_WAYPOINTS.slice(0, 3);
export const DETOUR_ENTRY: LonLat[] = hero ? heroEntry(DETOUR_WAYPOINTS) : DETOUR_WAYPOINTS.slice(-3);

/** Name of the long-way-round line in cards, bars and legends. */
export const DETOUR_LABEL = hero ? "conventional, via Panama" : "ice-free detour";

export const DETOUR_NOTE = hero
  ? "Conventional ship: plans on last week's 25 km chart, finds no safe passage, detours via Panama. A scenario we built, not a recorded voyage: open-water speed and fuel of the same vessel, Alaska leg assumed ice-free, canal fees and waiting not included."
  : "Ice-free detour via the Panama Canal and Bering Strait: illustrative great-circle legs, at the open-water speed and fuel use of WS B's ice-free plan. Canal tolls not included.";
