// Code-built transitions for the intro (brief §5). One continuous camera move: each starts on frame N's rest
// picture (its loop's frame 0) and ends on frame N+1's (its loop's frame 0), so the player can cut cleanly.
// Moving parts keep their loop phase running: the next scene's clock is set so it reaches t = 0 on the last frame.
// `phase` (live deck only): the outgoing loop's frame when → was pressed, so a transition can start mid-loop.
import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame } from "remotion";
import { color, FPS, H, W, backdrop } from "../../lib/theme";
import { Grain, Wordmark } from "../../lib/ui";
import { Frame04Map } from "../Frame04Map";
import { rng, Satellite } from "./art";
import { LOOP_01, SHIP_CENTER, ShipScene } from "./Frame01Ship";
import { camPoint, LOOP_02, SAT, SatelliteScene, SHIP_DOT, type Cam } from "./Frame02Satellite";
import { LOOP_03, RadarScene, SAT3, WL } from "./Frame03Radar";
import { LayersScene, ONCE_03B, SEA_Z, Z_3B } from "./Frame03bLayers";
import { CAM_3B, CAM_MAP, lerpCam, type Cam3 } from "./stage3d";

export const T_01_02 = Math.round(4.5 * FPS);
export const T_02_03 = 4 * FPS;
export const T_03_03B = 3 * FPS;
export const T_03B_04 = 3 * FPS;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const seg = (u: number, a: number, b: number, e: (x: number) => number = ease) => e(interpolate(u, [a, b], [0, 1], clamp));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp2 = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const logLerp = (a: number, b: number, k: number) => Math.exp(lerp(Math.log(a), Math.log(b), k));
/**
 * Layer styles that vanish at rest: Chrome draws text differently inside a transformed or translucent
 * layer, so hand-off frames only match the loops pixel for pixel without them.
 */
const layer = (opacity: number, transform?: string, origin?: string): React.CSSProperties => ({
  ...(opacity < 1 ? { opacity } : {}),
  ...(transform ? { transform, transformOrigin: origin, willChange: "transform" } : {}),
});
/** Loop phase of the next scene, so that it hits exactly 0 on the transition's last frame. */
const nextPhase = (frame: number, trans: number, loop: number) => ((((frame - (trans - 1)) / loop) % 1) + 1) % 1;
const useU = (n: number) => interpolate(useCurrentFrame(), [0, n - 1], [0, 1], clamp);

// ---------------------------------------------------------------------------------------------- 01 → 02

/** Flat cloud puffs that rush past the lens as the camera climbs. Deterministic. */
const CLOUDS = (() => {
  const r = rng(51);
  return Array.from({ length: 14 }, (_, i) => ({
    x: r() * W,
    y0: -300 - r() * 900,
    w: 380 + r() * 520,
    speed: 0.8 + r() * 0.6,
    tint: i % 3 === 0 ? color.ice100 : i % 3 === 1 ? color.ice300 : color.ice500,
  }));
})();

const Clouds: React.FC<{ k: number }> = ({ k }) => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
    {CLOUDS.map((c, i) => {
      // camera rises -> clouds come down from the top and grow as they pass
      const y = c.y0 + k * (H + 1600) * c.speed;
      const s = 0.7 + k * 1.8;
      const w = c.w * s;
      const h = w * 0.32;
      return (
        <g key={i} transform={`translate(${c.x.toFixed(1)},${y.toFixed(1)})`} opacity={0.92}>
          <rect x={-w / 2} y={-h * 0.35} width={w} height={h * 0.7} rx={h * 0.35} fill={c.tint} />
          <circle cx={-w * 0.15} cy={-h * 0.35} r={h * 0.45} fill={c.tint} />
          <circle cx={w * 0.14} cy={-h * 0.42} r={h * 0.55} fill={c.tint} />
        </g>
      );
    })}
  </svg>
);

/**
 * 01 → 02: the camera lifts off the ship, flies up through the clouds and settles in orbit. The ship becomes
 * the orange dot on the ice; the satellite drops into place.
 */
