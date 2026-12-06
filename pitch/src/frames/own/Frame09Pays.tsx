import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { color, font, LOOP, num } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";

// Frame 09: why it pays, and why the problem grows. Numbers from
// docs/research/fliebenseutter/2026-12-05-own-satellite/summary.md §4–5 and economics.py (base case).

const COST_OF_ICE = [
  { v: "1,475", k: "large ships sail in Baltic ice every year", s: "Traficom 2021" },
  { v: "+20–60%", k: "fuel burn in ice", s: "Traficom" },
  { v: "€200M", k: "a year: what ice costs Finnish business alone", s: "Traficom" },
  { v: "€24–116M", k: "a year: value of public radar to Finnish + Swedish winter shipping", s: "ESA/EARSC 2016" },
];

const SCEN = [
  { name: "low", value: 11, payback: null as number | null },
  { name: "base", value: 38, payback: 5.4 },
  { name: "high", value: 83, payback: 1.8 },
];

const OUTLOOK = [
  { year: "2030", days: 197 },
  { year: "2050", days: 208 },
  { year: "2100", days: 247 },
];

const Kicker: React.FC<{ children: React.ReactNode; x: number; y: number }> = ({ children, x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, ...num, fontSize: 18, letterSpacing: 1.5, color: color.ice500, textTransform: "uppercase" }}>{children}</div>
);

export const Frame09Pays: React.FC = () => {
  const f = useCurrentFrame() % LOOP;
  const ease = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const, easing: Easing.out(Easing.cubic) };
  const out = interpolate(f, [LOOP - 12, LOOP - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const grow = interpolate(f, [30, 70], [0, 1], ease);
  const BAR_MAX = 290;

  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <Title kicker="Own satellites · business case" title="Ice is expensive. Fresh ice data pays." />

      {/* left: the cost of ice */}
      <Kicker x={70} y={210}>The cost of ice today</Kicker>
      {COST_OF_ICE.map((c, i) => (
        <div key={c.k} style={{ position: "absolute", left: 70, top: 260 + i * 160, width: 560, opacity: interpolate(f, [5 + i * 8, 20 + i * 8], [0, 1], ease) * out }}>
          <div style={{ ...num, fontSize: 54, fontWeight: 500, color: color.text }}>{c.v}</div>
          <div style={{ fontFamily: font.sans, fontSize: 22, color: color.ice300, lineHeight: 1.3 }}>
            {c.k} <span style={{ ...num, fontSize: 14, color: color.ice500 }}>· {c.s}</span>
          </div>
        </div>
      ))}

      {/* middle: value created per year and payback, three scenarios */}
      <Kicker x={720} y={210}>Value created / year · payback on €94M</Kicker>
      {SCEN.map((s, i) => {
        const base = s.name === "base";
        const tone = base ? color.accent : color.neutral400;
        return (
          <div key={s.name} style={{ position: "absolute", left: 720, top: 270 + i * 130, opacity: out }}>
            <div style={{ ...num, fontSize: 20, color: tone, width: 70 }}>{s.name}</div>
            <div style={{ position: "absolute", left: 80, top: -6, height: 44, width: (s.value / 83) * BAR_MAX * grow, background: tone, borderRadius: 4 }} />
            <div style={{ position: "absolute", left: 96 + (s.value / 83) * BAR_MAX * grow, top: -2, ...num, fontSize: 28, color: color.text, whiteSpace: "nowrap", opacity: grow }}>
              €{s.value}M · {s.payback === null ? <span style={{ color: color.danger }}>stop after pathfinder</span> : `${s.payback} yrs`}
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 720, top: 660, width: 640, fontFamily: font.sans, fontSize: 22, color: color.ice300, lineHeight: 1.4, opacity: grow * out }}>
        Base case: 10% of the ice fuel penalty removed, 30% of 3,287 ice-going ships subscribed. A{" "}
        <span style={{ color: color.accent }}>€16M pathfinder</span> proves the savings before the constellation is built.
      </div>

      {/* right: outlook */}
      <Kicker x={1440} y={210}>Arctic navigable days / year</Kicker>
      {OUTLOOK.map((o, i) => (
        <div key={o.year} style={{ position: "absolute", left: 1440, top: 260 + i * 110, opacity: interpolate(f, [40 + i * 8, 55 + i * 8], [0, 1], ease) * out }}>
          <span style={{ ...num, fontSize: 22, color: color.ice500 }}>{o.year}</span>
          <span style={{ ...num, fontSize: 54, fontWeight: 500, color: color.text, marginLeft: 22 }}>{o.days}</span>
        </div>
      ))}
      <div style={{ position: "absolute", left: 1440, top: 610, width: 420, fontFamily: font.sans, fontSize: 22, color: color.ice300, lineHeight: 1.4, opacity: interpolate(f, [70, 85], [0, 1], ease) * out }}>
        <span style={{ ...num, fontSize: 34, color: color.accent }}>20,000+</span> Northeast Passage voyages a year by mid-century, ~10× today. Ice-free Septembers, not ice-free winters: more ships meet more variable ice.
      </div>

      <div style={{ position: "absolute", left: 70, bottom: 44, width: 1500, ...num, fontSize: 14, color: color.ice500, letterSpacing: 0.5, lineHeight: 1.35 }}>
        Outlook: Zhao et al. 2025, Nat Commun 16:8431 (SSP2-4.5) · Business case: our assumptions (speculation), economics.py · Sources: summary.md
      </div>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
