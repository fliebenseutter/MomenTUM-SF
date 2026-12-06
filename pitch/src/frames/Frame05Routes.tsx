import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { RouteMap } from "../lib/RouteMap";
import { findRoute, type Route, type ShipClass } from "../lib/scene";
import { color, font, LOOP, num } from "../lib/theme";
import { DataTag, fmt, Grain, signed, Title, Vignette, Wordmark } from "../lib/ui";
import { Legend, dateLabel } from "./Frame04Map";

export type RoutesProps = { shipClass: ShipClass };

const CLASS_LABEL: Record<ShipClass, string> = { PC3: "Polar Class 3", PC7: "Polar Class 7", none: "non-ice-class" };

/** POLARIS wording for a route's minimum RIO (PLAN.md §1 cost model). */
const rioNote = (r: Route | undefined): string | null => {
  if (!r || r.min_rio === null) return null;
  if (r.blocked) return "blocked";
  if (r.ship_class === "none") return r.min_rio < 0 ? "special consideration" : null;
  if (r.min_rio < -10) return "special consideration";
  if (r.min_rio < 0) return "elevated risk";
  return null;
};

const rows: { label: string; key: keyof Route; unit: string; digits: number; lowerIsBetter: boolean }[] = [
  { label: "Distance", key: "distance_nm", unit: "nm", digits: 0, lowerIsBetter: true },
  { label: "Time", key: "duration_h", unit: "h", digits: 0, lowerIsBetter: true },
  { label: "Fuel", key: "fuel_t", unit: "t", digits: 0, lowerIsBetter: true },
  { label: "CO₂", key: "co2_t", unit: "t", digits: 0, lowerIsBetter: true },
  { label: "Min RIO", key: "min_rio", unit: "", digits: 0, lowerIsBetter: false },
];

export const KpiCard: React.FC<{ aware?: Route; naive?: Route; shipClass: ShipClass; opacity?: number; style?: React.CSSProperties }> = ({
  aware,
  naive,
  shipClass,
  opacity = 1,
  style,
}) => {
  const cell: React.CSSProperties = { ...num, fontSize: 22, textAlign: "right", padding: "9px 0" };
  const val = (r: Route | undefined, k: keyof Route) => (r && !r.blocked ? (r[k] as number | null) : null);
  return (
    <div
      style={{
        position: "absolute",
        right: 70,
        top: 190,
        width: 470,
        padding: "22px 26px",
        background: "rgba(11,29,46,0.88)",
        border: `1px solid ${color.ocean500}`,
        borderRadius: 10,
        color: color.text,
        fontFamily: font.sans,
        opacity,
        ...style,
      }}
    >
      <div style={{ ...num, fontSize: 15, letterSpacing: 1.5, color: color.ice500 }}>SHIP CLASS</div>
      <div style={{ fontSize: 26, fontWeight: 600, marginTop: 4, marginBottom: 14 }}>{CLASS_LABEL[shipClass]}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1fr 1fr", columnGap: 12, alignItems: "baseline" }}>
        <span />
        <span style={{ ...cell, fontSize: 15, color: color.neutral400 }}>naive</span>
        <span style={{ ...cell, fontSize: 15, color: color.accent }}>dromos</span>
        <span style={{ ...cell, fontSize: 15, color: color.ice500 }}>Δ</span>
        {rows.map((row) => {
          const n = val(naive, row.key);
          const a = val(aware, row.key);
          const d = n !== null && a !== null ? a - n : null;
          const good = d !== null && (row.lowerIsBetter ? d < 0 : d > 0);
          return (
            <React.Fragment key={row.label}>
              <span style={{ fontSize: 19, color: color.ice300, borderTop: `1px solid ${color.ocean500}`, padding: "9px 0" }}>
                {row.label} <span style={{ color: color.neutral400, fontSize: 15 }}>{row.unit}</span>
              </span>
              <span style={{ ...cell, color: color.ice300, borderTop: `1px solid ${color.ocean500}` }}>{naive?.blocked ? "—" : fmt(n, row.digits)}</span>
              <span style={{ ...cell, color: color.text, borderTop: `1px solid ${color.ocean500}` }}>{aware ? fmt(a, row.digits) : "—"}</span>
              <span style={{ ...cell, color: d === null ? color.neutral400 : good ? color.accent : color.ice300, borderTop: `1px solid ${color.ocean500}` }}>
                {signed(d, row.digits)}
              </span>
            </React.Fragment>
          );
        })}
      </div>
      {rioNote(naive) && (
        <div style={{ marginTop: 16, fontSize: 18, color: color.danger }}>
          Naive route: {rioNote(naive)} {naive?.min_rio !== null ? <span style={num}>(RIO {signed(naive!.min_rio)})</span> : null}
        </div>
      )}
      {!aware && <div style={{ marginTop: 10, fontSize: 18, color: color.danger }}>No compliant route for this ship today.</div>}
    </div>
  );
};

/** Full routes scene; `reveal` and `cardIn` let transitions build it up. */
export const RoutesScene: React.FC<RoutesProps & { frame: number; reveal?: number; cardIn?: number }> = ({ shipClass, frame, reveal = 1, cardIn = 1 }) => {
  const aware = findRoute(shipClass, "ice_aware");
  const naive = findRoute(shipClass, "naive");
  const f = frame % LOOP;
  const shipAt = interpolate(f, [0, 150], [0, 1], { extrapolateRight: "clamp" });
  const shipOpacity = interpolate(f, [0, 10, 150, 170], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#14324A" }}>
      <RouteMap
        aware={aware}
        naive={naive}
        reveal={reveal}
        shipAt={reveal >= 1 ? shipAt : null}
        shipOpacity={shipOpacity}
        dashOffset={(-f * 24 * 4) / LOOP} /* 4 dash periods per loop: seamless */
        hatch={reveal}
        labels={reveal}
      />
      <Vignette />
      <Title kicker={`Northwest Passage · ${dateLabel(aware?.date ?? naive?.date ?? "")}`} title="Around the ice, not through it" opacity={cardIn} />
      <KpiCard aware={aware} naive={naive} shipClass={shipClass} opacity={cardIn} style={{ transform: `translateX(${(1 - cardIn) * 40}px)` }} />
      <Legend blocked routes opacity={cardIn} />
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
