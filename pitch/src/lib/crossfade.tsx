import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame } from "remotion";
import { backdrop, TRANS } from "./theme";

// Generic transition: cross-fade from one frozen frame of scene A to frame 0 of scene B. Starts and ends on the
// scenes' own pictures, so the deck can cut cleanly (brief §1, "Connection").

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

export type CrossFadeProps = {
  from: React.ComponentType<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  fromProps?: object;
  /** Frame of `from` to start on: 0 for loops, the last frame for one-shot clips (they hold it). */
  fromLast?: number;
  to: React.ComponentType<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  toProps?: object;
};

export const CrossFade: React.FC<CrossFadeProps> = ({ from, fromProps, fromLast = 0, to, toProps }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, TRANS - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <AbsoluteFill style={{ opacity: 1 - p, willChange: "opacity" }}>
        <Still C={from} frame={fromLast} props={fromProps} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: p, willChange: "opacity" }}>
        <Still C={to} frame={0} props={toProps} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
