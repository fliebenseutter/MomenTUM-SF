// Builds src/data/scene.json (git-ignored) from the shared fixtures for the Remotion frames.
//
// Inputs (PLAN.md §3 formats), looked up in DROMOS_FIXTURES (default ../data/fixtures):
//   routes_<corridor>_<YYYYMMDD>_<source>.geojson   route FeatureCollection
//   ice_<corridor>_<YYYYMMDD>_<source>[_*].nc       ice grid (NetCDF4: SIC %, SOD POLARIS index, optional land,
//                                                   SIC_std, and `coverage` on a WS A model grid)
//
// Scene selection is explicit. Nothing is guessed: if a choice is ambiguous the script stops and lists the options.
//   DROMOS_SCENE            <corridor>_<YYYYMMDD>, default nwp_20250820 (the CP1 story, CMEMS)
//   DROMOS_ROUTES_SOURCE    routes file token after the date (e.g. cmems, model); needed only if the scene has several
//   DROMOS_ICE_SOURCE       ice file token after the date (e.g. cmems_coarse, model); default: the grid whose token
//                           starts with the routes' `ice_source`
//   DROMOS_ICE_BACKGROUND   for a model grid: background token (e.g. osisaf), a .nc path, or "none";
//                           default: the scene's only non-model, non-synthetic grid
//   DROMOS_ROUTES / DROMOS_ICE   file paths, override the lookup
// `node scripts/prepare-data.mjs --list` prints the scenes found in the fixtures folder.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { feature } from "topojson-client";
import h5wasm from "h5wasm/node";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const dir = path.resolve(root, process.env.DROMOS_FIXTURES ?? "../data/fixtures");
const env = (k) => (process.env[k] ?? "").trim() || undefined;
const fail = (msg) => {
  console.error(`prepare-data: ${msg}`);
  process.exit(1);
};

// The default scene is pinned file by file, so new fixtures never change the default renders.
// Hero scene (decision log 2026-12-06): NWP 2024-08-25, PC7. Its files do not follow the routes_/ice_ naming:
// the dromos route and the conventional detour come from hero_nwp_20240825_PC7.geojson, the fresh (dromos) and
// week-old (conventional) ice grids from docs/hero/2024-08-25/fixtures/. Frame 04 shows both grids.
const DEFAULT_SCENE = "nwp_20240825";
const HERO_SCENE = "nwp_20240825";
const HERO_ICE_DIR = path.resolve(root, "../docs/hero/2024-08-25/fixtures");
const PINNED = { nwp_20250820: { routes: "cmems", ice: "cmems_coarse" } };

// --- index the fixtures folder: kind_corridor_date_token.ext
const index = readdirSync(dir)
  .map((f) => {
    const m = f.match(/^(routes|ice)_([a-z0-9]+)_(\d{8})_(.+)\.(geojson|nc)$/i);
    if (!m || (m[1] === "routes") !== (m[5] === "geojson")) return null;
    return { file: f, kind: m[1], scene: `${m[2]}_${m[3]}`, token: m[4] };
  })
  .filter(Boolean);
const listScenes = () => {
  const scenes = [...new Set(index.map((x) => x.scene))].sort();
  return scenes
    .map((s) => {
      const of = (kind) => index.filter((x) => x.scene === s && x.kind === kind).map((x) => x.token).join(", ") || "-";
      return `  ${s}${s === DEFAULT_SCENE ? " (default)" : ""}   routes: ${of("routes")}   ice: ${of("ice")}`;
    })
    .join("\n");
};
if (process.argv.includes("--list")) {
  console.log(`Scenes in ${dir}:\n${listScenes()}`);
  process.exit(0);
}

