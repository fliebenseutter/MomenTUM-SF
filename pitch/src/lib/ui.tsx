import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { cachedBitmap } from "./bitmap";
import { scene } from "./scene";
import { ChalkLogo } from "./ChalkLogo";
import { color, H, num, typeset, W } from "./theme";

/**
 * Grey per-pixel noise, drawn once (seeded, so every render matches). Replaces an SVG feTurbulence filter that was
 * re-rasterized in every scene layer and froze the live deck (lib/bitmap.ts).
 */
export const grainBitmap = () =>
  cachedBitmap("grain", W, H, (ctx) => {
    const img = ctx.createImageData(W, H);
    let s = 7;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s + 0x6d2b79f5) | 0; // mulberry32
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      const v = 64 + ((((t ^ (t >>> 14)) >>> 0) / 4294967296) * 128) | 0; // mid-greys, like fractal noise
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });

/** Static paper grain over everything (static, so loops stay seamless). */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.09 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity }}>
    <Img src={grainBitmap()} style={{ width: W, height: H, display: "block" }} />
  </AbsoluteFill>
);

/** Dark edge fade, so the map sits inside the frame like an illustration. */
export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse 75% 70% at 38% 55%, transparent 55%, ${color.ocean900}cc 100%)`,
    }}
  />
);

/** Partner lockup, top right of every frame: "dromos" | Chalk wordmark (spec §5). */
export const Wordmark: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <div style={{ position: "absolute", top: 54, right: 70, display: "flex", alignItems: "center", gap: 18, opacity }}>
    <div style={{ ...typeset.label, fontSize: 34, letterSpacing: "-0.04em", color: color.text, lineHeight: 1, marginTop: -6 }}>dromos</div>
    <div style={{ width: 1, height: 30, background: color.ice500 }} />
    <ChalkLogo height={25} fill={color.text} />
  </div>
);

/** Chalk's section badge: mono uppercase on a flat green pill ("WHY CHALK" on chalk.ai). */
export const Eyebrow: React.FC<{ children: React.ReactNode; tone?: string; style?: React.CSSProperties }> = ({ children, tone = color.accent, style }) => (
  <div style={{ display: "inline-block", ...typeset.eyebrow, fontSize: 16, lineHeight: 1.2, color: tone, background: color.badge, padding: "8px 14px", ...style }}>
    {children}
  </div>
);

/** Headline, top left. One short spoken-style sentence (spec §4); the eyebrow is optional and only for datelines. */
export const Title: React.FC<{ kicker?: string; title: string; opacity?: number }> = ({ kicker, title, opacity = 1 }) => (
  <div style={{ position: "absolute", top: kicker ? 46 : 60, left: 70, opacity }}>
    {kicker && <Eyebrow style={{ marginBottom: 14 }}>{kicker}</Eyebrow>}
    <div style={{ ...typeset.display, fontSize: 48, lineHeight: 1.17, color: color.text }}>{title}</div>
  </div>
);

/**
 * Honesty tag (docs/hackathon/PLAN.md §5). Synthetic fixtures get a loud "illustrative" tag; real data gets its
 * source credits, one per ice input (prepare-data: Copernicus Marine requires "E.U. Copernicus Marine Service
 * Information", OSI SAF "Copyright EUMETSAT"; the AI model credits AI4Arctic / Sentinel-1).
 */
export const DataTag: React.FC<{ text?: string; opacity?: number }> = ({ text, opacity = 1 }) => {
  const credit = (scene.ice.credit || scene.ice.source).split(" · ").join(" | "); // no centre dots on screen
  const label =
    text ??
    (scene.synthetic
      ? "Synthetic fixture, illustrative, not a result"
      : `Ice: ${credit}`); // credit line only (spec §4); model version and routing stack are in the README
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        bottom: 44,
        ...num,
        color: scene.synthetic ? color.ocean900 : color.ice300,
        background: scene.synthetic ? color.ice300 : "transparent",
        padding: "6px 12px",
        borderRadius: 4,
        maxWidth: 760,
        whiteSpace: "pre-line",
        lineHeight: 1.35,
        fontSize: scene.synthetic ? 16 : 14,
        letterSpacing: 0.5,
        opacity,
      }}
    >
      {label}
    </div>
  );
};

export const fmt = (v: number | null | undefined, digits = 0): string =>
  v === null || v === undefined || Number.isNaN(v)
    ? "—"
    : v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const signed = (v: number | null, digits = 0): string =>
  v === null ? "—" : `${v > 0 ? "+" : v < 0 ? "−" : "±"}${fmt(Math.abs(v), digits)}`;

/** Seamless-loop helpers: t in [0,1) over the loop. */
export const wave = (t: number, cycles = 1) => Math.sin(2 * Math.PI * cycles * t);
