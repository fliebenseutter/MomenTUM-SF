import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { RouteMap } from "../lib/RouteMap";
import { findRoute, type Chart, type ShipClass } from "../lib/scene";
import { color, LOOP } from "../lib/theme";
import { DataTag, Grain, Vignette, Wordmark } from "../lib/ui";
import { Legend } from "./Frame04Map";

// Frame 05 (storyboard 2026-12-06): the dromos route through the passage against the conventional plan's
// detour via Panama, zoomed onto the route. No numbers or headline on screen: the presenter gives them and
// shows the live Chalk route API in a browser tab. Hero scene: the detour is the conventional plan's real line.

export type RoutesProps = { shipClass: ShipClass; chart?: Chart };

/** Full routes scene; `reveal` and `cardIn` let transitions build it up. `zoom` 1 = zoomed onto the route. */
export const RoutesScene: React.FC<RoutesProps & { frame: number; reveal?: number; cardIn?: number; zoom?: number }> = ({
  shipClass,
  frame,
  reveal = 1,
  cardIn = 1,
  zoom = 1,
}) => {
  const aware = findRoute(shipClass, "ice_aware");
  const f = frame % LOOP;
  const shipAt = interpolate(f, [0, 150], [0, 1], { extrapolateRight: "clamp" });
  const shipOpacity = interpolate(f, [0, 10, 150, 170], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: color.ocean700 }}>
      <RouteMap
        shipClass={shipClass}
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
      <Legend chart="fresh" risk={shipClass} routes opacity={cardIn} />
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