export const Trans01to02: React.FC<{ phase?: number }> = ({ phase = 0 }) => {
  const frame = useCurrentFrame();
  const u = useU(T_01_02);
  const CUT = 0.48; // behind the thickest cloud, the side view hands over to the globe
  // phase A: pull back from the ship
  const a = seg(u, 0, CUT, Easing.in(Easing.quad));
  const s1 = logLerp(1, 0.22, a);
  const to1 = lerp2(SHIP_CENTER, [W / 2, H * 0.62], a);
  const zoom = `translate(${to1[0].toFixed(2)},${to1[1].toFixed(2)}) scale(${s1.toFixed(5)}) translate(${-SHIP_CENTER[0]},${-SHIP_CENTER[1]})`;
  // phase B: orbit, the globe zooms out from the ship's position
  const b = seg(u, CUT, 1, Easing.out(Easing.cubic));
  const cam: Cam = { s: logLerp(18, 1, b), f: SHIP_DOT, to: lerp2([W / 2, H * 0.62], SHIP_DOT, b) };
  const sat = seg(u, 0.62, 1);
  const veil = interpolate(u, [CUT - 0.1, CUT - 0.02, CUT + 0.03, CUT + 0.12], [0, 1, 1, 0], clamp);
  const t1 = ((frame + phase) % LOOP_01) / LOOP_01;
  const t2 = nextPhase(frame, T_01_02, LOOP_02);
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      {u < CUT ? (
        <ShipScene t={t1} wm={false} zoom={zoom} reach={s1 < 1 ? 6000 : 0} text={1 - seg(u, 0, 0.12)} />
      ) : (
        <SatelliteScene
          t={t2}
          cam={cam}
          wm={false}
          text={seg(u, 0.84, 1)}
          pings={seg(u, 0.84, 1)}
          sat={{ x: lerp(SAT.x - 260, SAT.x, sat), y: lerp(SAT.y - 420, SAT.y, sat), scale: lerp(0.45, 1, sat), opacity: interpolate(u, [0.62, 0.72], [0, 1], clamp) }}
        />
      )}
      <AbsoluteFill style={{ opacity: interpolate(u, [0.18, 0.3, 0.66, 0.78], [0, 1, 1, 0], clamp) }}>
        <Clouds k={interpolate(u, [0.18, 0.78], [0, 1], clamp)} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: color.ice300, opacity: veil }} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 02 → 03

const REVEAL: [number, number] = [W / 2, WL];

/**
 * 02 → 03: a radar ping runs down to the ship, the camera follows it in, and the ping's ring opens into the
 * side cross-section of the sea. The satellite flies to its small place at the upper left of frame 03.
 */
