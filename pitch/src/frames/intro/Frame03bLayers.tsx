import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { baseMap, ICE_BANDS, LAND_FILL, MAP_IMG } from "../../lib/mapImage";
import { Baked, cssLinear } from "../../lib/baked";
import { color, font, FPS, H, W } from "../../lib/theme";
import { Grain, Wordmark } from "../../lib/ui";
import { rng } from "./art";
import { CAM_3B, css, ORIGIN, PERSPECTIVE, planeMatrix, project3, type Cam3 } from "./stage3d";

// Frame 03b (brief §5): angled view of the sea with three glass sheets above it. On a timer the sheets
// fill in: radar only (with a false ice patch where wind roughened the water), + passive microwave
// (the false patch goes), + thermal (edges sharpen), + ship class (go / caution / blocked).
// Mirrors the live context toggle (PLAN.md §5). Schematic map, not data: no numbers.
/** One-shot length (frame 03b no longer loops). */
export const ONCE_03B = Math.round(6.5 * FPS);
/** Sheet heights above the sea plane's sheet level, bottom to top (plane px, scaled with the camera). */
// Spaced so the sheets barely overlap on screen: closer, they read as cutting through each other.
export const Z_3B: [number, number, number] = [0, 560, 1120];
export const SEA_Z = -300;
const SEA = { w: W * 3, h: H * 3 };

// --- schematic ice field on the 1920×1080 sheet
const CELL = 40;
const PATCH = { x: 1290, y: 650 }; // wind-roughened water that radar alone reads as ice
const g2 = (x: number, y: number, cx: number, cy: number, r: number) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r));
const conc = (u: number, v: number, radarOnly: boolean): number => {
  let c =
    0.42 +
    0.34 * Math.sin(u / 260 + 1.3) * Math.cos(v / 190 - 0.4) +
    0.18 * Math.sin(u / 120 + v / 170) +
    0.09 * Math.sin(u / 57 - v / 83) +
    (540 - v) / 1500;
  c -= 0.75 * g2(u, v, PATCH.x, PATCH.y, 170); // open water around the patch
  if (radarOnly) c += 1.1 * g2(u, v, PATCH.x + 20, PATCH.y - 10, 115) * (0.85 + 0.15 * Math.sin(u / 23) * Math.cos(v / 19));
  return Math.max(0, Math.min(1, c));
};
const LAND: [number, number][][] = [
  [[0, 0], [520, 0], [470, 70], [380, 110], [300, 210], [160, 240], [60, 330], [0, 360]],
  [[1920, 1080], [1920, 760], [1830, 790], [1760, 880], [1640, 930], [1560, 1010], [1480, 1080]],
  [[860, 0], [1180, 0], [1130, 60], [1010, 90], [920, 60]],
];
const landPath = LAND.map((p) => p.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("") + "Z").join("");

/** One path per concentration band (merged cells), so a sheet is 4 paths, not 1,300 rects. */
const bandPaths = (radarOnly: boolean) => {
  const out = ICE_BANDS.map(() => "");
  for (let v = 0; v < H; v += CELL)
    for (let u = 0; u < W; u += CELL) {
      const c = conc(u + CELL / 2, v + CELL / 2, radarOnly) * 100;
      const b = [...ICE_BANDS.keys()].reverse().find((k) => c >= ICE_BANDS[k]!.min);
      if (b !== undefined) out[b] += `M${u},${v}h${CELL}v${CELL}h${-CELL}Z`;
    }
  return out;
};
const polarisPaths = () => {
  let blocked = "";
  let caution = "";
  for (let v = 0; v < H; v += CELL)
    for (let u = 0; u < W; u += CELL) {
      const c = conc(u + CELL / 2, v + CELL / 2, false);
      const cell = `M${u},${v}h${CELL}v${CELL}h${-CELL}Z`;
      if (c >= 0.85) blocked += cell;
      else if (c >= 0.6) caution += cell;
    }
  return { blocked, caution };
};

/** A full-sheet layer whose opacity animates as a CSS (compositor) property. Not mounted while invisible. */
const Layer: React.FC<{ opacity?: number; children: React.ReactNode }> = ({ opacity = 1, children }) =>
  opacity <= 0.001 ? null : <div style={{ position: "absolute", inset: 0, opacity, willChange: "opacity" }}>{children}</div>;