const routesOverrideScene = env("DROMOS_ROUTES") && path.basename(env("DROMOS_ROUTES")).match(/^routes_([^_]+_\d{8})_/)?.[1];
const SCENE = env("DROMOS_SCENE") ?? routesOverrideScene ?? DEFAULT_SCENE;
const pin = PINNED[SCENE] ?? {};
const HERO = SCENE === HERO_SCENE && !env("DROMOS_ROUTES");
const sceneFiles = (kind) => index.filter((x) => x.scene === SCENE && x.kind === kind);
const choices = (xs) => xs.map((x) => x.token).join(", ") || "none";

// --- routes
const loadRoutes = (p) => JSON.parse(readFileSync(p, "utf8"));
const isSynthetic = (fc) => Boolean(fc.properties?.synthetic) || fc.features.some((f) => f.properties?.synthetic !== false);
let ROUTES = env("DROMOS_ROUTES") ?? (HERO ? path.join(dir, "hero_nwp_20240825_PC7.geojson") : undefined);
if (!ROUTES) {
  const all = sceneFiles("routes");
  const want = env("DROMOS_ROUTES_SOURCE") ?? pin.routes;
  const hits = want ? all.filter((x) => x.token === want) : all;
  if (!all.length) fail(`no routes_${SCENE}_*.geojson in ${dir}. Scenes:\n${listScenes()}`);
  if (!hits.length) fail(`no routes_${SCENE}_${want}.geojson; route sources for ${SCENE}: ${choices(all)}`);
  if (hits.length > 1) fail(`scene ${SCENE} has several route sets (${choices(hits)}): set DROMOS_ROUTES_SOURCE`);
  ROUTES = path.join(dir, hits[0].file);
}
// Hero file: one dromos route + the conventional plan (detour via Panama) + a `saved` block.
const heroRaw = HERO ? loadRoutes(ROUTES) : null;
const heroPlan = (plan) => {
  const f = heroRaw?.features.find((x) => x.properties?.plan === plan);
  if (heroRaw && !f) fail(`${path.basename(ROUTES)} has no "${plan}" feature`);
  return f;
};
const routesFc = HERO
  ? {
      type: "FeatureCollection",
      properties: {},
      features: [heroPlan("dromos")].map((f) => ({
        type: "Feature",
        geometry: f.geometry,
        properties: {
          route_id: `nwp_20240825_PC7_ice_aware`,
          corridor: "nwp",
          date: heroRaw.properties.date,
          ship_class: heroRaw.properties.ship_class,
          variant: "ice_aware",
          ice_source: "cmems",
          distance_nm: f.properties.distance_nm,
          duration_h: f.properties.duration_h,
          fuel_t: f.properties.fuel_t,
          co2_t: f.properties.co2_t,
          min_rio: f.properties.min_rio,
          blocked: Boolean(f.properties.blocked),
          model_version: "",
          synthetic: false,
          kpi_basis: "polarroute_ice_resistance",
        },
      })),
    }
  : loadRoutes(ROUTES);
const routesToken = HERO ? "cmems" : path.basename(ROUTES).match(/^routes_[^_]+_\d{8}_(.+)\.geojson$/)?.[1];
const iceSources = [...new Set(routesFc.features.map((f) => f.properties?.ice_source).filter(Boolean))];
if (iceSources.length > 1) fail(`${path.basename(ROUTES)} mixes ice sources (${iceSources.join(", ")})`);
const routeIceSource = iceSources[0] ?? routesToken;

// --- ice grid(s)
const resolveIce = (token, what) => {
  const hit = sceneFiles("ice").find((x) => x.token === token);
  if (!hit) fail(`no ice_${SCENE}_${token}.nc for the ${what}; ice grids for ${SCENE}: ${choices(sceneFiles("ice"))}`);
  return path.join(dir, hit.file);
};
let ICE = env("DROMOS_ICE") ?? (HERO ? path.join(HERO_ICE_DIR, "ice_fresh_cmems_coarse.nc") : undefined);
if (!ICE) {
  // The pinned grid goes with the pinned route set only.
  const want = env("DROMOS_ICE_SOURCE") ?? (routesToken && routesToken === pin.routes ? pin.ice : undefined);
  if (want) ICE = resolveIce(want, "ice grid");
  else {
    const hits = sceneFiles("ice").filter((x) => x.token === routeIceSource || x.token.startsWith(`${routeIceSource}_`));
    if (!hits.length) fail(`no ice_${SCENE}_${routeIceSource}*.nc to match ${path.basename(ROUTES)} (ice_source ${routeIceSource}); ice grids: ${choices(sceneFiles("ice"))}`);
    if (hits.length > 1) fail(`several ice grids match ice_source ${routeIceSource} (${choices(hits)}): set DROMOS_ICE_SOURCE`);
    ICE = path.join(dir, hits[0].file);
  }
}

