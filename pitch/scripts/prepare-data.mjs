// Builds src/data/scene.json (git-ignored) from the shared fixtures for the Remotion frames.
//
// Inputs (docs/hackathon/PLAN.md §3 formats), looked up in DROMOS_FIXTURES (default ../data/fixtures):
//   routes_<corridor>_<YYYYMMDD>_<source>.geojson   route FeatureCollection
//   ice_<corridor>_<YYYYMMDD>_<source>[_*].nc       ice grid (NetCDF4: SIC %, SOD POLARIS index, optional land,
//                                                   SIC_std, and `coverage` on a WS A model grid)
//   hero_<corridor>_<YYYYMMDD>_<class>.geojson      hero comparison (docs/hero/<date>/hero.geojson): features with
//                                                   properties.plan = "dromos" | "conventional"
//
// Scene selection is explicit. Nothing is guessed: if a choice is ambiguous the script stops and lists the options.
//   DROMOS_SCENE            <corridor>_<YYYYMMDD>, default nwp_20240825 (the hero, decision log 2026-12-06)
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
// Hero scenes (decision log in docs/hackathon/PROJECT.md) pin their files by path, relative to the repo root: the dromos route
// and the conventional detour (hero GeoJSON), the fresh ice grid dromos planned on, the week-old coarse grid the
// conventional ship planned on, and compare.json for the scenario assumptions (fuel price, day rate).
const DEFAULT_SCENE = "nwp_20240825";
const PINNED = {
  nwp_20250820: { routes: "cmems", ice: "cmems_coarse" },
  nwp_20240825: {
    hero: "data/fixtures/hero_nwp_20240825_PC7.geojson",
    ice: "docs/hero/2024-08-25/fixtures/ice_fresh_cmems_coarse.nc",
    stale: "docs/hero/2024-08-25/fixtures/ice_conventional_coarse.nc",
    compare: "docs/hero/2024-08-25/compare.json",
  },
};
const repo = path.resolve(root, "..");

// --- index the fixtures folder: kind_corridor_date_token.ext
const index = readdirSync(dir)
  .map((f) => {
    const m = f.match(/^(routes|ice|hero)_([a-z0-9]+)_(\d{8})_(.+)\.(geojson|nc)$/i);
    if (!m || (m[1] !== "ice") !== (m[5] === "geojson")) return null;
    return { file: f, kind: m[1], scene: `${m[2]}_${m[3]}`, token: m[4] };
  })
  .filter(Boolean);