const fillPaths = (ctx: CanvasRenderingContext2D, paths: string[]) =>
  paths.forEach((d, k) => {
    ctx.fillStyle = ICE_BANDS[k]!.fill;
    ctx.fill(new Path2D(d));
  });

/** The radar map's band layers: sharp at full size, blurred at half size (the blur hides it). */
const Bands: React.FC<{ radarOnly: boolean; blurred: boolean }> = ({ radarOnly, blurred }) => (
  <Baked
    id={`3b-bands-${radarOnly ? "radar" : "fixed"}-${blurred ? "soft" : "sharp"}`}
    res={blurred ? 0.5 : 1}
    paint={(ctx) => {
      if (blurred) ctx.filter = "blur(3.5px)"; // = stdDeviation 7 in sheet units, at half size
      fillPaths(ctx, bandPaths(radarOnly));
    }}
  />
);

const paintPolaris = (ctx: CanvasRenderingContext2D) => {
  const pol = polarisPaths();
  const tile = document.createElement("canvas");
  tile.width = tile.height = 22;
  const t = tile.getContext("2d")!;
  t.strokeStyle = color.danger;
  t.lineWidth = 3.5;
  t.stroke(new Path2D("M-4,26 L26,-4 M-4,4 L4,-4 M18,26 L26,18"));
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
  ctx.fill(new Path2D(pol.caution));
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = color.danger;
  ctx.fill(new Path2D(pol.blocked));
};

const paintLand = (ctx: CanvasRenderingContext2D) => {
  const land = new Path2D(landPath);
  ctx.fillStyle = LAND_FILL;
  ctx.fill(land);
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = color.ice500;
  ctx.lineWidth = 3;
  ctx.stroke(land);
};

const paintFalseIce = (ctx: CanvasRenderingContext2D) => {
  ctx.translate(PATCH.x + 20, PATCH.y - 10);
  ctx.strokeStyle = color.danger;
  ctx.lineWidth = 10;
  ctx.setLineDash([30, 20]);
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color.danger;
  ctx.beginPath();
  ctx.arc(190, -150, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color.ice100;
  ctx.font = `600 96px ${font.sans}`;
  ctx.textAlign = "center";
  ctx.fillText("?", 190, -118);
};

/**
 * Bottom sheet: the radar ice map, corrected step by step. Built as static canvas layers that only cross-fade
 * (blurred ↔ sharp, radar ↔ corrected), so nothing is re-rastered per frame and the GPU memory stays fixed.
 */
const RadarMap: React.FC<{ falseIce: number; blur: number; polaris: number }> = ({ falseIce, blur, polaris }) => {
  const soft = Math.min(1, blur / 7); // 1 = fully blurred (radar only), 0 = sharp (with thermal)
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: color.ocean700 }} />
      <Layer opacity={(1 - falseIce) * soft}>
        <Bands radarOnly={false} blurred />
      </Layer>
      <Layer opacity={(1 - falseIce) * (1 - soft)}>
        <Bands radarOnly={false} blurred={false} />
      </Layer>
      <Layer opacity={falseIce * soft}>
        <Bands radarOnly blurred />
      </Layer>
      <Layer opacity={falseIce * (1 - soft)}>
        <Bands radarOnly blurred={false} />
      </Layer>
      <Layer opacity={polaris}>
        <Baked id="3b-polaris" paint={paintPolaris} />
      </Layer>
      <Layer>
        <Baked id="3b-land" paint={paintLand} />
      </Layer>
      {/* the false ice: a red question mark over the patch */}
      <Layer opacity={falseIce}>
        <Baked id="3b-false-ice" paint={paintFalseIce} text />
      </Layer>
    </>
  );
};

/** Middle sheet: passive microwave sees concentration through anything, but in coarse pixels. */
const Microwave: React.FC = () => (
  <Baked
    id="3b-microwave"
    res={0.5}
    paint={(ctx) => {
      ctx.fillStyle = color.ice300;
      for (let v = 0; v < H; v += 180)
        for (let u = 0; u < W; u += 160) {
          let sum = 0;
          for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) sum += conc(u + 20 + a * 40, v + 22 + b * 45, false);
          ctx.globalAlpha = 0.06 + (sum / 16) * 0.42;
          ctx.beginPath();
          ctx.roundRect(u + 3, v + 3, 154, 174, 6);
          ctx.fill();
        }
    }}
  />
);