await h5wasm.ready;
/** Reads a shared-format ice grid (NetCDF4 = HDF5). Optional variables come back as null. */
const readGrid = (file) => {
  const nc = new h5wasm.File(file, "r");
  const keys = nc.keys();
  const arr = (k) => (keys.includes(k) ? Array.from(nc.get(k).value, Number) : null);
  const g = {
    file,
    attrs: Object.fromEntries(Object.entries(nc.attrs).map(([k, a]) => [k, String(a.value)])),
    lat: arr("lat"),
    lon: arr("long"),
    SIC: arr("SIC"), // time=1, lat, long; NaN on land
    SOD: arr("SOD"), // POLARIS ice-type index 0..11, -1 on land
    SIC_std: arr("SIC_std"),
    land: arr("land"),
    coverage: arr("coverage"), // WS A model grid: 1 = observed by the SAR scene, 0 = nearest-filled
  };
  nc.close();
  if (!g.lat || !g.lon || !g.SIC || !g.SOD) fail(`${path.basename(file)} lacks lat/long/SIC/SOD`);
  return g;
};
const step = (a) => (a[a.length - 1] - a[0]) / (a.length - 1);
const regular = (a) => a.every((v, i) => i === 0 || Math.abs(v - a[i - 1] - step(a)) < 1e-6 * Math.abs(step(a)) + 1e-9);

const primary = readGrid(ICE);
const isModel = primary.coverage !== null;
if (routeIceSource && primary.attrs.source && primary.attrs.source !== routeIceSource) {
  console.warn(`WARNING: routes say ice_source=${routeIceSource} but the ice grid is source=${primary.attrs.source}`);
}

let background = null;
if (isModel) {
  const want = env("DROMOS_ICE_BACKGROUND");
  let file = null;
  if (want && want !== "none") file = want.endsWith(".nc") ? want : resolveIce(want, "background grid");
  else if (!want) {
    const own = path.basename(ICE);
    const cands = sceneFiles("ice").filter((x) => x.file !== own && !/^(model|synthetic)(_|$)/.test(x.token));
    if (cands.length > 1) fail(`several background grids for the model grid (${choices(cands)}): set DROMOS_ICE_BACKGROUND (or "none")`);
    if (cands.length === 1) file = path.join(dir, cands[0].file);
  }
  if (file) background = readGrid(file);
  else console.warn("WARNING: model grid without background: only the SAR footprint (coverage = 1) is drawn");
}

