import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DETOUR_LABEL, detourKpis } from "../lib/detour";
import { RouteMap } from "../lib/RouteMap";
import { findRoute, scene, type Chart, type Route, type ShipClass } from "../lib/scene";
import { alpha, color, font, LOOP, num, typeset } from "../lib/theme";
import { DataTag, fmt, Grain, Title, Vignette, Wordmark } from "../lib/ui";
import { Legend } from "./Frame04Map";

/**
 * `chart` "stale" (hero scenes only): the conventional ship's view, on the week-old, coarse chart it planned on. No
 * dromos route is drawn there; the card says the passage looks closed and shows the detour.
 */
export type RoutesProps = { shipClass: ShipClass; chart?: Chart };

export const CLASS_LABEL: Record<ShipClass, string> = { PC3: "Polar Class 3", PC7: "Polar Class 7", none: "non-ice-class" };

const RouteRow: React.FC<{ swatch: React.ReactNode; name: string; nm: string; dim?: boolean }> = ({ swatch, name, nm, dim }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "8px 0", opacity: dim ? 0.85 : 1 }}>
    <svg width={56} height={14}>{swatch}</svg>
    <span style={{ width: 330, ...typeset.label, fontSize: 26, whiteSpace: "nowrap" }}>{name}</span>
    <span style={{ ...num, fontSize: 28, width: 200, textAlign: "right" }}>{nm}</span>
  </div>
);

const DETOUR_SWATCH = <line x1={2} y1={7} x2={54} y2={7} stroke={color.neutral400} strokeWidth={4} strokeDasharray="10 7" strokeLinecap="round" />;

// One short line (spec §4); the full caveats (open-water speed, no canal fees) are in SPEAKER-SCRIPT.md.
const heroFootnote = () => {
  const s = scene.stale;
  return `* Scenario: a ship on last week's ${s ? `${fmt(s.coarse_km)} km ` : ""}chart goes round via Panama.`;
};

/**
 * Route card, under the map: dromos (real route from WS B) against the long way round (lib/detour.ts): the hero's
 * conventional ship (a scenario) or, on other scenes, the ice-free detour (an estimate).
 * Text-light on purpose (spec §4): distance and one savings figure. Days and fuel are spoken.
 */
export const RouteCard: React.FC<{ aware?: Route; shipClass: ShipClass; chart?: Chart; opacity?: number; style?: React.CSSProperties }> = ({
  aware,
  shipClass,
  chart = "fresh",
  opacity = 1,
  style,
}) => {
  const d = detourKpis(shipClass);
  const hero = scene.hero;
  const stale = chart === "stale" && scene.stale !== null;
  const shorter = aware?.distance_nm != null ? d.distance_nm - aware.distance_nm : null;
  // Hero: the README's number and wording ("up to 90 %"), straight from the hero GeoJSON's `saved`.
  const heroPct = hero && aware && shipClass === hero.ship_class ? Math.round(hero.saved.distance_pct) : null;
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        top: 680,
        padding: "18px 30px 16px",
        background: alpha(color.ocean900, 0.9),
        border: `1px solid ${color.line}`,
        borderRadius: 6,
        fontFamily: font.sans,
        color: color.text,
        opacity,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-end", gap: 60 }}>
        <div>
          {stale ? (
            <div style={{ ...typeset.label, fontSize: 26, color: color.danger, padding: "8px 0" }}>No safe passage</div>
          ) : aware ? (
            <RouteRow
              swatch={<line x1={2} y1={7} x2={54} y2={7} stroke={color.accent} strokeWidth={6} strokeLinecap="round" />}
              name="dromos"
              nm={`${fmt(aware.distance_nm)} nm`}
            />
          ) : (
            <div style={{ ...typeset.label, fontSize: 26, color: color.danger, padding: "8px 0" }}>No safe route today</div>
          )}
          <RouteRow swatch={DETOUR_SWATCH} name={`${DETOUR_LABEL}*`} nm={`${hero ? "" : "≈"}${fmt(d.distance_nm)} nm`} dim />
        </div>
        {heroPct !== null && shorter !== null ? (
          <div style={{ paddingBottom: 10 }}>
            <div style={{ fontSize: 24, color: color.ice300 }}>up to</div>
            <div style={{ ...num, fontSize: 64, fontWeight: 500, color: color.accent, lineHeight: 1 }}>{heroPct} % shorter*</div>
          </div>
        ) : shorter !== null && (
          <div style={{ paddingBottom: 10 }}>
            <div style={{ ...num, fontSize: 64, fontWeight: 500, color: color.accent, lineHeight: 1 }}>{fmt(shorter)} nm*</div>
            <div style={{ fontSize: 24, color: color.ice300, marginTop: 6 }}>shorter</div>
          </div>
        )}
      </div>
      <div style={{ fontSize: 16, color: color.ice500, marginTop: 10, maxWidth: 1040, lineHeight: 1.35 }}>
        {hero ? heroFootnote() : "* Estimated, via Panama and the Bering Strait."}
      </div>
    </div>
  );
};

