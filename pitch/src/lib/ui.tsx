import React from "react";
import { AbsoluteFill } from "remotion";
import { scene } from "./scene";
import { ChalkLogo } from "./logos";
import { Baked } from "./baked";
import { color, font, H, num, W } from "./theme";

/** Static paper grain over everything (static, so loops stay seamless). */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.09 }) => (
  // A seeded noise canvas, not an SVG turbulence filter: the filter rastered at device pixels (≈ 50 MB per
  // mounted clip on a 250 % display), and the deck mounts up to four clips at once (see lib/baked.tsx).
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity }}>
    <Baked id="grain" paint={paintGrain} />
  </AbsoluteFill>
);

const paintGrain = (ctx: CanvasRenderingContext2D) => {
  const img = ctx.createImageData(W, H);
  let seed = 7;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const v = (seed >>> 24) & 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 128 + (v >> 1);
  }
  ctx.putImageData(img, 0, 0);
};

/** Dark edge fade, so the map sits inside the frame like an illustration. */
export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse 75% 70% at 38% 55%, transparent 55%, ${color.ocean900}cc 100%)`,
    }}
  />
);

/** Top right of every frame: dromos and the Chalk logo (storyboard 2026-12-06). */
export const Wordmark: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <div style={{ position: "absolute", top: 50, right: 70, display: "flex", alignItems: "center", gap: 22, opacity }}>
    <div style={{ fontFamily: font.sans, fontWeight: 600, fontSize: 34, letterSpacing: -0.5, color: color.ice300, lineHeight: 1 }}>dromos</div>
    <div style={{ width: 1.5, height: 30, background: color.ice500, opacity: 0.6 }} />
    <ChalkLogo height={26} color={color.ice300} />
  </div>
);

/**
 * Headlines are spoken, not shown (storyboard 2026-12-06: almost no text on screen). The component stays, so
 * the frames keep their call sites and the wording stays in the code as a cue for the speaker script.
 */
export const Title: React.FC<{ kicker: string; title: string; opacity?: number }> = () => null;

/**
 * Honesty tag (PLAN.md §5). Synthetic fixtures get a loud "illustrative" tag; real data gets its
 * source credits, one per ice input (prepare-data: Copernicus Marine requires "E.U. Copernicus Marine Service
 * Information", OSI SAF "Copyright EUMETSAT"; the AI model credits AI4Arctic / Sentinel-1).
 */
export const DataTag: React.FC<{ text?: string; opacity?: number }> = ({ text, opacity = 1 }) => {
  const credit = scene.ice.credit || scene.ice.source;
  const label =
    text ??
    (scene.synthetic
      ? "Synthetic fixture · illustrative, not a result"
      : `Ice: ${credit}
${scene.ice.model_version} · routes: PolarRoute + IMO POLARIS`);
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
