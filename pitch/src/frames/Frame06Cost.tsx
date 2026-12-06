import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { DETOUR_NM, detourKpis } from "../lib/detour";
import { ChalkLogo } from "../lib/ChalkLogo";
import { findRoute, scene, type ShipClass } from "../lib/scene";
import { alpha, color, FPS, num, backdrop, typeset } from "../lib/theme";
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

/** Card icons, 64×64, line style like the papers frame's chips. */
const CardIcon: React.FC<{ kind: "route" | "fuel" | "co2" }> = ({ kind }) => {
  const s = { fill: "none", stroke: color.ice100, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={64} height={64} viewBox="0 0 64 64">
      {kind === "route" && (
        <g {...s}>
          <circle cx={14} cy={46} r={5} />
          <path d="M14 41C14 26 50 38 50 22" strokeDasharray="5 6" />
          <path d="M50 26L50 8L60 12L50 16" />
        </g>
      )}
      {kind === "fuel" && (
        <g {...s}>
          <path d="M14 56V12a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v44Z" />
          <path d="M20 18H32V28H20Z" />
          <path d="M38 24h6a4 4 0 0 1 4 4v16a3 3 0 0 0 6 0V22l-6-6" />
        </g>
      )}
      {kind === "co2" && (
        <g {...s}>
          <path d="M18 44a10 10 0 0 1 2-19.8A14 14 0 0 1 46 22a10 10 0 0 1 0 20Z" />
          <path d="M12 56L52 10" />
        </g>
      )}
    </svg>
  );
};

/** One savings card: icon top left, the figure and its label below (feedback round 2). */
const SaveCard: React.FC<{ x: number; y: number; w: number; h: number; icon: "route" | "fuel" | "co2"; opacity: number; lift: number; children: React.ReactNode }> = ({ x, y, w, h, icon, opacity, lift, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      boxSizing: "border-box",
      padding: h < 350 ? "26px 48px" : "36px 48px",
      background: alpha(color.ocean900, 0.55),
      border: `1px solid ${color.line}`,
      borderRadius: 8,
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      opacity,
      transform: `translateY(${((1 - Math.min(1, lift * 3)) * 24).toFixed(1)}px)`,
    }}
  >
    <div style={{ width: 92, height: 92, borderRadius: "50%", background: color.ocean700, border: `1.5px solid ${color.ice500}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <CardIcon kind={icon} />
    </div>
    <div>{children}</div>
  </div>
);

/** Frame 06 plays once (no loop): the figures count up, then it holds. */export const ONCE_06 = 4 * FPS;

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
        // Hero (feedback round 2): one big card (distance saved) and two smaller ones (money, CO₂), each with an
        // icon; absolute savings, no minus signs. All from the hero GeoJSON's `saved`; money and CO₂ rest on the
        // scenario's assumed rates, hence "*".
        <>
          <SaveCard x={70} y={226} w={1780} h={410} icon="route" opacity={show} lift={grow}>
            <div style={{ ...num, fontSize: 150, fontWeight: 500, color: color.accent, lineHeight: 1, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
              {fmt(hero.saved.distance_nm * grow)} nm
            </div>
            <div style={{ ...typeset.label, fontSize: 40, color: color.ice300, marginTop: 18, whiteSpace: "nowrap" }}>
              saved, up to {Math.round(hero.saved.distance_pct)} % shorter*
            </div>
          </SaveCard>
          <SaveCard x={70} y={668} w={870} h={300} icon="fuel" opacity={show} lift={grow}>
            <div style={{ ...num, fontSize: 96, fontWeight: 500, color: color.text, lineHeight: 1, whiteSpace: "nowrap" }}>
              {usdShort((hero.saved.fuel_cost_usd + hero.saved.charter_cost_usd) * grow)}*
            </div>
            <div style={{ ...typeset.label, fontSize: 32, color: color.ice300, marginTop: 14, whiteSpace: "nowrap" }}>fuel and charter saved</div>
          </SaveCard>
          <SaveCard x={980} y={668} w={870} h={300} icon="co2" opacity={show} lift={grow}>
            <div style={{ ...num, fontSize: 96, fontWeight: 500, color: color.text, lineHeight: 1, whiteSpace: "nowrap" }}>{fmt(hero.saved.co2_t * grow)} t CO₂*</div>
            <div style={{ ...typeset.label, fontSize: 32, color: color.ice300, marginTop: 14, whiteSpace: "nowrap" }}>not emitted through the exhaust</div>
          </SaveCard>
        </>      ) : (
        <>
          {nmSaved !== null && (
            <Figure value={`${fmt(nmSaved * grow)} nm`} label={`${hero ? "up to " : ""}${Math.round(pctSaved ?? 0)} % shorter*`} x={70} opacity={show} />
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
        {fmt(p.charterUsdPerDay)}/day{placeholder ? " - PLACEHOLDER, source TBD" : ""}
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
