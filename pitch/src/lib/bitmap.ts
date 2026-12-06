// Static artwork drawn once per browser tab into a canvas and cached as a blob: URL.
//
// Why (measured 2026-12-06, live deck, Intel Iris Xe, headless Chrome + ANGLE/D3D11): the deck froze for 0.3–2.5 s
// at scene hand-offs. The trace showed GPU raster flushes (RasterDecoderImpl::DoEndRasterCHROMIUM) of that length,
// not JavaScript; hiding every <svg> removed all freezes, hiding <img> removed none. Vector and filter content
// (feTurbulence grain, feGaussianBlur, long paths) is re-rasterized whenever a layer mounts or is invalidated;
// a bitmap is decoded once and then drawn as a texture. Rule (docs/ui/animation-spec.md §7): static decoration
// is a bitmap, only things that move stay vector.
//
// Blob URLs, not data URLs: a big PNG is a multi-MB data-URL string that the browser re-parses for every element
// that uses it.

const cache = new Map<string, string>();

/** Draws `paint` once onto a `w`×`h` canvas (at `res`× pixels) and returns a cached blob: URL of the PNG. */
export const cachedBitmap = (key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void, res = 1): string => {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * res);
  canvas.height = Math.round(h * res);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(res, res);
  paint(ctx);
  const data = atob(canvas.toDataURL("image/png").split(",")[1]!);
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
  cache.set(key, url);
  return url;
};

/** Every bitmap built so far (the deck decodes them before it starts). */
export const allBitmaps = (): string[] => [...cache.values()];
