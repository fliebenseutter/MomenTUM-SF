// Builds src/data/scene.json (git-ignored) from the shared fixtures for the Remotion frames.
//
// Inputs (PLAN.md §3 formats), looked up in DROMOS_FIXTURES (default ../data/fixtures):
//   routes_<corridor>_<YYYYMMDD>_<source>.geojson   route FeatureCollection
//   ice_<corridor>_<YYYYMMDD>_<source>[_*].nc       ice grid (NetCDF4: SIC %, SOD POLARIS index, optional land)
// Real (non-synthetic) routes win over synthetic ones; the ice grid must match the routes' corridor and date.
// Override with DROMOS_ROUTES / DROMOS_ICE (file paths).
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { feature } from "topojson-client";
import h5wasm from "h5wasm/node";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const dir = path.resolve(root, process.env.DROMOS_FIXTURES ?? "../data/fixtures");

// --- pick the route file
const routeFiles = readdirSync(dir).filter((f) => /^routes_.+\.geojson$/.test(f));
const loadRoutes = (p) => JSON.parse(readFileSync(p, "utf8"));
const isSynthetic = (fc) => Boolean(fc.properties?.synthetic) || fc.features.some((f) => f.properties?.synthetic !== false);
let ROUTES = process.env.DROMOS_ROUTES;
if (!ROUTES) {
  const ranked = routeFiles
    .map((f) => ({ f, fc: loadRoutes(path.join(dir, f)) }))
    .sort((a, b) => Number(isSynthetic(a.fc)) - Number(isSynthetic(b.fc)) || b.f.localeCompare(a.f));
  if (!ranked.length) throw new Error(`no routes_*.geojson in ${dir}`);
  ROUTES = path.join(dir, ranked[0].f);
}
const routesFc = loadRoutes(ROUTES);
const [, corridor, ymd] = path.basename(ROUTES).match(/^routes_([^_]+)_(\d{8})_/) ?? [];

// --- pick the matching ice grid
let ICE = process.env.DROMOS_ICE;
if (!ICE) {
  const match = readdirSync(dir).find((f) => f.startsWith(`ice_${corridor}_${ymd}_`) && f.endsWith(".nc"));
  if (!match) throw new Error(`no ice_${corridor}_${ymd}_*.nc in ${dir} to match ${path.basename(ROUTES)}`);
  ICE = path.join(dir, match);
}

// --- read the ice grid (NetCDF4 = HDF5)
await h5wasm.ready;
const nc = new h5wasm.File(ICE, "r");
const ncAttrs = Object.fromEntries(Object.entries(nc.attrs).map(([k, a]) => [k, String(a.value)]));
const attr = (k) => ncAttrs[k] ?? "";
const lat = Array.from(nc.get("lat").value);
const lon = Array.from(nc.get("long").value);
const sicRaw = Array.from(nc.get("SIC").value); // time=1, lat, long; NaN on land
const sodRaw = Array.from(nc.get("SOD").value); // POLARIS ice-type index 0..11, -1 on land
const landRaw = nc.keys().includes("land") ? Array.from(nc.get("land").value) : null;
nc.close();

const step = (a) => (a[a.length - 1] - a[0]) / (a.length - 1);
const regular = (a) => a.every((v, i) => i === 0 || Math.abs(v - a[i - 1] - step(a)) < 1e-6 * Math.abs(step(a)) + 1e-9);
if (!regular(lat) || !regular(lon)) throw new Error("ice grid is not a regular lat/long grid");

// --- POLARIS risk per cell. Same model as routing/dromos_routing/polaris.py (WS B, PR #17):
// RIO = c * RIV(type) + (10 - c) * RIV(ice free), c = concentration in tenths; MSC.1/Circ.1519 Table 1.3 (standard ice).
const RIV = {
  PC3: [3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 0, -1],
  PC7: [3, 2, 2, 2, 1, 1, 0, -1, -2, -3, -3, -3],
  none: [3, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -8],
};
// 0 = normal, 1 = elevated risk (-10 <= RIO < 0, polar classes), 2 = blocked
// (PC: RIO < -10; non-ice-class: RIO < 0), -1 = land / no data.
const riskCode = (cls, sic, sod) => {
  if (!Number.isFinite(sic) || sod < 0) return -1;
  const c = Math.min(10, Math.max(0, Math.round(sic / 10)));
  const rio = c * RIV[cls][sod] + (10 - c) * RIV[cls][0];
  if (cls === "none") return rio < 0 ? 2 : 0;
  return rio < -10 ? 2 : rio < 0 ? 1 : 0;
};
const risk = Object.fromEntries(Object.keys(RIV).map((cls) => [cls, sicRaw.map((s, k) => riskCode(cls, s, sodRaw[k]))]));

const grid = {
  lat0: lat[0], lon0: lon[0], dlat: step(lat), dlon: step(lon), nlat: lat.length, nlon: lon.length,
  sic: sicRaw.map((s, k) => (Number.isFinite(s) && !(landRaw && landRaw[k]) ? Math.round(s) : -1)),
  risk,
};

// --- routes
// Naive routes from the CMEMS pipeline are planned as if ice-free, so their time/fuel/CO2 are ice-free
// estimates, not achievable (routing/README.md, PR #17). A `kpi_basis` property, if WS B adds one, wins.
const NAIVE_ICE_FREE_SOURCES = new Set(["cmems", "bremen"]);
const routes = routesFc.features.map((f) => ({
  ...f.properties,
  kpi_basis: f.properties.kpi_basis ?? (f.properties.variant === "naive" && NAIVE_ICE_FREE_SOURCES.has(f.properties.ice_source) ? "ice_free" : "ice"),
  coords: f.geometry.coordinates,
}));

// --- land outline (Natural Earth 1:50m via world-atlas, public domain), clipped to a box around the corridor
const topo = JSON.parse(readFileSync(path.join(root, "node_modules/world-atlas/land-50m.json"), "utf8"));
const inBox = ([x, y]) => y >= 55 && x >= -170 && x <= -20;
const land = [];
for (const f of feature(topo, topo.objects.land).features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) if (poly[0].some(inBox)) land.push(poly[0].map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]));
}

// --- Arctic land for the orbital view (frame 02): Natural Earth 1:110m, north of 30°N
const topo110 = JSON.parse(readFileSync(path.join(root, "node_modules/world-atlas/land-110m.json"), "utf8"));
const globe = [];
for (const f of feature(topo110, topo110.objects.land).features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) if (poly[0].some(([, y]) => y >= 30)) globe.push(poly[0].map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]));
}

const synthetic = isSynthetic(routesFc) || attr("synthetic") === "true";
const scene = {
  source: { routes: path.basename(ROUTES), ice: path.basename(ICE) },
  synthetic,
  ice: { source: attr("source"), model_version: attr("model_version"), credit: attr("credit"), note: attr("note") },
  grid,
  routes,
  land,
  globe,
};
mkdirSync(path.join(root, "src/data"), { recursive: true });
writeFileSync(path.join(root, "src/data/scene.json"), JSON.stringify(scene));
const count = (cls, code) => risk[cls].filter((v) => v === code).length;
console.log(
  `scene.json: ${path.basename(ROUTES)} + ${path.basename(ICE)} | grid ${grid.nlat}x${grid.nlon} | ${routes.length} routes | synthetic=${synthetic}\n` +
    `  blocked cells: PC3 ${count("PC3", 2)}, PC7 ${count("PC7", 2)}, none ${count("none", 2)} | elevated PC7 ${count("PC7", 1)}`,
);
