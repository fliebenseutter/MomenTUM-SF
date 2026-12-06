import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame } from "remotion";
import { color, LOOP, TRANS } from "../../lib/theme";
import { Frame06Cost, type CostProps } from "../Frame06Cost";
import { Frame07Why } from "./Frame07Why";
import { Frame08Orbit } from "./Frame08Orbit";
import { Frame09Pays } from "./Frame09Pays";

// Transitions 06→07→08→09: crossfade from the last frame of loop N to the first frame of loop N+1,
// so each transition starts and ends on the loops' own pictures (brief §1, "Connection").

const CrossFade: React.FC<{ from: React.ReactNode; to: React.ReactNode }> = ({ from, to }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, TRANS - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      <AbsoluteFill style={{ opacity: 1 - p }}>
        <Freeze frame={LOOP - 1}>{from}</Freeze>
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: p }}>
        <Freeze frame={0}>{to}</Freeze>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Trans06to07: React.FC<CostProps> = (props) => <CrossFade from={<Frame06Cost {...props} />} to={<Frame07Why />} />;
export const Trans07to08: React.FC = () => <CrossFade from={<Frame07Why />} to={<Frame08Orbit />} />;
export const Trans08to09: React.FC = () => <CrossFade from={<Frame08Orbit />} to={<Frame09Pays />} />;
