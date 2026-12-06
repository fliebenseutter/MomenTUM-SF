import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { DETOUR_LABEL, DETOUR_NM, detourKpis } from "../lib/detour";
import { findRoute, scene, type ShipClass } from "../lib/scene";
import { color, font, FPS, num } from "../lib/theme";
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

const usd = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `$${fmt(v)}`);

const BAR_X = 330;
const BAR_W = 1000;

const Bar: React.FC<{ label: string; tone: string; cost: Cost | null; max: number; grow: number; y: number; note?: string; estimate?: boolean }> = ({
  label,
  tone,
  cost,
  max,
  grow,
  y,
  note,
  estimate = false,
}) => {
  // An ice-free estimate is drawn as a faded outline: it is not an achievable cost.
  const star = estimate ? "*" : "";
  const fw = cost ? (cost.fuel / max) * BAR_W * grow : 0;
  const tw = cost ? (cost.time / max) * BAR_W * grow : 0;
  return (
    <div style={{ position: "absolute", left: 70, top: y, width: BAR_X + BAR_W + 300, opacity: estimate ? 0.6 : 1 }}>
      <div style={{ position: "absolute", left: 0, top: 18, width: BAR_X - 30, fontFamily: font.sans, fontSize: 28, fontWeight: 600, color: tone }}>{label}{star}</div>
      {cost ? (
        <>
          <div style={{ position: "absolute", left: BAR_X - 70, top: 0, height: 72, width: fw, background: estimate ? "transparent" : tone, border: estimate ? `2px dashed ${tone}` : "none", borderRight: "none", borderRadius: "6px 0 0 6px", boxSizing: "border-box" }} />
          <div
            style={{
              position: "absolute",
              left: BAR_X - 70 + fw,
              top: 0,
              height: 72,
              width: tw,
              background: estimate ? "transparent" : `repeating-linear-gradient(135deg, ${tone} 0 6px, transparent 6px 12px)`,
              border: `2px ${estimate ? "dashed" : "solid"} ${tone}`,
              borderLeft: "none",
              borderRadius: "0 6px 6px 0",
              boxSizing: "border-box",
            }}
          />
          <div style={{ position: "absolute", left: BAR_X - 50 + fw + tw, top: 16, ...num, fontSize: 30, color: color.text, opacity: grow }}>
            {usd(cost.total * grow)}
            {star}
          </div>
          <div style={{ position: "absolute", left: BAR_X - 70, top: 84, ...num, fontSize: 18, color: color.ice500, opacity: grow }}>
            fuel {usd(cost.fuel)} · ship time {usd(cost.time)}
          </div>
        </>
      ) : (
        <div style={{ position: "absolute", left: BAR_X - 70, top: 18, fontFamily: font.sans, fontSize: 24, color: color.danger }}>{note ?? "no feasible route"}</div>
      )}
    </div>
  );
};

/** Frame 06 plays once (no loop): the bars grow, the saving counts up, then it holds. */
export const ONCE_06 = 4 * FPS;

