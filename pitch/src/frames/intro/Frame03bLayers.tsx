import React, { useMemo } from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { baseMap, ICE_BANDS, LAND_FILL, MAP_IMG } from "../../lib/mapImage";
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

/** A full-sheet SVG layer whose opacity animates as a CSS (compositor) property, not inside the SVG. */
const Layer: React.FC<{ opacity?: number; children: React.ReactNode }> = ({ opacity = 1, children }) =>
  opacity <= 0.001 ? null : (
    <div style={{ position: "absolute", inset: 0, opacity, willChange: "opacity" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {children}
      </svg>
    </div>
  );

/**
 * Bottom sheet: the radar ice map, corrected step by step. Built as static layers that only cross-fade
 * (blurred ↔ sharp, radar ↔ corrected), so the live deck rasters each layer once instead of re-running
 * a blur filter every frame.
 */
const RadarMap: React.FC<{ falseIce: number; blur: number; polaris: number }> = ({ falseIce, blur, polaris }) => {
  const radar = useMemo(() => bandPaths(true), []);
  const fixed = useMemo(() => bandPaths(false), []);
  const pol = useMemo(polarisPaths, []);
  const soft = Math.min(1, blur / 7); // 1 = fully blurred (radar only), 0 = sharp (with thermal)
  const bands = (paths: string[], blurred: boolean) => (
    <>
      {blurred && (
        <defs>
          <filter id="soft3b" x="-5%" y="-5%" width="110%" height="110%">
            <feGaussianBlur stdDeviation={7} />
          </filter>
        </defs>
      )}
      <g filter={blurred ? "url(#soft3b)" : undefined}>
        {paths.map((d, k) => (
          <path key={k} d={d} fill={ICE_BANDS[k]!.fill} />
        ))}
      </g>
    </>
  );
  return (
    <>
      <Layer>
        <rect width={W} height={H} fill={color.ocean700} />
      </Layer>
      <Layer opacity={(1 - falseIce) * soft}>{bands(fixed, true)}</Layer>
      <Layer opacity={(1 - falseIce) * (1 - soft)}>{bands(fixed, false)}</Layer>
      <Layer opacity={falseIce * soft}>{bands(radar, true)}</Layer>
      <Layer opacity={falseIce * (1 - soft)}>{bands(radar, false)}</Layer>
      <Layer opacity={polaris}>
        <defs>
          <pattern id="hatch3b" width={22} height={22} patternUnits="userSpaceOnUse">
            <path d="M-4,26 L26,-4 M-4,4 L4,-4 M18,26 L26,18" stroke={color.danger} strokeWidth={3.5} />
          </pattern>
        </defs>
        <path d={pol.caution} fill="url(#hatch3b)" opacity={0.75} />
        <path d={pol.blocked} fill={color.danger} opacity={0.6} />
      </Layer>
      <Layer>
        <path d={landPath} fill={LAND_FILL} stroke={color.ice500} strokeWidth={3} strokeOpacity={0.5} />
      </Layer>
      {/* the false ice: a red question mark over the patch */}
      <Layer opacity={falseIce}>
        <g transform={`translate(${PATCH.x + 20},${PATCH.y - 10})`}>
          <circle r={210} fill="none" stroke={color.danger} strokeWidth={10} strokeDasharray="30 20" />
          <circle cx={190} cy={-150} r={72} fill={color.danger} />
          <text x={190} y={-118} textAnchor="middle" fontFamily={font.sans} fontWeight={600} fontSize={96} fill={color.ice100}>
            ?
          </text>
        </g>
      </Layer>
    </>
  );
};

/** Middle sheet: passive microwave sees concentration through anything, but in coarse pixels. */
const Microwave: React.FC = () => {
  const cells = useMemo(() => {
    const out: { u: number; v: number; c: number }[] = [];
    for (let v = 0; v < H; v += 180)
      for (let u = 0; u < W; u += 160) {
        let sum = 0;
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) sum += conc(u + 20 + a * 40, v + 22 + b * 45, false);
        out.push({ u, v, c: sum / 16 });
      }
    return out;
  }, []);
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {cells.map(({ u, v, c }) => (
        <rect key={`${u}-${v}`} x={u + 3} y={v + 3} width={154} height={174} rx={6} fill={color.ice300} opacity={0.06 + c * 0.42} />
      ))}
    </svg>
  );
};

