import React from "react";
import { Composition } from "remotion";
import { Frame04Map } from "./frames/Frame04Map";
import { Frame04bChalk } from "./frames/Frame04bChalk";
import { Frame05Routes, type RoutesProps } from "./frames/Frame05Routes";
import { Frame06Cost, type CostProps } from "./frames/Frame06Cost";
import { Trans04bto05, Trans04to04b, Trans05to05b, Trans05to06 } from "./frames/Transitions";
import { FPS, H, LOOP, TRANS, W } from "./lib/theme";

// Composition ids match the clip names in docs/ui/animation-brief.md §6 and player/manifest.json.
const routes: RoutesProps = { shipClass: "PC7" };
const cost: CostProps = {
  shipClass: "PC7",
  bunkerUsdPerT: 600, // PLACEHOLDER: replace with a sourced value
  charterUsdPerDay: 20000, // PLACEHOLDER: replace with a sourced value
  assumptionsSource: "", // empty = shown on screen as "PLACEHOLDER, source TBD"
};
const base = { fps: FPS, width: W, height: H };

export const Root: React.FC = () => (
  <>
    <Composition id="loop-04" component={Frame04Map} durationInFrames={LOOP} {...base} />
    <Composition id="trans-04-04b" component={Trans04to04b} durationInFrames={TRANS} {...base} />
    <Composition id="loop-04b" component={Frame04bChalk} durationInFrames={LOOP} {...base} />
    <Composition id="trans-04b-05" component={Trans04bto05} durationInFrames={TRANS} defaultProps={routes} {...base} />
    <Composition id="loop-05" component={Frame05Routes} durationInFrames={LOOP} defaultProps={routes} {...base} />
    {/* 05b: same day, non-ice-class (blocked by POLARIS on the real CP1 data) */}
    <Composition id="trans-05-05b" component={Trans05to05b} durationInFrames={TRANS} defaultProps={{ from: "PC7", to: "none" }} {...base} />
    <Composition id="loop-05b" component={Frame05Routes} durationInFrames={LOOP} defaultProps={{ shipClass: "none" }} {...base} />
    <Composition id="trans-05b-06" component={Trans05to06} durationInFrames={TRANS} defaultProps={{ ...cost, fromClass: "none" }} {...base} />
    <Composition id="trans-05-06" component={Trans05to06} durationInFrames={TRANS} defaultProps={{ ...cost, fromClass: "PC7" }} {...base} />
    <Composition id="loop-06" component={Frame06Cost} durationInFrames={LOOP} defaultProps={cost} {...base} />
  </>
);
