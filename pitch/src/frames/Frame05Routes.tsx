import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ICEFREE_NOTE, iceFreeKpis } from "../lib/detour";
import { RouteMap } from "../lib/RouteMap";
import { findRoute, type Route, type ShipClass } from "../lib/scene";
import { color, font, LOOP, num } from "../lib/theme";
import { DataTag, fmt, Grain, Title, Vignette, Wordmark } from "../lib/ui";
import { Legend, dateLabel } from "./Frame04Map";

export type RoutesProps = { shipClass: ShipClass };

export const CLASS_LABEL: Record<ShipClass, string> = { PC3: "Polar Class 3", PC7: "Polar Class 7", none: "non-ice-class" };

const days = (h: number | null | undefined) => (h == null ? "—" : `${fmt(h / 24)} days`);

const RouteRow: React.FC<{ swatch: React.ReactNode; name: string; nm: string; time: string; dim?: boolean }> = ({ swatch, name, nm, time, dim }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "8px 0", opacity: dim ? 0.85 : 1 }}>
    <svg width={56} height={14}>{swatch}</svg>
    <span style={{ width: 210, fontSize: 26, fontWeight: 600 }}>{name}</span>
    <span style={{ ...num, fontSize: 28, width: 180, textAlign: "right" }}>{nm}</span>
    <span style={{ ...num, fontSize: 28, width: 160, textAlign: "right", color: color.ice300 }}>{time}</span>
  </div>
);

/**
 * Route card, right of the routes (the southern route needs the lower left): dromos (real route from WS B) against the ice-free route (estimate, lib/detour.ts).
 * Simplified on purpose: distance and days only; the full KPIs stay in the GeoJSON and the demo.
 */
export const RouteCard: React.FC<{ aware?: Route; shipClass: ShipClass; opacity?: number; style?: React.CSSProperties }> = ({ aware, shipClass, opacity = 1, style }) => {
  const d = iceFreeKpis(shipClass);
  const shorter = aware?.distance_nm != null ? d.distance_nm - aware.distance_nm : null;
  return (
    <div
      style={{
        position: "absolute",
        right: 70,
        top: 400,
        width: 720,
        boxSizing: "border-box",
        padding: "18px 30px 16px",
        background: "rgba(11,29,46,0.88)",
        border: `1px solid ${color.ocean500}`,
        borderRadius: 10,
        fontFamily: font.sans,
        color: color.text,
        opacity,
        ...style,
      }}
    >
      <div>
        <div>
          {aware ? (
            <RouteRow
              swatch={<line x1={2} y1={7} x2={54} y2={7} stroke={color.accent} strokeWidth={6} strokeLinecap="round" />}
              name="dromos"
              nm={`${fmt(aware.distance_nm)} nm`}
              time={days(aware.duration_h)}
            />
          ) : (
            <div style={{ fontSize: 26, fontWeight: 600, color: color.danger, padding: "8px 0" }}>No safe route through the ice today</div>
          )}
          <RouteRow
            swatch={<line x1={2} y1={7} x2={54} y2={7} stroke={color.neutral400} strokeWidth={4} strokeDasharray="10 7" strokeLinecap="round" />}
            name="ice-free route*"
            nm={`≈${fmt(d.distance_nm)} nm`}
            time={`≈${days(d.duration_h)}`}
            dim
          />
        </div>
        {shorter !== null && (
          <div style={{ marginTop: 14, display: "flex", alignItems: "baseline", gap: 18 }}>
            <div style={{ ...num, fontSize: 64, fontWeight: 500, color: color.accent, lineHeight: 1 }}>{fmt(shorter)} nm</div>
            <div style={{ fontSize: 24, color: color.ice300 }}>shorter with dromos</div>
          </div>
        )}
      </div>
      <div style={{ fontSize: 16, color: color.ice500, marginTop: 10 }}>{ICEFREE_NOTE}</div>
    </div>
  );
};

/** Full routes scene; `reveal` and `cardIn` let transitions build it up. `zoom` 1 = zoomed onto the route. */
export const RoutesScene: React.FC<RoutesProps & { frame: number; reveal?: number; cardIn?: number; zoom?: number }> = ({
  shipClass,
  frame,
  reveal = 1,
  cardIn = 1,
  zoom = 1,
}) => {
  const aware = findRoute(shipClass, "ice_aware");
  const f = frame % LOOP;
  const shipAt = interpolate(f, [0, 150], [0, 1], { extrapolateRight: "clamp" });
  const shipOpacity = interpolate(f, [0, 10, 150, 170], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const date = aware?.date ?? findRoute(shipClass, "naive")?.date ?? "";
  const title = aware ? "The short way, safely" : `${CLASS_LABEL[shipClass]}: only the long way round`;
  return (
    <AbsoluteFill style={{ background: color.ocean700 }}>
      <RouteMap
        shipClass={shipClass}
        aware={aware}
        zoom={zoom}
        reveal={reveal}
        shipAt={reveal >= 1 && aware ? shipAt : null}
        shipOpacity={shipOpacity}
        dashOffset={(-f * 24 * 4) / LOOP} /* 4 dash periods per loop: seamless */
        hatch={reveal}
        labels={reveal}
      />
      <Vignette />
      <Title kicker={`Northwest Passage · ${CLASS_LABEL[shipClass]} · ${dateLabel(date)}`} title={title} opacity={cardIn} />
      <RouteCard aware={aware} shipClass={shipClass} opacity={cardIn} style={{ transform: `translateY(${(1 - cardIn) * 30}px)` }} />
      <Legend risk={shipClass} opacity={cardIn} />
      <DataTag />
    </AbsoluteFill>
  );
};

export const Frame05Routes: React.FC<RoutesProps> = ({ shipClass }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <RoutesScene shipClass={shipClass} frame={frame} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
