import React from "react";
import { Composition } from "remotion";
import { Frame04Map, Frame04Open, T_04_04O, Trans04to04o } from "./frames/Frame04Map";
import { Frame04bChalk } from "./frames/Frame04bChalk";
import { Frame05Routes, type RoutesProps } from "./frames/Frame05Routes";
import { Frame06Cost, ONCE_06, type CostProps } from "./frames/Frame06Cost";
import { Trans04bto05, Trans04oto04b, Trans05to06 } from "./frames/Transitions";
import { FPS, H, LOOP, TRANS, W } from "./lib/theme";
import { Frame01Ship, LOOP_01 } from "./frames/intro/Frame01Ship";
import { Frame02Satellite, LOOP_02 } from "./frames/intro/Frame02Satellite";
import { Frame03Radar, LOOP_03 } from "./frames/intro/Frame03Radar";
import { Frame03bLayers, ONCE_03B } from "./frames/intro/Frame03bLayers";
import { Frame08Orbit } from "./frames/own/Frame08Orbit";
import { Frame10Close, LOOP_10 } from "./frames/own/Frame10Close";
import { Trans06to08, Trans08to10 } from "./frames/own/OwnTransitions";
import { T_01_02, T_02_03, T_03_03B, T_03B_04, Trans01to02, Trans02to03, Trans03bto04, Trans03to03b } from "./frames/intro/IntroTransitions";

// Composition ids match the clip names in player/manifest.json. Frame order: pitch/STORYBOARD.md (2026-12-06).
const routes: RoutesProps = { shipClass: "PC7" };
// Rates behind the hero `saved` figures (docs/hero/2024-08-25/README.md): ASSUMPTIONS, marked "*" on frame 06.
const cost: CostProps = {
  shipClass: "PC7",
  bunkerUsdPerT: 600,
  charterUsdPerDay: 25000,
  assumptionsSource: "docs/hero/2024-08-25",
};
const base = { fps: FPS, width: W, height: H };

export const Root: React.FC = () => (
  <>
    {/* 01–03b: illustrative intro, code-built (flat vector + grain), no text */}
    <Composition id="loop-01" component={Frame01Ship} durationInFrames={LOOP_01} {...base} />
    <Composition id="trans-01-02" component={Trans01to02} durationInFrames={T_01_02} {...base} />
    <Composition id="loop-02" component={Frame02Satellite} durationInFrames={LOOP_02} {...base} />
    <Composition id="trans-02-03" component={Trans02to03} durationInFrames={T_02_03} {...base} />
    <Composition id="loop-03" component={Frame03Radar} durationInFrames={LOOP_03} {...base} />
    <Composition id="trans-03-03b" component={Trans03to03b} durationInFrames={T_03_03B} {...base} />
    <Composition id="loop-03b" component={Frame03bLayers} durationInFrames={ONCE_03B} {...base} />
    <Composition id="trans-03b-04" component={Trans03bto04} durationInFrames={T_03B_04} {...base} />
    {/* 04: week-old chart, passage closed → 04o: fresh chart, passage open, dromos route */}
    <Composition id="loop-04" component={Frame04Map} durationInFrames={LOOP} {...base} />
    <Composition id="trans-04-04o" component={Trans04to04o} durationInFrames={T_04_04O} {...base} />
    <Composition id="loop-04o" component={Frame04Open} durationInFrames={LOOP} {...base} />
    <Composition id="trans-04o-04b" component={Trans04oto04b} durationInFrames={TRANS} {...base} />
    <Composition id="loop-04b" component={Frame04bChalk} durationInFrames={LOOP} {...base} />
    <Composition id="trans-04b-05" component={Trans04bto05} durationInFrames={TRANS} defaultProps={routes} {...base} />
    <Composition id="loop-05" component={Frame05Routes} durationInFrames={LOOP} defaultProps={routes} {...base} />
    <Composition id="trans-05-06" component={Trans05to06} durationInFrames={TRANS} defaultProps={{ ...cost, fromClass: "PC7" }} {...base} />
    <Composition id="loop-06" component={Frame06Cost} durationInFrames={ONCE_06} defaultProps={cost} {...base} />
    {/* 08: own satellites (outlook), then the close */}
    <Composition id="trans-06-08" component={Trans06to08} durationInFrames={TRANS} defaultProps={cost} {...base} />
    <Composition id="loop-08" component={Frame08Orbit} durationInFrames={LOOP} {...base} />
    <Composition id="trans-08-10" component={Trans08to10} durationInFrames={TRANS} {...base} />
    <Composition id="loop-10" component={Frame10Close} durationInFrames={LOOP_10} {...base} />
  </>
);
