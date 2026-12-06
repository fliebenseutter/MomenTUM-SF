import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { ICE_BANDS, MAP_IMG, baseMap, modelOutline } from "../lib/mapImage";
import { project } from "../lib/projection";
import { hasModel, scene, startPoint, type ShipClass } from "../lib/scene";
import { alpha, color, font, LOOP, num } from "../lib/theme";
import { DETOUR_LABEL } from "../lib/detour";
import { DataTag, Grain, Title, Vignette, Wordmark, wave } from "../lib/ui";
import { Ship } from "../lib/RouteMap";

export const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const RISK_LABEL: Record<ShipClass, { blocked: string; elevated?: string }> = {
  PC3: { blocked: "blocked for PC3", elevated: "elevated risk" },
  PC7: { blocked: "blocked for PC7", elevated: "elevated risk" },
  none: { blocked: "blocked for non-ice-class" },
};

const BG_LABEL: Record<string, string> = { osisaf: "OSI SAF", cmems: "Copernicus Marine" };
const bgLabel = (source?: string) => (source ? (BG_LABEL[source] ?? source) : "no data");

/** Map legend. `risk` adds the POLARIS hatch keys for that ship class; `model` the AI model footprint key. */
export const Legend: React.FC<{ opacity?: number; risk?: ShipClass; routes?: boolean; model?: boolean }> = ({ opacity = 1, risk, routes, model }) => (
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
    {model && hasModel() && (
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
        <span style={{ width: 18, height: 12, border: `2px solid ${color.ice100}`, background: alpha(color.ice100, 0.1), borderRadius: 2, display: "inline-block", boxSizing: "border-box" }} />
        <span>AI model area (SAR scene) · elsewhere {bgLabel(scene.ice.background?.source)}</span>
      </div>
    )}
    {(risk || routes) && (
      <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
        {routes && (
          <>
            <span><span style={{ color: color.accent }}>━━</span> dromos</span>
            <span><span style={{ color: color.neutral400 }}>╍╍</span> {DETOUR_LABEL}</span>
          </>
        )}
        {risk && <span><span style={{ color: color.dangerInk }}>▨</span> {RISK_LABEL[risk].blocked}</span>}
        {risk && RISK_LABEL[risk].elevated && <span><span style={{ color: color.dangerInk, opacity: 0.75 }}>▧</span> {RISK_LABEL[risk].elevated}</span>}
      </div>
    )}
  </div>
);

/** Shared map backdrop for frame 4: base map (plus the AI model footprint, if any) with a slow seamless drift. */
export const DriftingMap: React.FC<{ t: number }> = ({ t }) => {
  const transform = `translate(${(wave(t) * 2.5).toFixed(2)}px, ${((1 - Math.cos(2 * Math.PI * t)) * 0.75).toFixed(2)}px)`; // both 0 at t=0 so transitions hand off exactly
  return (
    <>
      <Img src={baseMap()} style={{ ...MAP_IMG, transform }} />
      {hasModel() && <Img src={modelOutline()} style={{ ...MAP_IMG, transform }} />}
    </>
  );
};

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
  const start = startPoint() ?? [-66, 74];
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
      <Legend model />
      <DataTag />
      <Grain />
    </AbsoluteFill>
  );
};
