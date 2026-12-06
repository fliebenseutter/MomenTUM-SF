import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { color, font, LOOP, num } from "../../lib/theme";
import { Grain, Title, Wordmark } from "../../lib/ui";
import { Satellite } from "../intro/art";

// Frame 08: where our own satellites fly. Schematic, not to scale (altitude exaggerated, GEO
// distance compressed). Every number on screen comes from
// docs/research/fliebenseutter/2026-12-05-own-satellite/orbit.py (two-body + J2).

const D2R = Math.PI / 180;
const C = { x: 520, y: 640 }; // globe centre
const R = 250; // Earth radius, px
const RO = R * 1.32; // orbit radius (altitude exaggerated for legibility)
const VIEW = 25 * D2R; // we look from 25 deg above the equator
const TILT = 7.8 * D2R; // 97.8 deg inclination = 7.8 deg past the pole
const PLANES = [0, 60, 120]; // 3 planes, spread over 12 h of local time
const PER_PLANE = 2;

type P3 = { x: number; y: number; z: number };

/** Point on the orbit plane rotated by `plane` deg about the polar axis, at argument of latitude u. */
const orbitPoint = (plane: number, u: number, r = RO): P3 => {
  // orbit plane first contains the polar axis, then is tilted by TILT about the line of nodes
  const xo = r * Math.cos(u);
  const yo = r * Math.sin(u) * Math.cos(TILT);
  const zo = r * Math.sin(u) * Math.sin(TILT);
  const t = plane * D2R;
  return { x: xo * Math.cos(t) - zo * Math.sin(t), y: yo, z: xo * Math.sin(t) + zo * Math.cos(t) };
};

/** Earth-fixed point (lat, lon) on the sphere; lon 0 faces the viewer. */
const surface = (lat: number, lon: number, r = R): P3 => ({
  x: r * Math.cos(lat * D2R) * Math.sin(lon * D2R),
  y: r * Math.sin(lat * D2R),
  z: r * Math.cos(lat * D2R) * Math.cos(lon * D2R),
});

/** Tilt the world toward the viewer and project to the screen. z > 0 = front. */
const project = (p: P3) => {
  const y = p.y * Math.cos(VIEW) - p.z * Math.sin(VIEW);
  const z = p.y * Math.sin(VIEW) + p.z * Math.cos(VIEW);
  return { sx: C.x + p.x, sy: C.y - y, z, hidden: z < 0 && Math.hypot(p.x, y) < R };
};

const ring = (lat: number) =>
  Array.from({ length: 121 }, (_, i) => project(surface(lat, -180 + i * 3)))
    .map((q, i) => `${i ? "L" : "M"}${q.sx.toFixed(1)},${q.sy.toFixed(1)}`)
    .join("") + "Z";

const STATION = surface(78.2, -25); // Svalbard (schematic longitude, front side)

const Stat: React.FC<{ k: string; v: string; sub?: string; tone?: string; y: number }> = ({ k, v, sub, tone = color.text, y }) => (
  <div style={{ position: "absolute", left: 1060, top: y, width: 800 }}>
    <div style={{ ...num, fontSize: 17, letterSpacing: 1.5, color: color.ice500, textTransform: "uppercase" }}>{k}</div>
    <div style={{ ...num, fontSize: 40, fontWeight: 500, color: tone, marginTop: 4 }}>{v}</div>
    {sub && <div style={{ fontFamily: font.sans, fontSize: 21, color: color.ice300, marginTop: 4, lineHeight: 1.35 }}>{sub}</div>}
  </div>
);

