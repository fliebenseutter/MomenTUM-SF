import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { ICE_BANDS, baseMap } from "../lib/mapImage";
import { project } from "../lib/projection";
import { findRoute, scene } from "../lib/scene";
import { color, font, LOOP, num } from "../lib/theme";
import { DataTag, Grain, Title, Vignette, Wordmark, wave } from "../lib/ui";
import { Ship } from "../lib/RouteMap";

export const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const Legend: React.FC<{ opacity?: number; blocked?: boolean; routes?: boolean }> = ({ opacity = 1, blocked, routes }) => (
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
    {(blocked || routes) && (
      <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
        {routes && (
          <>
            <span><span style={{ color: color.accent }}>━━</span> dromos</span>
            <span><span style={{ color: color.neutral400 }}>╍╍</span> naive</span>
          </>
        )}
        {blocked && <span><span style={{ color: color.danger }}>▨</span> blocked (fixture: SIC ≥ 90 %)</span>}
      </div>
    )}
  </div>
);

/** Shared map backdrop for frame 4: base map with a slow seamless drift. */
export const DriftingMap: React.FC<{ t: number }> = ({ t }) => (
  <Img
    src={baseMap()}
    style={{ position: "absolute", inset: 0, transform: `translate(${(wave(t) * 2.5).toFixed(2)}px, ${((1 - Math.cos(2 * Math.PI * t)) * 0.75).toFixed(2)}px)` /* both 0 at t=0 so transitions hand off exactly */ }}
  />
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
        {[0, 0.5].map((phase) => {
          const k = (t + phase) % 1; // two pulses per loop, seamless
          return (
            <circle
              key={phase}
              cx={sx}
              cy={sy}
              r={interpolate(k, [0, 1], [14, 70])}
              fill="none"
              stroke={color.accent}
              strokeWidth={2}
              opacity={interpolate(k, [0, 0.15, 1], [0, 0.9, 0])}
            />
          );
        })}
        <Ship p={[sx, sy]} angle={Math.PI} />
      </svg>
      <Vignette />
      <Title kicker={`Northwest Passage · ${dateLabel(date)}`} title="The ice, seen from orbit" />
      <Wordmark />
      <Legend />
      <DataTag />
      <Grain />
    </AbsoluteFill>
  );
};
