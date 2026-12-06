import React from "react";
import { Composition } from "remotion";
import { Frame04Map } from "./frames/Frame04Map";
import { Frame04bChalk } from "./frames/Frame04bChalk";
import { Frame05Routes, type RoutesProps } from "./frames/Frame05Routes";
import { Frame06Cost, ONCE_06, type CostProps } from "./frames/Frame06Cost";
import { Trans04bto05, Trans04to04b, Trans05to05b, Trans05to06 } from "./frames/Transitions";
import { FPS, H, LOOP, TRANS, W } from "./lib/theme";
import { Frame01Ship, LOOP_01 } from "./frames/intro/Frame01Ship";
import { Frame02Satellite, LOOP_02 } from "./frames/intro/Frame02Satellite";
import { Frame03Radar, LOOP_03 } from "./frames/intro/Frame03Radar";
import { Frame03bLayers, ONCE_03B } from "./frames/intro/Frame03bLayers";
import { Frame07Why, ONCE_07 } from "./frames/own/Frame07Why";
import { Frame08Orbit } from "./frames/own/Frame08Orbit";
import { Frame09Pays, ONCE_09 } from "./frames/own/Frame09Pays";
import { Trans06to07, Trans07to08, Trans08to09 } from "./frames/own/OwnTransitions";
import { T_01_02, T_02_03, T_03_03B, T_03B_04, Trans01to02, Trans02to03, Trans03bto04, Trans03to03b } from "./frames/intro/IntroTransitions";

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
    {/* 01–03b: illustrative intro, code-built (flat vector + grain), no numbers (brief §1) */}
    <Composition id="loop-01" component={Frame01Ship} durationInFrames={LOOP_01} {...base} />
    <Composition id="trans-01-02" component={Trans01to02} durationInFrames={T_01_02} {...base} />
    <Composition id="loop-02" component={Frame02Satellite} durationInFrames={LOOP_02} {...base} />
    <Composition id="trans-02-03" component={Trans02to03} durationInFrames={T_02_03} {...base} />
    <Composition id="loop-03" component={Frame03Radar} durationInFrames={LOOP_03} {...base} />
    <Composition id="trans-03-03b" component={Trans03to03b} durationInFrames={T_03_03B} {...base} />
    <Composition id="loop-03b" component={Frame03bLayers} durationInFrames={ONCE_03B} {...base} />
    <Composition id="trans-03b-04" component={Trans03bto04} durationInFrames={T_03B_04} {...base} />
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
    <Composition id="loop-06" component={Frame06Cost} durationInFrames={ONCE_06} defaultProps={cost} {...base} />
    {/* 07–09: own satellites (why, orbit, business case). Numbers: docs/research/fliebenseutter/2026-12-05-own-satellite/ */}
    <Composition id="trans-06-07" component={Trans06to07} durationInFrames={TRANS} defaultProps={cost} {...base} />
    <Composition id="loop-07" component={Frame07Why} durationInFrames={ONCE_07} {...base} />
    <Composition id="trans-07-08" component={Trans07to08} durationInFrames={TRANS} {...base} />
    <Composition id="loop-08" component={Frame08Orbit} durationInFrames={LOOP} {...base} />
    <Composition id="trans-08-09" component={Trans08to09} durationInFrames={TRANS} {...base} />
    <Composition id="loop-09" component={Frame09Pays} durationInFrames={ONCE_09} {...base} />
  </>
);
