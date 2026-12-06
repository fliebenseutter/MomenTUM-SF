import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ChalkLogo } from "../lib/logos";
import { baseMap } from "../lib/mapImage";
import { viewAt, ZOOM } from "../lib/projection";
import { color, font, H, LOOP, num, W } from "../lib/theme";
import { Grain, Wordmark } from "../lib/ui";

// Frame 04b (storyboard 2026-12-06): what Chalk really does in dromos, as one pipeline, no numbers.
//   train      the U-Net ice model, in a Chalk Sandbox on an H100   (scripts/ws_a/launch_training.py)
//   fan-out    one Sandbox per route job: date × ship class          (scripts/ws_b/launch_routes.py)
//   route API  a Chalk ScalingGroup serves the routes                (scripts/ws_b/deploy_route_api.py)
// The tiles are the route jobs; they are cut from the map area of the zoomed route view (frame 05).
const COLS = 5;
const ROWS = 3;

const TRAIN = { x: 110, y: 520, w: 260, h: 150 };
const API = { x: 1480, y: 545, w: 230, h: 100 };
const SHIP = { x: 1815, y: 595 };
const GRID = { cx: 925, cy: 595, w: 820 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const SRC = { x: -ZOOM.tx / ZOOM.s, y: -ZOOM.ty / ZOOM.s, w: W / ZOOM.s, h: H / ZOOM.s };

/**
 * Tile geometry for split s (0 = tile sits in place on the map, 1 = floating grid). At s = 0 the tile sits
 * on the map as seen at zoom z (0 = frame 04's view, 1 = the zoomed route view).
 */
export const tileRect = (c: number, r: number, s: number, z = 0) => {
  const tw0 = SRC.w / COLS;
  const th0 = SRC.h / ROWS;
  const gap = 16;
  const k = (GRID.w - gap * (COLS - 1)) / SRC.w;
  const gh = th0 * k * ROWS + gap * (ROWS - 1);
  const x1 = GRID.cx - GRID.w / 2 + c * (tw0 * k + gap);
  const y1 = GRID.cy - gh / 2 + r * (th0 * k + gap);
  const v = viewAt(z);
  const x0 = SRC.x * v.s + v.tx + c * tw0 * v.s;
  const y0 = SRC.y * v.s + v.ty + r * th0 * v.s;
  const sc = interpolate(s, [0, 1], [v.s, k]);
  return { x: interpolate(s, [0, 1], [x0, x1]), y: interpolate(s, [0, 1], [y0, y1]), w: tw0 * sc, h: th0 * sc, sc, ox: SRC.x + c * tw0, oy: SRC.y + r * th0 };
};

const chipStyle: React.CSSProperties = { ...num, fontSize: 13, color: color.ocean900, background: color.ice300, padding: "1px 6px", borderRadius: 3 };

export const Tiles: React.FC<{ s: number; z?: number; flash?: (c: number, r: number) => number; chip?: (c: number, r: number) => number }> = ({
  s,
  z = 0,
  flash,
  chip,
}) => {
  const url = baseMap();
  const tiles: React.ReactNode[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // Each tile is laid out once at its floating size (s = 1) and moved/scaled with a transform only:
      // no per-frame layout, radius or shadow changes, so the live deck never re-rasters the map tiles.
      const ref = tileRect(c, r, 1, 0);
      const t = tileRect(c, r, s, z);
      const k = t.w / ref.w;
      const fl = flash?.(c, r) ?? 0;
      const ch = chip?.(c, r) ?? 0;
      tiles.push(
        <div
          key={`${c}-${r}`}
          style={{
            position: "absolute",
            left: ref.x,
            top: ref.y,
            width: ref.w,
            height: ref.h,
            transformOrigin: "0 0",
            transform: s === 1 ? undefined : `translate(${(t.x - ref.x).toFixed(2)}px, ${(t.y - ref.y).toFixed(2)}px) scale(${k.toFixed(5)})`,
            willChange: "transform",
          }}
        >
          {/* shadow and outline fade in as opacity, at fixed size */}
          <div style={{ position: "absolute", inset: 0, boxShadow: "0 10px 24px rgba(0,0,0,0.35)", opacity: s, willChange: "opacity" }} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${url})`,
              backgroundSize: `${W * ref.sc}px ${H * ref.sc}px`,
              backgroundPosition: `${-ref.ox * ref.sc}px ${-ref.oy * ref.sc}px`,
              overflow: "hidden",
            }}
          >
            <div style={{ position: "absolute", inset: 0, background: color.ice100, opacity: fl * 0.45, willChange: "opacity" }} />
            {s > 0.5 && (
              <div style={{ position: "absolute", left: 8, bottom: 8, display: "flex", alignItems: "center", gap: 6, opacity: (s - 0.5) * 2 }}>
                <span style={{ ...num, fontSize: 13, color: color.ocean900, background: color.ice300, padding: "1px 6px", borderRadius: 3 }}>Sandbox</span>
                <span style={{ width: 54, height: 6, background: "rgba(11,29,46,0.6)", borderRadius: 3, overflow: "hidden" }}>
                  <span style={{ display: "block", height: "100%", width: "100%", background: color.accent, transformOrigin: "0 50%", transform: `scaleX(${ch.toFixed(4)})`, willChange: "transform" }} />
                </span>
              </div>
            )}
          </div>
          <div style={{ position: "absolute", inset: 0, outline: "1px solid rgba(143,179,199,0.35)", opacity: s, willChange: "opacity" }} />
        </div>,
      );
    }
  }
  return <>{tiles}</>;
};

const nodeLabel: React.CSSProperties = { position: "absolute", fontFamily: font.sans, fontWeight: 600, fontSize: 26, color: color.text, whiteSpace: "nowrap" };

/** Left node: training the ice model (Sandbox, H100). */
const TrainNode: React.FC<{ opacity: number; busy: number }> = ({ opacity, busy }) => (
  <div style={{ position: "absolute", left: TRAIN.x, top: TRAIN.y, width: TRAIN.w, height: TRAIN.h, opacity }}>
    <div style={{ ...nodeLabel, left: 0, top: -44 }}>train</div>
    <div style={{ position: "absolute", inset: 0, borderRadius: 10, background: color.ocean500, border: `2px solid ${color.ice300}`, overflow: "hidden" }}>
      {/* stylised SAR strip: the training scenes */}
      <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(115deg, ${color.ice300} 0 10px, ${color.ice500} 10px 18px, ${color.ocean500} 18px 30px)`, opacity: 0.55 }} />
      <div style={{ position: "absolute", left: 12, bottom: 12, display: "flex", gap: 6 }}>
        <span style={chipStyle}>Sandbox</span>
        <span style={{ ...chipStyle, background: color.accent }}>H100</span>
      </div>
      <div style={{ position: "absolute", left: 12, top: 12, width: TRAIN.w - 24, height: 6, background: "rgba(11,29,46,0.6)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${busy * 100}%`, background: color.accent }} />
      </div>
    </div>
  </div>
);

/** Right side: the route API (ScalingGroup) and the ship it serves. Shared with the transitions. */
export const ShipColumn: React.FC<{ opacity: number; glow?: number }> = ({ opacity, glow = 0 }) => (
  <div style={{ position: "absolute", inset: 0, opacity }}>
    <div style={{ ...nodeLabel, left: API.x, top: API.y - 44 }}>route API</div>
    <div
      style={{
        position: "absolute",
        left: API.x,
        top: API.y,
        width: API.w,
        height: API.h,
        borderRadius: 10,
        background: color.ocean700,
        border: `2px solid ${glow > 0 ? color.accent : color.ice300}`,
        boxShadow: glow > 0 ? `0 0 ${24 * glow}px ${color.accent}66` : undefined,
      }}
    >
      <div style={{ position: "absolute", left: 14, top: 16, display: "flex", flexDirection: "column", gap: 8 }}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ width: API.w - 28, height: 8, borderRadius: 4, background: color.ice500, opacity: 0.35 + 0.2 * k }} />
        ))}
      </div>
      <span style={{ ...chipStyle, position: "absolute", left: 14, bottom: -30 }}>ScalingGroup</span>
    </div>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <line x1={API.x + API.w} y1={SHIP.y} x2={SHIP.x - 32} y2={SHIP.y} stroke={color.accent} strokeWidth={2} strokeDasharray="6 6" opacity={0.4 + 0.6 * glow} />
      <circle cx={SHIP.x} cy={SHIP.y} r={30} fill={color.ocean900} stroke={glow > 0 ? color.accent : color.ice500} strokeWidth={2 + glow * 2} />
      <path d={`M${SHIP.x + 14},${SHIP.y} L${SHIP.x - 10},${SHIP.y + 10} L${SHIP.x - 6},${SHIP.y} L${SHIP.x - 10},${SHIP.y - 10} Z`} fill={color.ocean900} stroke={color.ice100} strokeWidth={1.5} />
      <path d={`M${SHIP.x + 8},${SHIP.y} L${SHIP.x - 6},${SHIP.y}`} stroke={color.accent} strokeWidth={3} strokeLinecap="round" />
    </svg>
  </div>
);

