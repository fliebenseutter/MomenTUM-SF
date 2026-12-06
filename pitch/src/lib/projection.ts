// Polar stereographic projection (spherical), same family as EPSG:3413 (true scale at 70°N),
// but with the central meridian on the corridor so the passage reads left to right on screen.
// EPSG:3413 itself uses -45°, which tilts the NWP diagonally. Pitch graphic only: the app should
// use a real proj4 definition.
import { scene, type LonLat } from "./scene";
import { ICEFREE_WAYPOINTS } from "./detour";
import { W, H } from "./theme";

const D2R = Math.PI / 180;
const CENTRAL_MERIDIAN = scene.grid.lon0 + ((scene.grid.nlon - 1) * scene.grid.dlon) / 2; // NWP: -97.5°
const TRUE_SCALE_LAT = 70;
const K = 1 + Math.sin(TRUE_SCALE_LAT * D2R);

const stereo = ([lon, lat]: LonLat): [number, number] => {
  const rho = K * Math.tan(Math.PI / 4 - (lat * D2R) / 2);
  const t = (lon - CENTRAL_MERIDIAN) * D2R;
  return [rho * Math.sin(t), rho * Math.cos(t)]; // y grows southwards = screen down
};

// Where on screen the ice-grid box is fitted. Same for every map frame so hand-offs line up.
export const MAP_FIT = { x: 70, y: 150, w: 1260, h: 860 };

const g = scene.grid;
const corners: LonLat[] = [];
for (let k = 0; k <= 20; k++) {
  const lon = g.lon0 + ((g.nlon - 1) * g.dlon * k) / 20;
  corners.push([lon, g.lat0], [lon, g.lat0 + (g.nlat - 1) * g.dlat]);
}
const pts = corners.map(stereo);
const minX = Math.min(...pts.map((p) => p[0]));
const maxX = Math.max(...pts.map((p) => p[0]));
const minY = Math.min(...pts.map((p) => p[1]));
const maxY = Math.max(...pts.map((p) => p[1]));
const scale = Math.min(MAP_FIT.w / (maxX - minX), MAP_FIT.h / (maxY - minY));
const offX = MAP_FIT.x + (MAP_FIT.w - (maxX - minX) * scale) / 2 - minX * scale;
const offY = MAP_FIT.y + (MAP_FIT.h - (maxY - minY) * scale) / 2 - minY * scale;

export const project = (p: LonLat): [number, number] => {
  const [x, y] = stereo(p);
  return [x * scale + offX, y * scale + offY];
};

/** Insert points so straight lon/lat segments curve correctly after projection. */
export const densify = (coords: LonLat[], stepDeg = 0.5): LonLat[] => {
  const out: LonLat[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i]!;
    const b = coords[i + 1]!;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / stepDeg));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  out.push(coords[coords.length - 1]!);
  return out;
};

export const toPath = (coords: LonLat[]): string =>
  densify(coords)
    .map(project)
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join("");

export const inFrame = ([x, y]: [number, number]) => x > -200 && x < W + 200 && y > -200 && y < H + 200;

/** Screen bounding box of the ice grid (for cropping tiles to the corridor). */
export const GRID_BOX = (() => {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let k = 0; k <= 40; k++) {
    const lon = g.lon0 + ((g.nlon - 1) * g.dlon * k) / 40;
    for (const lat of [g.lat0, g.lat0 + (g.nlat - 1) * g.dlat]) {
      const [x, y] = project([lon, lat]);
      xs.push(x);
      ys.push(y);
    }
  }
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
})();

/**
 * Map zoom for frames 04b–05b: fits the dromos route's screen box (at the full-map view of frame 04) to the
 * frame width, so the route reads clearly. z = 0 is frame 04's view, z = 1 the zoomed view; screen point
 * p maps to p * s + t.
 */
export const ZOOM = (() => {
  // fit the dromos route and the ice-free route (frames 05–05b draw both)
  const a = scene.routes.find((r) => r.variant === "ice_aware") ?? scene.routes[0];
  const pts = [...(a ? densify(a.coords, 0.25) : []), ...densify(ICEFREE_WAYPOINTS, 0.25)].map(project);
  const x0 = Math.min(...pts.map((p) => p[0]));
  const x1 = Math.max(...pts.map((p) => p[0]));
  const y0 = Math.min(...pts.map((p) => p[1]));
  const y1 = Math.max(...pts.map((p) => p[1]));
  const s = Math.min(1.9, (W - 2 * 170) / Math.max(1, x1 - x0));
  const centre: [number, number] = [W / 2, 500]; // route sits a little above the middle; the route card goes below
  return { s, tx: centre[0] - ((x0 + x1) / 2) * s, ty: centre[1] - ((y0 + y1) / 2) * s };
})();

export const viewAt = (z: number) => ({ s: 1 + (ZOOM.s - 1) * z, tx: ZOOM.tx * z, ty: ZOOM.ty * z });
/** CSS transform (with transform-origin 0 0) for zoom z. */
export const viewCss = (z: number) => {
  const v = viewAt(z);
  return z === 0 ? undefined : `translate(${v.tx.toFixed(2)}px, ${v.ty.toFixed(2)}px) scale(${v.s.toFixed(5)})`;
};
export const viewPoint = (z: number, [x, y]: [number, number]): [number, number] => {
  const v = viewAt(z);
  return [x * v.s + v.tx, y * v.s + v.ty];
};