// --- fuse, mirroring routing/dromos_routing/ice_model.fuse_arrays: the model replaces the background where
// its coverage is 1 and the background cell is sea; everywhere else (and on all land) the background stays.
const base = background ?? primary;
const { lat, lon } = base;
if (!regular(lat) || !regular(lon)) fail(`${path.basename(base.file)} is not a regular lat/long grid`);
const n = lat.length * lon.length;
const land = base.land ?? null;
const nearest = (axis, v) => {
  const i = Math.round((v - axis[0]) / step(axis));
  return i >= 0 && i < axis.length ? i : -1;
};
let sic = base.SIC.slice(0, n);
let sod = base.SOD.slice(0, n);
let std = base.SIC_std ? base.SIC_std.slice(0, n) : null;
let coverage = null; // 1 = cell value from the AI model grid
if (background) {
  const m = primary;
  if (!m.SIC_std) fail(`${path.basename(m.file)}: model grid lacks SIC_std`);
  // Same preconditions as ice_model.fuse: a land mask on the background, regular axes, same date.
  if (!land) fail(`${path.basename(background.file)}: background grid lacks a land mask (needed for fusion)`);
  if (!regular(m.lat) || !regular(m.lon)) fail(`${path.basename(m.file)} is not a regular lat/long grid`);
  const ymd = (f) => path.basename(f).match(/_(\d{8})_/)?.[1];
  if (ymd(m.file) && ymd(background.file) && ymd(m.file) !== ymd(background.file)) {
    fail(`date mismatch: model ${ymd(m.file)} vs background ${ymd(background.file)}`);
  }
  std ??= new Array(n).fill(NaN);
  coverage = new Array(n).fill(0);
  const mi = lat.map((v) => nearest(m.lat, v));
  const mj = lon.map((v) => nearest(m.lon, v));
  for (let i = 0; i < lat.length; i++) {
    if (mi[i] < 0) continue;
    for (let j = 0; j < lon.length; j++) {
      if (mj[j] < 0) continue;
      const k = i * lon.length + j;
      const mk = mi[i] * m.lon.length + mj[j];
      if (!(m.coverage[mk] > 0) || (land && land[k])) continue;
      coverage[k] = 1;
      sic[k] = m.SIC[mk];
      sod[k] = m.SOD[mk];
      std[k] = m.SIC_std[mk];
    }
  }
} else if (isModel) {
  // Model grid alone: nearest-filled cells (coverage 0) are "no model data", not ice.
  coverage = primary.coverage.slice(0, n).map((c) => (c > 0 ? 1 : 0));
  sic = sic.map((s, k) => (coverage[k] ? s : NaN));
}
const isSea = (k) => Number.isFinite(sic[k]) && !(land && land[k]);

// --- POLARIS risk per cell. Same model as routing/dromos_routing/polaris.py (WS B):
// RIO = c * RIV(type) + (10 - c) * RIV(ice free), c = concentration in tenths; MSC.1/Circ.1519 Table 1.3 (standard ice).
const RIV = {
  PC3: [3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 0, -1],
  PC7: [3, 2, 2, 2, 1, 1, 0, -1, -2, -3, -3, -3],
  none: [3, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -8],
};
// 0 = normal, 1 = elevated risk (-10 <= RIO < 0, polar classes), 2 = blocked
// (PC: RIO < -10; non-ice-class: RIO < 0), -1 = land / no data.
const riskOf = (cls, s, d, sea) => {
  if (!sea || !(d >= 0)) return -1;
  const c = Math.min(10, Math.max(0, Math.round(s / 10)));
  const rio = c * RIV[cls][d] + (10 - c) * RIV[cls][0];
  if (cls === "none") return rio < 0 ? 2 : 0;
  return rio < -10 ? 2 : rio < 0 ? 1 : 0;
};
const idx = Array.from({ length: n }, (_, k) => k);
const riskCode = (cls, k) => riskOf(cls, sic[k], sod[k], isSea(k));
const risk = Object.fromEntries(Object.keys(RIV).map((cls) => [cls, idx.map((k) => riskCode(cls, k))]));

