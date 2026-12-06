import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { color, font, LOOP, num } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";

// Frame 07: why we launch our own satellites. All numbers and labels come from
// docs/research/fliebenseutter/2026-12-05-own-satellite/summary.md §2.

type Card = { k: string; head: string; today: string; own: string; foot: string };

const CARDS: Card[] = [
  {
    k: "Fresh",
    head: "a look every ~1 h on average",
    today: "Public radar: about one Arctic look a day, delivered within 3 h",
    own: "6 satellites, Svalbard downlink on 96% of orbits, routes on Chalk within minutes",
    foot: "computed: orbit.py · worst gap 6–7 h",
  },
  {
    k: "Safe",
    head: "our data, our call",
    today: "Sentinel-1B failed in 2021: one radar satellite for Europe until 2025. Commercial imagery has been withheld on request",
    own: "We decide what is imaged and who sees it. Fleet positions and routes never leave our stack",
    foot: "ESA 2022 · Al Jazeera 2026",
  },
  {
    k: "Better",
    head: "one stack, built for ice",
    today: "Our model learns from sensors built for other missions",
    own: "Radar, thermal and AIS in one calibration: trained on exactly the data it runs on, AIS to validate it",
    foot: "PLAN.md §8: no free Arctic AIS today",
  },
  {
    k: "Cheaper",
    head: "€94M once vs €154M a year",
    today: "Buying commercial radar for 1M km² a day at catalog price (our estimate of the area and capacity)",
    own: "Six own satellites incl. launch, plus ≈ €8M a year to operate (our estimate)",
    foot: "catalog $0.46/km² (reported) · economics.py",
  },
];

export const Frame07Why: React.FC = () => {
  const f = useCurrentFrame() % LOOP;
  const out = interpolate(f, [LOOP - 12, LOOP - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <Title kicker="Next · own satellites" title="We stop renting the eyes our safety depends on" />
      {CARDS.map((c, i) => {
        const a = interpolate(f, [8 + i * 10, 26 + i * 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        return (
          <div
            key={c.k}
            style={{
              position: "absolute",
              left: 70 + i * 452,
              top: 230 + (1 - a) * 30,
              width: 420,
              height: 620,
              opacity: a * out,
              background: color.ocean700,
              borderRadius: 14,
              borderTop: `5px solid ${color.accent}`,
              padding: "30px 30px",
              boxSizing: "border-box",
            }}
          >
            <div style={{ ...num, fontSize: 18, letterSpacing: 1.5, color: color.ice500, textTransform: "uppercase" }}>{c.k}</div>
            <div style={{ fontFamily: font.sans, fontWeight: 600, fontSize: 36, color: color.accent, marginTop: 10, lineHeight: 1.15, minHeight: 84 }}>{c.head}</div>
            <div style={{ ...num, fontSize: 15, letterSpacing: 1.2, color: color.neutral400, marginTop: 34 }}>TODAY · PUBLIC DATA</div>
            <div style={{ fontFamily: font.sans, fontSize: 23, color: color.ice300, marginTop: 8, lineHeight: 1.35, minHeight: 150 }}>{c.today}</div>
            <div style={{ ...num, fontSize: 15, letterSpacing: 1.2, color: color.accent, marginTop: 24 }}>OWN SATELLITES</div>
            <div style={{ fontFamily: font.sans, fontSize: 23, color: color.text, marginTop: 8, lineHeight: 1.35 }}>{c.own}</div>
            <div style={{ position: "absolute", left: 30, bottom: 24, ...num, fontSize: 14, color: color.ice500 }}>{c.foot}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 70, bottom: 44, ...num, fontSize: 14, color: color.ice500, letterSpacing: 0.5 }}>
        Sources and labels: docs/research/fliebenseutter/2026-12-05-own-satellite/summary.md
      </div>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
