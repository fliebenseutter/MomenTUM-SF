// Code-built transitions between the data frames. Each starts on the previous loop's
// frame 0 and ends on the next loop's frame 0, so the player can cut seamlessly.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { baseMap, MAP_IMG, modelOutline } from "../lib/mapImage";
import { color, H, LOOP, TRANS, W, backdrop } from "../lib/theme";
import { DataTag, Grain, Title, Vignette, Wordmark } from "../lib/ui";
import { ChalkCaption, ShipColumn, Tiles } from "./Frame04bChalk";
import { Destination, Legend, MAP_TITLE, ShipPulse, dateLabel } from "./Frame04Map";
import { Ship } from "../lib/RouteMap";
import { project, viewCss } from "../lib/projection";
import { hasModel, scene, startPoint } from "../lib/scene";
import { CostScene, type CostProps } from "./Frame06Cost";
import { RoutesScene, type RoutesProps } from "./Frame05Routes";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const useT = () => interpolate(useCurrentFrame(), [0, TRANS - 1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

/** 4 → 4b: the map splits into tiles that float apart. */
export const Trans04to04b: React.FC = () => {
  const t = useT();
  const frame = useCurrentFrame(); // the pulse keeps frame 04's loop phase while it fades
  const start = startPoint() ?? [-66, 74];
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      {/* faded-out layers unmount, so the last frame has the same layers as loop 04b frame 0 */}
      {t < 1 && <Img src={baseMap()} style={{ ...MAP_IMG, opacity: 1 - t }} />}
      {t > 0 && <Tiles s={t} />}
      {t < 1 && hasModel() && <Img src={modelOutline()} style={{ ...MAP_IMG, opacity: 1 - t }} />}
      {t < 1 / 3 && (
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
          <ShipPulse t={frame / LOOP} p={project(start)} opacity={1 - t * 3} />
          <Ship p={project(start)} angle={Math.PI} opacity={1 - t * 3} />
        </svg>
      )}
      {t < 1 && (
        <AbsoluteFill style={{ opacity: 1 - t }}>
          <Vignette />
          {/* gone by mid-way, before 04b's headline fades in (spec §6: never two headlines at once) */}
          <Destination opacity={Math.max(0, 1 - 3 * t) / Math.max(1e-3, 1 - t)} />
          <Title kicker={`Northwest Passage · ${dateLabel(scene.routes[0]?.date ?? "")}`} title={MAP_TITLE} opacity={Math.max(0, 1 - 2 * t) / Math.max(1e-3, 1 - t)} />
          <Legend model />
          <DataTag />
        </AbsoluteFill>
      )}
      <ShipColumn opacity={t} />
      <ChalkCaption opacity={interpolate(t, [0.5, 1], [0, 1], clamp)} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/** 4b → 5: tiles merge back into the map and the dromos route draws in. */
export const Trans04bto05: React.FC<RoutesProps> = ({ shipClass }) => {
  const t = useT();
  const merge = interpolate(t, [0, 0.55], [1, 0], clamp);
  const draw = interpolate(t, [0.45, 1], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      {/* tiles land on the zoomed route view of frame 05 */}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: viewCss(1), opacity: 1 - merge }}>
        <Img src={baseMap()} style={MAP_IMG} />
      </div>
      {merge > 0 && <Tiles s={merge} z={1} />}
      {draw > 0 && (
        <AbsoluteFill style={{ opacity: Math.min(1, draw * 3) }}>
          <RoutesScene shipClass={shipClass} frame={0} reveal={draw} cardIn={draw} />
        </AbsoluteFill>
      )}
      <ShipColumn opacity={1 - interpolate(t, [0, 0.4], [0, 1], clamp)} />
      <ChalkCaption opacity={1 - interpolate(t, [0, 0.3], [0, 1], clamp)} />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/**
 * 5 → 5b: same map, the view switches: another ship class on the same day, or (hero scenes) the conventional ship's
 * week-old chart. Ice, risk hatch, routes and KPI card cross-fade (opacity only).
 */
export const Trans05to05b: React.FC<{ from: RoutesProps; to: RoutesProps }> = ({ from, to }) => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      {/* headline and card hand over at mid-way instead of overlapping (spec §6); maps cross-fade fully */}
      <RoutesScene {...from} frame={0} cardIn={Math.max(0, 1 - 2 * t)} />
      <AbsoluteFill style={{ opacity: t }}>
        <RoutesScene {...to} frame={0} cardIn={Math.max(0, 2 * t - 1) / Math.max(t, 1e-3)} />
      </AbsoluteFill>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/** 5 (or 5b) → 6: the map recedes and the cost chart rises. */
export const Trans05to06: React.FC<CostProps & { from: RoutesProps }> = ({ from, ...props }) => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <AbsoluteFill style={{ opacity: 1 - t, transform: `scale(${1 - 0.12 * t})`, filter: `blur(${(t * 6).toFixed(1)}px)` }}>
        <RoutesScene {...from} frame={0} cardIn={Math.max(0, 1 - 2 * t) / Math.max(1 - t, 1e-3)} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${(1 - t) * 40}px)` }}>
        <CostScene {...props} grow={0} opacity={t} />
      </AbsoluteFill>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