// --- hero: the week-old, coarse chart the conventional plan used (same grid, real CMEMS 2024-08-18, 25 km block-max)
let old = null;
if (HERO && !background) {
  const o = readGrid(path.join(HERO_ICE_DIR, "ice_conventional_coarse.nc"));
  if (o.lat.length !== lat.length || o.lon.length !== lon.length || Math.abs(o.lat[0] - lat[0]) > 1e-6 || Math.abs(o.lon[0] - lon[0]) > 1e-6) {
    fail("hero: the week-old grid is not on the fresh grid");
  }
  const oland = o.land ?? land;
  const oSea = (k) => Number.isFinite(o.SIC[k]) && !(oland && oland[k]);
  old = {
    date: o.attrs.baseline_info_date ?? "",
    note: o.attrs.model_version ?? "",
    sic: idx.map((k) => (oSea(k) ? Math.round(o.SIC[k]) : -1)),
    risk: Object.fromEntries(Object.keys(RIV).map((cls) => [cls, idx.map((k) => riskOf(cls, o.SIC[k], o.SOD[k], oSea(k)))])),
  };
}
const conv = HERO ? heroPlan("conventional") : null;
const hero = HERO
  ? {
      date: heroRaw.properties.date,
      ship_class: heroRaw.properties.ship_class,
      saved: heroRaw.properties.saved,
      conventional_status: heroRaw.properties.conventional_status,
      old_chart: old ? { date: old.date, note: old.note } : null,
      detour: {
        coords: conv.geometry.coordinates,
        distance_nm: conv.properties.distance_nm,
        duration_h: conv.properties.duration_h,
        fuel_t: conv.properties.fuel_t,
        co2_t: conv.properties.co2_t,
        basis: conv.properties.basis,
      },
    }
  : null;

const grid = {
  lat0: lat[0], lon0: lon[0], dlat: step(lat), dlon: step(lon), nlat: lat.length, nlon: lon.length,
  sic: idx.map((k) => (isSea(k) ? Math.round(sic[k]) : -1)),
  risk,
  coverage,
  old: old ? { sic: old.sic, risk: old.risk } : null,
  sic_std: std && std.some(Number.isFinite) ? idx.map((k) => (isSea(k) && Number.isFinite(std[k]) ? Math.round(std[k]) : -1)) : null,
};

// --- credits: the file's own `credit` attribute wins; these cover grids that carry none.
const CREDIT = {
  cmems: "E.U. Copernicus Marine Service Information",
  osisaf: "Copyright EUMETSAT (OSI SAF sea-ice concentration)",
  model: "AI ice model (dromos U-Net) on AI4Arctic data: ESA Sentinel-1 SAR + AMSR2",
};
const creditOf = (g) => g.attrs.credit || CREDIT[g.attrs.source] || g.attrs.source || path.basename(g.file);
const credits = [primary, background].filter(Boolean).map(creditOf);

// --- routes
// kpi_basis (data/fixtures/README.md contract): polarroute_ice_resistance | ice_free_estimate | null (blocked).
// Files without the property fall back to the old rule: naive routes from the real pipelines are planned ice-free.
const NAIVE_ICE_FREE_SOURCES = new Set(["cmems", "bremen", "osisaf", "model"]);
const KPI_BASIS = { polarroute_ice_resistance: "ice", ice: "ice", ice_free_estimate: "ice_free", ice_free: "ice_free" };
const kpiBasis = (p) => {
  if (!("kpi_basis" in p)) return p.variant === "naive" && NAIVE_ICE_FREE_SOURCES.has(p.ice_source) ? "ice_free" : "ice";
  if (p.kpi_basis === null) return null;
  const v = KPI_BASIS[p.kpi_basis];
  if (!v) fail(`${p.route_id}: unknown kpi_basis "${p.kpi_basis}"`);
  return v;
};
const routes = routesFc.features.map((f) => ({ ...f.properties, kpi_basis: kpiBasis(f.properties), coords: f.geometry.coordinates }));

// --- land outline (Natural Earth 1:50m via world-atlas, public domain), clipped to a box around the corridor
const topo = JSON.parse(readFileSync(path.join(root, "node_modules/world-atlas/land-50m.json"), "utf8"));
const inBox = ([x, y]) => y >= 55 && x >= -170 && x <= -20;
const landRings = [];
for (const f of feature(topo, topo.objects.land).features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) if (poly[0].some(inBox)) landRings.push(poly[0].map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]));
}

// --- Arctic land for the orbital view (frame 02): Natural Earth 1:110m, north of 30°N
const topo110 = JSON.parse(readFileSync(path.join(root, "node_modules/world-atlas/land-110m.json"), "utf8"));
const globe = [];
for (const f of feature(topo110, topo110.objects.land).features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) if (poly[0].some(([, y]) => y >= 30)) globe.push(poly[0].map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]));
}

