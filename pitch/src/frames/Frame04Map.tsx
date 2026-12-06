import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { ICE_BANDS, MAP_IMG, baseMap, modelOutline, riskHatch } from "../lib/mapImage";
import { project } from "../lib/projection";
import { polyline, RouteMap, Ship } from "../lib/RouteMap";
import { chartData, findRoute, hasModel, scene, startPoint, type Chart, type LonLat, type ShipClass } from "../lib/scene";
import { DETOUR_LABEL } from "../lib/detour";
import { color, font, LOOP, num } from "../lib/theme";
import { DataTag, Grain, Vignette, Wordmark, wave } from "../lib/ui";

// Frame 04 (storyboard 2026-12-06): the hero day, 2024-08-25, for a PC7 ship.
//   04  = the week-old, coarse chart (scene.stale) the conventional plan uses: POLARIS closes the passage.
//   04o = click: today's fresh chart replaces it, the passage opens and the dromos route draws through it.
// No headline: the presenter says it. On screen: legend, chart tag and credits only.

export const HERO_CLASS: ShipClass = (scene.hero?.ship_class as ShipClass | undefined) ?? "PC7";

export const dateLabel = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";

const RISK_LABEL: Record<ShipClass, { blocked: string; elevated?: string }> = {
  PC3: { blocked: "blocked for PC3", elevated: "elevated risk" },
  PC7: { blocked: "blocked for PC7", elevated: "elevated risk" },
  none: { blocked: "blocked for non-ice-class" },
};

const BG_LABEL: Record<string, string> = { osisaf: "OSI SAF", cmems: "Copernicus Marine" };
const bgLabel = (source?: string) => (source ? (BG_LABEL[source] ?? source) : "no data");

/** Chart tag in the legend: which ice picture the map shows. */
export const chartTag = (chart: Chart): string => {
  const today = scene.hero?.date ?? scene.routes[0]?.date ?? "";
  if (chart === "stale" && scene.stale) return `ice chart ${dateLabel(scene.stale.date)} · ${scene.stale.lag_days} days old · ${scene.stale.coarse_km} km`;
  return `ice chart ${dateLabel(today)} · today · 6 km`;
};

/** Map legend. `risk` adds the POLARIS hatch keys; `routes` the route keys; `chart` the chart tag. */
export const Legend: React.FC<{ opacity?: number; risk?: ShipClass; routes?: boolean | "dromos"; model?: boolean; chart?: Chart }> = ({ opacity = 1, risk, routes, model, chart }) => (
  <div
    style={{
      position: "absolute",
      right: 50,
      bottom: 30,
      padding: "14px 20px",
      borderRadius: 8,
      background: "rgba(11,29,46,0.82)",
      opacity,
      fontFamily: font.sans,
      color: color.ice300,
      fontSize: 17,
    }}
  >
    {chart && <div style={{ ...num, fontSize: 18, letterSpacing: 1, color: chart === "stale" ? color.ice500 : color.accent, marginBottom: 12 }}>{chartTag(chart)}</div>}
    <div style={{ ...num, fontSize: 14, letterSpacing: 1.5, color: color.ice500, marginBottom: 8 }}>ICE CONCENTRATION</div>
    <div style={{ display: "flex", gap: 14 }}>
      {ICE_BANDS.map((b) => (
        <div key={b.min} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 18, height: 12, background: b.fill, borderRadius: 2, display: "inline-block" }} />
          <span style={num}>{b.label}</span>
        </div>
      ))}
    </div>
    {model && hasModel() && (
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
        <span style={{ width: 18, height: 12, border: `2px solid ${color.ice100}`, background: "rgba(242,247,250,0.1)", borderRadius: 2, display: "inline-block", boxSizing: "border-box" }} />
        <span>AI model area (SAR scene) · elsewhere {bgLabel(scene.ice.background?.source)}</span>
      </div>
    )}
    {(risk || routes) && (
      <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
        {routes && <span><span style={{ color: color.accent }}>━━</span> dromos</span>}
        {routes === true && <span><span style={{ color: color.neutral400 }}>╍╍</span> {DETOUR_LABEL}</span>}
        {risk && <span><span style={{ color: color.danger }}>▨</span> {RISK_LABEL[risk].blocked}</span>}
        {risk && RISK_LABEL[risk].elevated && <span><span style={{ color: color.danger, opacity: 0.6 }}>▧</span> {RISK_LABEL[risk].elevated}</span>}
      </div>
    )}
  </div>
);

