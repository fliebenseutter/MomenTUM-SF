import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ChalkLogo } from "../../lib/ChalkLogo";
import { alpha, color, font, FPS, num, typeset, backdrop } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";
import { Satellite } from "./art";

// Frame 03 (feedback 2026-12-06, replaces 03 radar + 03b layers): five papers → one fusion model. Each paper's
// first page flies in, an arrow carries one small icon (what we took from it) into the dromos fusion model.
// Four layouts to choose from: a (row), b (fan), c (orbit), d (two satellites + papers). Deck: ?papers=b, or V.
//
// Sources (docs/research/fliebenseutter/2026-12-05-arctic-ice-routing/notes/): all *reported* from those notes.
//   Stokholm et al. 2024, The Cryosphere 18:3471 (AutoICE / AI4Arctic, our training data)
//   Chen et al. 2024, The Cryosphere 18:1621 (MMSeaIce multi-task U-Net, our model recipe)
//   Spreen, Kaleschke & Heygster 2008, JGR (89 GHz passive microwave sea ice: AMSR2 channel)
//   de Loe 2025, University of Waterloo thesis (ice surface temperature fusion: thermal channel). The line shown is
//     a topic line, NOT the thesis title: replace it with the real title (or a screenshot of the first page).
//   IMO MSC.1/Circ.1519, 2016 (POLARIS: ship-class rules)
// The cards are drawn "first pages", not screenshots. Swap in real first-page images if the team prefers.

export type PapersVariant = "a" | "b" | "c" | "d";
export const PAPER_VARIANTS: PapersVariant[] = ["a", "b", "c", "d"];
/** The build (pages, arrows, chips, model) takes 4.5 s; the clip then runs on (model animating) and finally holds. */
export const BUILD_03P = Math.round(4.5 * FPS);
export const ONCE_03P = 45 * FPS;

type Icon = "grid" | "net" | "wave" | "thermo" | "shield";
type Paper = { venue: string; year: string; title: string; authors: string; role: string; icon: Icon };

const PAPERS: Paper[] = [
  { venue: "The Cryosphere", year: "2024", title: "The AutoICE challenge", authors: "Stokholm, Buus-Hinkler, Wulf et al.", role: "Training data", icon: "grid" },
  { venue: "The Cryosphere", year: "2024", title: "MMSeaIce: improving sea ice mapping with a multi-task model", authors: "Chen et al.", role: "SAR model", icon: "net" },
  { venue: "J. Geophys. Res.", year: "2008", title: "Sea ice remote sensing using AMSR-E 89-GHz channels", authors: "Spreen, Kaleschke, Heygster", role: "Microwave", icon: "wave" },
  { venue: "UWaterloo thesis", year: "2025", title: "Ice surface temperature fusion with SAR", authors: "de Loe", role: "Thermal", icon: "thermo" },
  { venue: "IMO MSC.1/Circ.1519", year: "2016", title: "POLARIS: operational capabilities and limitations in ice", authors: "International Maritime Organization", role: "Ship rules", icon: "shield" },
];

