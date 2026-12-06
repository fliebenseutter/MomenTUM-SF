import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DETOUR_LABEL, detourKpis } from "../lib/detour";
import { RouteMap } from "../lib/RouteMap";
import { findRoute, scene, type Chart, type Route, type ShipClass } from "../lib/scene";
import { color, font, LOOP, num } from "../lib/theme";
import { DataTag, fmt, Grain, Title, Vignette, Wordmark } from "../lib/ui";
import { Legend, dateLabel } from "./Frame04Map";

/**
 * `chart` "stale" (hero scenes only): the conventional ship's view, on the week-old, coarse chart it planned on. No
 * dromos route is drawn there; the card says the passage looks closed and shows the detour.
 */
export type RoutesProps = { shipClass: ShipClass; chart?: Chart };

export const CLASS_LABEL: Record<ShipClass, string> = { PC3: "Polar Class 3", PC7: "Polar Class 7", none: "non-ice-class" };

const days = (h: number | null | undefined) => (h == null ? "—" : `${fmt(h / 24)} days`);

const RouteRow: React.FC<{ swatch: React.ReactNode; name: string; nm: string; time: string; dim?: boolean }> = ({ swatch, name, nm, time, dim }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "8px 0", opacity: dim ? 0.85 : 1 }}>
    <svg width={56} height={14}>{swatch}</svg>
    <span style={{ width: 330, fontSize: 26, fontWeight: 600, whiteSpace: "nowrap" }}>{name}</span>
    <span style={{ ...num, fontSize: 28, width: 200, textAlign: "right" }}>{nm}</span>
    <span style={{ ...num, fontSize: 28, width: 160, textAlign: "right", color: color.ice300 }}>{time}</span>
  </div>
);

const DETOUR_SWATCH = <line x1={2} y1={7} x2={54} y2={7} stroke={color.neutral400} strokeWidth={4} strokeDasharray="10 7" strokeLinecap="round" />;

const heroFootnote = () => {
  const s = scene.stale;
  return `* Scenario, not a recorded voyage: a ship planning on last week's ${s ? `${fmt(s.coarse_km)} km ` : ""}chart finds no safe passage and goes round via Panama. Days at open-water speed; canal fees not included.`;
};

/**
 * Route card, under the map: dromos (real route from WS B) against the long way round (lib/detour.ts): the hero's
 * conventional ship (a scenario) or, on other scenes, the ice-free detour (an estimate).
 * Simplified on purpose: distance and days only; the full KPIs stay in the GeoJSON and the demo.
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
        background: "rgba(11,29,46,0.88)",
        border: `1px solid ${color.ocean500}`,
        borderRadius: 10,
        fontFamily: font.sans,
        color: color.text,
        opacity,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-end", gap: 60 }}>
        <div>
          {stale ? (
            <div style={{ fontSize: 26, fontWeight: 600, color: color.danger, padding: "8px 0" }}>No safe passage on this chart</div>
          ) : aware ? (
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
            swatch={DETOUR_SWATCH}
            name={`${DETOUR_LABEL}*`}
            nm={`${hero ? "" : "≈"}${fmt(d.distance_nm)} nm`}
            time={d.duration_h == null ? "—" : `≈${days(d.duration_h)}`}
            dim
          />
        </div>
        {heroPct !== null && shorter !== null ? (
          <div style={{ paddingBottom: 10 }}>
            <div style={{ fontSize: 24, color: color.ice300 }}>up to</div>
            <div style={{ ...num, fontSize: 64, fontWeight: 500, color: color.accent, lineHeight: 1 }}>{heroPct} % shorter</div>
            <div style={{ fontSize: 22, color: color.ice300, marginTop: 6 }}>with dromos: {fmt(shorter)} nm less*</div>
          </div>
        ) : shorter !== null && (
          <div style={{ paddingBottom: 10 }}>
            <div style={{ ...num, fontSize: 64, fontWeight: 500, color: color.accent, lineHeight: 1 }}>{fmt(shorter)} nm</div>
            <div style={{ fontSize: 24, color: color.ice300, marginTop: 6 }}>shorter with dromos</div>
          </div>
        )}
      </div>
      <div style={{ fontSize: 16, color: color.ice500, marginTop: 10, maxWidth: 1040, lineHeight: 1.35 }}>
        {hero ? heroFootnote() : "* via the Panama Canal and Bering Strait, estimated at open-water speed"}
      </div>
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
  const date = scene.hero?.date ?? aware?.date ?? findRoute(shipClass, "naive")?.date ?? "";
  const hero = scene.hero !== null;
  const kicker = stale
    ? `Northwest Passage · ${CLASS_LABEL[shipClass]} · chart of ${dateLabel(stale.date)} (${stale.lag_days} days old, ${fmt(stale.coarse_km)} km)`
    : `Northwest Passage · ${CLASS_LABEL[shipClass]} · ${hero ? "today's chart, " : ""}${dateLabel(date)}`;
  const title = stale
    ? "Last week's chart: no safe passage"
    : aware
      ? hero
        ? "Today's chart: the passage is open"
        : "The short way, safely"
      : `${CLASS_LABEL[shipClass]}: only the long way round`;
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
      <Title kicker={kicker} title={title} opacity={cardIn} />
      <RouteCard aware={aware} shipClass={shipClass} chart={chart} opacity={cardIn} style={{ transform: `translateY(${(1 - cardIn) * 30}px)` }} />
      <Legend risk={shipClass} opacity={cardIn} />
      <DataTag text={stale ? `Ice: ${stale.credit}\n${stale.model_version} · routes: PolarRoute + IMO POLARIS` : undefined} />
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
