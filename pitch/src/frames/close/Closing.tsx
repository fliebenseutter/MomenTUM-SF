import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ChalkLogo } from "../../lib/ChalkLogo";
import { color, FPS, num, typeset, backdrop } from "../../lib/theme";
import { Eyebrow, Grain, Title, Wordmark } from "../../lib/ui";

// Closing frames (feedback 2026-12-06): team, thank you, and two backup frames (market, competitors).
// Kept simple on purpose: one headline, few words, a gentle staggered entrance, then hold.

const enter = (f: number, i: number) =>
  interpolate(f, [8 + i * 10, 26 + i * 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });

export const ONCE_CLOSE = 3 * FPS;

// --------------------------------------------------------------------------------------------------- team

/** Names and workstreams from docs/PROJECT.md (decision log 2026-12-05). rhat27's full name is not in the repo. */
const TEAM = [
  { name: "Fabian Frank Werner", role: "Satellite data & ice model" },
  { name: "Ferdinand Lieben-Seutter", role: "Routing & route API" },
  { name: "rhat27", role: "Product & story" },
];

export const FrameTeam: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="The team." />
      {TEAM.map((p, i) => {
        const a = enter(f, i);
        return (
          <div
            key={p.name}
            style={{
              position: "absolute",
              left: 70 + i * 600,
              top: 360 + (1 - a) * 30,
              width: 560,
              height: 320,
              opacity: a,
              background: color.ocean700,
              border: `1px solid ${color.line}`,
              borderRadius: 6,
              padding: 40,
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
            }}
          >
            {/* initials disc as a stand-in for a photo */}
            <div style={{ position: "absolute", left: 40, top: 40, width: 96, height: 96, borderRadius: "50%", background: color.ocean500, display: "flex", alignItems: "center", justifyContent: "center", ...typeset.label, fontSize: 36, color: color.ice100 }}>
              {(() => {
                const w = p.name.split(" ");
                return ((w[0]?.[0] ?? "") + (w.length > 1 ? (w[w.length - 1]?.[0] ?? "") : "")).toUpperCase();
              })()}
            </div>
            <div style={{ ...typeset.display, fontSize: 40, color: color.text, lineHeight: 1.1 }}>{p.name}</div>
            <div style={{ ...typeset.label, fontSize: 26, color: color.ice300, marginTop: 12 }}>{p.role}</div>
          </div>
        );
      })}
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- thank you

export const FrameThanks: React.FC = () => (
  <AbsoluteFill style={{ background: backdrop, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
    <div style={{ ...typeset.display, fontSize: 132, color: color.text }}>Thank you.</div>
    <div style={{ ...typeset.label, fontSize: 36, color: color.ice300, marginTop: 20 }}>dromos: the short way, safely.</div>
    <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 90 }}>
      <div style={{ ...typeset.label, fontSize: 56, letterSpacing: "-0.04em", color: color.text, lineHeight: 1, marginTop: -10 }}>dromos</div>
      <div style={{ width: 1, height: 52, background: color.ice500 }} />
      <ChalkLogo height={46} fill={color.text} />
    </div>
    <Grain />
  </AbsoluteFill>
);

// ---------------------------------------------------------------------------------------------- backups

const BackupTag: React.FC = () => <Eyebrow style={{ position: "absolute", left: 70, top: 1080 - 44 - 34 }} tone={color.ice300}>Backup</Eyebrow>;

/**
 * Market sizing. The segments come from docs/research/fliebenseutter/2026-12-05-own-satellite/summary.md ("Market"
 * row; ~140 Arctic transits a year, *reported* there). No TAM/SAM/SOM dollar values exist in the repo yet: the values
 * are placeholders and show in coral until the team fills them in.
 */
const MARKET = [
  { k: "TAM", v: "$?bn", label: "All ice-affected shipping + ice data sales", r: 380 },
  { k: "SAM", v: "$?m", label: "Ice-class fleet: Arctic, Baltic, St. Lawrence", r: 260 },
  { k: "SOM", v: "$?m", label: "Arctic transits (≈140 a year)", r: 140 },
];