const PAGE = { w: 220, h: 300 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.out(Easing.cubic);

/** A drawn first page: venue line, title, authors, then two columns of grey "text". Static. */
const PaperPage: React.FC<{ p: Paper }> = ({ p }) => (
  <div style={{ width: PAGE.w, height: PAGE.h, background: color.ice100, borderRadius: 3, padding: "16px 16px", boxSizing: "border-box", overflow: "hidden" }}>
    <div style={{ ...num, fontSize: 10, letterSpacing: 1, textTransform: "uppercase", color: color.ocean500 }}>
      {p.venue}, {p.year}
    </div>
    <div style={{ height: 1, background: color.ice300, margin: "8px 0 10px" }} />
    <div style={{ fontFamily: font.sans, fontWeight: 500, fontSize: 17, lineHeight: 1.2, color: color.ocean900, letterSpacing: "-0.01em" }}>{p.title}</div>
    <div style={{ fontFamily: font.sans, fontSize: 11, color: color.ocean500, marginTop: 8 }}>{p.authors}</div>
    <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
      {[0, 1].map((col) => (
        <div key={col} style={{ flex: 1 }}>
          {Array.from({ length: 11 }, (_, i) => (
            <div key={i} style={{ height: 4, borderRadius: 2, background: color.ice300, marginBottom: 6, width: `${(i * 37 + col * 13) % 5 === 0 ? 62 : 100}%` }} />
          ))}
        </div>
      ))}
    </div>
  </div>
);

/** Small line icon, 40×40 box, drawn in `stroke`. */
const IconGlyph: React.FC<{ kind: Icon; stroke: string }> = ({ kind, stroke }) => {
  const s = { fill: "none", stroke, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (kind) {
    case "grid": // labelled scenes
      return (
        <g {...s}>
          <rect x={8} y={8} width={24} height={24} rx={2} />
          <path d="M16 8V32M24 8V32M8 16H32M8 24H32" />
        </g>
      );
    case "net": // neural network
      return (
        <g {...s}>
          {[12, 28].map((y) => <circle key={`a${y}`} cx={9} cy={y} r={3} />)}
          {[10, 20, 30].map((y) => <circle key={`b${y}`} cx={20} cy={y} r={3} />)}
          <circle cx={31} cy={20} r={3} />
          <path d="M12 12L17 10M12 12L17 20M12 28L17 20M12 28L17 30M23 10L28 19M23 20L28 20M23 30L28 21" />
        </g>
      );
    case "wave": // microwave
      return (
        <g {...s}>
          <path d="M6 20 Q10 10 14 20 T22 20 T30 20 T38 20" />
          <path d="M6 30 Q10 24 14 30 T22 30 T30 30" opacity={0.6} />
        </g>
      );
    case "thermo": // thermal
      return (
        <g {...s}>
          <path d="M17 24V9a3 3 0 0 1 6 0v15a6 6 0 1 1-6 0Z" />
          <path d="M20 14V27" />
        </g>
      );
    case "shield": // ship-class rules
      return (
        <g {...s}>
          <path d="M20 6L32 11V20C32 27 26 32 20 34C14 32 8 27 8 20V11Z" />
          <path d="M14 20L18 24L26 15" />
        </g>
      );
  }
};

/** Icon chip on an arrow, with a ≤2-word label under it. */
const Chip: React.FC<{ x: number; y: number; icon: Icon; label: string; k: number }> = ({ x, y, icon, label, k }) => (
  <div style={{ position: "absolute", left: x - 30, top: y - 30, width: 60, opacity: k, transform: `scale(${(0.6 + 0.4 * k).toFixed(3)})`, transformOrigin: "30px 30px" }}>
    <svg width={60} height={60} style={{ display: "block" }}>
      <circle cx={30} cy={30} r={28} fill={color.ocean700} stroke={color.ice500} strokeWidth={1.5} />
      <g transform="translate(10,10)">
        <IconGlyph kind={icon} stroke={color.ice100} />
      </g>
    </svg>
    <div style={{ position: "absolute", left: "50%", top: 64, transform: "translateX(-50%)", ...typeset.eyebrow, fontSize: 13, color: color.ice300, whiteSpace: "nowrap", background: color.ocean900, padding: "2px 6px" }}>{label}</div>
  </div>
);

// ------------------------------------------------------------------------------------- the model at work
// Feedback round 2: the circle shows the algorithm working instead of text. An ASCII field fills the circle: raw
// input (flickering 0/1 noise) below a lime scan line, the fused ice field (a stable character ramp) above it. The
// scan sweeps top to bottom every SCAN frames, forever, so the frame never looks frozen. Illustrative, no data.

const RAMP = " .:-=+*#%@";
const SCAN = Math.round(2.6 * FPS);
const hash = (a: number, b: number, c: number) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** Three aligned text layers (noise, fused field, scan band): one colour each, spaces where a layer is empty. */
const asciiLayers = (r: number, f: number) => {
  const fs = r > 140 ? 13 : 12;
  const cw = fs * 0.6; // monospace advance
  const lh = fs * 1.12;
  const cols = Math.floor((2 * r) / cw);
  const rows = Math.floor((2 * r) / lh);
  const scanY = ((f % SCAN) / SCAN) * 2.3 - 1.15; // -1.15 … 1.15, a little past both edges
  const tick = Math.floor(f / 3); // noise changes every 3 frames
  const drift = f / (8 * FPS);
  const out = { noise: [] as string[], field: [] as string[], scan: [] as string[], fs, lh };
  for (let i = 0; i < rows; i++) {
    let n = "", fd = "", sc = "";
    const py = (i + 0.5) * lh - r;
    const y = py / r;
    for (let j = 0; j < cols; j++) {
      const px = (j + 0.5) * cw - r;
      const x = px / r;
      if (Math.hypot(px, py) > r - 14) {
        n += " "; fd += " "; sc += " ";
        continue;
      }
      if (Math.abs(y - scanY) < 0.06) {
        n += " "; fd += " "; sc += hash(i, j, tick) > 0.5 ? "#" : "=";
      } else if (y < scanY) {
        const v = 0.5 + 0.3 * Math.sin(2.1 * x + 1.3 * y + 0.6 + drift * 6.28) + 0.22 * Math.sin(4.7 * x - 3.1 * y + 1.7);
        n += " "; sc += " "; fd += RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.floor(v * RAMP.length)))];
      } else {
        fd += " "; sc += " "; n += hash(i, j, tick) > 0.55 ? (hash(j, i, tick) > 0.5 ? "1" : "0") : " ";
      }
    }
    out.noise.push(n); out.field.push(fd); out.scan.push(sc);
  }
  return out;
};

