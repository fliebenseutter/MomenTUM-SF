import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { baseMap } from "../lib/mapImage";
import { viewAt, ZOOM } from "../lib/projection";
import { alpha, color, H, LOOP, num, typeset, W, backdrop } from "../lib/theme";
import { CargoShip } from "./intro/Frame01Ship";
import { CHALK_STATS } from "../lib/story";
import { Grain, Title, Wordmark } from "../lib/ui";

// Frame 4b: how we use Chalk (feedback 2026-12-06). Satellite data (left) fans out over GPU tiles and comes back
// as one decision for one ship (right, drawn). Numbers under it are real runs (lib/story.ts CHALK_STATS, *verified*).
const COLS = 6;
const ROWS = 4;
const SHIPS = [0] as const;
const SHIP_X = 1700; // ship centre (the route lines end under its hull)
const GRID_C: [number, number] = [880, 520]; // grid centre when split
const shipY = (_i: number) => GRID_C[1];
const CARD = { x: 90, y: GRID_C[1] - 60, w: 170, h: 120 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

// Tiles are cut from the part of the map that the zoomed route view (frames 05–05b) shows, so the grid
// is a magnified view of the route area.
const SRC = { x: -ZOOM.tx / ZOOM.s, y: -ZOOM.ty / ZOOM.s, w: W / ZOOM.s, h: H / ZOOM.s };
const FINAL_W = 1040; // grid width when fully split

/**
 * Tile geometry for split s (0 = tile sits in place on the map, 1 = floating grid). At s = 0 the tile sits
 * on the map as seen at zoom z (0 = frame 04's view, 1 = the zoomed route view).
 */
export const tileRect = (c: number, r: number, s: number, z = 0) => {
  const tw0 = SRC.w / COLS;
  const th0 = SRC.h / ROWS;
  const gap = 18;
  const k = (FINAL_W - gap * (COLS - 1)) / SRC.w;
  const gw = FINAL_W;
  const gh = th0 * k * ROWS + gap * (ROWS - 1);
  const x1 = GRID_C[0] - gw / 2 + c * (tw0 * k + gap);
  const y1 = GRID_C[1] - gh / 2 + r * (th0 * k + gap);
  const v = viewAt(z);
  const x0 = SRC.x * v.s + v.tx + c * tw0 * v.s;
  const y0 = SRC.y * v.s + v.ty + r * th0 * v.s;
  const sc = interpolate(s, [0, 1], [v.s, k]);
  return { x: interpolate(s, [0, 1], [x0, x1]), y: interpolate(s, [0, 1], [y0, y1]), w: tw0 * sc, h: th0 * sc, sc, ox: SRC.x + c * tw0, oy: SRC.y + r * th0 };
};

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
          <div style={{ position: "absolute", inset: 0, boxShadow: "0 10px 24px rgba(0,0,0,0.3)", opacity: s, willChange: "opacity" }} />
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
                <span style={{ ...num, fontSize: 11, color: color.ocean900, background: color.ice300, padding: "1px 5px", borderRadius: 3 }}>GPU</span>
                <span style={{ width: 54, height: 6, background: alpha(color.ocean900, 0.6), borderRadius: 3, overflow: "hidden" }}>
                  <span style={{ display: "block", height: "100%", width: "100%", background: color.accent, transformOrigin: "0 50%", transform: `scaleX(${ch.toFixed(4)})`, willChange: "transform" }} />
                </span>
              </div>
            )}
          </div>
          <div style={{ position: "absolute", inset: 0, outline: `1px solid ${alpha(color.ice300, 0.35)}`, opacity: s, willChange: "opacity" }} />
        </div>,
      );
    }
  }
  return <>{tiles}</>;
};

const PassCard: React.FC<{ x: number; opacity: number }> = ({ x, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: CARD.y,
      width: CARD.w,
      height: CARD.h,
      borderRadius: 8,
      background: color.ocean500,
      border: `2px solid ${color.ice300}`,
      opacity,
      overflow: "hidden",
    }}
  >
    {/* stylised SAR strip: diagonal stripes in ice tones */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `repeating-linear-gradient(115deg, ${color.ice300} 0 10px, ${color.ice500} 10px 18px, ${color.ocean500} 18px 30px)`,
        opacity: 0.7,
      }}
    />
    <div style={{ position: "absolute", left: 10, bottom: 8, ...num, fontSize: 14, color: color.ocean900, background: color.ice100, padding: "2px 6px", borderRadius: 3 }}>
      satellite data
    </div>
  </div>
);

