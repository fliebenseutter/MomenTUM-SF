import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { ICE_BANDS, MAP_IMG, baseMap } from "../lib/mapImage";
import { project } from "../lib/projection";
import { findRoute, scene, type ShipClass } from "../lib/scene";
import { color, font, LOOP, num } from "../lib/theme";
import { DataTag, Grain, Title, Vignette, Wordmark, wave } from "../lib/ui";
import { Ship } from "../lib/RouteMap";

export const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const RISK_LABEL: Record<ShipClass, { blocked: string; elevated?: string }> = {
  PC3: { blocked: "blocked for PC3", elevated: "elevated risk" },
  PC7: { blocked: "blocked for PC7", elevated: "elevated risk" },
  none: { blocked: "blocked for non-ice-class" },
};

/** Map legend. `risk` adds the POLARIS hatch keys for that ship class. */
export const Legend: React.FC<{ opacity?: number; risk?: ShipClass; routes?: boolean }> = ({ opacity = 1, risk, routes }) => (
  <div style={{ position: "absolute", right: 70, bottom: 44, opacity, fontFamily: font.sans, color: color.ice300, fontSize: 17 }}>
    <div style={{ ...num, fontSize: 14, letterSpacing: 1.5, color: color.ice500, marginBottom: 8 }}>ICE CONCENTRATION</div>
    <div style={{ display: "flex", gap: 14 }}>
      {ICE_BANDS.map((b) => (
        <div key={b.min} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 18, height: 12, background: b.fill, borderRadius: 2, display: "inline-block" }} />
          <span style={num}>{b.label}</span>
        </div>
      ))}
    </div>
    {(risk || routes) && (
      <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
        {routes && (
          <>
            <span><span style={{ color: color.accent }}>━━</span> dromos</span>
            <span><span style={{ color: color.neutral400 }}>╍╍</span> ice-free detour</span>
          </>
        )}
        {risk && <span><span style={{ color: color.danger }}>▨</span> {RISK_LABEL[risk].blocked}</span>}
        {risk && RISK_LABEL[risk].elevated && <span><span style={{ color: color.danger, opacity: 0.6 }}>▧</span> {RISK_LABEL[risk].elevated}</span>}
      </div>
    )}
  </div>
);

/** Shared map backdrop for frame 4: base map with a slow seamless drift. */
export const DriftingMap: React.FC<{ t: number }> = ({ t }) => (
  <Img
    src={baseMap()}
    style={{ ...MAP_IMG, transform: `translate(${(wave(t) * 2.5).toFixed(2)}px, ${((1 - Math.cos(2 * Math.PI * t)) * 0.75).toFixed(2)}px)` /* both 0 at t=0 so transitions hand off exactly */ }}
  />
);

/** Two seamless pulses per loop around the ship (shared with 04 → 04b, so the hand-off matches exactly). */
export const ShipPulse: React.FC<{ t: number; p: [number, number]; opacity?: number }> = ({ t, p, opacity = 1 }) => (
  <>
    {[0, 0.5].map((phase) => {
      const k = (t + phase) % 1;
      return (
        <circle
          key={phase}
          cx={p[0]}
          cy={p[1]}
          r={interpolate(k, [0, 1], [14, 70])}
          fill="none"
          stroke={color.accent}
          strokeWidth={2}
          opacity={interpolate(k, [0, 0.15, 1], [0, 0.9, 0]) * opacity}
        />
      );
    })}
  </>
);

export const Frame04Map: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / LOOP;
  const start = findRoute("PC7", "ice_aware")?.coords[0] ?? [-66, 74];
  const [sx, sy] = project(start);
  const date = scene.routes[0]?.date ?? "";

  return (
    <AbsoluteFill style={{ background: color.ocean700 }}>
      <DriftingMap t={t} />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <ShipPulse t={t} p={[sx, sy]} />
        <Ship p={[sx, sy]} angle={Math.PI} />
      </svg>
      <Vignette />
      <Title kicker={`Northwest Passage · ${dateLabel(date)}`} title="Where the ice is" />
      <Wordmark />
      <Legend />
      <DataTag />
      <Grain />
    </AbsoluteFill>
  );
};
