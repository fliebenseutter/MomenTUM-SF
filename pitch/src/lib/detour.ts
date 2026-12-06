// The ice-free alternative for frames 05–06: on 2025-08-20 no path through the corridor stays in water with
// under 15 % ice (checked with a shortest-path search on the CP1 ice grid), so a voyage that avoids ice
// completely must go round the continent: Baffin Bay → Panama Canal → Bering Strait → Beaufort Sea.
// ILLUSTRATIVE: hand-picked waypoints joined by great-circle legs, not a routed track.
// Time, fuel and CO2 use the open-water rates (per nm) of WS B's ice-free plan for the same ship
// (the `naive` route, kpi_basis "ice_free"). Panama Canal tolls and waiting time are not included.
import { findRoute, type LonLat, type ShipClass } from "./scene";

const D2R = Math.PI / 180;

/** Waypoints from the dromos start to the dromos end (lon, lat). */
export const DETOUR_WAYPOINTS: LonLat[] = [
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

export const DETOUR_NM = DETOUR_WAYPOINTS.slice(1).reduce((t, p, i) => t + gcNm(DETOUR_WAYPOINTS[i]!, p), 0);

export type Kpis = { distance_nm: number; duration_h: number | null; fuel_t: number | null; co2_t: number | null };

/** Detour KPIs for a ship class, at the open-water rates of WS B's ice-free plan for that class. */
export const detourKpis = (shipClass: ShipClass): Kpis => {
  const ref = findRoute(shipClass, "naive");
  const per = (v: number | null | undefined) => (ref?.distance_nm && v != null ? (v / ref.distance_nm) * DETOUR_NM : null);
  return { distance_nm: DETOUR_NM, duration_h: per(ref?.duration_h), fuel_t: per(ref?.fuel_t), co2_t: per(ref?.co2_t) };
};

/** Where the detour leaves and re-enters the map (the first and last legs, as drawn on frames 05–05b). */
export const DETOUR_EXIT: LonLat[] = DETOUR_WAYPOINTS.slice(0, 3);
export const DETOUR_ENTRY: LonLat[] = DETOUR_WAYPOINTS.slice(-3);

export const DETOUR_NOTE = "Ice-free detour via the Panama Canal and Bering Strait: illustrative great-circle legs, at the open-water speed and fuel use of WS B's ice-free plan. Canal tolls not included.";
