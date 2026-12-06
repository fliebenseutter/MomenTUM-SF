import React, { useMemo } from "react";
import { AbsoluteFill, Img } from "remotion";
import { DETOUR_ENTRY, DETOUR_EXIT } from "./detour";
import { baseMap, MAP_IMG, riskHatch } from "./mapImage";
import { densify, project, viewAt, viewCss, viewPoint } from "./projection";
import { scene, type Chart, type LonLat, type Route, type ShipClass } from "./scene";
import { color, font, H, W } from "./theme";

type Pt = [number, number];

/** Projected polyline with cumulative length, for "point at fraction" lookups. */
export const polyline = (coords: LonLat[]) => {
  const pts = densify(coords, 0.25).map(project);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    cum.push(cum[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[cum.length - 1]!;
  const at = (f: number): { p: Pt; angle: number } => {
    const d = Math.min(Math.max(f, 0), 1) * total;
    let i = cum.findIndex((c) => c >= d);
    if (i <= 0) i = 1;
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const seg = cum[i]! - cum[i - 1]! || 1;
    const k = (d - cum[i - 1]!) / seg;
    return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  return { pts, total, at, d };
};

/** Small ship marker: dark hull, orange stripe, pointing along `angle` (radians). */
export const Ship: React.FC<{ p: Pt; angle: number; size?: number; opacity?: number }> = ({ p, angle, size = 26, opacity = 1 }) => (
  <g transform={`translate(${p[0]},${p[1]}) rotate(${(angle * 180) / Math.PI})`} opacity={opacity}>
    <path d={`M${size * 0.6},0 L${-size * 0.45},${size * 0.32} L${-size * 0.3},0 L${-size * 0.45},${-size * 0.32} Z`} fill={color.ocean900} stroke={color.ice100} strokeWidth={1.5} />
    <path d={`M${size * 0.32},0 L${-size * 0.22},0`} stroke={color.accent} strokeWidth={3} strokeLinecap="round" />
  </g>
);

export type RouteMapProps = {
  /** Ship class whose POLARIS risk is hatched. */
  shipClass: ShipClass;
  aware?: Route;
  /** Draw the ice-free detour (leaves the map towards Panama, comes back from the Bering Strait). */
  detour?: boolean;
  /** 0..1: how much of the dromos route is drawn (for transitions). */
  reveal?: number;
  /** 0..1 along the dromos route, or null to hide the ship. */
  shipAt?: number | null;
  shipOpacity?: number;
  /** Marching-dash offset for the detour, in px. */
  dashOffset?: number;
  hatch?: number;
  labels?: number;
  /** Map zoom: 0 = frame 04's full view, 1 = zoomed onto the route (frames 04b–05b). */
  zoom?: number;
  /** Which ice chart (hero scene: "old" = the week-old chart of the conventional plan). */
  chart?: Chart;
};

// Hero scene: the conventional plan's real detour line (searoute via Panama), else the illustrative waypoints.
const DETOUR_LINE: LonLat[] | null = scene.hero?.detour.coords ?? null;

/** Last point of a screen polyline that is still inside the frame (with a margin), walking from `from`. */
const edgePoint = (pts: Pt[], fromEnd: boolean, margin = 70): Pt => {
  const seq = fromEnd ? [...pts].reverse() : pts;
  let last = seq[0]!;
  for (const p of seq) {
    if (p[0] < margin || p[0] > W - margin || p[1] < margin || p[1] > H - margin) break;
    last = p;
  }
  return last;
};

export const RouteMap: React.FC<RouteMapProps> = ({
  shipClass,
  aware,
  detour = true,
  reveal = 1,
  shipAt = null,
  shipOpacity = 1,
  dashOffset = 0,
  hatch = 1,
  labels = 1,
  zoom = 1,
  chart = "fresh",
}) => {
  const a = useMemo(() => (aware ? polyline(aware.coords) : undefined), [aware]);
  const exit = useMemo(() => polyline(DETOUR_LINE ?? DETOUR_EXIT), []);
  const entry = useMemo(() => polyline(DETOUR_LINE ?? DETOUR_ENTRY), []);
  const ship = a && shipAt !== null ? a.at(shipAt) : undefined;
  const k = viewAt(zoom).s; // keep strokes a steady width on screen while the map zooms
  // Detour labels sit in screen space, where each leg leaves / enters the visible frame.
  const exitLabel = edgePoint(exit.pts.map((p) => viewPoint(zoom, p)), false, 90);
  const entryLabel = edgePoint(entry.pts.map((p) => viewPoint(zoom, p)), true, 90);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: viewCss(zoom) }}>
        <Img src={baseMap(chart)} style={MAP_IMG} />
        {hatch > 0 && <Img src={riskHatch(shipClass, 1, chart)} style={{ ...MAP_IMG, opacity: 0.35 * hatch }} />}
        {hatch > 0 && <Img src={riskHatch(shipClass, 2, chart)} style={{ ...MAP_IMG, opacity: 0.6 * hatch }} />}
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {detour &&
            (DETOUR_LINE ? [exit] : [exit, entry]).map((l, i) => (
              <path
                key={i}
                d={l.d}
                fill="none"
                stroke={color.neutral400}
                strokeWidth={4 / k}
                strokeDasharray={`${14 / k} ${10 / k}`}
                strokeDashoffset={dashOffset / k}
                strokeLinecap="round"
              />
            ))}
          {a && (
            <path
              d={a.d}
              fill="none"
              stroke={color.accent}
              strokeWidth={7 / k}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={`${reveal} 1`}
            />
          )}
          {ship && <Ship p={ship.p} angle={ship.angle} size={34 / k} opacity={shipOpacity} />}
        </svg>
      </div>
      {detour && (
        <AbsoluteFill style={{ opacity: labels, fontFamily: font.sans, fontSize: 20, color: color.ice300 }}>
          <div style={{ position: "absolute", left: exitLabel[0], top: exitLabel[1] - 46, whiteSpace: "nowrap", transform: "translateX(-100%)" }}>to Panama ↘</div>
          <div style={{ position: "absolute", left: entryLabel[0], top: entryLabel[1] + 14, whiteSpace: "nowrap" }}>↖ from the Bering Strait</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