export const Frame08Orbit: React.FC = () => {
  const f = useCurrentFrame() % LOOP;
  const t = f / LOOP; // one orbit per loop: seamless
  // Text is static: the satellites orbit seamlessly, so this loop plays without a hold point.
  const st = project(STATION);

  // Orbit tracks as short segments so the back half can be dimmed and hidden behind the Earth.
  const tracks = PLANES.flatMap((plane) =>
    Array.from({ length: 180 }, (_, i) => {
      const a = project(orbitPoint(plane, (i * 2 * Math.PI) / 180));
      const b = project(orbitPoint(plane, ((i + 1) * 2 * Math.PI) / 180));
      if (a.hidden || b.hidden) return null;
      return <line key={`${plane}-${i}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={color.ice500} strokeWidth={a.z > 0 ? 2 : 1} opacity={a.z > 0 ? 0.75 : 0.3} />;
    }),
  );

  const sats = PLANES.flatMap((plane, pi) =>
    Array.from({ length: PER_PLANE }, (_, k) => {
      const u = 2 * Math.PI * (t + k / PER_PLANE + pi / (PLANES.length * PER_PLANE));
      const q = project(orbitPoint(plane, u));
      return { q, key: `${plane}-${k}` };
    }),
  );

  // Downlink: a satellite close to Svalbard flashes a beam to the station.
  const links = sats.filter(({ q }) => !q.hidden && q.z > -40 && Math.hypot(q.sx - st.sx, q.sy - st.sy) < 190);

  // GEO: far away on the right (distance compressed), dashed line of sight grazing the Arctic.
  const geo = { x: 960, y: C.y - 30 };
  const arctic75 = project(surface(75, 35));

  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <Title kicker="Our own satellites · orbit" title="Polar orbit, not geostationary" />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <defs>
          <radialGradient id="earth08" cx="40%" cy="35%" r="75%">
            <stop offset="0%" stopColor={color.ocean500} />
            <stop offset="100%" stopColor={color.ocean700} />
          </radialGradient>
        </defs>
        {tracks}
        <circle cx={C.x} cy={C.y} r={R} fill="url(#earth08)" stroke={color.ocean500} strokeWidth={2} />
        {/* Arctic ice cap (schematic) and the corridor band 68-78 N */}
        <path d={ring(66)} fill={color.ice100} opacity={0.85} />
        <path d={ring(68)} fill="none" stroke={color.accent} strokeWidth={2} strokeDasharray="6 6" />
        <path d={ring(78)} fill="none" stroke={color.accent} strokeWidth={2} strokeDasharray="6 6" />
        {/* front half of the tracks again, over the globe */}
        {PLANES.flatMap((plane) =>
          Array.from({ length: 180 }, (_, i) => {
            const a = project(orbitPoint(plane, (i * 2 * Math.PI) / 180));
            const b = project(orbitPoint(plane, ((i + 1) * 2 * Math.PI) / 180));
            if (a.z <= 0 || b.z <= 0) return null;
            return <line key={`f${plane}-${i}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={color.ice300} strokeWidth={2} opacity={0.85} />;
          }),
        )}
        {/* Svalbard ground station */}
        {links.map(({ q, key }) => (
          <line key={`l${key}`} x1={q.sx} y1={q.sy} x2={st.sx} y2={st.sy} stroke={color.accent} strokeWidth={3} opacity={0.9} />
        ))}
        <circle cx={st.sx} cy={st.sy} r={8} fill={color.accent} />
        <text x={st.sx - 90} y={st.sy - 2} textAnchor="end" fontFamily={font.sans} fontSize={20} fill={color.text}>
          Svalbard
        </text>
        {sats.map(({ q, key }) =>
          q.hidden ? null : (
            <g key={key} opacity={q.z > 0 ? 1 : 0.45}>
              <Satellite x={q.sx} y={q.sy} scale={0.13} rotate={0} />
              <circle cx={q.sx} cy={q.sy} r={5} fill={color.accent} />
            </g>
          ),
        )}
        {/* GEO: grazing line of sight */}
        <g>
          <line x1={geo.x} y1={geo.y} x2={arctic75.sx} y2={arctic75.sy} stroke={color.danger} strokeWidth={2.5} strokeDasharray="10 8" />
          <Satellite x={geo.x} y={geo.y} scale={0.2} rotate={0} />
          <text x={geo.x} y={geo.y + 46} textAnchor="middle" fontFamily={font.sans} fontSize={20} fill={color.danger}>
            GEO · 35,786 km
          </text>
          <text x={geo.x} y={geo.y + 72} textAnchor="middle" fontFamily={font.sans} fontSize={16} fill={color.ice500}>
            (distance not to scale)
          </text>
        </g>
      </svg>

      <Stat y={200} k="Orbit" v="600 km · 97.8° · dawn-dusk" sub="Sun-synchronous: same light every pass, solar panels always lit, radar crosses the Arctic every orbit and reaches 87°N." />
      <Stat y={385} k="Pathfinder · 1 satellite" v="3–5 Arctic looks / day" sub="Imaging chances at 70–75°N (SAR, 20–45° incidence, either side)." />
      <Stat y={555} k="Constellation · 6 satellites, 3 planes" v="a look every ~1 h (mean)" sub="Mean gap 0.8–1.2 h at 70–75°N, worst gap ≤ 7 h. Downlink at Svalbard on 96% of orbits." tone={color.accent} />
      <Stat y={760} k="Why not geostationary" v="6° above the horizon at 75°N" sub="68× farther than LEO, pixels smeared 9×, no view above 81°N, and no radar from GEO." tone={color.danger} />

      <div style={{ position: "absolute", left: 70, bottom: 44, ...num, fontSize: 14, color: color.ice500, letterSpacing: 0.5, lineHeight: 1.35 }}>
        Schematic, not to scale. Numbers: orbit.py (two-body + J2; checked against Sentinel-1: 175 orbits / 12 days at 693 km)
      </div>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
