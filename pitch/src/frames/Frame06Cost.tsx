import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { findRoute, type Route, type ShipClass } from "../lib/scene";
import { color, font, LOOP, num } from "../lib/theme";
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

export const voyageCost = (r: Route | undefined, p: CostProps): Cost | null => {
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
            fuel {usd(cost.fuel)} · ship time {usd(cost.time)} · {cost.perNm !== null ? `$${fmt(cost.perNm, 0)} / nm` : "—"}
          </div>
        </>
      ) : (
        <div style={{ position: "absolute", left: BAR_X - 70, top: 18, fontFamily: font.sans, fontSize: 24, color: color.danger }}>{note ?? "no feasible route"}</div>
      )}
    </div>
  );
};

export const CostScene: React.FC<CostProps & { grow: number; opacity?: number }> = ({ grow, opacity = 1, ...p }) => {
  const naive = findRoute(p.shipClass, "naive");
  const aware = findRoute(p.shipClass, "ice_aware");
  const cn = voyageCost(naive, p);
  const ca = voyageCost(aware, p);
  const max = Math.max(cn?.total ?? 0, ca?.total ?? 0, 1);
  // Savings only make sense against an achievable baseline. A naive plan that ignores the ice gives an
  // ice-free estimate (routing/README.md, PR #17), so no savings figure is shown against it.
  const estimate = naive?.kpi_basis === "ice_free";
  const saved = cn && ca && !estimate ? cn.total - ca.total : null;
  const placeholder = !p.assumptionsSource.trim();
  const noneBlocked = !findRoute("none", "ice_aware") && Boolean(findRoute("none", "naive")?.blocked);
  const cls = p.shipClass === "none" ? "non-ice-class" : p.shipClass;

  return (
    <AbsoluteFill style={{ opacity }}>
      <Title kicker={`Voyage cost · ${p.shipClass === "none" ? "non-ice-class" : p.shipClass} · Northwest Passage`} title={estimate ? "What a compliant voyage costs" : "What the detour is worth"} />
      <Bar label="naive" tone={color.neutral400} cost={cn} max={max} grow={grow} y={300} note={naive?.blocked ? "blocked for this ship" : undefined} estimate={estimate} />
      <Bar label="dromos" tone={color.accent} cost={ca} max={max} grow={grow} y={500} />
      <div style={{ position: "absolute", left: 70 + BAR_X - 70, top: 650, display: "flex", gap: 28, fontFamily: font.sans, fontSize: 18, color: color.ice300 }}>
        <span><span style={{ display: "inline-block", width: 18, height: 12, background: color.ice300, marginRight: 8 }} />fuel</span>
        <span><span style={{ display: "inline-block", width: 18, height: 12, background: `repeating-linear-gradient(135deg, ${color.ice300} 0 3px, transparent 3px 6px)`, border: `1px solid ${color.ice300}`, marginRight: 8 }} />ship time (charter)</span>
      </div>
      {estimate ? (
        <div style={{ position: "absolute", left: 70 + BAR_X - 70, top: 730, width: 1150 }}>
          <div style={{ ...num, fontSize: 18, letterSpacing: 1.5, color: color.ice500 }}>COMPLIANT VOYAGE · {cls}</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
            <span style={{ ...num, fontSize: 88, fontWeight: 500, color: color.accent, lineHeight: 1.1 }}>{ca ? usd(ca.total * grow) : "—"}</span>
            <span style={{ ...num, fontSize: 30, color: color.ice300 }}>{ca?.perNm != null ? `${usd(ca.perNm * grow)} / nm` : ""}</span>
          </div>
          <div style={{ fontFamily: font.sans, fontSize: 18, color: color.ice500, marginTop: 10, lineHeight: 1.4 }}>
            * The naive plan ignores the ice: its cost is an ice-free estimate, not achievable, so no savings figure is shown.
            {noneBlocked && <span style={{ color: color.danger }}> Non-ice-class ships get no compliant route on this day.</span>}
          </div>
        </div>
      ) : (
        <div style={{ position: "absolute", left: 70 + BAR_X - 70, top: 740 }}>
          <div style={{ ...num, fontSize: 18, letterSpacing: 1.5, color: color.ice500 }}>SAVED PER VOYAGE</div>
          <div style={{ ...num, fontSize: 96, fontWeight: 500, color: saved !== null && saved > 0 ? color.accent : color.ice300, lineHeight: 1.1 }}>
            {saved === null ? "—" : usd(saved * grow)}
          </div>
        </div>
      )}
      <div style={{ position: "absolute", right: 70, bottom: 44, width: 760, textAlign: "right", ...num, fontSize: 15, color: placeholder ? color.danger : color.ice500 }}>
        Assumptions: bunker ${fmt(p.bunkerUsdPerT)}/t · charter ${fmt(p.charterUsdPerDay)}/day ·{" "}
        {placeholder ? "PLACEHOLDER, source TBD" : p.assumptionsSource}
      </div>
      <DataTag />
    </AbsoluteFill>
  );
};

export const Frame06Cost: React.FC<CostProps> = (props) => {
  const f = useCurrentFrame() % LOOP;
  // grow 0→1, hold, ease back to 0: seamless loop. The player can also freeze on the held value.
  const grow = interpolate(f, [0, 40, 140, LOOP - 1], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <CostScene {...props} grow={grow} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
