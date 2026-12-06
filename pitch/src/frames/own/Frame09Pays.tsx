import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { color, FPS, num, backdrop, typeset } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";

// Frame 09: why it pays, and why the problem grows. Text-light (spec §4): three numbers, one line each; the rest
// (Finnish ice costs, low/high scenarios, €16M pathfinder, Northeast Passage traffic) is spoken.
// Numbers: docs/research/fliebenseutter/2026-12-05-own-satellite/summary.md §4–5 and economics.py (base case).
//   +20–60 % fuel in ice: Traficom (reported) · €38M/yr, 5.4 yr payback on €94M: our base case (speculation, "*")
//   197 → 247 navigable days, 2030 → 2100: Zhao et al. 2025, Nat Commun 16:8431, SSP2-4.5 (reported)

const STATS = [
  { v: "+20–60 %", k: "more fuel burned in ice", tone: color.text },
  { v: "5.4 years*", k: "to pay back €94M", tone: color.accent },
  { v: "197 → 247", k: "navigable days a year, 2030 → 2100", tone: color.text },
];

/** Plays once (manifest `once: true`) and holds the last frame, where everything is in. */
export const ONCE_09 = 4 * FPS;

export const Frame09Pays: React.FC = () => {
  const f = useCurrentFrame();
  const ease = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const, easing: Easing.out(Easing.cubic) };

  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="Ice is expensive. Fresh ice data pays." />
      {STATS.map((s, i) => (
        <div key={s.v} style={{ position: "absolute", left: 70 + i * 600, top: 400, width: 540, opacity: interpolate(f, [8 + i * 12, 30 + i * 12], [0, 1], ease) }}>
          <div style={{ ...num, fontSize: 78, fontWeight: 500, color: s.tone, lineHeight: 1, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>{s.v}</div>
          <div style={{ ...typeset.label, fontSize: 28, color: color.ice300, marginTop: 20, lineHeight: 1.3, whiteSpace: "nowrap" }}>{s.k}</div>
        </div>
      ))}
      <div style={{ position: "absolute", left: 70, bottom: 44, ...num, fontSize: 15, color: color.ice500 }}>
        Traficom · Zhao et al. 2025, Nat Commun · * our base case (economics.py)
      </div>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