/** Top sheet: surface temperature as isotherms (melting edges run warm). */
const Thermal: React.FC = () => (
  <Baked
    id="3b-thermal"
    paint={(ctx) => {
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.65;
      for (let k = 0; k < 7; k++) {
        const v0 = 90 + k * 150;
        const d = Array.from({ length: 49 }, (_, i) => {
          const u = i * 40;
          const v = v0 + 46 * Math.sin(u / 280 + k * 0.9) + 22 * Math.sin(u / 110 - k);
          return `${i ? "L" : "M"}${u},${v.toFixed(1)}`;
        }).join("");
        ctx.strokeStyle = k % 2 ? color.ice300 : color.ice100;
        ctx.stroke(new Path2D(d));
      }
    }}
  />
);

/** The glint that passes over a sheet: a soft diagonal band, drawn small and stretched (it has no detail). */
const Shimmer: React.FC<{ opacity: number }> = ({ opacity }) => (
  <Baked
    id="3b-shimmer"
    res={0.1}
    style={{ opacity, willChange: "opacity" }}
    paint={(ctx) => {
      ctx.fillStyle = cssLinear(ctx, W, H, 115, [
        [0.4, "rgba(242,247,250,0)"],
        [0.5, "rgba(242,247,250,1)"],
        [0.6, "rgba(242,247,250,0)"],
      ]);
      ctx.fillRect(0, 0, W, H);
    }}
  />
);

/** The sea shows at about 0.4× on screen, so a third of its size is plenty. */
const SEA_RES = 1 / 3;

/** The sea below the sheets, seen from above: floes on a seamless 600 px tile, one tile wider than the sea. */
const SeaPlane: React.FC = () => (
  <Baked
    id="3b-sea"
    res={SEA_RES}
    width={SEA.w + 600}
    height={SEA.h}
    paint={(ctx) => {
      const r = rng(77);
      const floes = Array.from({ length: 22 }, () => {
        const cx = r() * 600;
        const cy = r() * 600;
        const size = 12 + r() * 34;
        const k = 5 + Math.floor(r() * 4);
        const pts = Array.from({ length: k }, (_, j) => {
          const a = ((j + (r() - 0.5) * 0.6) / k) * Math.PI * 2;
          const rr = size * (0.55 + r() * 0.45);
          return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as const;
        });
        return { pts, fill: r() > 0.4 ? color.ice100 : color.ice300 };
      });
      ctx.fillStyle = color.ocean700;
      ctx.fillRect(0, 0, SEA.w + 600, SEA.h);
      ctx.globalAlpha = 0.5;
      // the tile drawn by hand at every 600 px offset, starting one tile up and left so floes cross the edges
      for (let ty = -600; ty < SEA.h; ty += 600)
        for (let tx = -600; tx < SEA.w + 600; tx += 600)
          for (const f of floes) {
            ctx.fillStyle = f.fill;
            ctx.beginPath();
            f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(tx + x, ty + y) : ctx.moveTo(tx + x, ty + y)));
            ctx.closePath();
            ctx.fill();
          }
    }}
  />
);

/** The sea's edge fade: transparent in the middle, ocean at the rim. Smooth, so drawn at a tenth of its size. */
const SeaFade: React.FC = () => (
  <Baked
    id="3b-sea-fade"
    res={0.1}
    width={SEA.w + 1200}
    height={SEA.h}
    paint={(ctx) => {
      const rx = SEA.w / 2;
      const ry = SEA.h / 2;
      ctx.translate(600 + rx, ry);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0.3, "rgba(11,29,46,0)");
      g.addColorStop(0.7, color.ocean900);
      ctx.fillStyle = g;
      ctx.fillRect(-600 - rx, -rx, SEA.w + 1200, 2 * rx);
    }}
  />
);

const plane = (m: number[], w: number, h: number): React.CSSProperties => ({
  position: "absolute",
  left: 0,
  top: 0,
  width: w,
  height: h,
  transformOrigin: "0 0",
  transform: css(m),
  backfaceVisibility: "hidden",
  willChange: "transform",
});

export type LayersState = {
  t: number; // phase (0..1) for drift, bob and shimmer
  cam?: Cam3;
  z?: [number, number, number];
  sea?: number; // sea plane opacity
  sheets?: number; // glass sheets opacity
  upper?: number; // opacity of the two upper sheets and the bottom sheet's border (3b → 4 merges them away)
  wm?: boolean;
  bob?: number; // 0 = sheets hold still (for exact hand-offs)
  step2?: number; // + microwave
  step3?: number; // + thermal
  step4?: number; // + POLARIS
  falseIce?: number;
  mapImg?: number; // bottom sheet → frame 04 map
  text?: number;
};