export const CostScene: React.FC<CostProps & { grow: number; opacity?: number }> = ({ grow, opacity = 1, ...p }) => {
  const aware = findRoute(p.shipClass, "ice_aware");
  const cd = voyageCost(detourKpis(p.shipClass), p);
  const ca = voyageCost(aware, p);
  const max = Math.max(cd?.total ?? 0, ca?.total ?? 0, 1);
  const saved = cd && ca ? cd.total - ca.total : null;
  const placeholder = !p.assumptionsSource.trim();
  const cls = p.shipClass === "none" ? "non-ice-class" : p.shipClass;
  // No dromos route in the GeoJSON = POLARIS leaves no compliant path this day (e.g. the 2018 scene): no saving.
  const noRoute = !aware;
  // Hero scenes: the README's numbers ("up to 90 %"; days, fuel and cost are scenario estimates).
  const hero = scene.hero && scene.hero.ship_class === p.shipClass ? scene.hero : null;
  return (
    <AbsoluteFill style={{ opacity }}>
      <Title
        kicker={`Voyage cost · ${cls} · Northwest Passage${hero ? " · scenario estimate" : ""}`}
        title={noRoute ? "No safe short way on this day" : hero ? "What today's chart saves" : "What the short way saves"}
      />
      <Bar
        label={`${DETOUR_LABEL}*`}
        tone={color.neutral400}
        cost={cd}
        max={max}
        grow={grow}
        y={260}
        note={scene.hero ? "not estimated for this ship class" : "not estimated: no ice-free reference plan for this day"}
      />
      <Bar label="dromos" tone={color.accent} cost={ca} max={max} grow={grow} y={440} note="no safe route for this ship" />
      <div style={{ position: "absolute", left: 70 + BAR_X - 70, top: 590, display: "flex", gap: 28, fontFamily: font.sans, fontSize: 18, color: color.ice300 }}>
        <span><span style={{ display: "inline-block", width: 18, height: 12, background: color.ice300, marginRight: 8 }} />fuel</span>
        <span><span style={{ display: "inline-block", width: 18, height: 12, background: `repeating-linear-gradient(135deg, ${color.ice300} 0 3px, transparent 3px 6px)`, border: `1px solid ${color.ice300}`, marginRight: 8 }} />ship time (charter)</span>
      </div>
      {noRoute ? (
        <div style={{ position: "absolute", left: 70 + BAR_X - 70, top: 670, width: 1100 }}>
          <div style={{ ...num, fontSize: 20, letterSpacing: 1.5, color: color.ice500 }}>SAVED PER VOYAGE</div>
          <div style={{ fontFamily: font.sans, fontSize: 64, fontWeight: 600, color: color.danger, lineHeight: 1.2 }}>No compliant route</div>
          <div style={{ fontFamily: font.sans, fontSize: 24, color: color.ice300, marginTop: 8, lineHeight: 1.4 }}>
            POLARIS closes the passage for this ship on this day, so there is no saving to show.
          </div>
        </div>
      ) : (
      <div style={{ position: "absolute", left: 70 + BAR_X - 70, top: 670 }}>
        <div style={{ ...num, fontSize: 20, letterSpacing: 1.5, color: color.ice500 }}>{hero ? "SAVED PER VOYAGE, UP TO · SCENARIO ESTIMATE*" : "SAVED PER VOYAGE"}</div>
        <div style={{ ...num, fontSize: 120, fontWeight: 500, color: saved !== null && saved > 0 ? color.accent : color.ice300, lineHeight: 1.1 }}>
          {saved === null ? "—" : usd(Math.round((saved * grow) / 1000) * 1000)}
        </div>
        {hero ? (
          <div style={{ fontFamily: font.sans, fontSize: 26, color: color.ice300, opacity: grow }}>
            up to {Math.round(hero.saved.distance_pct)} % shorter: {fmt(hero.saved.distance_nm)} nm, ≈{fmt(hero.saved.time_h / 24)} days, ≈{fmt(hero.saved.fuel_t)} t fuel,
            ≈{fmt(hero.saved.co2_t)} t CO₂
          </div>
        ) : (
          aware?.distance_nm != null &&
          cd && (
            <div style={{ fontFamily: font.sans, fontSize: 26, color: color.ice300, opacity: grow }}>
              on a route {fmt(DETOUR_NM - aware.distance_nm)} nm shorter
            </div>
          )
        )}
      </div>
      )}
      <div style={{ position: "absolute", left: 70 + BAR_X - 70, top: scene.hero ? 900 : 920, width: scene.hero ? 1400 : 1100, fontFamily: font.sans, fontSize: 17, lineHeight: 1.4, color: color.ice500 }}>
        {scene.hero
          ? "* Scenario, not a recorded voyage: a ship planning on last week's coarse chart finds no safe passage and goes round via Panama (same vessel at open-water speed and fuel use; canal fees not included). Waiting for next week's chart instead would cost up to about 7 days (our estimate), hence \"up to\"."
          : "* Via the Panama Canal and Bering Strait: estimated at the open-water speed and fuel use of WS B's ice-free plan; canal tolls not included."}
      </div>
      <div style={{ position: "absolute", right: 70, bottom: 44, width: 760, textAlign: "right", ...num, fontSize: 15, color: placeholder ? color.danger : color.ice500 }}>
        Assumptions: bunker ${fmt(p.bunkerUsdPerT)}/t · charter ${fmt(p.charterUsdPerDay)}/day ·{" "}
        {placeholder ? "PLACEHOLDER, source TBD" : p.assumptionsSource}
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
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <CostScene {...props} grow={grow} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