const synthetic = isSynthetic(routesFc) || primary.attrs.synthetic === "true" || background?.attrs.synthetic === "true";
const modelCells = coverage ? coverage.filter((c, k) => c && isSea(k)).length : 0;
const seaCells = idx.filter(isSea).length;
const scene = {
  scene: SCENE,
  source: { routes: path.basename(ROUTES), ice: path.basename(ICE), background: background ? path.basename(background.file) : null },
  synthetic,
  ice: {
    source: primary.attrs.source ?? "",
    model_version: background ? `${primary.attrs.model_version ?? ""}+${background.attrs.source ?? "bg"}` : (primary.attrs.model_version ?? ""),
    credit: credits.join(" · "),
    credits,
    note: primary.attrs.note ?? "",
    background: background ? { source: background.attrs.source ?? "", model_version: background.attrs.model_version ?? "" } : null,
    // Share of SEA cells from the AI model grid (null without one). routing's ice_model.fuse attribute of the
    // same name is a share of ALL cells (land included), e.g. 3.4 % vs 6.2 % here for nwp_20180917.
    model_cell_fraction: coverage ? modelCells / Math.max(1, seaCells) : null,
  },
  grid,
  routes,
  hero,
  land: landRings,
  globe,
};
mkdirSync(path.join(root, "src/data"), { recursive: true });
const json = JSON.stringify(scene);
writeFileSync(path.join(root, "src/data/scene.json"), json);
const count = (cls, code) => risk[cls].filter((v) => v === code).length;
const kpi = (r) => (r.blocked ? "blocked" : `${r.duration_h ?? "-"} h, ${r.fuel_t ?? "-"} t`);
const missing = ["PC7", "none"].flatMap((c) => ["ice_aware", "naive"].filter((v) => !routes.some((r) => r.ship_class === c && r.variant === v)).map((v) => `${c} ${v}`));
console.log(
  [
    `scene.json (${(json.length / 1e6).toFixed(1)} MB): scene ${SCENE}${synthetic ? " [SYNTHETIC]" : ""}`,
    `  routes:     ${path.basename(ROUTES)}`,
    `  ice:        ${path.basename(ICE)} (source ${primary.attrs.source ?? "?"}${isModel ? ", AI model grid" : ""})`,
    `  background: ${background ? `${path.basename(background.file)} (source ${background.attrs.source ?? "?"})` : "none"}`,
    `  grid ${grid.nlat}x${grid.nlon}, ${seaCells} sea cells${coverage ? `, ${modelCells} from the model (${((100 * modelCells) / Math.max(1, seaCells)).toFixed(1)} %)` : ""}, SIC_std ${grid.sic_std ? "yes" : "no"}`,
    `  credits:    ${credits.join(" | ")}`,
    `  blocked cells: PC3 ${count("PC3", 2)}, PC7 ${count("PC7", 2)}, none ${count("none", 2)} | elevated PC7 ${count("PC7", 1)}`,
    ...routes.map((r) => `  route ${r.ship_class} ${r.variant}: ${r.distance_nm ?? "-"} nm, ${kpi(r)}, min RIO ${r.min_rio ?? "-"}, kpi_basis ${r.kpi_basis}`),
    ...(missing.length && !HERO ? [`  no route (absent): ${missing.join(", ")}`] : []),
    ...(hero
      ? [
          `  hero: conventional ${hero.detour.distance_nm} nm (detour via Panama); saved ${hero.saved.distance_nm} nm (${hero.saved.distance_pct} %), USD ${hero.saved.fuel_cost_usd + hero.saved.charter_cost_usd}`,
          `  week-old chart: ${old ? `${old.date} (${old.note}); blocked PC7 cells ${old.risk.PC7.filter((v) => v === 2).length}` : "none"}`,
        ]
      : []),
  ].join("\n"),
);
