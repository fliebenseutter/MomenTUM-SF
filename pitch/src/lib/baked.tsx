// Static pictures drawn once into a fixed-size <canvas> instead of SVG or CSS gradients.
//
// Why: Chrome rasters an SVG or gradient layer at device pixels. On a 250 % display a full-sheet layer is about
// 4800×2700 px (≈ 50 MB), and the 03b stack had ~15 of them, up to three copies mounted at once in the deck.
// That ran over the GPU budget and Chrome left parts of frames 03 and 03b unpainted (2026-12-06). A canvas is
// one texture at its own size, whatever the display scale, so a 1920×1080 canvas is 8 MB everywhere.
import React, { useLayoutEffect, useRef } from "react";
import { H, W } from "./theme";

const cache = new Map<string, HTMLCanvasElement>();

/** Draws once per key at w×h px; `paint` draws in sheet units (W×H), already scaled to the canvas. */
const bake = (key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void, sw: number, sh: number) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.scale(w / sw, h / sh);
  paint(ctx);
  cache.set(key, c);
  return c;
};

export type BakedProps = {
  /** Cache key: the same key must always mean the same picture. */
  id: string;
  paint: (ctx: CanvasRenderingContext2D) => void;
  /** Canvas resolution as a share of the display size (0.5 = half; fine for blurred or tiny-on-screen pictures). */
  res?: number;
  /** Display size in sheet units (default W×H). */
  width?: number;
  height?: number;
  /** Redraw once web fonts have loaded (for pictures with text). */
  text?: boolean;
  style?: React.CSSProperties;
};

export const Baked: React.FC<BakedProps> = ({ id, paint, res = 1, width = W, height = H, text = false, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = Math.round(width * res);
  const h = Math.round(height * res);
  useLayoutEffect(() => {
    const put = () => {
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bake(id, w, h, paint, width, height), 0, 0);
    };
    put();
    if (text && document.fonts.status !== "loaded") {
      document.fonts.ready.then(() => {
        cache.delete(id);
        put();
      });
    }
    // paint is keyed by id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, w, h, width, height, text]);
  return <canvas ref={ref} width={w} height={h} style={{ position: "absolute", left: 0, top: 0, width, height, ...style }} />;
};

/** CSS-like linear gradient across a w×h box at `deg` (0 = to top, clockwise), stops as [offset, color]. */
export const cssLinear = (ctx: CanvasRenderingContext2D, w: number, h: number, deg: number, stops: [number, string][]) => {
  const a = (deg * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const len = Math.abs(w * dx) + Math.abs(h * dy);
  const g = ctx.createLinearGradient(w / 2 - (dx * len) / 2, h / 2 - (dy * len) / 2, w / 2 + (dx * len) / 2, h / 2 + (dy * len) / 2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
};