/** The fusion model: one lime ring (the frame's lime focal point) filled with the ASCII model at work. */
const Blob: React.FC<{ x: number; y: number; r: number; k: number; f: number }> = ({ x, y, r, k, f }) => {
  const L = asciiLayers(r, f);
  const pre = (lines: string[], fill: string, o = 1): React.ReactNode => (
    <pre style={{ position: "absolute", left: 0, top: (2 * r - lines.length * L.lh) / 2, width: 2 * r, margin: 0, textAlign: "center", fontFamily: font.mono, fontSize: L.fs, lineHeight: `${L.lh}px`, color: fill, opacity: o }}>
      {lines.join("\n")}
    </pre>
  );
  return (
    <div
      style={{
        position: "absolute",
        left: x - r,
        top: y - r,
        width: 2 * r,
        height: 2 * r,
        borderRadius: "50%",
        background: color.ocean900,
        border: `3px solid ${color.accent}`,
        boxSizing: "border-box",
        overflow: "hidden",
        opacity: k,
        transform: `scale(${(0.85 + 0.15 * k).toFixed(3)})`,
      }}
    >
      <div style={{ position: "absolute", left: -3, top: -3, width: 2 * r, height: 2 * r }}>
        {pre(L.noise, color.ice500, 0.7)}
        {pre(L.field, color.ice300)}
        {pre(L.scan, color.accent)}
      </div>
    </div>
  );
};

/** The model's name, outside the circle (feedback round 2): "dromos fusion model", small "trained on Chalk". */
const BlobLabel: React.FC<{ x: number; y: number; r: number; k: number; side: "below" | "right" }> = ({ x, y, r, k, side }) => (
  <div
    style={{
      position: "absolute",
      ...(side === "below" ? { left: x - 300, width: 600, top: y + r + 18, alignItems: "center" } : { left: x + r + 28, top: y - 44, alignItems: "flex-start" }),
      display: "flex",
      flexDirection: "column",
      opacity: k,
    }}
  >
    <div style={{ ...typeset.label, fontSize: 34, color: color.text, letterSpacing: "-0.03em", whiteSpace: "nowrap" }}>
      <span style={{ color: color.accent }}>dromos</span> fusion model
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
      <span style={{ ...typeset.eyebrow, fontSize: 14, color: color.ice500 }}>trained on</span>
      <ChalkLogo height={20} fill={color.text} />
    </div>
  </div>
);

type Pt = [number, number];
type Card = { cx: number; cy: number; s: number; rot: number };
type Layout = {
  cards: Card[];
  blob: { x: number; y: number; r: number };
  from: (c: Card, i: number) => Pt;
  bend: (a: Pt, b: Pt, i: number) => [Pt, Pt];
  /** Optional fixed chip position: the arrow runs card → chip → model, so chips don't bunch up near the model. */
  via?: { at: (c: Card, i: number) => Pt; axis: "h" | "v" };
  sats?: boolean;
  /** Where the model's name sits: under the circle, or to its right where chips are below it (d). */
  label?: "below" | "right";
};

