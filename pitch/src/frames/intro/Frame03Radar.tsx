import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { color, font, FPS, H, W } from "../../lib/theme";
import { Grain, Wordmark } from "../../lib/ui";
import { Satellite, Stars } from "./art";

// Frame 03 (brief §5): side cross-section of the sea, like a textbook diagram. A side-looking radar
// beam sweeps left to right: rough surfaces (ridged multi-year ice, wind-roughened water) send a
// bright echo back, smooth ones (new ice, calm water) reflect it away. Illustrative, no numbers.
// Never claim the satellite measures thickness (brief §5, PLAN.md §7).
export const LOOP_03 = 8 * FPS;
export const WL = 470; // waterline (screen y)
/** Small satellite, upper left. The 02→03 transition flies frame 02's satellite to exactly here. */
export const SAT3 = { x: 250, y: 150, scale: 0.42 };
const D2R = Math.PI / 180;
export const ANTENNA3: [number, number] = [SAT3.x + 26 * SAT3.scale * Math.sin(8 * D2R), SAT3.y + 26 * SAT3.scale * Math.cos(8 * D2R)];

type Kind = "calm" | "thin" | "fy" | "rough" | "my";
const SEGMENTS: { x0: number; x1: number; kind: Kind }[] = [
  { x0: -100, x1: 180, kind: "calm" },
  { x0: 180, x1: 560, kind: "thin" },
  { x0: 560, x1: 650, kind: "calm" },
  { x0: 650, x1: 1080, kind: "fy" },
  { x0: 1080, x1: 1260, kind: "rough" },
  { x0: 1260, x1: 1800, kind: "my" },
  { x0: 1800, x1: 2100, kind: "calm" },
];
/** How much of the beam comes back to the satellite (illustrative ranking, not a measured value). */
const ECHO: Record<Kind, number> = { calm: 0, thin: 0.08, fy: 0.45, rough: 0.9, my: 1 };
const kindAt = (x: number): Kind => SEGMENTS.find((s) => x >= s.x0 && x < s.x1)?.kind ?? "calm";