const listScenes = () => {
  const scenes = [...new Set([...index.map((x) => x.scene), ...Object.keys(PINNED)])].sort();
  return scenes
    .map((s) => {
      const of = (kind) => index.filter((x) => x.scene === s && x.kind === kind).map((x) => x.token).join(", ") || "-";
      const hero = PINNED[s]?.hero ? `   hero: ${path.basename(PINNED[s].hero)} (+ pinned ice grids)` : "";
      return `  ${s}${s === DEFAULT_SCENE ? " (default)" : ""}   routes: ${of("routes")}   ice: ${of("ice")}${hero}`;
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
const sceneFiles = (kind) => index.filter((x) => x.scene === SCENE && x.kind === kind);
const choices = (xs) => xs.map((x) => x.token).join(", ") || "none";

// --- routes
const loadRoutes = (p) => JSON.parse(readFileSync(p, "utf8"));
const isSynthetic = (fc) => Boolean(fc.properties?.synthetic) || fc.features.some((f) => f.properties?.synthetic !== false);
// Hero scene: routes come from the hero GeoJSON unless DROMOS_ROUTES overrides them.
const HERO = !env("DROMOS_ROUTES") && pin.hero ? path.resolve(repo, pin.hero) : null;
let ROUTES = env("DROMOS_ROUTES") ?? HERO;
if (!ROUTES) {
  const all = sceneFiles("routes");
  const want = env("DROMOS_ROUTES_SOURCE") ?? pin.routes;
  const hits = want ? all.filter((x) => x.token === want) : all;
  if (!all.length) fail(`no routes_${SCENE}_*.geojson in ${dir}. Scenes:\n${listScenes()}`);
  if (!hits.length) fail(`no routes_${SCENE}_${want}.geojson; route sources for ${SCENE}: ${choices(all)}`);
  if (hits.length > 1) fail(`scene ${SCENE} has several route sets (${choices(hits)}): set DROMOS_ROUTES_SOURCE`);
  ROUTES = path.join(dir, hits[0].file);
}
let routesFc = loadRoutes(ROUTES);
let heroConv = null;
if (HERO) {
  // properties.plan = "dromos" (PolarRoute on the fresh grid) | "conventional" (Panama detour, a scenario)
  const byPlan = (p) => {
    const fs = routesFc.features.filter((f) => f.properties?.plan === p);
    if (fs.length !== 1) fail(`${path.basename(HERO)}: expected one feature with plan "${p}", found ${fs.length}`);
    return fs[0];
  };
  const dromos = byPlan("dromos");
  heroConv = byPlan("conventional");
  const hp = routesFc.properties ?? {};
  const [corridor, ymd] = SCENE.split("_");
  if (hp.date !== `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6)}`) fail(`${path.basename(HERO)}: date ${hp.date} does not match scene ${SCENE}`);
  // Same route shape as a routes_*.geojson feature, so the frames read it like any WS B route.
  routesFc = {
    type: "FeatureCollection",
    properties: { synthetic: false },
    features: [
      {
        type: "Feature",
        geometry: dromos.geometry,
        properties: {
          ...dromos.properties,
          route_id: `${corridor}-${hp.ship_class}-ice_aware-${hp.date}`,
          corridor,
          date: hp.date,
          ship_class: hp.ship_class,
          variant: "ice_aware",
          ice_source: "cmems",
          synthetic: false,
          kpi_basis: "polarroute_ice_resistance",
        },
      },
    ],
  };
}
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
let ICE = env("DROMOS_ICE") ?? (HERO ? path.resolve(repo, pin.ice) : undefined);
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
const riskCode = (cls, k, sicA = sic, sodA = sod) => {
  if (!(Number.isFinite(sicA[k]) && !(land && land[k])) || !(sodA[k] >= 0)) return -1;
  const c = Math.min(10, Math.max(0, Math.round(sicA[k] / 10)));
  const rio = c * RIV[cls][sodA[k]] + (10 - c) * RIV[cls][0];
  if (cls === "none") return rio < 0 ? 2 : 0;
  return rio < -10 ? 2 : rio < 0 ? 1 : 0;
};
const idx = Array.from({ length: n }, (_, k) => k);
const risk = Object.fromEntries(Object.keys(RIV).map((cls) => [cls, idx.map((k) => riskCode(cls, k))]));

const grid = {
  lat0: lat[0], lon0: lon[0], dlat: step(lat), dlon: step(lon), nlat: lat.length, nlon: lon.length,
  sic: idx.map((k) => (isSea(k) ? Math.round(sic[k]) : -1)),
  risk,
  coverage,
  sic_std: std && std.some(Number.isFinite) ? idx.map((k) => (isSea(k) && Number.isFinite(std[k]) ? Math.round(std[k]) : -1)) : null,
};

// --- hero: the week-old coarse grid the conventional ship planned on, and the comparison numbers
let hero = null;
let stale = null;
if (HERO) {
  const sg = readGrid(path.resolve(repo, pin.stale));
  if (sg.lat.length !== lat.length || sg.lon.length !== lon.length || sg.lat.some((v, i) => Math.abs(v - lat[i]) > 1e-6) || sg.lon.some((v, i) => Math.abs(v - lon[i]) > 1e-6)) {
    fail(`${path.basename(sg.file)} is not on the same lat/long grid as ${path.basename(ICE)}`);
  }
  const ssic = sg.SIC.slice(0, n);
  const ssod = sg.SOD.slice(0, n);
  const sSea = (k) => Number.isFinite(ssic[k]) && !(land && land[k]);
  stale = {
    date: sg.attrs.baseline_info_date ?? "",
    lag_days: Number(sg.attrs.baseline_lag_days ?? NaN),
    coarse_km: Number(sg.attrs.coarse_km ?? NaN),
    model_version: sg.attrs.model_version ?? "",
    credit: sg.attrs.credit ?? "",
    file: path.relative(repo, sg.file).replaceAll("\\", "/"),
    sic: idx.map((k) => (sSea(k) ? Math.round(ssic[k]) : -1)),
    risk: Object.fromEntries(Object.keys(RIV).map((cls) => [cls, idx.map((k) => riskCode(cls, k, ssic, ssod))])),
  };
  if (!stale.date || !Number.isFinite(stale.lag_days)) fail(`${path.basename(sg.file)} lacks baseline_info_date / baseline_lag_days`);
  const hp = JSON.parse(readFileSync(HERO, "utf8")).properties ?? {};
  const cmp = JSON.parse(readFileSync(path.resolve(repo, pin.compare), "utf8"));
  const row = cmp.rows.find((r) => r.date === hp.date && r.ship_class === hp.ship_class);
  if (!row) fail(`${pin.compare}: no row for ${hp.date} ${hp.ship_class}`);
  // The hero GeoJSON and compare.json come from the same run: their numbers must agree.
  const cp = heroConv.properties;
  const same = (a, b) => a === b || (a == null && b == null) || Math.abs(a - b) < 1e-6;
  for (const k of ["distance_nm", "duration_h", "fuel_t", "co2_t"]) {
    if (!same(cp[k], row.conventional[k])) fail(`conventional ${k}: hero ${cp[k]} vs compare.json ${row.conventional[k]}`);
    if (!same(routesFc.features[0].properties[k], row.dromos[k])) fail(`dromos ${k}: hero vs compare.json differ`);
  }
  for (const k of Object.keys(row.saved)) if (!same(hp.saved?.[k], row.saved[k])) fail(`saved.${k}: hero ${hp.saved?.[k]} vs compare.json ${row.saved[k]}`);
  hero = {
    date: hp.date,
    ship_class: hp.ship_class,
    run: cmp.run,
    status: hp.conventional_status ?? row.conventional_status,
    conventional: {
      distance_nm: cp.distance_nm,
      duration_h: cp.duration_h,
      fuel_t: cp.fuel_t,
      co2_t: cp.co2_t,
      basis: cp.basis,
      coords: heroConv.geometry.coordinates,
    },
    saved: hp.saved,
    assumptions: cmp.assumptions,
    source: { hero: path.relative(repo, HERO).replaceAll("\\", "/"), compare: pin.compare },
  };
}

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
  stale,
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
    ...(hero
      ? [
          `  hero:       ${hero.source.hero} + ${hero.source.compare} (run ${hero.run})`,
          `  stale grid: ${stale.file} (${stale.model_version}), blocked PC7 ${stale.risk.PC7.filter((v) => v === 2).length}, elevated PC7 ${stale.risk.PC7.filter((v) => v === 1).length}`,
          `  conventional: ${hero.conventional.distance_nm} nm, ${hero.conventional.duration_h} h, ${hero.conventional.fuel_t} t (${hero.status})`,
          `  saved:      ${hero.saved.distance_nm} nm (${hero.saved.distance_pct} %), ${hero.saved.time_h} h, ${hero.saved.fuel_t} t fuel`,
        ]
      : []),
    `  background: ${background ? `${path.basename(background.file)} (source ${background.attrs.source ?? "?"})` : "none"}`,
    `  grid ${grid.nlat}x${grid.nlon}, ${seaCells} sea cells${coverage ? `, ${modelCells} from the model (${((100 * modelCells) / Math.max(1, seaCells)).toFixed(1)} %)` : ""}, SIC_std ${grid.sic_std ? "yes" : "no"}`,
    `  credits:    ${credits.join(" | ")}`,
    `  blocked cells: PC3 ${count("PC3", 2)}, PC7 ${count("PC7", 2)}, none ${count("none", 2)} | elevated PC7 ${count("PC7", 1)}`,
    ...routes.map((r) => `  route ${r.ship_class} ${r.variant}: ${r.distance_nm ?? "-"} nm, ${kpi(r)}, min RIO ${r.min_rio ?? "-"}, kpi_basis ${r.kpi_basis}`),
    ...(missing.length && !hero ? [`  no route (absent): ${missing.join(", ")}`] : []),
  ].join("\n"),
);
