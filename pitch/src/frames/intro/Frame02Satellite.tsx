import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { LAND_FILL } from "../../lib/mapImage";
import { findRoute, scene, type LonLat } from "../../lib/scene";
import { color, font, FPS, H, num, W, backdrop, typeset } from "../../lib/theme";
import { Grain, Wordmark } from "../../lib/ui";
import { Satellite, Stars } from "./art";

// Frame 02 (brief §5): space view, a radar satellite above the curve of the Earth, the Arctic below.
// Land is Natural Earth (real coastlines); the ice cap is schematic (illustrative frame, no data claim).
export const LOOP_02 = 6 * FPS;

// Orthographic globe, centred low so the Arctic sits near the limb, as seen from orbit.
const LAT0 = 20;
const LON0 = -97.5; // same central meridian as the data map, so the corridor reads the same way
export const GLOBE = { cx: 1150, cy: 1760, r: 1400 };
const D2R = Math.PI / 180;

/** Screen position and visibility (cos c > 0 = on the near side). */
export const ortho = ([lon, lat]: LonLat): { p: [number, number]; vis: boolean } => {
  const f = lat * D2R;
  const l = (lon - LON0) * D2R;
  const f0 = LAT0 * D2R;
  const cosc = Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l);
  const x = GLOBE.r * Math.cos(f) * Math.sin(l);
  const y = GLOBE.r * (Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l));
  let p: [number, number] = [GLOBE.cx + x, GLOBE.cy - y];
  if (cosc < 0) {
    // push hidden points onto the limb so polygons close cleanly behind the clip
    const k = GLOBE.r / Math.hypot(x, y);
    p = [GLOBE.cx + x * k, GLOBE.cy - y * k];
  }
  return { p, vis: cosc >= 0 };
};

const ring = (pts: LonLat[]) => pts.map((q, i) => `${i ? "L" : "M"}${ortho(q).p.map((v) => v.toFixed(1)).join(",")}`).join("") + "Z";

/** Where the ship is: start of the PC7 route (the ship dot in frame 02 and the 01→02 zoom target). */
export const SHIP_LONLAT: LonLat = (findRoute("PC7", "ice_aware") ?? scene.routes[0])?.coords[0] ?? [-68, 73.5];
export const SHIP_DOT = ortho(SHIP_LONLAT).p;
export const SAT = { x: 420, y: 250 };
/** Antenna point in screen space (Satellite draws its antenna at local (0, 26), rotated -8°). */
export const ANTENNA: [number, number] = [SAT.x + 26 * Math.sin(8 * D2R), SAT.y + 26 * Math.cos(8 * D2R)];

/** Schematic ice cap: wobbly rings around the pole (not data). */
const iceCap = (latEdge: number, wobble: number, phase: number, tongue = 0): LonLat[] =>
  Array.from({ length: 181 }, (_, i) => {
    const lon = -180 + i * 2;
    // `tongue` pushes the edge south around the ship (Baffin Bay), so the ship dot sits in ice
    const bump = tongue * Math.exp(-(((lon - SHIP_LONLAT[0]) / 9) ** 2));
    return [lon, latEdge - bump + wobble * Math.sin((lon * 5 + phase) * D2R) + wobble * 0.6 * Math.sin((lon * 11 + phase * 2) * D2R)];
  });

