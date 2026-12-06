import type React from "react";
// Draws the static map layers once per browser tab and caches them as blob: URLs, so frames and tiles reuse
// one bitmap instead of redrawing 13k ice cells every frame. Blob URLs, not data URLs: a 3840×2160 PNG is a
// ~2 MB data-URL string, and the browser re-parses it for every element that uses it (24 map tiles = ~48 MB
// of CSS on one frame in the live deck).
import { project } from "./projection";
import { chartData, scene, sicAt, type Chart, type ShipClass } from "./scene";
import { color, W, H } from "./theme";

// Flat-vector look: concentration in posterized bands, not a smooth ramp.
export const ICE_BANDS: { min: number; label: string; fill: string }[] = [
  { min: 15, label: "15–40 %", fill: "#3A627F" },
  { min: 40, label: "40–70 %", fill: "#7E9FB4" },
  { min: 70, label: "70–90 %", fill: color.ice300 },
  { min: 90, label: "90–100 %", fill: color.ice100 },
];
export const LAND_FILL = "#1E2C37";

const cache = new Map<string, string>();

const eachCell = (fn: (quad: [number, number][], sic: number, edge: number, k: number) => void, chart: Chart = "fresh") => {
  const g = scene.grid;
  const sics = chartData(chart).sic;
  for (let i = 0; i < g.nlat; i++) {
    for (let j = 0; j < g.nlon; j++) {
      const sic = sics[i * g.nlon + j] ?? -1;
      if (sic < 0) continue;
      const lat = g.lat0 + i * g.dlat;
      const lon = g.lon0 + j * g.dlon;
      const h = g.dlat / 2;
      const w = g.dlon / 2;
      // 0 at the grid border, 1 inside: feathers the edge of the data box.
      const edge = Math.min(1, Math.min(i, g.nlat - 1 - i) / 6, Math.min(j, g.nlon - 1 - j) / 16);
      fn(
        [project([lon - w, lat - h]), project([lon + w, lat - h]), project([lon + w, lat + h]), project([lon - w, lat + h])],
        sic,
        edge,
        i * g.nlon + j,
      );
    }
  }
};

const quadPath = (ctx: CanvasRenderingContext2D, q: [number, number][]) => {
  ctx.beginPath();
  q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

/** Bitmaps are drawn at 2× so the zoomed map frames (04b–05b, up to 1.9×) stay sharp. Show them at W×H. */
export const MAP_RES = 2;
/** Style for a full-frame map bitmap. */
export const MAP_IMG: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: H };

const draw = (key: string, paint: (ctx: CanvasRenderingContext2D) => void): string => {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = W * MAP_RES;
  canvas.height = H * MAP_RES;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(MAP_RES, MAP_RES);
  paint(ctx);
  const data = atob(canvas.toDataURL("image/png").split(",")[1]!);
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
  cache.set(key, url);
  return url;
};

/** Ocean + ice bands + land, full frame. `chart` "stale" = the conventional ship's week-old chart (hero scenes). */
export const baseMap = (chart: Chart = "fresh"): string =>
  draw(chart === "stale" && scene.stale ? "base-stale" : "base", (ctx) => {
    // The analysis area (the grid's sea cells) is lit ocean; outside it the sea stays dark, so the ice does not
    // seem to stop at the straight edge of the data box.
    ctx.fillStyle = color.ocean900;
    ctx.fillRect(0, 0, W, H);
    eachCell((q, _sic, edge) => {
      ctx.fillStyle = color.ocean700;
      ctx.strokeStyle = color.ocean700;
      ctx.lineWidth = 0.8;
      ctx.globalAlpha = edge;
      quadPath(ctx, q);
      ctx.fill();
      ctx.stroke();
    }, chart);
    eachCell((q, sic, edge) => {
      const band = [...ICE_BANDS].reverse().find((b) => sic >= b.min);
      if (!band) return;
      ctx.fillStyle = band.fill;
      ctx.strokeStyle = band.fill;
      ctx.lineWidth = 0.8; // hides hairline seams between cells
      ctx.globalAlpha = edge;
      quadPath(ctx, q);
      ctx.fill();
      ctx.stroke();
    }, chart);
    ctx.globalAlpha = 1;
    ctx.fillStyle = LAND_FILL;
    ctx.strokeStyle = color.ice500;
    ctx.lineWidth = 1;
    for (const ring of scene.land) {
      ctx.beginPath();
      ring.map(project).forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });

/**
 * Diagonal hatch over POLARIS cells for one ship class (from the chart's risk, computed in prepare-data):
 * level 2 = blocked (dense red), level 1 = elevated risk (sparse red).
 */
export const riskHatch = (shipClass: ShipClass, level: 1 | 2, chart: Chart = "fresh"): string =>
  draw(`hatch-${shipClass}-${level}${chart === "stale" && scene.stale ? "-stale" : ""}`, (ctx) => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = level === 2 ? 12 : 18;
    const t = tile.getContext("2d")!;
    t.strokeStyle = color.danger;
    t.lineWidth = level === 2 ? 2.2 : 1.4;
    const n = tile.width;
    t.beginPath();
    t.moveTo(-3, n + 3);
    t.lineTo(n + 3, -3);
    t.moveTo(-3, 3);
    t.lineTo(3, -3);
    t.moveTo(n - 3, n + 3);
    t.lineTo(n + 3, n - 3);
    t.stroke();
    const pattern = ctx.createPattern(tile, "repeat")!;
    ctx.fillStyle = pattern;
    ctx.strokeStyle = pattern;
    ctx.lineWidth = 0.8;
    const risk = chartData(chart).risk[shipClass];
    eachCell((q, _sic, _edge, k) => {
      if (risk[k] !== level) return;
      quadPath(ctx, q);
      ctx.fill();
      ctx.stroke();
    }, chart);
  });

