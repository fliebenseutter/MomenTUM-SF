import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { color, FPS, num, backdrop, typeset } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";

// Frame 03c (feedback 2026-12-06): "Data: how does context improve the result?" One chart, one point per training
// run, inputs added cumulatively. Real numbers from WS A run v2 (docs/ws_a_model.md, "Results: run v2", lines
// 21-25, *verified* there from chalk://ice-weights/v2/<variant>/seed<k>/metrics.json, `final`). Score = mean of
// SIC R² and weighted SOD F1 on the 20 held-out AI4Arctic test scenes.
// A point chart, not bars: the y axis starts at 0.70, and bars on a cut axis would overstate the gain.

/** One-shot length: plays once, then holds the last frame. */
export const ONCE_03C = Math.round(4.5 * FPS);

type Run = { label: string; score: number; seeds?: number[] };
const RUNS: Run[] = [
  { label: "SAR", score: 0.744 }, // `sar` seed 0 (ws_a_model.md:23)
  { label: "+ microwave", score: (0.806 + 0.804 + 0.816) / 3, seeds: [0.806, 0.804, 0.816] }, // `sar_amsr2` 3 seeds (:24), mean 0.809
  { label: "+ thermal (ERA5)", score: 0.828 }, // `sar_amsr2_thermal` seed 0 (:25); ERA5 stand-in for satellite IST
];

// Plot box (1920×1080). Content starts at y ≥ 230; the corner x > 1130, y 100–215 stays clear for live timers.
const PLOT = { x0: 220, x1: 1700, top: 300, bottom: 880 };
const Y_MIN = 0.7;
const Y_MAX = 0.85;
const GRID = [0.7, 0.75, 0.8, 0.85];
const py = (v: number) => PLOT.bottom - ((v - Y_MIN) / (Y_MAX - Y_MIN)) * (PLOT.bottom - PLOT.top);
const score = (i: number) => RUNS[i]?.score ?? Y_MIN;
const px = (i: number) =>PLOT.x0 + ((2 * i + 1) / (2 * RUNS.length)) * (PLOT.x1 - PLOT.x0);

const ease = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
/** Point i rises in (staggered 10 frames); segment k draws once both its ends have landed. */
const pointIn = (f: number, i: number) => ease(f, 6 + i * 10, 24 + i * 10);
const segIn = (f: number, k: number) => ease(f, 34 + k * 12, 46 + k * 12);

export const Frame03cContext: React.FC = () => {
  const f = useCurrentFrame();
  const pts = RUNS.map((r, i) => {
    const a = pointIn(f, i);
    return { x: px(i), y: py(Y_MIN + (r.score - Y_MIN) * a), yEnd: py(r.score), a, shown: Y_MIN + (r.score - Y_MIN) * a };
  });
  const last = RUNS.length - 1;
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="More context, better ice maps." />

      {/* axis key */}
      <div style={{ position: "absolute", left: 70, top: 240, ...typeset.eyebrow, fontSize: 16, color: color.ice500, opacity: ease(f, 0, 14) }}>Test score</div>

      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        {GRID.map((g) => (
          <line key={g} x1={PLOT.x0} x2={PLOT.x1} y1={py(g)} y2={py(g)} stroke={color.line} strokeWidth={g === Y_MIN ? 2 : 1} />
        ))}
        {/* connecting segments, drawn left to right */}
        {RUNS.slice(0, -1).map((_, k) => {
          const x1 = px(k);
          const y1 = py(score(k));
          const x2 = px(k + 1);
          const y2 = py(score(k + 1));
          const len = Math.hypot(x2 - x1, y2 - y1);
          const p = segIn(f, k);
          return (
            <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color.ice500} strokeWidth={3} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} opacity={p > 0 ? 1 : 0} />
          );
        })}
        {/* seed range (3 seeds) behind the microwave point */}
        {RUNS.map((r, i) =>
          r.seeds ? (
            <g key={`s${i}`} stroke={color.ice500} strokeWidth={2} opacity={pointIn(f, i)}>
              <line x1={px(i)} x2={px(i)} y1={py(Math.max(...r.seeds))} y2={py(Math.min(...r.seeds))} />
              <line x1={px(i) - 10} x2={px(i) + 10} y1={py(Math.max(...r.seeds))} y2={py(Math.max(...r.seeds))} />
              <line x1={px(i) - 10} x2={px(i) + 10} y1={py(Math.min(...r.seeds))} y2={py(Math.min(...r.seeds))} />
            </g>
          ) : null,
        )}
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={i === last ? 16 : 13} fill={i === last ? color.accent : color.ice300} opacity={p.a} />
        ))}
      </svg>

      {/* y-axis tick labels */}
      {GRID.map((g) => (
        <div key={g} style={{ position: "absolute", left: 70, width: 126, top: py(g) - 13, textAlign: "right", ...num, fontSize: 22, lineHeight: "26px", color: color.ice500 }}>
          {g.toFixed(2)}
        </div>
      ))}

      {/* value labels above each point (counting up with the rise) */}
      {pts.map((p, i) => (
        <div
          key={`v${i}`}
          style={{
            position: "absolute",
            left: p.x - 120,
            width: 240,
            top: p.y - 110,
            textAlign: "center",
            ...num,
            fontSize: 56,
            fontWeight: 500,
            lineHeight: "60px",
            color: i === last ? color.accent : color.text,
            opacity: p.a,
          }}
        >
          {p.shown.toFixed(3)}
        </div>
      ))}

      {/* gain per step, below each segment's midpoint */}
      {RUNS.slice(0, -1).map((_, k) => {
        const mx = (px(k) + px(k + 1)) / 2;
        const my = (py(score(k)) + py(score(k + 1))) / 2;
        const d = (score(k + 1) - score(k)) * 100;
        return (
          <div key={`d${k}`} style={{ position: "absolute", left: mx + 24, top: my + 16, ...num, fontSize: 28, lineHeight: "32px", color: color.ice300, whiteSpace: "nowrap", opacity: segIn(f, k) }}>
            +{d.toFixed(1)} pts
          </div>
        );
      })}

      {/* x-axis: cumulative inputs */}
      {RUNS.map((r, i) => (
        <div
          key={`x${i}`}
          style={{
            position: "absolute",
            left: px(i) - 220,
            width: 440,
            top: PLOT.bottom + 28,
            textAlign: "center",
            ...typeset.label,
            fontSize: 32,
            color: i === last ? color.accent : color.ice300,
            whiteSpace: "nowrap",
            opacity: pointIn(f, i),
          }}
        >
          {r.label}
        </div>
      ))}

      <div style={{ position: "absolute", right: 70, bottom: 44, textAlign: "right", ...num, fontSize: 14, lineHeight: 1.45, color: color.ice500, opacity: ease(f, 40, 58) }}>
        Score = mean of SIC R² and weighted SOD F1, 20 held-out AI4Arctic test scenes | microwave: 3-seed mean (bar = range), thermal: 1 seed
        <br />
        Source: docs/ws_a_model.md, run v2 (chalk://ice-weights/v2/*/metrics.json)
      </div>

      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
