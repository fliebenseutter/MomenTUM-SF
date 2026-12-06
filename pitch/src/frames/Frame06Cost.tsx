// Frame 06: distance per voyage, dromos against the ice-free route from frame 05.
// Distance only, on purpose: the ice-free route's time and fuel are open-water estimates (lib/detour.ts),
// so comparing days or cost against dromos's real, ice-slowed numbers would not be like for like.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ICEFREE_NM } from "../lib/detour";
import { findRoute, type ShipClass } from "../lib/scene";
import { color, font, FPS, num } from "../lib/theme";
import { DataTag, fmt, Grain, Title, Wordmark } from "../lib/ui";

export type CostProps = { shipClass: ShipClass };

const BAR_X = 330;
const BAR_W = 1000;

const Bar: React.FC<{ label: string; tone: string; nm: number | null; max: number; grow: number; y: number; note?: string; estimate?: boolean }> = ({
  label,
  tone,
  nm,
  max,
  grow,
  y,
  note,
  estimate = false,
}) => {
  const w = nm !== null ? (nm / max) * BAR_W : 0;
  return (
    <div style={{ position: "absolute", left: 70, top: y, width: BAR_X + BAR_W + 300, opacity: estimate ? 0.7 : 1 }}>
      <div style={{ position: "absolute", left: 0, top: 18, width: BAR_X - 30, fontFamily: font.sans, fontSize: 28, fontWeight: 600, color: tone }}>{label}</div>
      {nm !== null ? (
        <>
          {/* laid out at full width and grown with scaleX, so the live deck animates a transform only */}
          <div
            style={{
              position: "absolute",
              left: BAR_X - 70,
              top: 0,
              height: 72,
              width: w,
              background: estimate ? "transparent" : tone,
              border: estimate ? `2px dashed ${tone}` : "none",
              borderRadius: 6,
              boxSizing: "border-box",
              transformOrigin: "0 50%",
              transform: `scaleX(${grow.toFixed(4)})`,
              willChange: "transform",
            }}
          />
          <div style={{ position: "absolute", left: BAR_X - 50 + w * grow, top: 16, ...num, fontSize: 30, color: color.text, opacity: grow }}>
            {estimate ? "≈" : ""}
            {fmt(nm * grow)} nm
          </div>
        </>
      ) : (
        <div style={{ position: "absolute", left: BAR_X - 70, top: 18, fontFamily: font.sans, fontSize: 24, color: color.danger }}>{note ?? "no feasible route"}</div>
      )}
    </div>
  );
};

/** Frame 06 plays once (no loop): the bars grow, the difference counts up, then it holds. */
export const ONCE_06 = 4 * FPS;

export const CostScene: React.FC<CostProps & { grow: number; opacity?: number }> = ({ grow, opacity = 1, shipClass }) => {
  const aware = findRoute(shipClass, "ice_aware");
  const nm = aware && !aware.blocked ? aware.distance_nm ?? null : null;
  const max = Math.max(ICEFREE_NM, nm ?? 0);
  const shorter = nm !== null ? ICEFREE_NM - nm : null;
  const cls = shipClass === "none" ? "non-ice-class" : shipClass;

  return (
    <AbsoluteFill style={{ opacity }}>
      <Title kicker={`Distance per voyage · ${cls} · Northwest Passage`} title="The short way" />
      <Bar label="ice-free route*" tone={color.neutral400} nm={ICEFREE_NM} max={max} grow={grow} y={300} estimate />
      <Bar label="dromos" tone={color.accent} nm={nm} max={max} grow={grow} y={440} note="no safe route for this ship" />
      {shorter !== null && (
        <div style={{ position: "absolute", left: BAR_X, top: 610 }}>
          <div style={{ ...num, fontSize: 20, letterSpacing: 1.5, color: color.ice500 }}>SHORTER WITH DROMOS</div>
          <div style={{ ...num, fontSize: 120, fontWeight: 500, color: color.accent, lineHeight: 1.1 }}>
            {fmt(Math.round(shorter * grow))} nm
          </div>
          <div style={{ fontFamily: font.sans, fontSize: 26, color: color.ice300, opacity: grow }}>
            per voyage, {fmt((shorter / ICEFREE_NM) * 100)} % less distance
          </div>
        </div>
      )}
      <div style={{ position: "absolute", left: BAR_X, top: 920, width: 1100, fontFamily: font.sans, fontSize: 17, lineHeight: 1.4, color: color.ice500 }}>
        * Stays clear of all ice on the map via the southern passage (illustrative). dromos: route from the routing model{aware?.date ? ` for ${aware.date}` : ""}.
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