/** Screen anchors (right-edge middle of each sheet), for labels. */
export const sheetAnchors = (cam: Cam3, z: [number, number, number]) => z.map((zi) => project3(planeMatrix(cam, W, H, zi), W, H * 0.5));

export const LayersScene: React.FC<LayersState> = ({
  t,
  cam = CAM_3B,
  z = Z_3B,
  sea = 1,
  sheets = 1,
  upper = 1,
  wm = true,
  bob = 1,
  step2 = 0,
  step3 = 0,
  step4 = 0,
  falseIce = 1,
  mapImg = 0,
  text = 1,
}) => {
  // bob: each sheet one slow cycle per loop, phase-shifted; shimmer passes bottom to top
  const zz = z.map((zi, i) => zi + bob * 10 * Math.sin(2 * Math.PI * (t + i * 0.18)) - bob * 10 * Math.sin(2 * Math.PI * i * 0.18)) as [number, number, number];
  const shimmer = (i: number) => {
    const k = (t - i * 0.12 + 1) % 1; // 0..1
    return interpolate(k, [0, 0.12, 0.3], [0, 0.22, 0], { extrapolateRight: "clamp" }) * bob;
  };
  const seaM = planeMatrix(cam, SEA.w, SEA.h, SEA_Z);
  const m = zz.map((zi) => planeMatrix(cam, W, H, zi));
  const anchors = sheetAnchors(cam, zz);
  const glass = (i: number, tint: string, a: number): React.CSSProperties => ({
    ...plane(m[i]!, W, H),
    background: tint,
    border: `4px solid rgba(201,220,230,${(0.55 * a).toFixed(3)})`,
    boxSizing: "border-box",
    opacity: sheets,
  });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <AbsoluteFill style={{ perspective: PERSPECTIVE, perspectiveOrigin: `${ORIGIN[0]}px ${ORIGIN[1]}px`, overflow: "hidden" }}>
        {/* The sea: floes and edge fade are two sibling planes with the same matrix. The floes drift by a
            plane-local translate (one 600 px tile per loop, seamless) and the fade stays put, so the browser
            only moves rastered layers. (A mask, or a moving child inside one 3D plane, re-rasters 5760×3240 px
            per frame in the live deck.) */}
        <AbsoluteFill style={{ perspective: PERSPECTIVE, perspectiveOrigin: `${ORIGIN[0]}px ${ORIGIN[1]}px`, opacity: sea }}>
          <div style={{ ...plane(seaM, SEA.w + 600, SEA.h), transform: `${css(seaM)} translateX(${(-600 * t).toFixed(2)}px)` }}>
            <SeaPlane />
          </div>
          <div style={{ ...plane(seaM, SEA.w + 1200, SEA.h), transform: `${css(seaM)} translateX(-600px)` }}>
            <SeaFade />
          </div>
        </AbsoluteFill>
        {/* bottom sheet: the map */}
        <div style={{ ...glass(0, "transparent", upper), overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0 }}>
            <RadarMap falseIce={falseIce} blur={7 * (1 - step3)} polaris={step4} />
          </div>
          {/* 3b → 4: the sheet becomes frame 04's real map */}
          {mapImg > 0 && <Img src={baseMap("stale")} style={{ ...MAP_IMG, opacity: mapImg }} />}
          <Shimmer opacity={shimmer(0)} />
        </div>
        <div style={{ ...glass(1, `rgba(143,179,199,${(0.1 + 0.08 * step2).toFixed(3)})`, 1), opacity: sheets * upper }}>
          <div style={{ position: "absolute", inset: 0, opacity: step2, willChange: "opacity" }}>
            <Microwave />
          </div>
          <Shimmer opacity={shimmer(1)} />
        </div>
        <div style={{ ...glass(2, `rgba(201,220,230,${(0.08 + 0.06 * step3).toFixed(3)})`, 1), opacity: sheets * upper }}>
          <div style={{ position: "absolute", inset: 0, opacity: step3, willChange: "opacity" }}>
            <Thermal />
          </div>
          <Shimmer opacity={shimmer(2)} />
        </div>
      </AbsoluteFill>
      <LayerLabels anchors={anchors} cam={cam} z={zz} text={text} step2={step2} step3={step3} step4={step4} />
      {wm && <Wordmark />}
    </AbsoluteFill>
  );
};