// Beam sweep timing (fractions of the loop): sweep from SWEEP_X0 to SWEEP_X1, then fade, so frame 0 = last frame.
const SWEEP: [number, number] = [0.04, 0.84];
const SWEEP_X0 = 120;
const SWEEP_X1 = 1860;
const beamX = (t: number) => interpolate(t, SWEEP, [SWEEP_X0, SWEEP_X1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
/** Loop phase at which the beam reaches screen x. */
const tAtX = (x: number) => SWEEP[0] + ((x - SWEEP_X0) / (SWEEP_X1 - SWEEP_X0)) * (SWEEP[1] - SWEEP[0]);

const poly = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("") + "Z";

// --- ice shapes (above / below the waterline)
const FY = [
  { x0: 650, x1: 850, top: 12, keel: 50 },
  { x0: 872, x1: 1080, top: 14, keel: 56 },
];
const MY_SAIL: [number, number][] = [
  [1260, WL], [1268, WL - 22], [1330, WL - 28], [1380, WL - 62], [1418, WL - 38], [1472, WL - 32], [1530, WL - 86],
  [1578, WL - 46], [1640, WL - 36], [1700, WL - 58], [1742, WL - 30], [1790, WL - 20], [1800, WL],
];
const MY_KEEL: [number, number][] = [
  [1800, WL], [1792, WL + 64], [1740, WL + 110], [1690, WL + 150], [1600, WL + 190], [1540, WL + 270], [1480, WL + 200],
  [1400, WL + 140], [1340, WL + 90], [1272, WL + 60], [1260, WL],
];
/** Shadow flanks on the right of each ridge (light from the top left). */
const MY_SHADE: [number, number][][] = [
  [[1380, WL - 62], [1418, WL - 38], [1400, WL - 30]],
  [[1530, WL - 86], [1578, WL - 46], [1550, WL - 40]],
  [[1700, WL - 58], [1742, WL - 30], [1718, WL - 26]],
];

/** Height of the surface the beam meets at screen x (top of the ice, or the water). */
const surfaceY = (x: number): number => {
  const kind = kindAt(x);
  if (kind === "thin") return WL - 4;
  if (kind === "rough") return WL - 6;
  if (kind === "fy") {
    const f = FY.find((q) => x >= q.x0 && x <= q.x1);
    return f ? WL - f.top : WL;
  }
  if (kind === "my") {
    for (let i = 1; i < MY_SAIL.length; i++) {
      const [x0, y0] = MY_SAIL[i - 1]!;
      const [x1, y1] = MY_SAIL[i]!;
      if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return WL;
};

const Sky: React.FC<{ t: number }> = ({ t }) => (
  <>
    <defs>
      <linearGradient id="sky03" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color.ocean900} />
        <stop offset="0.75" stopColor={color.ocean700} />
        <stop offset="1" stopColor={color.ocean500} />
      </linearGradient>
      <linearGradient id="sea03" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color.ocean700} />
        <stop offset="0.45" stopColor={color.ocean900} />
      </linearGradient>
    </defs>
    <rect x={-200} y={-200} width={W + 400} height={WL + 200} fill="url(#sky03)" />
    <Stars t={t} n={40} seed={9} width={W} height={WL - 160} />
    <rect x={-200} y={WL} width={W + 400} height={H - WL + 400} fill="url(#sea03)" />
  </>
);

/** The ice and water, drawn as a diagram. `t` drives the ripples (integer cycles per loop). */
const Section: React.FC<{ t: number }> = ({ t }) => {
  const chopPhase = t * 4; // four chop cycles per loop
  const chop: string[] = [];
  for (let x = 1080; x < 1260; x += 18) {
    const a = 6 + 3 * Math.sin(2 * Math.PI * (chopPhase + x / 90));
    chop.push(`M${x},${WL} L${x + 9},${WL - a - 2} L${x + 18},${WL}`);
  }
  return (
    <g>
      {/* underwater parts first, in the lighter ice-blue (brief: keels visible below the surface) */}
      <rect x={180} y={WL} width={380} height={8} fill={color.ice500} opacity={0.85} />
      {FY.map((f) => (
        <path key={f.x0} d={poly([[f.x0, WL], [f.x0 + 8, WL + f.keel], [f.x1 - 10, WL + f.keel], [f.x1, WL]])} fill={color.ice500} opacity={0.85} />
      ))}
      <path d={poly(MY_KEEL)} fill={color.ice500} opacity={0.85} />
      {/* waterline */}
      <line x1={-100} y1={WL} x2={W + 100} y2={WL} stroke={color.ice500} strokeWidth={2} opacity={0.6} />
      {/* above water: thin new ice is a smooth grey sheet */}
      <rect x={180} y={WL - 4} width={380} height={4} fill={color.ice300} />
      {FY.map((f) => (
        <g key={f.x0}>
          <path d={poly([[f.x0, WL], [f.x0 + 5, WL - f.top], [f.x1 - 4, WL - f.top], [f.x1, WL]])} fill={color.ice100} />
          <path d={poly([[f.x1 - 4, WL - f.top], [f.x1, WL], [f.x1 - 14, WL]])} fill={color.ice300} />
        </g>
      ))}
      <path d={poly(MY_SAIL)} fill={color.ice100} />
      {MY_SHADE.map((p, i) => (
        <path key={i} d={poly(p)} fill={color.ice300} />
      ))}
      {/* wind-roughened water: small chop that moves */}
      <path d={chop.join("")} fill={color.ocean500} stroke={color.ice300} strokeWidth={2.5} strokeLinejoin="round" />
      {/* calm-water ripples: short dashes sliding sideways, seamless */}
      {[60, 600, 1850].map((x0, i) =>
        [0, 1, 2].map((k) => {
          const x = x0 + ((t * 78 + k * 26 + i * 7) % 78) - 30;
          return <line key={`${i}-${k}`} x1={x} y1={WL + 10 + k * 9} x2={x + 22} y2={WL + 10 + k * 9} stroke={color.ice500} strokeWidth={2} strokeLinecap="round" opacity={0.35} />;
        }),
      )}
    </g>
  );
};

/** The side-looking beam, the echoes it sends back and the reflections it loses. */
const Beam: React.FC<{ t: number; from: [number, number] }> = ({ t, from }) => {
  const x = beamX(t);
  const on = interpolate(t, [0, SWEEP[0], SWEEP[1] - 0.02, SWEEP[1] + 0.06], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const kind = kindAt(x);
  const echo = ECHO[kind];
  const [ax, ay] = from;
  const hit: [number, number] = [x, surfaceY(x)];
  // the foot of the beam: a short stretch of surface, lit
  const foot = 46;
  // incidence angle -> mirror direction for the lost reflection
  const dx = hit[0] - ax;
  const dy = hit[1] - ay;
  const len = Math.hypot(dx, dy);
  const mirror: [number, number] = [hit[0] + (dx / len) * 320, hit[1] - (dy / len) * 320];
  const stream = [0, 1, 2, 3].map((k) => ((t * 14 + k / 4) % 1)); // dashes running back up the beam
  return (
    <g opacity={on}>
      <path d={`M${ax},${ay} L${x - foot},${surfaceY(x - foot)} L${x + foot},${surfaceY(x + foot)} Z`} fill={color.accent} opacity={0.12} />
      {[-0.6, 0, 0.6].map((k) => (
        <line key={k} x1={ax} y1={ay} x2={x + k * foot} y2={surfaceY(x + k * foot)} stroke={color.accent} strokeWidth={k === 0 ? 2.5 : 1.2} opacity={k === 0 ? 0.9 : 0.5} />
      ))}
      {/* smooth surface: the beam glances off, away from the satellite */}
      <line
        x1={hit[0]}
        y1={hit[1]}
        x2={mirror[0]}
        y2={mirror[1]}
        stroke={color.neutral400}
        strokeWidth={2}
        strokeDasharray="8 8"
        opacity={(1 - echo) * 0.8}
      />
      {/* rough surface: echo back to the satellite */}
      {echo > 0.3 &&
        stream.map((k, i) => {
          const a: [number, number] = [hit[0] + (ax - hit[0]) * k, hit[1] + (ay - hit[1]) * k];
          const b: [number, number] = [hit[0] + (ax - hit[0]) * Math.min(1, k + 0.05), hit[1] + (ay - hit[1]) * Math.min(1, k + 0.05)];
          return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color.accent} strokeWidth={5} strokeLinecap="round" opacity={echo * (1 - k * 0.6)} />;
        })}
      {echo > 0.3 && (
        <g transform={`translate(${hit[0]},${hit[1]})`} opacity={echo}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1={0} y1={0} x2={Math.cos(a * D2R) * 18} y2={Math.sin(a * D2R) * 18} stroke={color.accent} strokeWidth={3} strokeLinecap="round" />
          ))}
          <circle r={7} fill={color.ice100} />
        </g>
      )}
    </g>
  );
};

