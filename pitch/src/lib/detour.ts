// The ice-free alternative for frames 05–06: a route through the same map that stays out of all drawn ice
// (cells with ≥ 15 % concentration, plus a one-cell margin) on 2025-08-20. Where dromos takes the short way
// west through Parry Channel, this one turns south at Peel Sound and follows the southern passage:
// Franklin Strait → Queen Maud Gulf → Dease Strait → Coronation Gulf → Dolphin and Union Strait → Amundsen Gulf.
//
// ILLUSTRATIVE, not a routed track. Derived from the CP1 ice grid in src/data/scene.json:
// - shortest path over grid cells (8-neighbour) that are < 15 % ice and not next to ≥ 15 % ice, with the
//   start and end allowed inside the ice edge (the dromos end point sits in a 12 % cell);
// - land cells were allowed at 30× cost, because on the 2×2-coarsened grid the narrow straits on this
//   passage (Franklin, Dease) are masked as land; the path crosses about 13 nm of masked cells;
// - then string-pulled to straight lon/lat legs, re-checked every 0.5 nm: no sample in drawn ice.
// Only its distance is shown: time and fuel would need a speed model for this route, and the open-water
// rates of WS B's naive plan would not compare like for like with dromos's ice-slowed numbers.
import type { LonLat } from "./scene";

const D2R = Math.PI / 180;

/** Waypoints from the dromos start to the dromos end (lon, lat), joined by straight lon/lat legs. */
export const ICEFREE_WAYPOINTS: LonLat[] = [
  [-68.04, 73.53], [-95.08, 74.53], [-96.52, 73.41], [-96.2, 72.53], [-96.2, 71.78], [-96.36, 71.66],
  [-100.84, 69.16], [-101.8, 68.41], [-105.32, 68.78], [-105.48, 68.91], [-105.64, 68.91], [-105.8, 69.03],
  [-106.92, 69.03], [-107.24, 68.78], [-108.2, 68.78], [-108.36, 68.66], [-109.48, 68.53], [-110.76, 68.28],
  [-113.16, 68.28], [-113.48, 68.41], [-114.28, 69.03], [-115.72, 69.03], [-115.88, 69.16], [-116.36, 69.16],
  [-124.2, 70.28], [-127.72, 70.66], [-127.88, 70.78], [-129.96, 71.03],
];

/** Length of the drawn line: legs densified in lon/lat (as on the map), local flat-earth distance per step. */
const legNm = ([lon1, lat1]: LonLat, [lon2, lat2]: LonLat) => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(lon2 - lon1), Math.abs(lat2 - lat1)) / 0.05));
  let t = 0;
  for (let k = 0; k < n; k++) {
    const a: LonLat = [lon1 + ((lon2 - lon1) * k) / n, lat1 + ((lat2 - lat1) * k) / n];
    const b: LonLat = [lon1 + ((lon2 - lon1) * (k + 1)) / n, lat1 + ((lat2 - lat1) * (k + 1)) / n];
    const x = (b[0] - a[0]) * D2R * Math.cos(((a[1] + b[1]) / 2) * D2R);
    const y = (b[1] - a[1]) * D2R;
    t += Math.hypot(x, y) * 3440.065;
  }
  return t;
};

export const ICEFREE_NM = ICEFREE_WAYPOINTS.slice(1).reduce((t, p, i) => t + legNm(ICEFREE_WAYPOINTS[i]!, p), 0);

export const ICEFREE_NOTE = "* stays clear of all ice on the map, via the southern passage (illustrative)";
