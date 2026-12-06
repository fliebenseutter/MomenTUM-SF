import React, { useMemo } from "react";
import { AbsoluteFill, Img } from "remotion";
import { baseMap, firstBlockedPoint, riskHatch } from "./mapImage";
import { densify, project } from "./projection";
import type { LonLat, Route, ShipClass } from "./scene";
import { color, num } from "./theme";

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
  /** Ship class whose POLARIS risk is hatched and checked along the naive route. */
  shipClass: ShipClass;
  aware?: Route;
  naive?: Route;
  /** 0..1: how much of the dromos route is drawn (for transitions). */
  reveal?: number;
  /** 0..1 along the dromos route, or null to hide the ship. */
  shipAt?: number | null;
  shipOpacity?: number;
  /** Marching-dash offset for the naive route, in px. */
  dashOffset?: number;
  hatch?: number;
  labels?: number;
  style?: React.CSSProperties;
};

export const RouteMap: React.FC<RouteMapProps> = ({
  shipClass,
  aware,
  naive,
  reveal = 1,
  shipAt = null,
  shipOpacity = 1,
  dashOffset = 0,
  hatch = 1,
  labels = 1,
  style,
}) => {
  const a = useMemo(() => (aware ? polyline(aware.coords) : undefined), [aware]);
  const n = useMemo(() => (naive ? polyline(naive.coords) : undefined), [naive]);
  const stop = useMemo(() => (naive ? firstBlockedPoint(naive.coords, shipClass) : undefined), [naive, shipClass]);
  const stopPx = stop ? project(stop) : undefined;

  // Deviation label: the point of the dromos route farthest from the naive route.
  const dev = useMemo(() => {
    if (!a || !n) return undefined;
    let best: Pt = a.pts[0]!;
    let bestD = -1;
    for (const p of a.pts) {
      const d = Math.min(...n.pts.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));
      if (d > bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }, [a, n]);
  const deltaNm =
    aware?.distance_nm != null && naive?.distance_nm != null ? aware.distance_nm - naive.distance_nm : null;
  const ship = a && shipAt !== null ? a.at(shipAt) : undefined;

  return (
    <AbsoluteFill style={{ transformOrigin: "0 0", ...style }}>
      <Img src={baseMap()} style={{ position: "absolute", inset: 0 }} />
      {hatch > 0 && <Img src={riskHatch(shipClass, 1)} style={{ position: "absolute", inset: 0, opacity: 0.35 * hatch }} />}
      {hatch > 0 && <Img src={riskHatch(shipClass, 2)} style={{ position: "absolute", inset: 0, opacity: 0.6 * hatch }} />}
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        {n && (
          <path d={n.d} fill="none" stroke={color.neutral400} strokeWidth={3.5} strokeDasharray="14 10" strokeDashoffset={dashOffset} strokeLinecap="round" />
        )}
        {stopPx && (
          <g transform={`translate(${stopPx[0]},${stopPx[1]})`} opacity={labels}>
            <circle r={17} fill={color.ocean900} stroke={color.danger} strokeWidth={3} />
            <path d="M-7,-7 L7,7 M7,-7 L-7,7" stroke={color.danger} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        )}
        {a && (
          <path
            d={a.d}
            fill="none"
            stroke={color.accent}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={`${reveal} 1`}
          />
        )}
        {ship && <Ship p={ship.p} angle={ship.angle} opacity={shipOpacity} />}
        {dev && deltaNm !== null && (
          <g transform={`translate(${dev[0]},${dev[1] + 34})`} opacity={labels * Math.min(1, reveal * 1.5)}>
            <rect x={-62} y={-20} width={124} height={36} rx={5} fill={color.ocean900} stroke={color.accent} strokeWidth={1.5} />
            <text textAnchor="middle" y={6} fill={color.accent} style={{ ...num, fontSize: 19 }}>
              {`${deltaNm >= 0 ? "+" : "−"}${Math.abs(deltaNm).toFixed(1)} nm`}
            </text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