/** Shared map backdrop: base map (plus the AI model footprint, if any) with a slow seamless drift. */
export const DriftingMap: React.FC<{ t: number; chart?: Chart }> = ({ t, chart = "fresh" }) => {
  const transform = `translate(${(wave(t) * 2.5).toFixed(2)}px, ${((1 - Math.cos(2 * Math.PI * t)) * 0.75).toFixed(2)}px)`; // both 0 at t=0 so transitions hand off exactly
  return (
    <>
      <Img src={baseMap(chart)} style={{ ...MAP_IMG, transform }} />
      {hasModel() && <Img src={modelOutline()} style={{ ...MAP_IMG, transform }} />}
    </>
  );
};

/** POLARIS hatch for one chart, drifting with the map. */
const Hatch: React.FC<{ t: number; chart: Chart; opacity?: number }> = ({ t, chart, opacity = 1 }) => {
  const transform = `translate(${(wave(t) * 2.5).toFixed(2)}px, ${((1 - Math.cos(2 * Math.PI * t)) * 0.75).toFixed(2)}px)`;
  return (
    <>
      <Img src={riskHatch(HERO_CLASS, 1, chart)} style={{ ...MAP_IMG, transform, opacity: 0.35 * opacity }} />
      <Img src={riskHatch(HERO_CLASS, 2, chart)} style={{ ...MAP_IMG, transform, opacity: 0.6 * opacity }} />
    </>
  );
};

/** Two seamless pulses per loop around the ship (shared with the transitions, so hand-offs match exactly). */
export const ShipPulse: React.FC<{ t: number; p: [number, number]; opacity?: number }> = ({ t, p, opacity = 1 }) => (
  <>
    {[0, 0.5].map((phase) => {
      const k = (t + phase) % 1;
      return (
        <circle
          key={phase}
          cx={p[0]}
          cy={p[1]}
          r={interpolate(k, [0, 1], [14, 70])}
          fill="none"
          stroke={color.accent}
          strokeWidth={2}
          opacity={interpolate(k, [0, 0.15, 1], [0, 0.9, 0]) * opacity}
        />
      );
    })}
  </>
);

/**
 * Where the dromos route first meets a POLARIS-risk cell (elevated or blocked) on the week-old chart: the
 * conventional plan avoids both (routing/README.md CP3), so this is where that chart closes the way.
 * Returns the route up to that point, or null when the old chart leaves the route open.
 */
const closedAt = (() => {
  const route = findRoute(HERO_CLASS, "ice_aware");
  if (!route || !scene.stale) return null;
  const g = scene.grid;
  const risk = chartData("stale").risk[HERO_CLASS];
  const out: LonLat[] = [route.coords[0]!];
  for (let k = 0; k < route.coords.length - 1; k++) {
    const a = route.coords[k]!;
    const b = route.coords[k + 1]!;
    for (let q = 0; q < 40; q++) {
      const p: LonLat = [a[0] + ((b[0] - a[0]) * q) / 40, a[1] + ((b[1] - a[1]) * q) / 40];
      const i = Math.round((p[1] - g.lat0) / g.dlat);
      const j = Math.round((p[0] - g.lon0) / g.dlon);
      if (i >= 0 && j >= 0 && i < g.nlat && j < g.nlon && (risk[i * g.nlon + j] ?? 0) >= 1) {
        out.push(p);
        return out;
      }
    }
    out.push(b);
  }
  return null;
})();
const closedLine = closedAt ? polyline(closedAt) : null;

