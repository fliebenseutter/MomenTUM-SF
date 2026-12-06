// Shared flat-vector art for the intro frames (01–03b): seeded randomness, ice floes, satellite.
// Everything that moves is a function of loop phase t in [0,1), so every loop is seamless.
import React from "react";
import { color } from "../../lib/theme";

/** Deterministic PRNG (mulberry32), so every render draws the same picture. */
export const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};

export type Floe = { x: number; y: number; pts: [number, number][]; side: number };

/** Irregular flat floes (top face polygon, seen at a low angle) for one parallax layer. */
export const makeFloes = (seed: number, n: number, span: number, y0: number, y1: number, size: [number, number]): Floe[] => {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const w = size[0] + r() * (size[1] - size[0]);
    const h = w * (0.18 + r() * 0.12); // flattened: low camera angle
    // 5–9 corners with uneven angles and radii: broken floes, not tiles
    const k = 5 + Math.floor(r() * 5);
    const pts: [number, number][] = Array.from({ length: k }, (_, j) => {
      const a = ((j + (r() - 0.5) * 0.7) / k) * Math.PI * 2;
      const rr = 0.55 + r() * 0.45;
      return [Math.cos(a) * (w / 2) * rr, Math.sin(a) * (h / 2) * rr];
    });
    return { x: (i / n) * span + r() * (span / n) * 0.6, y: y0 + r() * (y1 - y0), pts, side: Math.max(3, h * 0.25) };
  });
};

const path = (pts: [number, number][], dx = 0, dy = 0) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`).join("") + "Z";

/**
 * One parallax layer of drifting floes. The layer pattern repeats every `span` px and moves
 * `span` px per loop (right to left), so frame LOOP equals frame 0. Copies cover the screen width.
 */
export const FloeLayer: React.FC<{ floes: Floe[]; span: number; t: number; width: number; x0?: number; bob?: number; opacity?: number }> = ({
  floes,
  span,
  t,
  width,
  x0 = 0,
  bob = 1.5,
  opacity = 1,
}) => {
  const shift = -span * t;
  const first = Math.floor((x0 - shift) / span) - 1;
  const copies = Math.ceil((width - x0) / span) + 3;
  return (
    <g opacity={opacity}>
      {Array.from({ length: copies }, (_, c) =>
        floes.map((f, i) => {
          const x = f.x + shift + (first + c) * span;
          if (x < x0 - 400 || x > width + 400) return null;
          const dy = Math.sin(2 * Math.PI * (t * 2 + i * 0.37)) * bob; // 2 bobs per loop
          return (
            <g key={`${c}-${i}`} transform={`translate(${x.toFixed(1)},${(f.y + dy).toFixed(1)})`}>
              <path d={path(f.pts, 0, f.side)} fill={color.ice500} />
              <path d={path(f.pts)} fill={color.ice100} />
              <path d={path(f.pts.map(([px, py]) => [px * 0.72, py * 0.6 - 1]))} fill={color.ice300} opacity={0.35} />
            </g>
          );
        }),
      )}
    </g>
  );
};

/** Flat-vector radar satellite: body, long SAR antenna panel, two solar wings. Antenna centre is (0, 26). */
export const Satellite: React.FC<{ x: number; y: number; scale?: number; rotate?: number; glint?: number }> = ({ x, y, scale = 1, rotate = -8, glint = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${scale})`}>
    {/* solar wings */}
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${s * 118},0)`}>
        <rect x={-74} y={-30} width={148} height={60} rx={3} fill={color.ocean500} stroke={color.ice500} strokeWidth={2} />
        {[-37, 0, 37].map((gx) => (
          <line key={gx} x1={gx} y1={-30} x2={gx} y2={30} stroke={color.ice500} strokeWidth={1.2} opacity={0.7} />
        ))}
        <line x1={-74} y1={0} x2={74} y2={0} stroke={color.ice500} strokeWidth={1.2} opacity={0.7} />
        <rect x={-74} y={-30} width={148} height={60} rx={3} fill={color.ice100} opacity={glint * 0.35} />
      </g>
    ))}
    <rect x={-44} y={-4} width={88} height={8} fill={color.ice500} />
    {/* body */}
    <rect x={-36} y={-34} width={72} height={58} rx={6} fill={color.ice300} />
    <rect x={-36} y={-34} width={72} height={14} rx={6} fill={color.ice100} />
    {/* SAR antenna: long flat panel under the body */}
    <rect x={-96} y={22} width={192} height={10} rx={2} fill={color.ocean900} stroke={color.ice300} strokeWidth={1.5} />
    {[-64, -32, 0, 32, 64].map((ax) => (
      <line key={ax} x1={ax} y1={22} x2={ax} y2={32} stroke={color.ice500} strokeWidth={1} />
    ))}
  </g>
);

/** Static star field with a seamless twinkle (integer cycles per loop). */
export const Stars: React.FC<{ t: number; n?: number; seed?: number; width: number; height: number }> = ({ t, n = 90, seed = 3, width, height }) => {
  const r = rng(seed);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = r() * width;
        const y = r() * height;
        const rad = 0.8 + r() * 1.6;
        const ph = r();
        const cyc = 1 + Math.floor(r() * 2);
        const o = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (cyc * t + ph)));
        return <circle key={i} cx={x} cy={y} r={rad} fill={color.ice100} opacity={o} />;
      })}
    </g>
  );
};