/**
 * Hero result card (feedback 2026-12-06): the old way (weekly ice chart → round via Panama) against dromos, as two
 * bars drawn to scale, so "way, way longer" is visible at a glance. The saving itself is on the next frame.
 */
export const CompareBars: React.FC<{ aware: Route; opacity?: number; style?: React.CSSProperties }> = ({ aware, opacity = 1, style }) => {
  const hero = scene.hero!;
  const conv = hero.conventional.distance_nm;
  const MAXW = 760;
  const rows = [
    { name: "Weekly ice chart · via Panama*", nm: conv, fill: color.neutral400, dashed: true },
    { name: "dromos · fresh satellite data", nm: aware.distance_nm ?? 0, fill: color.accent, dashed: false },
  ];
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        top: 742,
        padding: "20px 30px 16px",
        background: alpha(color.ocean900, 0.9),
        border: `1px solid ${color.line}`,
        borderRadius: 6,
        color: color.text,
        opacity,
        ...style,
      }}
    >
      {rows.map((r) => (
        <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 22, padding: "7px 0" }}>
          <span style={{ width: 380, ...typeset.label, fontSize: 24, whiteSpace: "nowrap", color: r.dashed ? color.ice300 : color.text }}>{r.name}</span>
          <span style={{ width: MAXW, display: "flex", alignItems: "center", gap: 16 }}>
            <span
              style={{
                display: "inline-block",
                height: 18,
                width: Math.max(8, (MAXW - 170) * (r.nm / conv)),
                borderRadius: 3,
                background: r.dashed ? `repeating-linear-gradient(90deg, ${r.fill} 0 22px, transparent 22px 32px)` : r.fill,
              }}
            />
            <span style={{ ...num, fontSize: 28, whiteSpace: "nowrap" }}>{fmt(r.nm)} nm</span>
          </span>
        </div>
      ))}
      <div style={{ fontSize: 16, fontFamily: font.sans, color: color.ice500, marginTop: 8 }}>{heroFootnote()}</div>
    </div>
  );
};

/** Full routes scene; `reveal` and `cardIn` let transitions build it up. `zoom` 1 = zoomed onto the route. */
export const RoutesScene: React.FC<RoutesProps & { frame: number; reveal?: number; cardIn?: number; zoom?: number }> = ({
  shipClass,
  chart: chartProp = "fresh",
  frame,
  reveal = 1,
  cardIn = 1,
  zoom = 1,
}) => {
  const stale = chartProp === "stale" && scene.stale ? scene.stale : null;
  const chart: Chart = stale ? "stale" : "fresh";
  // The stale chart is the conventional ship's view: the dromos route isn't on it.
  const aware = stale ? undefined : findRoute(shipClass, "ice_aware");
  const f = frame % LOOP;
  const shipAt = interpolate(f, [0, 150], [0, 1], { extrapolateRight: "clamp" });
  const shipOpacity = interpolate(f, [0, 10, 150, 170], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hero = scene.hero !== null;
  // Headline only (spec §4): corridor, ship class, date and chart age are spoken (frame 04 shows the date).
  const title = stale
    ? "Last week's chart: no way through."
    : aware
      ? hero
        ? "Weekly ice chart says Panama. We go through."
        : "The short way, safely."
      : `${CLASS_LABEL[shipClass]}: only the long way round.`;
  return (
    <AbsoluteFill style={{ background: color.ocean700 }}>
      <RouteMap
        shipClass={shipClass}
        chart={chart}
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
      <Title title={title} opacity={cardIn} />
      {hero && aware && !stale ? (
        <CompareBars aware={aware} opacity={cardIn} style={{ transform: `translateY(${(1 - cardIn) * 30}px)` }} />
      ) : (
        <RouteCard aware={aware} shipClass={shipClass} chart={chart} opacity={cardIn} style={{ transform: `translateY(${(1 - cardIn) * 30}px)` }} />
      )}
      <Legend risk={shipClass} opacity={cardIn} />
      <DataTag text={stale ? `Ice: ${stale.credit}` : undefined} />
    </AbsoluteFill>
  );
};

export const Frame05Routes: React.FC<RoutesProps> = ({ shipClass, chart }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <RoutesScene shipClass={shipClass} chart={chart} frame={frame} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