/** The attempted way (dashed) and a red cross where the week-old chart closes it. Pulses once per loop. */
const ClosedMark: React.FC<{ t: number; opacity: number }> = ({ t, opacity }) => {
  if (!closedLine) return null;
  const [x, y] = closedLine.pts[closedLine.pts.length - 1]!;
  const pulse = 0.75 + 0.25 * Math.cos(2 * Math.PI * t);
  const r = 22;
  return (
    <g opacity={opacity}>
      <path d={closedLine.d} fill="none" stroke={color.ice300} strokeWidth={4} strokeDasharray="12 10" strokeLinecap="round" opacity={0.75} />
      <circle cx={x} cy={y} r={r + 14} fill={color.danger} opacity={0.18 * pulse} />
      <path d={`M${x - r},${y - r} L${x + r},${y + r} M${x + r},${y - r} L${x - r},${y + r}`} stroke={color.danger} strokeWidth={8} strokeLinecap="round" opacity={pulse} />
    </g>
  );
};

/** Frame 04, closed: the week-old chart with the PC7 POLARIS hatch; the ship waits at the start. */
export const ClosedScene: React.FC<{ t: number; ship?: number; hatch?: number; overlay?: number }> = ({ t, ship = 1, hatch = 1, overlay = 1 }) => {
  const [sx, sy] = project(startPoint() ?? [-66, 74]);
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <DriftingMap t={t} chart="stale" />
      <Hatch t={t} chart="stale" opacity={hatch} />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <ClosedMark t={t} opacity={ship} />
        <ShipPulse t={t} p={[sx, sy]} opacity={ship} />
        <Ship p={[sx, sy]} angle={Math.PI} opacity={ship} />
      </svg>
      <Vignette />
      <AbsoluteFill style={{ opacity: overlay }}>
        <Legend chart="stale" risk={HERO_CLASS} />
        <DataTag />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Frame04Map: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <ClosedScene t={frame / LOOP} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/** Frame 04o, open: today's chart, the dromos route drawn, the ship sails it once per loop (full map view). */
export const OpenScene: React.FC<{ frame: number; reveal?: number; legend?: number }> = ({ frame, reveal = 1, legend = 1 }) => {
  const aware = findRoute(HERO_CLASS, "ice_aware");
  const f = frame % LOOP;
  const shipAt = interpolate(f, [0, 150], [0, 1], { extrapolateRight: "clamp" });
  const shipOpacity = interpolate(f, [0, 10, 150, 170], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <RouteMap shipClass={HERO_CLASS} aware={aware} zoom={0} detour={false} reveal={reveal} shipAt={reveal >= 1 ? shipAt : null} shipOpacity={shipOpacity} />
      <Vignette />
      <AbsoluteFill style={{ opacity: legend }}>
        <Legend chart="fresh" risk={HERO_CLASS} routes="dromos" />
        <DataTag />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Frame04Open: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <OpenScene frame={frame} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/** 04 → 04o: the fresh chart replaces the week-old one, the hatch shrinks, then the dromos route draws in. */
export const T_04_04O = Math.round(2.5 * 30);
export const Trans04to04o: React.FC = () => {
  const frame = useCurrentFrame();
  const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const swap = interpolate(frame, [0, 34], [0, 1], { ...c, easing: Easing.inOut(Easing.cubic) });
  const draw = interpolate(frame, [30, T_04_04O - 1], [0, 1], { ...c, easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      {/* faded-out layers unmount, so the last frame has the same layers as loop 04o frame 0 */}
      {swap < 1 && <ClosedScene t={frame / LOOP} ship={1 - swap} overlay={1 - swap} />}
      <AbsoluteFill style={{ opacity: swap }}>
        <OpenScene frame={0} reveal={draw} legend={swap} />
      </AbsoluteFill>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