const toward = (b: { x: number; y: number; r: number }, a: Pt): Pt => {
  const d = Math.hypot(a[0] - b.x, a[1] - b.y) || 1;
  return [b.x + ((a[0] - b.x) / d) * (b.r + 6), b.y + ((a[1] - b.y) / d) * (b.r + 6)];
};

const BLOB_A = { x: 960, y: 790, r: 150 };

const LAYOUTS: Record<PapersVariant, Layout> = {
  // a: the five first pages in a row, arrows curve down into the model
  a: {
    cards: PAPERS.map((_, i) => ({ cx: 260 + i * 350, cy: 190 + (PAGE.h * 0.85) / 2, s: 0.85, rot: 0 })),
    blob: BLOB_A,
    from: (c) => [c.cx, c.cy + (PAGE.h * c.s) / 2 + 4],
    bend: (a, b) => [[a[0], a[1] + 150], [b[0] + (a[0] - b[0]) * 0.35, b[1] - 170]],
    // feedback round 2: each chip sits half-way between its page and the model's edge (was crammed near the model)
    via: {
      at: (c) => {
        const a: Pt = [c.cx, c.cy + (PAGE.h * c.s) / 2 + 4];
        const e = toward(BLOB_A, a);
        return [a[0] + (e[0] - a[0]) * 0.5, a[1] + (e[1] - a[1]) * 0.5];
      },
      axis: "v",
    },
  },
  // b: pages fanned like a hand of cards on the left, arrows sweep right
  b: {
    cards: PAPERS.map((_, i) => {
      const ang = ((-28 + i * 14) * Math.PI) / 180;
      return { cx: 520 + 560 * Math.sin(ang), cy: 1060 - 560 * Math.cos(ang), s: 0.95, rot: -28 + i * 14 };
    }),
    blob: { x: 1520, y: 580, r: 170 },
    from: (c) => [c.cx + 40, c.cy - 20],
    bend: (a, b) => [[a[0] + 120, a[1]], [b[0] - 140, b[1]]],
    via: { at: (_c, i) => [1110, 330 + i * 125], axis: "h" },
  },
  // c: pages on a ring around the model
  c: {
    cards: PAPERS.map((_, i) => {
      const ang = ((-90 + i * 72) * Math.PI) / 180;
      return { cx: 960 + 580 * Math.cos(ang), cy: 610 + 365 * Math.sin(ang), s: 0.62, rot: 0 };
    }),
    blob: { x: 960, y: 610, r: 130 },
    from: (c) => [c.cx, c.cy],
    bend: (a, b) => [[a[0] + (b[0] - a[0]) * 0.33, a[1] + (b[1] - a[1]) * 0.33 + 20], [a[0] + (b[0] - a[0]) * 0.66, a[1] + (b[1] - a[1]) * 0.66 - 20]],
  },
  // d: the two satellites from frame 02 above, the papers below, everything meets in the model
  d: {
    cards: PAPERS.map((_, i) => ({ cx: 520 + i * 220, cy: 850, s: 0.6, rot: 0 })),
    blob: { x: 960, y: 450, r: 130 },
    from: (c) => [c.cx, c.cy - (PAGE.h * c.s) / 2 - 4],
    bend: (a, b) => [[a[0], a[1] - 60], [b[0] + (a[0] - b[0]) * 0.3, b[1] + 120]],
    via: { at: (c) => [c.cx, 650], axis: "v" },
    sats: true,
    label: "right",
  },
};

const bez = (a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): Pt => {
  const u = 1 - t;
  const f = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * b[k];
  return [f(0), f(1)];
};

