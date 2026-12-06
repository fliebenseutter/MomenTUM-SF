import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ChalkLogo } from "../lib/logos";
import { scene, type ShipClass } from "../lib/scene";
import { color, font, FPS, num } from "../lib/theme";
import { DataTag, fmt, Grain, Wordmark } from "../lib/ui";

// Frame 06 (storyboard 2026-12-06): the only numbers on screen in the whole deck: distance and money saved by
// dromos on the hero voyage (NWP 2024-08-25, PC7), from hero_nwp_20240825_PC7.geojson `saved`. The dromos route
// is a real PolarRoute run on Chalk; the detour and the rates are our scenario, marked "*".

export type CostProps = {
  shipClass: ShipClass;
  /** Fuel price, USD per tonne, used for `saved.fuel_cost_usd` (ASSUMPTION, shown in the footnote). */
  bunkerUsdPerT: number;
  /** Time-charter rate, USD per day, used for `saved.charter_cost_usd` (ASSUMPTION, shown in the footnote). */
  charterUsdPerDay: number;
  /** Where the assumptions are documented. */
  assumptionsSource: string;
};

/** Plays once (4 s): the figures count up, then hold. */
export const ONCE_06 = 4 * FPS;

const saved = scene.hero?.saved;
const usdM = (v: number) => `${(v / 1e6).toFixed(2)} M`;

const Figure: React.FC<{ value: string; unit: string; sub: string; star?: boolean }> = ({ value, unit, sub, star }) => (
  <div style={{ textAlign: "center" }}>
    <div style={{ ...num, fontSize: 150, fontWeight: 500, color: color.accent, lineHeight: 1, letterSpacing: -4 }}>
      {value}
      <span style={{ fontSize: 64, marginLeft: 18, letterSpacing: 0 }}>{unit}</span>
      {star && <span style={{ fontSize: 64, color: color.ice300 }}>*</span>}
    </div>
    <div style={{ ...num, fontSize: 40, color: color.ice300, marginTop: 18 }}>{sub}</div>
  </div>
);

export const CostScene: React.FC<CostProps & { grow?: number; opacity?: number }> = ({ grow = 1, opacity = 1, ...p }) => {
  const nm = saved ? saved.distance_nm * grow : null;
  const usd = saved ? (saved.fuel_cost_usd + saved.charter_cost_usd) * grow : null;
  return (
    <AbsoluteFill style={{ background: color.ocean900, opacity }}>
      {saved ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", justifyContent: "center", gap: 200 }}>
          <Figure value={`−${fmt(nm)}`} unit="nm" sub={`−${fmt(saved.distance_pct)} % distance`} />
          <Figure value={usd === null ? "—" : usdM(usd)} unit="USD" sub="saved per voyage" star />
        </div>
      ) : (
        <div style={{ position: "absolute", left: 0, right: 0, top: 400, textAlign: "center", fontFamily: font.sans, fontSize: 40, color: color.danger }}>
          No hero savings in this scene
        </div>
      )}
      {/* "computed on Chalk": the route behind these numbers was computed and is served by Chalk */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 700, display: "flex", justifyContent: "center", alignItems: "center", gap: 22 }}>
        <span style={{ fontFamily: font.sans, fontWeight: 500, fontSize: 34, color: color.ice300 }}>computed on</span>
        <ChalkLogo height={46} color={color.ice100} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 110, textAlign: "center", ...num, fontSize: 17, color: color.ice500, lineHeight: 1.5 }}>
        * assumed: fuel {fmt(p.bunkerUsdPerT)} USD/t, charter {fmt(p.charterUsdPerDay)} USD/day; no canal fees ({p.assumptionsSource})
      </div>
      <DataTag />
    </AbsoluteFill>
  );
};

export const Frame06Cost: React.FC<CostProps> = (props) => {
  const f = useCurrentFrame();
  const grow = interpolate(f, [8, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <CostScene {...props} grow={grow} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