/** Chalk logo, large, above the pipeline, plus the fan-out label under the grid. Shared with the transitions. */
export const ChalkCaption: React.FC<{ opacity: number }> = ({ opacity }) => (
  <div style={{ position: "absolute", inset: 0, opacity }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
      <ChalkLogo height={84} color={color.ice100} />
    </div>
    <div style={{ ...nodeLabel, left: GRID.cx - GRID.w / 2, top: 335 }}>route fan-out</div>
  </div>
);

export const Frame04bChalk: React.FC = () => {
  const f = useCurrentFrame() % LOOP;
  const fade = interpolate(f, [160, LOOP - 1], [1, 0], clamp); // everything transient returns to frame-0 state
  const busy = interpolate(f, [0, 40], [0, 1], { ...clamp, easing: ease }) * fade;
  const fanOut = interpolate(f, [30, 62], [0, 1], { ...clamp, easing: ease });
  const converge = interpolate(f, [112, 146], [0, 1], { ...clamp, easing: ease });

  const lines: React.ReactNode[] = [];
  const sx = TRAIN.x + TRAIN.w;
  const sy = TRAIN.y + TRAIN.h / 2;
  const ax = API.x;
  const ay = API.y + API.h / 2;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = tileRect(c, r, 1);
      const tx = t.x + t.w / 2;
      const ty = t.y + t.h / 2;
      lines.push(
        <path key={`in-${c}-${r}`} d={`M${sx},${sy} C${sx + 140},${sy} ${tx - 140},${ty} ${tx},${ty}`} fill="none" stroke={color.accent} strokeWidth={1.6} opacity={0.7 * fade} pathLength={1} strokeDasharray={`${fanOut} 1`} />,
        <path key={`out-${c}-${r}`} d={`M${tx},${ty} C${tx + 200},${ty} ${ax - 160},${ay} ${ax},${ay}`} fill="none" stroke={color.accent} strokeWidth={1.6} opacity={0.6 * fade} pathLength={1} strokeDasharray={`${converge} 1`} />,
      );
    }
  }

  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>{lines}</svg>
      <Tiles
        s={1}
        chip={(c, r) => interpolate(f, [62 + (c + r) * 3, 98 + (c + r) * 3], [0, 1], clamp) * fade}
        flash={(c, r) => interpolate(f, [100 + c * 2, 108 + c * 2, 122 + c * 2], [0, 1, 0], clamp)}
      />
      <TrainNode opacity={1} busy={busy} />
      <ShipColumn opacity={1} glow={converge * fade} />
      <ChalkCaption opacity={1} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/** For the transitions: the training node at rest (frame 0). */
export const TrainAtRest: React.FC<{ opacity: number }> = ({ opacity }) => <TrainNode opacity={opacity} busy={0} />;