export const Trans02to03: React.FC<{ phase?: number }> = ({ phase = 0 }) => {
  const frame = useCurrentFrame();
  const u = useU(T_02_03);
  const z = seg(u, 0, 0.62);
  const cam: Cam = { s: logLerp(1, 7, z), f: SHIP_DOT, to: lerp2(SHIP_DOT, REVEAL, z) };
  const dot = camPoint(cam, SHIP_DOT);
  const fly = seg(u, 0, 0.75);
  const S = { x: lerp(SAT.x, SAT3.x, fly), y: lerp(SAT.y, SAT3.y, fly), scale: lerp(1, SAT3.scale, fly) };
  const D2R = Math.PI / 180;
  const antenna: [number, number] = [S.x + 26 * S.scale * Math.sin(8 * D2R), S.y + 26 * S.scale * Math.cos(8 * D2R)];
  // the ping: a pulse down the beam (0.08–0.4), then its ring opens the cut-away (0.4–0.86)
  const travel = seg(u, 0.08, 0.4, Easing.in(Easing.quad));
  const head = lerp2(antenna, dot, travel);
  const tail = lerp2(antenna, dot, Math.max(0, travel - 0.12));
  const open = seg(u, 0.4, 0.86, Easing.in(Easing.cubic));
  const radius = open * 2300;
  const inner = logLerp(2.2, 1, seg(u, 0.4, 1, Easing.out(Easing.cubic)));
  const t2 = ((frame + phase) % LOOP_02) / LOOP_02;
  const t3 = nextPhase(frame, T_02_03, LOOP_03);
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <SatelliteScene t={t2} cam={cam} wm={false} text={1 - seg(u, 0, 0.14)} pings={1 - seg(u, 0, 0.06)} sat={{ ...S, opacity: 0 }} />
      {radius > 0 && (
        <AbsoluteFill style={{ clipPath: `circle(${radius.toFixed(1)}px at ${REVEAL[0]}px ${REVEAL[1]}px)` }}>
          <AbsoluteFill style={layer(1, inner > 1.00001 ? `scale(${inner.toFixed(5)})` : undefined, `${REVEAL[0]}px ${REVEAL[1]}px`)}>
            <RadarScene t={t3} sat={false} wm={false} text={seg(u, 0.86, 1)} beam={seg(u, 0.8, 1)} />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {travel > 0 && travel < 1 && <line x1={tail[0]} y1={tail[1]} x2={head[0]} y2={head[1]} stroke={color.accent} strokeWidth={4} strokeLinecap="round" />}
        {open > 0 && open < 1 && <circle cx={REVEAL[0]} cy={REVEAL[1]} r={Math.max(radius, 8)} fill="none" stroke={color.accent} strokeWidth={4} opacity={1 - open} />}
        <Satellite x={S.x} y={S.y} scale={S.scale} glint={lerp(0.5 + 0.5 * Math.sin(2 * Math.PI * t2), 0.5 + 0.5 * Math.sin(2 * Math.PI * t3), fly)} />
      </svg>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 03 → 03b

/** Edge-on start of the 3D stage: the sea plane lies along frame 03's waterline. */
const CAM_EDGE: Cam3 = { tx: W / 2, ty: WL - 320, s: 0.6, tilt: 86, spin: 0 }; // high: the horizon rises as the camera tips down

/**
 * 03 → 03b: the cross-section flattens, the camera tilts down over the sea, and three glass sheets rise
 * out of it.
 */
export const Trans03to03b: React.FC<{ phase?: number }> = ({ phase = 0 }) => {
  const frame = useCurrentFrame();
  const u = useU(T_03_03B);
  const tilt = seg(u, 0.05, 1);
  const cam = lerpCam(CAM_EDGE, CAM_3B, tilt);
  const rise = (i: number) => seg(u, 0.3 + i * 0.08, 0.9 + i * 0.03, Easing.out(Easing.cubic));
  const z = Z_3B.map((zi, i) => lerp(SEA_Z, zi, rise(i))) as [number, number, number];
  const flat = seg(u, 0, 0.55);
  const t3 = ((frame + phase) % LOOP_03) / LOOP_03;
  const t3b = nextPhase(frame, T_03_03B, ONCE_03B); // reaches 0 = frame 0 of the one-shot 03b clip
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      {/* not mounted on the first frame: a 3D layer anywhere on the page changes how Chrome draws text */}
      {u > 0 && <LayersScene t={t3b} cam={cam} z={z} sea={seg(u, 0.1, 0.55)} sheets={seg(u, 0.3, 0.6)} wm={false} text={seg(u, 0.8, 1)} />}
      {/* frame 03 squashes onto its waterline and slides up out of view, as the camera tips forward */}
      <AbsoluteFill
        style={layer(
          1 - seg(u, 0.2, 0.55),
          flat > 0 ? `translateY(${(-flat * 320).toFixed(1)}px) scaleY(${lerp(1, 0.08, flat).toFixed(4)})` : undefined,
          `${W / 2}px ${WL}px`,
        )}
      >
        <RadarScene t={t3} wm={false} text={1 - seg(u, 0, 0.15)} beam={1 - seg(u, 0, 0.2)} />
      </AbsoluteFill>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 03b → 04

/**
 * 03b → 04: the sheets merge down into one as the camera tilts up to straight top-down; the sheet becomes
 * frame 04's real map and lands on it pixel for pixel (the last frames fade in frame 04's own frame 0).
 */
export const Trans03bto04: React.FC = () => {
  const frame = useCurrentFrame();
  const u = useU(T_03B_04);
  const k = seg(u, 0, 0.85);
  const cam = lerpCam(CAM_3B, CAM_MAP, k);
  const z = Z_3B.map((zi) => zi * (1 - seg(u, 0, 0.6))) as [number, number, number];
  // starts from 03b's held last frame: all layers on, false ice gone, sheets at rest
  const t3b = (ONCE_03B - 1) / ONCE_03B;
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      {u < 1 && (
        <LayersScene
          t={t3b}
          cam={cam}
          z={z}
          bob={0}
          sea={1 - seg(u, 0, 0.6)}
          upper={1 - seg(u, 0.4, 0.75)}
          mapImg={seg(u, 0.3, 0.8)}
          step2={1}
          step3={1}
          step4={1}
          falseIce={0}
          wm={false}
          text={1 - seg(u, 0, 0.18)}
        />
      )}
      <Wordmark />
      <Grain />
      <AbsoluteFill style={layer(seg(u, 0.82, 1, (x) => x))}>
        <Freeze frame={0}>
          <Frame04Map />
        </Freeze>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
