import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { color, FPS, num, backdrop, typeset } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";

// Frame 07: why we launch our own satellites. Text-light (spec §4): one label and one short line per card; the
// "today vs own satellites" detail is spoken. Numbers and labels: docs/research/fliebenseutter/2026-12-05-own-satellite/
// summary.md §2 ("~1 h" from orbit.py, "€94M vs €154M" from economics.py: both our estimates, hence "*").

type Card = { k: string; head: string };

const CARDS: Card[] = [
  { k: "Fresh", head: "A look every ~1 h*" },
  { k: "Safe", head: "Our data, our call" },
  { k: "Better", head: "One stack, built for ice" },
  { k: "Cheaper", head: "€94M once, not €154M a year*" },
];

/** Plays once (manifest `once: true`) and holds the last frame, where everything is in. */
export const ONCE_07 = 4 * FPS;

export const Frame07Why: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="We stop renting the eyes our safety depends on." />
      {CARDS.map((c, i) => {
        const a = interpolate(f, [8 + i * 10, 26 + i * 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        return (
          <div
            key={c.k}
            style={{
              position: "absolute",
              left: 70 + i * 452,
              top: 380 + (1 - a) * 30,
              width: 420,
              height: 300,
              opacity: a,
              background: color.ocean700,
              border: `1px solid ${color.line}`,
              borderTop: `4px solid ${color.accent}`,
              borderRadius: 6,
              padding: "34px 34px",
              boxSizing: "border-box",
            }}
          >
            <div style={{ ...typeset.eyebrow, fontSize: 18, color: color.ice500 }}>{c.k}</div>
            <div style={{ ...typeset.display, fontSize: 46, color: color.text, marginTop: 22, lineHeight: 1.12 }}>{c.head}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 70, bottom: 44, ...num, fontSize: 15, color: color.ice500 }}>
        * Our estimates (design study): docs/research/fliebenseutter/2026-12-05-own-satellite
      </div>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