/**
 * Footprint of the AI model grid (scene.grid.coverage = 1): faint fill plus an outline along the
 * cell edges that border background sea or the grid edge. Edges against land are left out, so the
 * outline doesn't retrace the coast. Empty image when the scene has no model grid.
 */
export const modelOutline = (): string =>
  draw("model-outline", (ctx) => {
    const g = scene.grid;
    const cov = g.coverage;
    if (!cov) return;
    const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < g.nlat && j < g.nlon && cov[i * g.nlon + j] === 1;
    const sea = (i: number, j: number) => i < 0 || j < 0 || i >= g.nlat || j >= g.nlon || sicAt(g, i, j) >= 0;
    ctx.fillStyle = color.ice100;
    ctx.globalAlpha = 0.1;
    eachCell((q, _sic, _edge, k) => {
      if (cov[k] !== 1) return;
      quadPath(ctx, q);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color.ice100;
    ctx.lineWidth = 2; // solid: the cell edges are a few px long, too short for a dash pattern
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < g.nlat; i++) {
      for (let j = 0; j < g.nlon; j++) {
        if (!inside(i, j)) continue;
        const lat = g.lat0 + i * g.dlat;
        const lon = g.lon0 + j * g.dlon;
        const h = g.dlat / 2;
        const w = g.dlon / 2;
        const edges: [number, number, [number, number], [number, number]][] = [
          [i - 1, j, [lon - w, lat - h], [lon + w, lat - h]],
          [i + 1, j, [lon - w, lat + h], [lon + w, lat + h]],
          [i, j - 1, [lon - w, lat - h], [lon - w, lat + h]],
          [i, j + 1, [lon + w, lat - h], [lon + w, lat + h]],
        ];
        for (const [ni, nj, a, b] of edges) {
          if (inside(ni, nj) || !sea(ni, nj)) continue;
          const [ax, ay] = project(a);
          const [bx, by] = project(b);
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
        }
      }
    }
    ctx.stroke();
  });

/** First point where a route enters a cell that is POLARIS-blocked for this ship class, or undefined. */
export const firstBlockedPoint = (coords: [number, number][], shipClass: ShipClass): [number, number] | undefined => {
  const risk = scene.grid.risk[shipClass];
  const g = scene.grid;
  for (let k = 0; k < coords.length - 1; k++) {
    const a = coords[k]!;
    const b = coords[k + 1]!;
    for (let s = 0; s < 40; s++) {
      const lon = a[0] + ((b[0] - a[0]) * s) / 40;
      const lat = a[1] + ((b[1] - a[1]) * s) / 40;
      const i = Math.round((lat - g.lat0) / g.dlat);
      const j = Math.round((lon - g.lon0) / g.dlon);
      if (i >= 0 && j >= 0 && i < g.nlat && j < g.nlon && risk[i * g.nlon + j] === 2) return [lon, lat];
    }
  }
  return undefined;
};