/** Top sheet: surface temperature as isotherms (melting edges run warm). */
const Thermal: React.FC = () => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: 7 }, (_, k) => {
      const v0 = 90 + k * 150;
      const d = Array.from({ length: 49 }, (_, i) => {
        const u = i * 40;
        const v = v0 + 46 * Math.sin(u / 280 + k * 0.9) + 22 * Math.sin(u / 110 - k);
        return `${i ? "L" : "M"}${u},${v.toFixed(1)}`;
      }).join("");
      return <path key={k} d={d} fill="none" stroke={k % 2 ? color.ice300 : color.ice100} strokeWidth={5} opacity={0.65} />;
    })}
  </svg>
);

/** The sea below the sheets, seen from above: floes drifting on a seamless tile. */
const SeaPlane: React.FC = () => {
  const floes = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 22 }, () => {
      const cx = r() * 600;
      const cy = r() * 600;
      const size = 12 + r() * 34;
      const k = 5 + Math.floor(r() * 4);
      const pts = Array.from({ length: k }, (_, j) => {
        const a = ((j + (r() - 0.5) * 0.6) / k) * Math.PI * 2;
        const rr = size * (0.55 + r() * 0.45);
        return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
      });
      return { pts: pts.join(" "), fill: r() > 0.4 ? color.ice100 : color.ice300 };
    });
  }, []);
  return (
    // Static pattern, one tile wider than the sea; the drift is applied by the caller as a transform.
    <svg width={SEA.w + 600} height={SEA.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <pattern id="floes3b" width={600} height={600} patternUnits="userSpaceOnUse">
          {floes.map((f, i) => (
            <polygon key={i} points={f.pts} fill={f.fill} opacity={0.5} />
          ))}
          {/* copies across the tile edge so floes don't clip */}
          {floes.map((f, i) => (
            <polygon key={`b${i}`} points={f.pts} transform="translate(-600,0)" fill={f.fill} opacity={0.5} />
          ))}
          {floes.map((f, i) => (
            <polygon key={`c${i}`} points={f.pts} transform="translate(0,-600)" fill={f.fill} opacity={0.5} />
          ))}
          {floes.map((f, i) => (
            <polygon key={`d${i}`} points={f.pts} transform="translate(-600,-600)" fill={f.fill} opacity={0.5} />
          ))}
        </pattern>
      </defs>
      <rect width={SEA.w + 600} height={SEA.h} fill={color.ocean700} />
      <rect width={SEA.w + 600} height={SEA.h} fill="url(#floes3b)" />
    </svg>
  );
};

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
          <div
            style={{
              ...plane(seaM, SEA.w + 1200, SEA.h),
              transform: `${css(seaM)} translateX(-600px)`,
              background: `radial-gradient(ellipse ${SEA.w / 2}px ${SEA.h / 2}px at ${600 + SEA.w / 2}px 50%, transparent 30%, ${color.ocean900} 70%)`,
            }}
          />
        </AbsoluteFill>
        {/* bottom sheet: the map */}
        <div style={{ ...glass(0, "transparent", upper), overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0 }}>
            <RadarMap falseIce={falseIce} blur={7 * (1 - step3)} polaris={step4} />
          </div>
          {/* 3b → 4: the sheet becomes frame 04's real map */}
          {mapImg > 0 && <Img src={baseMap("stale")} style={{ ...MAP_IMG, opacity: mapImg }} />}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, transparent 40%, #F2F7FA 50%, transparent 60%)", willChange: "opacity", opacity: shimmer(0) }} />
        </div>
        <div style={{ ...glass(1, `rgba(143,179,199,${(0.1 + 0.08 * step2).toFixed(3)})`, 1), opacity: sheets * upper }}>
          <div style={{ position: "absolute", inset: 0, opacity: step2, willChange: "opacity" }}>
            <Microwave />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, transparent 40%, #F2F7FA 50%, transparent 60%)", willChange: "opacity", opacity: shimmer(1) }} />
        </div>
        <div style={{ ...glass(2, `rgba(201,220,230,${(0.08 + 0.06 * step3).toFixed(3)})`, 1), opacity: sheets * upper }}>
          <div style={{ position: "absolute", inset: 0, opacity: step3, willChange: "opacity" }}>
            <Thermal />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, transparent 40%, #F2F7FA 50%, transparent 60%)", willChange: "opacity", opacity: shimmer(2) }} />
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