export const PapersScene: React.FC<{ variant: PapersVariant; f: number }> = ({ variant, f }) => {
  const L = LAYOUTS[variant];
  const blobIn = interpolate(f, [86, 112], [0, 1], { ...clamp, easing: easeOut });
  const sats = interpolate(f, [0, 20], [0, 1], clamp);
  const P = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const arrows = L.cards.map((c, i) => {
    const a = L.from(c, i);
    if (L.via) {
      // card → chip (eased along the layout's axis), then chip → model edge
      const v = L.via.at(c, i);
      const h = L.via.axis === "h";
      const m: Pt = [(a[0] + v[0]) / 2, (a[1] + v[1]) / 2];
      const k1: Pt = h ? [m[0], a[1]] : [a[0], m[1]];
      const k2: Pt = h ? [m[0], v[1]] : [v[0], m[1]];
      const b = toward(L.blob, v);
      const j1: Pt = h ? [v[0] + (b[0] - v[0]) * 0.5, v[1]] : [v[0], v[1] + (b[1] - v[1]) * 0.5];
      return { d: `M${P(a)} C${P(k1)} ${P(k2)} ${P(v)} C${P(j1)} ${P(j1)} ${P(b)}`, mid: v };
    }
    const [c1, c2] = L.bend(a, [L.blob.x, L.blob.y], i);
    const b = toward(L.blob, c2);
    return { d: `M${P(a)} C${P(c1)} ${P(c2)} ${P(b)}`, mid: bez(a, c1, c2, b, variant === "c" ? 0.5 : 0.55) };
  });
  const satPos = [
    { x: 560, y: 230, s: 0.55, label: "SAR" },
    { x: 1300, y: 260, s: 0.4, label: "Thermal" }, // below the demo timers' corner
  ];
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        {arrows.map((r, i) => {
          const draw = interpolate(f, [40 + i * 6, 72 + i * 6], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
          return (
            <path
              key={i}
              d={r.d}
              fill="none"
              stroke={color.ice300}
              strokeWidth={2}
              strokeOpacity={0.7}
              pathLength={1}
              strokeDasharray={`${draw} 1`}
            />
          );
        })}
        {L.sats &&
          satPos.map((s, i) => (
            <g key={s.label} opacity={sats}>
              <line x1={s.x} y1={s.y + 30} x2={L.blob.x + (i ? 60 : -60)} y2={L.blob.y - L.blob.r + 10} stroke={color.ice300} strokeWidth={2} strokeDasharray="3 9" strokeLinecap="round" opacity={0.7} />
              <Satellite x={s.x} y={s.y} scale={s.s} />
            </g>
          ))}
      </svg>
      {L.sats &&
        satPos.map((s) => (
          <div key={s.label} style={{ position: "absolute", left: s.x + 110 * s.s + 20, top: s.y - 14, ...num, fontSize: 18, color: color.ocean900, background: color.ice300, padding: "4px 9px", borderRadius: 4, opacity: sats }}>
            {s.label}
          </div>
        ))}
      {L.cards.map((c, i) => {
        const k = interpolate(f, [6 + i * 8, 26 + i * 8], [0, 1], { ...clamp, easing: easeOut });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c.cx - PAGE.w / 2,
              top: c.cy - PAGE.h / 2,
              opacity: k,
              transform: `translateY(${((1 - k) * 30).toFixed(1)}px) rotate(${c.rot}deg) scale(${c.s})`,
              boxShadow: `0 8px 22px ${alpha(color.ocean900, 0.5)}`,
            }}
          >
            <PaperPage p={PAPERS[i]!} />
          </div>
        );
      })}
      {arrows.map((r, i) => (
        <Chip key={i} x={r.mid[0]} y={r.mid[1]} icon={PAPERS[i]!.icon} label={PAPERS[i]!.role} k={interpolate(f, [62 + i * 6, 74 + i * 6], [0, 1], { ...clamp, easing: easeOut })} />
      ))}
      <Blob x={L.blob.x} y={L.blob.y} r={L.blob.r} k={blobIn} f={f} />
      <BlobLabel x={L.blob.x} y={L.blob.y} r={L.blob.r} k={blobIn} side={L.label ?? "below"} />
      <Title title="Five papers. One fusion model." />
      <Wordmark />
    </AbsoluteFill>
  );
};

/** Plays once and holds (manifest `once: true`). */
export const Frame03Papers: React.FC<{ variant?: PapersVariant }> = ({ variant = "a" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <PapersScene variant={variant} f={f} />
      <Grain />
    </AbsoluteFill>
  );
};
