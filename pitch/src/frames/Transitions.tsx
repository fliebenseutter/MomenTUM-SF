// Code-built transitions between the data frames. Each starts on the previous loop's frame 0 and ends on the
// next loop's frame 0, so the deck can hand off seamlessly. Faded-out layers unmount, so a transition's last
// frame has the same layers as the loop it lands on (live deck: no extra layers to raster).
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { baseMap, MAP_IMG } from "../lib/mapImage";
import { viewCss } from "../lib/projection";
import { color, H, TRANS, W } from "../lib/theme";
import { Grain, Wordmark } from "../lib/ui";
import { ChalkCaption, ShipColumn, Tiles, TrainAtRest } from "./Frame04bChalk";
import { OpenScene } from "./Frame04Map";
import { CostScene, type CostProps } from "./Frame06Cost";
import { RoutesScene, type RoutesProps } from "./Frame05Routes";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const useT = () => interpolate(useCurrentFrame(), [0, TRANS - 1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

/** 04o → 04b: the route and legend fade, the map splits into route-job tiles, the Chalk pipeline appears. */
export const Trans04oto04b: React.FC = () => {
  const t = useT();
  const sceneOut = 1 - Math.min(1, t * 1.6);
  const pipeIn = interpolate(t, [0.4, 1], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      {t > 0 && <Tiles s={t} />}
      {sceneOut > 0 && (
        <AbsoluteFill style={{ opacity: sceneOut, willChange: "opacity" }}>
          <OpenScene frame={0} />
        </AbsoluteFill>
      )}
      {pipeIn > 0 && <TrainAtRest opacity={pipeIn} />}
      {pipeIn > 0 && <ShipColumn opacity={pipeIn} />}
      <ChalkCaption opacity={interpolate(t, [0.5, 1], [0, 1], clamp)} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/** 4b → 5: tiles merge back into the map and the dromos route and the long way round draw in. */
export const Trans04bto05: React.FC<RoutesProps> = (props) => {
  const t = useT();
  const merge = interpolate(t, [0, 0.55], [1, 0], clamp);
  const draw = interpolate(t, [0.45, 1], [0, 1], clamp);
  const out = 1 - interpolate(t, [0, 0.35], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      {/* tiles land on the zoomed route view of frame 05 */}
      {draw < 1 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: viewCss(1), opacity: 1 - merge }}>
          <Img src={baseMap()} style={MAP_IMG} />
        </div>
      )}
      {merge > 0 && <Tiles s={merge} z={1} />}
      {draw > 0 && (
        <AbsoluteFill style={{ opacity: Math.min(1, draw * 3) }}>
          <RoutesScene {...props} frame={0} reveal={draw} cardIn={draw} />
        </AbsoluteFill>
      )}
      {out > 0 && <TrainAtRest opacity={out} />}
      {out > 0 && <ShipColumn opacity={out} />}
      {out > 0 && <ChalkCaption opacity={out} />}
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/** 5 → 6: the map recedes and the savings rise. */
export const Trans05to06: React.FC<CostProps & { from: RoutesProps }> = ({ from, ...props }) => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: color.ocean900 }}>
      {t < 1 && (
        <AbsoluteFill style={{ opacity: 1 - t, transform: `scale(${1 - 0.12 * t})`, filter: `blur(${(t * 6).toFixed(1)}px)` }}>
          <RoutesScene {...from} frame={0} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ transform: `translateY(${(1 - t) * 40}px)` }}>
        <CostScene {...props} grow={0} opacity={t} />
      </AbsoluteFill>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
