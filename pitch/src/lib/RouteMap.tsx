import React, { useMemo } from "react";
import { AbsoluteFill, Img } from "remotion";
import { ICEFREE_WAYPOINTS } from "./detour";
import { baseMap, MAP_IMG, riskHatch } from "./mapImage";
import { densify, project, viewAt, viewCss, viewPoint } from "./projection";
import type { LonLat, Route, ShipClass } from "./scene";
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
  /** Draw the ice-free route (southern passage, lib/detour.ts). */
  detour?: boolean;
  /** 0..1: how much of the dromos route is drawn (for transitions). */
  reveal?: number;
  /** 0..1 along the dromos route, or null to hide the ship. */
  shipAt?: number | null;
  shipOpacity?: number;
  /** Marching-dash offset for the ice-free route, in px. */
  dashOffset?: number;
  hatch?: number;
  labels?: number;
  /** Map zoom: 0 = frame 04's full view, 1 = zoomed onto the route (frames 04b–05b). */
  zoom?: number;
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
}) => {
  const a = useMemo(() => (aware ? polyline(aware.coords) : undefined), [aware]);
  const free = useMemo(() => polyline(ICEFREE_WAYPOINTS), []);
  const ship = a && shipAt !== null ? a.at(shipAt) : undefined;
  const k = viewAt(zoom).s; // keep strokes a steady width on screen while the map zooms

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: viewCss(zoom) }}>
        <Img src={baseMap()} style={MAP_IMG} />
        {hatch > 0 && <Img src={riskHatch(shipClass, 1)} style={{ ...MAP_IMG, opacity: 0.35 * hatch }} />}
        {hatch > 0 && <Img src={riskHatch(shipClass, 2)} style={{ ...MAP_IMG, opacity: 0.6 * hatch }} />}
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {detour && (
            <path
              d={free.d}
              fill="none"
              stroke={color.neutral400}
              strokeWidth={4 / k}
              strokeDasharray={`${14 / k} ${10 / k}`}
              strokeDashoffset={dashOffset / k}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={labels}
            />
          )}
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
    </AbsoluteFill>
  );
};