/** Bright marks left on the rough surfaces after the beam passes; they fade before the loop ends. */
const EchoMarks: React.FC<{ t: number }> = ({ t }) => {
  const marks: { x: number; y: number; e: number }[] = [];
  for (let x = 660; x < 1800; x += 22) {
    const kind = kindAt(x);
    if (ECHO[kind] < 0.3) continue;
    const y = surfaceY(x);
    marks.push({ x, y, e: ECHO[kind] });
  }
  return (
    <g>
      {marks.map(({ x, y, e }) => {
        const since = t - tAtX(x);
        const o = since < 0 ? 0 : interpolate(since, [0, 0.12], [1, 0], { extrapolateRight: "clamp" });
        return <circle key={x} cx={x} cy={y} r={4 + 4 * e} fill={color.accent} opacity={o * e * 0.9} />;
      })}
    </g>
  );
};

const label: React.CSSProperties = { position: "absolute", fontFamily: font.sans, fontWeight: 600, fontSize: 26, color: color.text };
const sub: React.CSSProperties = { fontFamily: font.sans, fontWeight: 500, fontSize: 18, color: color.ice300, marginTop: 4 };

/** Thickness band: a bracket from the ice top to the keel. Relative heights only, no numbers. */
const Band: React.FC<{ x: number; top: number; bottom: number }> = ({ x, top, bottom }) => (
  <path d={`M${x + 10},${top} L${x},${top} L${x},${bottom} L${x + 10},${bottom}`} fill="none" stroke={color.ice300} strokeWidth={2} />
);

