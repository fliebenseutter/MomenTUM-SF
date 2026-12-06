import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { RouteMap } from "../lib/RouteMap";
import { findRoute, type Route, type ShipClass } from "../lib/scene";
import { color, font, LOOP, num } from "../lib/theme";
import { DataTag, fmt, Grain, signed, Title, Vignette, Wordmark } from "../lib/ui";
import { Legend, dateLabel } from "./Frame04Map";

export type RoutesProps = { shipClass: ShipClass };

export const CLASS_LABEL: Record<ShipClass, string> = { PC3: "Polar Class 3", PC7: "Polar Class 7", none: "non-ice-class" };

/** POLARIS wording for a route's minimum RIO (PLAN.md §1 cost model, Circ.1519 Table 1.1). */
export const rioNote = (r: Route | undefined): string | null => {
  if (!r || r.min_rio === null) return null;
  if (r.blocked) return "blocked by POLARIS";
  if (r.ship_class === "none") return r.min_rio < 0 ? "special consideration" : null;
  if (r.min_rio < -10) return "special consideration";
  if (r.min_rio < 0) return "elevated risk";
  return null;
};

type Row = { label: string; key: keyof Route; unit: string; digits: number; lowerIsBetter: boolean; voyage: boolean };
const ROWS: Row[] = [
  { label: "Distance", key: "distance_nm", unit: "nm", digits: 0, lowerIsBetter: true, voyage: false },
  { label: "Time", key: "duration_h", unit: "h", digits: 0, lowerIsBetter: true, voyage: true },
  { label: "Fuel", key: "fuel_t", unit: "t", digits: 0, lowerIsBetter: true, voyage: true },
  { label: "CO₂", key: "co2_t", unit: "t", digits: 0, lowerIsBetter: true, voyage: true },
  { label: "Min RIO", key: "min_rio", unit: "", digits: 0, lowerIsBetter: false, voyage: false },
];

/**
 * Voyage KPIs (time, fuel, CO2) are shown only when achievable: not for a blocked route, and marked with *
 * when they are an ice-free estimate (naive plan). Deltas against an estimate are not shown.
 */
const cellValue = (r: Route | undefined, row: Row): { v: number | null; star: boolean } => {
  if (!r) return { v: null, star: false };
  if (row.voyage && r.blocked) return { v: null, star: false };
  const v = r[row.key] as number | null;
  return { v, star: row.voyage && r.kpi_basis === "ice_free" && v !== null };
};

export const KpiCard: React.FC<{ aware?: Route; naive?: Route; shipClass: ShipClass; opacity?: number; style?: React.CSSProperties }> = ({
  aware,
  naive,
  shipClass,
  opacity = 1,
  style,
}) => {
  const cell: React.CSSProperties = { ...num, fontSize: 22, textAlign: "right", padding: "9px 0", borderTop: `1px solid ${color.ocean500}` };
  const anyStar = ROWS.some((row) => cellValue(naive, row).star || cellValue(aware, row).star);
  const notes = [
    rioNote(naive) && { who: "naive", text: rioNote(naive)!, rio: naive!.min_rio },
    rioNote(aware) && { who: "dromos", text: rioNote(aware)!, rio: aware!.min_rio },
  ].filter(Boolean) as { who: string; text: string; rio: number | null }[];

  return (
    <div
      style={{
        position: "absolute",
        right: 70,
        top: 190,
        width: 490,
        padding: "22px 26px",
        background: "rgba(11,29,46,0.9)",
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
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1fr 0.9fr", columnGap: 12, alignItems: "baseline" }}>
        <span />
        <span style={{ ...cell, borderTop: "none", fontSize: 15, color: color.neutral400 }}>naive</span>
        <span style={{ ...cell, borderTop: "none", fontSize: 15, color: color.accent }}>dromos</span>
        <span style={{ ...cell, borderTop: "none", fontSize: 15, color: color.ice500 }}>Δ</span>
        {ROWS.map((row) => {
          const n = cellValue(naive, row);
          const a = cellValue(aware, row);
          const d = n.v !== null && a.v !== null && !n.star && !a.star ? a.v - n.v : null;
          const good = d !== null && d !== 0 && (row.lowerIsBetter ? d < 0 : d > 0);
          return (
            <React.Fragment key={row.label}>
              <span style={{ fontSize: 19, color: color.ice300, borderTop: `1px solid ${color.ocean500}`, padding: "9px 0" }}>
                {row.label} <span style={{ color: color.neutral400, fontSize: 15 }}>{row.unit}</span>
              </span>
              <span style={{ ...cell, color: color.ice300 }}>
                {fmt(n.v, row.digits)}
                {n.star ? "*" : ""}
              </span>
              <span style={{ ...cell, color: color.text }}>
                {aware ? fmt(a.v, row.digits) : "—"}
                {a.star ? "*" : ""}
              </span>
              <span style={{ ...cell, color: d === null ? color.neutral400 : good ? color.accent : color.ice300 }}>{signed(d, row.digits)}</span>
            </React.Fragment>
          );
        })}
      </div>
      {!aware && <div style={{ marginTop: 16, fontSize: 19, fontWeight: 600, color: color.danger }}>No compliant route: POLARIS closes the passage.</div>}
      {notes.map((n) => (
        <div key={n.who} style={{ marginTop: 10, fontSize: 17, color: n.text === "elevated risk" ? color.ice300 : color.danger }}>
          {n.who}: {n.text} {n.rio !== null && <span style={num}>(min RIO {signed(n.rio)})</span>}
        </div>
      ))}
      {anyStar && (
        <div style={{ marginTop: 12, fontSize: 15, lineHeight: 1.35, color: color.ice500 }}>
          * Ice-free estimate: the naive plan ignores the ice, so this time and fuel are not achievable.
        </div>
      )}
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
  const date = aware?.date ?? naive?.date ?? "";
  const title = aware ? "Around the ice, not through it" : `Same day, ${CLASS_LABEL[shipClass]}: no compliant route`;
  return (
    <AbsoluteFill style={{ background: color.ocean700 }}>
      <RouteMap
        shipClass={shipClass}
        aware={aware}
        naive={naive}
        reveal={reveal}
        shipAt={reveal >= 1 && aware ? shipAt : null}
        shipOpacity={shipOpacity}
        dashOffset={(-f * 24 * 4) / LOOP} /* 4 dash periods per loop: seamless */
        hatch={reveal}
        labels={reveal}
      />
      <Vignette />
      <Title kicker={`Northwest Passage · ${dateLabel(date)}`} title={title} opacity={cardIn} />
      <KpiCard aware={aware} naive={naive} shipClass={shipClass} opacity={cardIn} style={{ transform: `translateX(${(1 - cardIn) * 40}px)` }} />
      <Legend risk={shipClass} routes opacity={cardIn} />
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