export const Globe: React.FC = () => {
  const land = useMemo(() => scene.globe.map(ring), []);
  const outerIce = useMemo(() => ring(iceCap(73, 2.2, 40, 4)), []);
  const innerIce = useMemo(() => ring(iceCap(79, 1.6, 120, 7)), []);
  return (
    <g>
      <defs>
        <clipPath id="globe02">
          <circle cx={GLOBE.cx} cy={GLOBE.cy} r={GLOBE.r} />
        </clipPath>
        <radialGradient id="atmo02" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.9" stopColor={color.ice500} stopOpacity="0" />
          <stop offset="0.965" stopColor={color.ice500} stopOpacity="0.45" />
          <stop offset="1" stopColor={color.ice500} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sea02" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color.ocean500} />
          <stop offset="0.3" stopColor={color.ocean700} />
        </linearGradient>
      </defs>
      <circle cx={GLOBE.cx} cy={GLOBE.cy} r={GLOBE.r * 1.035} fill="url(#atmo02)" />
      <g clipPath="url(#globe02)">
        <circle cx={GLOBE.cx} cy={GLOBE.cy} r={GLOBE.r} fill="url(#sea02)" />
        <path d={outerIce} fill={color.ice300} opacity={0.75} />
        <path d={innerIce} fill={color.ice100} />
        {land.map((d, i) => (
          <path key={i} d={d} fill={LAND_FILL} stroke={color.ice500} strokeWidth={1} strokeOpacity={0.5} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </g>
  );
};

/**
 * Radar ping, every 2 s (three per loop, so the loop is seamless): a short pulse runs down a faint
 * beam from the antenna to the ship, then a ring spreads over the ice around the ship and fades.
 */
export const Pings: React.FC<{ t: number; from?: [number, number]; to?: [number, number] }> = ({ t, from = ANTENNA, to = SHIP_DOT }) => {
  const [ax, ay] = from;
  const [sx, sy] = to;
  const k = (t * 3) % 1;
  const travel = interpolate(k, [0, 0.35], [0, 1], { extrapolateRight: "clamp", easing: Easing.in(Easing.quad) });
  const ring = interpolate(k, [0.35, 1], [0, 1], { extrapolateLeft: "clamp" });
  const at = (f: number): [number, number] => [ax + (sx - ax) * f, ay + (sy - ay) * f];
  const head = at(travel);
  const tail = at(Math.max(0, travel - 0.12));
  return (
    <g>
      <line x1={ax} y1={ay} x2={sx} y2={sy} stroke={color.accent} strokeWidth={1.5} strokeDasharray="2 10" strokeLinecap="round" opacity={0.35} />
      {k < 0.36 && (
        <line x1={tail[0]} y1={tail[1]} x2={head[0]} y2={head[1]} stroke={color.accent} strokeWidth={4} strokeLinecap="round" opacity={0.95} />
      )}
      {k >= 0.35 && (
        <>
          <ellipse cx={sx} cy={sy} rx={16 + ring * 90} ry={(16 + ring * 90) * 0.42} fill="none" stroke={color.accent} strokeWidth={3} opacity={(1 - ring) * 0.95} />
          <ellipse cx={sx} cy={sy} rx={10 + ring * 46} ry={(10 + ring * 46) * 0.42} fill="none" stroke={color.accent} strokeWidth={2} opacity={(1 - ring) * 0.6} />
        </>
      )}
    </g>
  );
};

/** A 2D camera: scale `s` about the focus point `f` (screen px), then move `f` to `to`. Identity = rest. */
export type Cam = { s: number; f: [number, number]; to: [number, number] };
export const REST_CAM: Cam = { s: 1, f: [W / 2, H / 2], to: [W / 2, H / 2] };
export const camTransform = ({ s, f, to }: Cam) => `translate(${to[0].toFixed(2)},${to[1].toFixed(2)}) scale(${s.toFixed(5)}) translate(${(-f[0]).toFixed(2)},${(-f[1]).toFixed(2)})`;
export const camPoint = ({ s, f, to }: Cam, [x, y]: [number, number]): [number, number] => [to[0] + (x - f[0]) * s, to[1] + (y - f[1]) * s];

/** Ship marker on the globe: constant screen size, whatever the camera does. */
export const ShipDot: React.FC<{ p: [number, number]; opacity?: number }> = ({ p, opacity = 1 }) => (
  <g opacity={opacity}>
    <circle cx={p[0]} cy={p[1]} r={5} fill={color.accent} />
    <circle cx={p[0]} cy={p[1]} r={12} fill="none" stroke={color.accent} strokeWidth={1.5} opacity={0.5} />
  </g>
);

/** The second, smaller satellite "in the back" (thermal infrared), flying the same direction as the SAR one. */
export const SAT2 = { x: 790, y: 120, scale: 0.48 };

const sensorTag = (opacity: number): React.CSSProperties => ({
  position: "absolute",
  ...num,
  fontSize: 20,
  color: color.ocean900,
  background: color.ice300,
  padding: "5px 10px",
  borderRadius: 4,
  whiteSpace: "nowrap",
  opacity,
});

/**
 * Why satellites (feedback 2026-12-06): the ice data already exists, it's up in orbit, and radar sees through
 * clouds and the polar night. Altitude: Sentinel-1 flies at ≈693 km, so "700 km" (*reported*, ESA mission facts,
 * not re-checked this session). Thermal sensors in polar orbit fly 705 to 814 km (MODIS, Sentinel-3 SLSTR), so 700 km is right to one significant figure for both (feedback round 2: keep 700). Sensor names are generic on purpose.
 */
export const SatCaption: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <>
    <div style={{ ...sensorTag(opacity), left: SAT.x - 110, top: SAT.y + 78 }}>Sensor 1 - SAR</div>
    <div style={{ ...sensorTag(opacity * 0.9), left: SAT2.x - 60, top: SAT2.y + 44, fontSize: 16 }}>Sensor 2 - Thermal</div>
    <div style={{ position: "absolute", left: 1080, top: 150, width: 740, opacity }}>
      <div style={{ ...typeset.display, fontSize: 48, lineHeight: 1.18, color: color.text }}>The ice data already exists,
        <br />
        700{" "}km up.</div>
      <div style={{ ...typeset.label, fontSize: 30, lineHeight: 1.3, color: color.ice300, marginTop: 18 }}>Day and night. Through clouds.</div>
    </div>
    {/* Why it matters (feedback round 2: a number on this frame). Zhao et al. 2025, Nat Commun 16:8431, Results:
        "Currently, dense sea ice limits Arctic voyages to less than 2000"; by 2050 ASR voyages "are projected to reach
        12,218 under the PTS and 23,205 under the OTS". We show the pessimistic (PTS) value. *reported* (paper read via
        Europe PMC, PMC12480068). */}
    <div style={{ position: "absolute", left: 70, top: 420, opacity }}>
      <div style={{ ...num, fontSize: 62, fontWeight: 500, lineHeight: 1, letterSpacing: "-0.03em", color: color.text, whiteSpace: "nowrap" }}>
        {"<"}2,000 → 12,218
      </div>
      <div style={{ ...typeset.label, fontSize: 26, color: color.ice300, marginTop: 12 }}>Arctic sea route voyages, today → 2050</div>
    </div>
    <div style={{ position: "absolute", right: 70, bottom: 44, ...num, fontSize: 14, color: color.ice500, opacity }}>
      Zhao et al. 2025, Nature Communications 16:8431 (pessimistic trade scenario)
    </div>
  </>
);

/**
 * Frame 02 picture. `cam` moves the Earth (stars get a tenth of the motion: they are far away);
 * `sat` overrides where the satellite is drawn, for the transitions.
 */
export const SatelliteScene: React.FC<{
  t: number;
  text?: number;
  pings?: number;
  cam?: Cam;
  sat?: { x: number; y: number; scale: number; opacity?: number };
  shipDot?: number;
  wm?: boolean;
}> = ({ t, text = 1, pings = 1, cam = REST_CAM, sat, shipDot = 1, wm = true }) => {
  const drift = sat ? 0 : Math.sin(2 * Math.PI * t) * 4; // a transition flying the satellite sets its exact place
  const dot = camPoint(cam, SHIP_DOT);
  const S = sat ?? { x: SAT.x, y: SAT.y, scale: 1, opacity: 1 };
  const antenna: [number, number] = [S.x + 26 * S.scale * Math.sin(8 * D2R), S.y + drift + 26 * S.scale * Math.cos(8 * D2R)];
  const antenna2: [number, number] = [SAT2.x + 26 * SAT2.scale * Math.sin(8 * D2R), SAT2.y - drift * 0.5 + 26 * SAT2.scale * Math.cos(8 * D2R)];
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <g transform={camTransform({ s: 1 + (cam.s - 1) * 0.08, f: cam.f, to: cam.f })}>
          <Stars t={t} width={W} height={GLOBE.cy - GLOBE.r + 40} />
        </g>
        <g transform={camTransform(cam)}>
          <Globe />
        </g>
        <ShipDot p={dot} opacity={shipDot} />
        {/* second sensor: smaller and further back, same heading; it fades with the caption */}
        <g opacity={text * 0.92}>
          <Satellite x={SAT2.x} y={SAT2.y - drift * 0.5} scale={SAT2.scale} glint={0.5 + 0.5 * Math.sin(2 * Math.PI * t + 1.3)} />
        </g>
        <g opacity={pings}>
          <Pings t={t} from={antenna} to={dot} />
        </g>
        {/* sensor 2 pings the same ship point with the same animation (feedback round 2) */}
        <g opacity={pings * text}>
          <Pings t={t} from={antenna2} to={dot} />
        </g>
        <g opacity={S.opacity ?? 1}>
          <Satellite x={S.x} y={S.y + drift} scale={S.scale} glint={0.5 + 0.5 * Math.sin(2 * Math.PI * t)} />
        </g>
      </svg>
      <SatCaption opacity={text} />
      {wm && <Wordmark />}
    </AbsoluteFill>
  );
};

export const Frame02Satellite: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <SatelliteScene t={(frame % LOOP_02) / LOOP_02} />
      <Grain />
    </AbsoluteFill>
  );
};
