import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame } from "remotion";
import { color, LOOP, TRANS } from "../../lib/theme";
import { Frame06Cost, ONCE_06, type CostProps } from "../Frame06Cost";
import { Frame08Orbit } from "./Frame08Orbit";
import { Frame10Close } from "./Frame10Close";

// Transitions 06 → 08 → close: crossfade from the last frame of clip N (06 plays once and holds it) to the first
// frame of the next loop, so each transition starts and ends on the loops' own pictures (brief §1, "Connection").

const CrossFade: React.FC<{ from: React.ReactNode; fromLast: number; to: React.ReactNode }> = ({ from, fromLast, to }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, TRANS - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <AbsoluteFill style={{ opacity: 1 - p }}>
        <Freeze frame={fromLast}>{from}</Freeze>
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: p }}>
        <Freeze frame={0}>{to}</Freeze>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Trans06to08: React.FC<CostProps> = (props) => <CrossFade from={<Frame06Cost {...props} />} fromLast={ONCE_06 - 1} to={<Frame08Orbit />} />;
export const Trans08to10: React.FC = () => <CrossFade from={<Frame08Orbit />} fromLast={LOOP - 1} to={<Frame10Close />} />;
