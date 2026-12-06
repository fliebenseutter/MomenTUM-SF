import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ChalkLogo } from "../../lib/ChalkLogo";
import { NWP_GOODS } from "../../lib/story";
import { alpha, color, FPS, H, num, typeset, W, backdrop } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";
import { FloeLayer, makeFloes } from "./art";

// Frame 01 (brief §5): an ice-class cargo ship pushes through broken Arctic sea ice at twilight.
// Illustrative, no numbers. The world drifts right→left past the ship; camera locked.
export const LOOP_01 = 8 * FPS;
export const HORIZON = 560;
/** Ship centre on screen: the anchor the 01→02 camera pull-back starts from. */
export const SHIP_CENTER: [number, number] = [660, 640];

// Each layer moves exactly one `span` per loop, so speed = span / 8 s: far 80, mid 150, near 240 px/s (parallax).
const FAR = { span: 640, floes: makeFloes(11, 9, 640, HORIZON + 8, HORIZON + 60, [30, 90]) };
const MID = { span: 1200, floes: makeFloes(23, 7, 1200, HORIZON + 80, HORIZON + 150, [120, 260]) };
const NEAR = { span: 1920, floes: makeFloes(37, 5, 1920, 800, 1010, [260, 520]) };

const Sky: React.FC = () => (
  <>
    <defs>
      <linearGradient id="sky01" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color.ocean900} />
        <stop offset="0.65" stopColor={color.ocean700} />
        <stop offset="1" stopColor={color.ocean500} />
      </linearGradient>
      <radialGradient id="sun01" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={color.ice100} stopOpacity="0.9" />
        <stop offset="0.25" stopColor={color.ice300} stopOpacity="0.45" />
        <stop offset="1" stopColor={color.ice300} stopOpacity="0" />
      </radialGradient>
      <linearGradient id="sea01" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color.ocean500} />
        <stop offset="0.25" stopColor={color.ocean700} />
        <stop offset="1" stopColor={color.ocean900} />
      </linearGradient>
    </defs>
    {/* sky and sea run far past the frame, so the 01→02 pull-back never shows an edge */}
    <rect x={-6000} y={-6000} width={W + 12000} height={6000} fill={color.ocean900} />
    <rect x={-6000} width={W + 12000} height={HORIZON} fill="url(#sky01)" />
    {/* low sun near the horizon, top-left light */}
    <circle cx={290} cy={HORIZON - 20} r={260} fill="url(#sun01)" />
    <circle cx={290} cy={HORIZON - 20} r={34} fill={color.ice100} opacity={0.85} />
    <rect x={-6000} y={HORIZON} width={W + 12000} height={H - HORIZON} fill="url(#sea01)" />
    <rect x={-6000} y={H} width={W + 12000} height={6000} fill={color.ocean900} />
  </>
);

/** The ship in profile, bow to the right. Dark hull, one signal-orange stripe (the only accent). */
/** `light`: white hull for dark backdrops (frame 04b), so the ship body stands out. */
export const CargoShip: React.FC<{ t: number; light?: boolean }> = ({ t, light = false }) => {
  const body = light ? color.ice100 : color.ocean900;
  const deck = light ? color.ice300 : color.ocean500;
  const bobY = Math.sin(2 * Math.PI * t * 3) * 3;
  const roll = Math.sin(2 * Math.PI * t * 3 + 0.8) * 0.35;
  const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * t * 6);
  const hull = "M300,622 L985,622 L1052,634 L1008,722 L332,722 Z";
  return (
    <g transform={`translate(0,${bobY.toFixed(2)}) rotate(${roll.toFixed(3)} 660 700)`}>
      {/* shadow on the water */}
      <ellipse cx={680} cy={728} rx={400} ry={14} fill={color.ocean900} opacity={0.55} />
      {/* superstructure at the stern */}
      <rect x={330} y={512} width={150} height={112} rx={4} fill={color.ice100} />
      <rect x={322} y={505} width={166} height={14} rx={3} fill={color.ice300} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={342 + i * 22} y={528} width={14} height={9} rx={1.5} fill={color.ocean900} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={346 + i * 26} y={560} width={12} height={8} rx={1.5} fill={color.ocean700} opacity={0.8} />
      ))}
      {/* funnel */}
      <path d="M392,505 L398,452 L440,452 L446,505 Z" fill={color.ocean900} />
      <rect x={398} y={462} width={42} height={8} fill={color.ice500} />
      {/* cargo hatches and cranes */}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={520 + i * 115} y={604} width={100} height={20} rx={2} fill={deck} />
      ))}
      {[630, 860].map((cx) => (
        <g key={cx}>
          <rect x={cx - 5} y={540} width={10} height={84} fill={color.ice500} />
          <line x1={cx} y1={548} x2={cx + 95} y2={592} stroke={color.ice500} strokeWidth={5} strokeLinecap="round" />
        </g>
      ))}
      {/* hull and the orange stripe */}
      <path d={hull} fill={body} />
      <clipPath id="hull01">
        <path d={hull} />
      </clipPath>
      <rect x={300} y={662} width={760} height={12} fill={color.accent} clipPath="url(#hull01)" />
      <path d="M300,622 L985,622 L1052,634" fill="none" stroke={color.ice500} strokeWidth={2} />
      {/* reinforced ice bow */}
      <path d="M985,622 L1052,634 L1008,722 L990,722 L1028,640 Z" fill={light ? color.ice300 : color.ocean700} />
      {/* bow wave: pulses six times per loop */}
      <g opacity={0.55 + 0.45 * wave}>
        <path d={`M1000,724 Q${1050 + wave * 14},712 ${1090 + wave * 22},726`} fill="none" stroke={color.ice100} strokeWidth={5} strokeLinecap="round" />
        <path d={`M985,730 Q${1040 + wave * 10},722 ${1075 + wave * 18},736`} fill="none" stroke={color.ice300} strokeWidth={4} strokeLinecap="round" />
      </g>
    </g>
  );
};

