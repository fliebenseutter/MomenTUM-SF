import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame } from "remotion";
import { color, LOOP, TRANS, backdrop } from "../../lib/theme";
import { Frame06Cost, ONCE_06, type CostProps } from "../Frame06Cost";
import { Frame07Why, ONCE_07 } from "./Frame07Why";
import { Frame08Orbit } from "./Frame08Orbit";
import { Frame09Pays } from "./Frame09Pays";

// Transitions 06→07→08→09: crossfade from the last frame of clip N (06/07 play once and hold it) to the first frame of loop N+1,
// so each transition starts and ends on the loops' own pictures (brief §1, "Connection").

/**
 * One frame of a scene, frozen. Memoized, so the cross-fade does no React work on either picture after the
 * first frame: only the two layers' opacity changes (live deck: animate opacity, never re-render the scene).
 */
const Still = React.memo(
  ({ C, frame, props }: { C: React.ComponentType<any>; frame: number; props?: object }) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
    <Freeze frame={frame}>
      <C {...props} />
    </Freeze>
  ),
  (a, b) => a.C === b.C && a.frame === b.frame && shallowEqual(a.props, b.props),
);

const shallowEqual = (a?: object, b?: object) => {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a) as (keyof typeof a)[];
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

const CrossFade: React.FC<{ from: React.ComponentType<any>; fromProps?: object; fromLast: number; to: React.ComponentType<any> }> = ({ from, fromProps, fromLast, to }) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const f = useCurrentFrame();
  const p = interpolate(f, [0, TRANS - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <AbsoluteFill style={{ opacity: 1 - p, willChange: "opacity" }}>
        <Still C={from} frame={fromLast} props={fromProps} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: p, willChange: "opacity" }}>
        <Still C={to} frame={0} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Trans06to07: React.FC<CostProps> = (props) => <CrossFade from={Frame06Cost} fromProps={props} fromLast={ONCE_06 - 1} to={Frame07Why} />;
export const Trans07to08: React.FC = () => <CrossFade from={Frame07Why} fromLast={ONCE_07 - 1} to={Frame08Orbit} />;
export const Trans08to09: React.FC = () => <CrossFade from={Frame08Orbit} fromLast={LOOP - 1} to={Frame09Pays} />;
