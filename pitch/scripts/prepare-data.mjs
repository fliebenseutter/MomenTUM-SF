// Converts the shared fixtures (../data/fixtures) into compact JSON for the Remotion frames.
// Output goes to src/data/ (git-ignored). Swap the input paths for real WS B outputs later:
// the frames only read src/data/scene.json.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { feature } from "topojson-client";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const fixtures = path.resolve(root, "../data/fixtures");

const ROUTES = process.env.DROMOS_ROUTES ?? path.join(fixtures, "routes_nwp_20240915_synthetic.geojson");
const SIC = process.env.DROMOS_SIC ?? path.join(fixtures, "ice_nwp_20240915_synthetic_sic.csv");

// --- Ice concentration grid (lat,long,SIC in %) -> regular grid
const rows = readFileSync(SIC, "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(",").map(Number));
const lats = [...new Set(rows.map((r) => r[0]))].sort((a, b) => a - b);
const lons = [...new Set(rows.map((r) => r[1]))].sort((a, b) => a - b);
const latIdx = new Map(lats.map((v, i) => [v, i]));
const lonIdx = new Map(lons.map((v, i) => [v, i]));
const values = new Array(lats.length * lons.length).fill(-1);
for (const [lat, lon, sic] of rows) values[latIdx.get(lat) * lons.length + lonIdx.get(lon)] = Math.round(sic);
const grid = {
  lat0: lats[0], lon0: lons[0],
  dlat: lats[1] - lats[0], dlon: lons[1] - lons[0],
  nlat: lats.length, nlon: lons.length,
  sic: values,
};

// --- Routes (shared Route format, PLAN.md §3)
const routesFc = JSON.parse(readFileSync(ROUTES, "utf8"));
const routes = routesFc.features.map((f) => ({ ...f.properties, coords: f.geometry.coordinates }));
const synthetic = Boolean(routesFc.properties?.synthetic) || routes.some((r) => r.synthetic);

// --- Land (Natural Earth 1:50m via world-atlas, public domain), clipped to a box around the corridor
const topo = JSON.parse(readFileSync(path.join(root, "node_modules/world-atlas/land-50m.json"), "utf8"));
const land = feature(topo, topo.objects.land);
const box = { latMin: 55, lonMin: -170, lonMax: -20 };
const inBox = ([lon, lat]) => lat >= box.latMin && lon >= box.lonMin && lon <= box.lonMax;
const rings = [];
for (const f of land.features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) {
    const outer = poly[0];
    if (outer.some(inBox)) rings.push(outer.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]));
  }
}

mkdirSync(path.join(root, "src/data"), { recursive: true });
writeFileSync(
  path.join(root, "src/data/scene.json"),
  JSON.stringify({ source: { routes: path.basename(ROUTES), sic: path.basename(SIC) }, synthetic, grid, routes, land: rings }),
);
console.log(`scene.json: ${grid.nlat}x${grid.nlon} SIC grid, ${routes.length} routes, ${rings.length} land rings, synthetic=${synthetic}`);