/** Exhaust puffs drift up and back; each puff restarts on a whole-loop cycle. */
const Exhaust: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const k = (t * 3 + i / 6) % 1;
      return (
        <circle
          key={i}
          cx={419 - k * 150}
          cy={445 - k * 120}
          r={10 + k * 34}
          fill={color.ice500}
          opacity={(1 - k) * 0.35}
        />
      );
    })}
  </g>
);

/** Dark open-water channel the ship leaves behind (to the left, stern side). */
const Channel: React.FC = () => <path d="M0,700 L340,706 L340,740 L0,760 Z" fill={color.ocean900} opacity={0.6} />;

/**
 * Where we are and what moves here: one headline and one big number (feedback 2026-12-06). The rest of the
 * story (the ship doesn't know where the ice is; ice charts come once a week) is spoken.
 */
export const ShipCaption: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => {
  const placeholder = !NWP_GOODS.source.trim();
  return (
    <div style={{ opacity }}>
      <Title title="The Northwest Passage." />
      <div style={{ position: "absolute", left: 70, top: 150 }}>
        <div style={{ ...num, fontSize: 96, fontWeight: 500, lineHeight: 1, letterSpacing: "-0.02em", color: placeholder ? color.danger : color.text }}>
          {NWP_GOODS.value}
        </div>
        <div style={{ ...typeset.label, fontSize: 30, color: color.ice300, marginTop: 14 }}>{NWP_GOODS.label}</div>
      </div>
      <div style={{ position: "absolute", right: 64, bottom: 38, ...num, fontSize: 14, color: placeholder ? color.danger : color.ice300, background: alpha(color.ocean900, 0.8), padding: "4px 8px", borderRadius: 3 }}>
        {placeholder ? "PLACEHOLDER, source TBD" : NWP_GOODS.source}
      </div>
    </div>
  );
};

/**
 * Frame 01 picture. `zoom` scales the world about the ship (the 01→02 pull-back): `x0`/`x1` widen the floe
 * fields to match. `wm` = false leaves the wordmark to the transition, which keeps it fixed on screen.
 */
export const ShipScene: React.FC<{ t: number; wm?: boolean; zoom?: string; reach?: number; text?: number }> = ({ t, wm = true, zoom, reach = 0, text = 1 }) => (
  <AbsoluteFill style={{ background: backdrop }}>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <g transform={zoom}>
        <Sky />
        <FloeLayer {...FAR} t={t} width={W + reach} x0={-reach} bob={0.6} opacity={0.85} />
        <Channel />
        <FloeLayer {...MID} t={t} width={W + reach} x0={-reach} bob={1.2} />
        <Exhaust t={t} />
        <CargoShip t={t} />
        <FloeLayer {...NEAR} t={t} width={W + reach} x0={-reach} bob={2.5} />
      </g>
    </svg>
    {text > 0 && <ShipCaption opacity={text} />}
    {wm && <Wordmark />}
  </AbsoluteFill>
);

// Ship phase shared by loop 00 and the 00 → 01 transition: shifted so the transition ends exactly where loop 01 begins.
const T_00_01_ = Math.round(1.5 * FPS);
const phase00 = (frame: number) => (((frame - T_00_01_ + 1) % LOOP_01) + LOOP_01) % LOOP_01 / LOOP_01;

/** The big partner lockup of frame 00, centred in the sky above the ship (same parts as the Wordmark, ×3.5). */
export const BigLockup: React.FC<{ opacity?: number; top?: number }> = ({ opacity = 1, top = 210 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", alignItems: "center", gap: 56, opacity }}>
    <div style={{ ...typeset.label, fontSize: 128, letterSpacing: "-0.04em", color: color.text, lineHeight: 1, marginTop: -24 }}>dromos</div>
    <div style={{ width: 2, height: 110, background: color.ice500 }} />
    <ChalkLogo height={92} fill={color.text} />
  </div>
);

/**
 * Frame 00 (feedback round 2): the opening frame. Same ship scene as 01, no headline, no number, just the big
 * dromos | Chalk lockup. The small top-right wordmark is left out here because the lockup is the wordmark.
 */
export const Frame00Title: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <ShipScene t={phase00(frame)} text={0} wm={false} />
      <BigLockup />
      <Grain />
    </AbsoluteFill>
  );
};

/** 00 → 01: the ship keeps sailing (phase00 lands the transition's last frame on loop 01's frame 0), the lockup hands over to 01's headline and number (never both at full). */
export const T_00_01 = T_00_01_;
export const Trans00to01: React.FC = () => {
  const frame = useCurrentFrame();
  const u = Math.min(1, frame / (T_00_01 - 1));
  return (
    <AbsoluteFill>
      <ShipScene t={phase00(frame)} text={Math.max(0, 2 * u - 1)} wm={u > 0.5} />
      {u < 0.5 && <BigLockup opacity={1 - 2 * u} top={210 - 40 * u} />}
      <Grain />
    </AbsoluteFill>
  );
};

export const Frame01Ship: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <ShipScene t={(frame % LOOP_01) / LOOP_01} />
      <Grain />
    </AbsoluteFill>
  );
};