export const RadarLabels: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <AbsoluteFill style={{ opacity }}>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <Band x={160} top={WL - 4} bottom={WL + 8} />
      <Band x={630} top={WL - 14} bottom={WL + 56} />
      <Band x={1232} top={WL - 86} bottom={WL + 270} />
      {/* callout to the rough-water patch */}
      <path d={`M1170,${WL + 96} L1170,${WL + 22}`} stroke={color.ice100} strokeWidth={2} />
      <path d={`M1162,${WL + 32} L1170,${WL + 18} L1178,${WL + 32}`} fill="none" stroke={color.ice100} strokeWidth={2} />
    </svg>
    <div style={{ ...label, left: 180, top: WL + 70 }}>
      thin ice
      <div style={sub}>new, smooth</div>
    </div>
    <div style={{ ...label, left: 650, top: WL + 120 }}>
      first-year
      <div style={sub}>flat floes</div>
    </div>
    <div style={{ ...label, left: 1500, top: WL + 300 }}>
      multi-year
      <div style={sub}>ridged, deep keel</div>
    </div>
    <div style={{ ...label, left: 900, top: WL + 104, fontSize: 22, width: 300, lineHeight: 1.25, textAlign: "right" }}>
      wind-roughened water
      <br />
      looks like ice
    </div>
    <div style={{ position: "absolute", left: 180, top: H - 120, fontFamily: font.sans, fontWeight: 500, fontSize: 20, color: color.ice500 }}>
      Bracket = typical thickness of the ice type. Radar does not measure it; it is inferred from the type.
    </div>
    <div
      style={{ position: "absolute", left: 820, top: 96, width: 980, fontFamily: font.sans, fontWeight: 600, fontSize: 46, lineHeight: 1.18, color: color.text }}
    >
      Radar sees roughness, not thickness.
    </div>
  </AbsoluteFill>
);

/** Frame 03 picture. `sat` = false hides the satellite (the 02→03 transition draws its own, in flight). */
export const RadarScene: React.FC<{ t: number; text?: number; sat?: boolean; beam?: number; wm?: boolean }> = ({ t, text = 1, sat = true, beam = 1, wm = true }) => (
  <AbsoluteFill style={{ background: color.ocean900 }}>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <Sky t={t} />
      <Section t={t} />
      <g opacity={beam}>
        <EchoMarks t={t} />
        <Beam t={t} from={ANTENNA3} />
      </g>
      {sat && <Satellite x={SAT3.x} y={SAT3.y} scale={SAT3.scale} glint={0.5 + 0.5 * Math.sin(2 * Math.PI * t)} />}
    </svg>
    <RadarLabels opacity={text} />
    {wm && <Wordmark />}
  </AbsoluteFill>
);

export const Frame03Radar: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <RadarScene t={(frame % LOOP_03) / LOOP_03} />
      <Grain />
    </AbsoluteFill>
  );
};