const STEP: React.CSSProperties = { fontFamily: font.sans, fontWeight: 600, fontSize: 28, color: color.text, whiteSpace: "nowrap" };

/** Label column: right of every sheet corner, so no label sits on a sheet. */
const labelX = (cam: Cam3, z: number[]) =>
  Math.max(...z.flatMap((zi) => [0, H].map((v) => project3(planeMatrix(cam, W, H, zi), W, v)[0]))) + 60;

const LayerLabels: React.FC<{ anchors: [number, number][]; cam: Cam3; z: number[]; text: number; step2: number; step3: number; step4: number }> = ({ anchors, cam, z, text, step2, step3, step4 }) => {
  const x = labelX(cam, z);
  const shipA = project3(planeMatrix(cam, W, H, z[0]!), W, H * 0.85);
  const rows: { a: [number, number]; on: number; title: string; sub: string; dy?: number }[] = [
    { a: anchors[0]!, on: 1, title: "radar (Sentinel-1)", sub: "rough water reads as ice" },
    { a: anchors[1]!, on: step2, title: "+ passive microwave (AMSR2)", sub: "the false ice goes" },
    { a: anchors[2]!, on: step3, title: "+ thermal (surface temperature)", sub: "edges sharpen" },
  ];
  return (
    <AbsoluteFill style={{ opacity: text }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {rows.map((r, i) => (
          <g key={i} opacity={r.on}>
            <circle cx={r.a[0]} cy={r.a[1]} r={5} fill={color.ice100} />
            <line x1={r.a[0]} y1={r.a[1]} x2={x - 14} y2={r.a[1]} stroke={color.ice300} strokeWidth={1.5} />
          </g>
        ))}
      </svg>
      {rows.map((r, i) => (
        <div key={i} style={{ position: "absolute", left: x + (1 - r.on) * 40, top: r.a[1] - 22, opacity: r.on }}>
          <div style={STEP}>{r.title}</div>
        </div>
      ))}
      {/* step 4 colours the bottom map itself: its label points at that sheet, lower down its right edge */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: step4 }}>
        <circle cx={shipA[0]} cy={shipA[1]} r={5} fill={color.ice100} />
        <line x1={shipA[0]} y1={shipA[1]} x2={x - 14} y2={shipA[1]} stroke={color.ice300} strokeWidth={1.5} />
      </svg>
      <div style={{ position: "absolute", left: x + (1 - step4) * 40, top: shipA[1] - 22, opacity: step4 }}>
        <div style={STEP}>+ ship class (POLARIS)</div>
        <div style={{ display: "flex", gap: 18, marginTop: 8, fontFamily: font.sans, fontSize: 18, color: color.ice300 }}>
          <span>
            <Swatch fill={color.ocean700} /> go
          </span>
          <span>
            <Swatch hatch /> caution
          </span>
          <span>
            <Swatch fill={color.danger} /> blocked
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Swatch: React.FC<{ fill?: string; hatch?: boolean }> = ({ fill, hatch }) => (
  <span
    style={{
      display: "inline-block",
      width: 20,
      height: 14,
      borderRadius: 2,
      marginRight: 4,
      verticalAlign: -1,
      border: `1px solid ${color.ice500}`,
      background: hatch ? `repeating-linear-gradient(135deg, ${color.danger} 0 2px, transparent 2px 6px)` : fill,
    }}
  />
);

/** Step timing for the one-shot clip: the layers add up one by one, then the full stack holds. */
export const stepsAt = (sec: number) => {
  const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  return {
    step2: interpolate(sec, [1.2, 1.8], [0, 1], c),
    step3: interpolate(sec, [2.8, 3.4], [0, 1], c),
    step4: interpolate(sec, [4.4, 5.0], [0, 1], c),
    falseIce: 1 - interpolate(sec, [1.5, 2.3], [0, 1], c),
  };
};

/** Frame 03b plays once (no loop) and holds the full stack; the bob settles to rest so 03b → 04 starts still. */
export const Frame03bLayers: React.FC = () => {
  const frame = useCurrentFrame();
  const bob = interpolate(frame, [ONCE_03B - 45, ONCE_03B - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <LayersScene t={frame / ONCE_03B} bob={bob} {...stepsAt(frame / FPS)} />
      <Grain />
    </AbsoluteFill>
  );
};