/**
 * One ship, drawn (feedback round 2: a real ship, not a navigation icon, and no "your ship" label). The same cargo
 * ship as frame 01, scaled down; the route lines end under its hull. `glow` (0–1) rings it when the routes arrive.
 */
const SHIP_S = 0.34;
export const ShipColumn: React.FC<{ opacity: number; glow?: number; t?: number }> = ({ opacity, glow = 0, t = 0 }) => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity, overflow: "visible" }}>
    {glow > 0 && <ellipse cx={SHIP_X} cy={GRID_C[1] + 42} rx={142 + 18 * glow} ry={26 + 6 * glow} fill="none" stroke={color.accent} strokeWidth={2.5} opacity={glow * 0.9} />}
    <ellipse cx={SHIP_X} cy={GRID_C[1] + 44} rx={150} ry={10} fill={color.ocean900} opacity={0.5} />
    <g transform={`translate(${SHIP_X - 676 * SHIP_S},${GRID_C[1] - 590 * SHIP_S}) scale(${SHIP_S})`}>
      <CargoShip t={t} light />
    </g>
  </svg>
);

/** Headline, plus the "dashboard" row: three real numbers from our runs (the Chalk logo is already top right). */
export const ChalkCaption: React.FC<{ opacity: number }> = ({ opacity }) => (
  <>
    <Title title="Chalk turns satellite data into routes." opacity={opacity} />
    <div style={{ position: "absolute", left: 70, right: 70, top: 880, display: "flex", alignItems: "flex-end", gap: 64, opacity }}>
      {CHALK_STATS.map((s, i) => (
        <div key={s.k} style={{ borderLeft: i ? `1px solid ${color.line}` : undefined, paddingLeft: i ? 28 : 0 }}>
          <div style={{ ...num, fontSize: 56, fontWeight: 500, lineHeight: 1, color: color.text, letterSpacing: "-0.02em" }}>{s.v}</div>
          <div style={{ ...typeset.label, fontSize: 24, color: color.ice300, marginTop: 10, whiteSpace: "nowrap" }}>{s.k}</div>
        </div>
      ))}
    </div>
  </>
);

/** Loop frame at which the route lines reach the ship: the live demo's Chalk clock stops here (deck/main.tsx). */
export const CHALK_ARRIVE = 152;
export const Frame04bChalk: React.FC = () => {
  const f = useCurrentFrame() % LOOP;
  const cardX = interpolate(f, [0, 28], [-CARD.w - 40, CARD.x], { ...clamp, easing: ease });
  const fade = interpolate(f, [160, LOOP - 1], [1, 0], clamp); // everything transient returns to frame-0 state
  const fanOut = interpolate(f, [28, 60], [0, 1], { ...clamp, easing: ease });
  const converge = interpolate(f, [118, CHALK_ARRIVE], [0, 1], { ...clamp, easing: ease });
  const arrived = interpolate(f, [CHALK_ARRIVE - 4, CHALK_ARRIVE + 6], [0, 1], clamp);

  const lines: React.ReactNode[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = tileRect(c, r, 1);
      const tx = t.x + t.w / 2;
      const ty = t.y + t.h / 2;
      const sx = CARD.x + CARD.w;
      const sy = CARD.y + CARD.h / 2;
      lines.push(
        <path
          key={`in-${c}-${r}`}
          d={`M${sx},${sy} C${sx + 160},${sy} ${tx - 160},${ty} ${tx},${ty}`}
          fill="none"
          stroke={color.accent}
          strokeWidth={1.6}
          opacity={0.75 * fade}
          pathLength={1}
          strokeDasharray={`${fanOut} 1`}
        />,
      );
      const ship = (c + r) % SHIPS.length;
      lines.push(
        <path
          key={`out-${c}-${r}`}
          d={`M${tx},${ty} C${tx + 260},${ty} ${SHIP_X - 200},${shipY(ship)} ${SHIP_X},${shipY(ship)}`}
          fill="none"
          stroke={color.accent}
          strokeWidth={1.6}
          opacity={0.6 * fade}
          pathLength={1}
          strokeDasharray={`${converge} 1`}
        />,
      );
    }
  }

  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>{lines}</svg>
      <Tiles
        s={1}
        chip={(c, r) => interpolate(f, [60 + (c + r) * 3, 96 + (c + r) * 3], [0, 1], clamp) * fade}
        flash={(c, r) => interpolate(f, [100 + c * 2, 108 + c * 2, 122 + c * 2], [0, 1, 0], clamp)}
      />
      <PassCard x={cardX} opacity={fade} />
      <ShipColumn opacity={1} glow={arrived * fade} t={f / LOOP} />
      <ChalkCaption opacity={1} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