export const FrameMarket: React.FC = () => {
  const f = useCurrentFrame();
  const cx = 520;
  const cy = 600;
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="A market that grows with the ice season." />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        {MARKET.map((m, i) => (
          <circle key={m.k} cx={cx} cy={cy + 380 - m.r} r={m.r} fill={i === 2 ? color.ocean500 : color.ocean700} stroke={i === 2 ? color.accent : color.line} strokeWidth={i === 2 ? 3 : 1.5} opacity={enter(f, i)} />
        ))}
      </svg>
      {MARKET.map((m, i) => (
        <div key={m.k} style={{ position: "absolute", left: cx - 60, top: cy + 380 - 2 * m.r + 26, width: 120, textAlign: "center", ...typeset.eyebrow, fontSize: 18, color: color.ice300, opacity: enter(f, i) }}>
          {m.k}
        </div>
      ))}
      {MARKET.map((m, i) => (
        <div key={`r${m.k}`} style={{ position: "absolute", left: 1040, top: 300 + i * 190, opacity: enter(f, i + 1) }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
            <span style={{ ...typeset.eyebrow, fontSize: 20, color: color.ice500, width: 70 }}>{m.k}</span>
            <span style={{ ...num, fontSize: 64, fontWeight: 500, color: color.danger }}>{m.v}</span>
          </div>
          <div style={{ ...typeset.label, fontSize: 28, color: color.ice300, marginTop: 10, marginLeft: 94 }}>{m.label}</div>
        </div>
      ))}
      <div style={{ position: "absolute", right: 70, bottom: 44, ...num, fontSize: 15, color: color.danger }}>PLACEHOLDER values, source TBD</div>
      <BackupTag />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/**
 * Competitor map, two axes. Players and groups from docs/research/fliebenseutter/2026-12-05-arctic-ice-routing/notes/
 * routing_products_market.md §"market" (*reported*, company claims). Placement on the axes is our reading of those
 * notes: weather routers treat ice as an overlay on charts; ice-information apps show fresh imagery but leave the
 * routing to the crew; research prototypes route automatically but are not delivered to the bridge.
 */
const PLAYERS: { name: string; x: number; y: number; us?: boolean }[] = [
  { name: "NAVTOR", x: 0.22, y: 0.3 },
  { name: "StormGeo", x: 0.3, y: 0.22 },
  { name: "Kongsberg", x: 0.16, y: 0.18 },
  { name: "IcySea", x: 0.26, y: 0.74 },
  { name: "Ice services", x: 0.12, y: 0.62 },
  { name: "PolarRoute (research)", x: 0.74, y: 0.34 },
  { name: "FAST-CAST 2 (research)", x: 0.66, y: 0.22 },
  { name: "dromos", x: 0.84, y: 0.84, us: true },
];

export const FrameCompetitors: React.FC = () => {
  const f = useCurrentFrame();
  const box = { x: 360, y: 190, w: 1200, h: 720 };
  const px = (x: number) => box.x + x * box.w;
  const py = (y: number) => box.y + (1 - y) * box.h;
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="Nobody else is in the top-right corner." />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <rect x={px(0.5)} y={py(1)} width={box.w / 2} height={box.h / 2} fill={color.ocean700} opacity={0.6} />
        <line x1={box.x} y1={py(0)} x2={box.x + box.w} y2={py(0)} stroke={color.ice500} strokeWidth={2} />
        <line x1={box.x} y1={py(0)} x2={box.x} y2={py(1)} stroke={color.ice500} strokeWidth={2} />
        <line x1={px(0.5)} y1={py(0)} x2={px(0.5)} y2={py(1)} stroke={color.line} strokeWidth={1} strokeDasharray="6 8" />
        <line x1={box.x} y1={py(0.5)} x2={box.x + box.w} y2={py(0.5)} stroke={color.line} strokeWidth={1} strokeDasharray="6 8" />
        {PLAYERS.map((p, i) => (
          <circle key={p.name} cx={px(p.x)} cy={py(p.y)} r={p.us ? 16 : 10} fill={p.us ? color.accent : color.ice300} opacity={enter(f, p.us ? 6 : Math.min(i, 4))} />
        ))}
      </svg>
      {PLAYERS.map((p, i) => (
        <div
          key={p.name}
          style={{
            position: "absolute",
            left: px(p.x) + (p.us ? 28 : 18),
            top: py(p.y) - (p.us ? 20 : 15),
            ...(p.us ? typeset.label : typeset.label),
            fontSize: p.us ? 34 : 22,
            color: p.us ? color.accent : color.ice300,
            whiteSpace: "nowrap",
            opacity: enter(f, p.us ? 6 : Math.min(i, 4)),
          }}
        >
          {p.name}
        </div>
      ))}
      <div style={{ position: "absolute", left: box.x, top: py(0) + 18, width: box.w, display: "flex", justifyContent: "space-between", ...typeset.eyebrow, fontSize: 16, color: color.ice500 }}>
        <span>Ice as a map layer</span>
        <span>Automatic ice routing →</span>
      </div>
      <div style={{ position: "absolute", left: box.x - 24, top: py(0), transformOrigin: "0 0", transform: "rotate(-90deg)", width: box.h, display: "flex", justifyContent: "space-between", ...typeset.eyebrow, fontSize: 16, color: color.ice500 }}>
        <span>Weekly charts</span>
        <span>Fresh satellite data →</span>
      </div>
      <div style={{ position: "absolute", right: 70, bottom: 44, ...num, fontSize: 15, color: color.ice500 }}>Placement: our reading of public product info (research notes, 2026-12-05)</div>
      <BackupTag />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
