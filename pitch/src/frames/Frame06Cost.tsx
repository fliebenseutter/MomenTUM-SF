import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { DETOUR_NM, detourKpis } from "../lib/detour";
import { ChalkLogo } from "../lib/ChalkLogo";
import { findRoute, scene, type ShipClass } from "../lib/scene";
import { color, FPS, num, backdrop, typeset } from "../lib/theme";
import { DataTag, fmt, Grain, Title, Wordmark } from "../lib/ui";

export type CostProps = {
  shipClass: ShipClass;
  /** Bunker price, USD per tonne. ASSUMPTION: must come with a source (brief §5, frame 6). */
  bunkerUsdPerT: number;
  /** Time-charter rate, USD per day. ASSUMPTION: must come with a source. */
  charterUsdPerDay: number;
  /** Where the two assumptions come from, shown on screen. Empty = flagged as placeholder. */
  assumptionsSource: string;
};

export type Cost = { fuel: number; time: number; total: number; perNm: number | null };

type Voyage = { fuel_t: number | null; duration_h: number | null; distance_nm: number | null; blocked?: boolean };

export const voyageCost = (r: Voyage | undefined, p: CostProps): Cost | null => {
  if (!r || r.blocked || r.fuel_t === null || r.duration_h === null) return null;
  const fuel = r.fuel_t * p.bunkerUsdPerT;
  const time = (r.duration_h / 24) * p.charterUsdPerDay;
  const total = fuel + time;
  return { fuel, time, total, perNm: r.distance_nm ? total / r.distance_nm : null };
};

/** USD, compact: $1.38M, $640k. */
const usdShort = (v: number) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${fmt(v / 1e3)}k`);

/** One big savings figure: value in lime mono, one short label under it (spec §4: numbers carry the frame). */
const Figure: React.FC<{ value: string; label: string; x: number; opacity: number; size?: number }> = ({ value, label, x, opacity, size = 132 }) => (
  <div style={{ position: "absolute", left: x, top: 400, opacity }}>
    <div style={{ ...num, fontSize: size, fontWeight: 500, color: color.accent, lineHeight: 1, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>{value}</div>
    <div style={{ ...typeset.label, fontSize: 32, color: color.ice300, marginTop: 22, whiteSpace: "nowrap" }}>{label}</div>
  </div>
);

/** Frame 06 plays once (no loop): the figures count up, then it holds. */
export const ONCE_06 = 4 * FPS;

/**
 * Savings, text-light (storyboard frame 06): the distance saved and the money saved per voyage, "computed on Chalk",
 * one "*" line for the assumed rates. Fuel/charter split, days and CO₂ are spoken (SPEAKER-SCRIPT.md).
 */
export const CostScene: React.FC<CostProps & { grow: number; opacity?: number }> = ({ grow, opacity = 1, ...p }) => {
  const aware = findRoute(p.shipClass, "ice_aware");
  const cd = voyageCost(detourKpis(p.shipClass), p);
  const ca = voyageCost(aware, p);
  const saved = cd && ca ? cd.total - ca.total : null;
  const placeholder = !p.assumptionsSource.trim();
  // No dromos route in the GeoJSON = POLARIS leaves no compliant path this day (e.g. the 2018 scene): no saving.
  const noRoute = !aware;
  // Hero scenes: the README's numbers ("up to 90 %"), straight from the hero GeoJSON's `saved`.
  const hero = scene.hero && scene.hero.ship_class === p.shipClass ? scene.hero : null;
  const nmSaved = hero ? hero.saved.distance_nm : aware?.distance_nm != null ? DETOUR_NM - aware.distance_nm : null;
  const pctSaved = hero ? hero.saved.distance_pct : nmSaved !== null ? (100 * nmSaved) / DETOUR_NM : null;
  const show = interpolate(grow, [0, 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity }}>
      <Title title={noRoute ? "No safe short way on this day." : hero ? "What one voyage saves." : "What the short way saves."} />
      {noRoute ? (
        <div style={{ position: "absolute", left: 70, top: 380, ...typeset.display, fontSize: 96, color: color.danger }}>No compliant route</div>
      ) : hero ? (
        // Hero (feedback 2026-12-06): the three big numbers and nothing else to look at. All from the hero GeoJSON's
        // `saved`; money and CO₂ rest on the scenario's assumed rates, hence "*".
        <>
          <Figure value={`−${fmt(hero.saved.distance_nm * grow)} nm`} label={`up to ${Math.round(hero.saved.distance_pct)} % shorter*`} x={70} opacity={show} size={100} />
          <Figure value={`${usdShort((hero.saved.fuel_cost_usd + hero.saved.charter_cost_usd) * grow)}*`} label="fuel + charter saved" x={760} opacity={show} size={100} />
          <Figure value={`−${fmt(hero.saved.co2_t * grow)} t`} label="CO₂ not emitted*" x={1330} opacity={show} size={100} />
        </>
      ) : (
        <>
          {nmSaved !== null && (
            <Figure value={`−${fmt(nmSaved * grow)} nm`} label={`${hero ? "up to " : ""}${Math.round(pctSaved ?? 0)} % shorter*`} x={70} opacity={show} />
          )}
          {saved !== null && <Figure value={`${usdShort(saved * grow)}*`} label="saved per voyage" x={1010} opacity={show} />}
          <div style={{ position: "absolute", left: 1010, top: 690, display: "flex", alignItems: "center", gap: 16, opacity: grow }}>
            <span style={{ ...typeset.eyebrow, fontSize: 18, color: color.ice500 }}>computed on</span>
            <ChalkLogo height={30} fill={color.text} />
          </div>
        </>
      )}
      <div style={{ position: "absolute", right: 70, bottom: 44, textAlign: "right", ...num, fontSize: 15, color: placeholder ? color.danger : color.ice500 }}>
        * {hero ? "Scenario vs a ship going round via Panama. " : "Estimated vs the ice-free detour. "}Assumed: fuel ${fmt(p.bunkerUsdPerT)}/t, charter $
        {fmt(p.charterUsdPerDay)}/day{placeholder ? " · PLACEHOLDER, source TBD" : ""}
      </div>
      <DataTag />
    </AbsoluteFill>
  );
};

export const Frame06Cost: React.FC<CostProps> = (props) => {
  const f = useCurrentFrame();
  // Plays once: grow 0 → 1, then hold on the saving. The player holds the clip's last frame.
  const grow = interpolate(f, [8, 64], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <CostScene {...props} grow={grow} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
