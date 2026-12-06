// One table of every clip: Root.tsx registers them as Remotion compositions (for rendering to video), and the
// live deck (src/deck/) plays the same components in the browser. Ids match player/manifest.json.
// Frame order: pitch/STORYBOARD.md (signed off 2026-12-06).
import type React from "react";
import { Frame04Map, Frame04Open, T_04_04O, Trans04to04o } from "./frames/Frame04Map";
import { Frame04bChalk } from "./frames/Frame04bChalk";
import { Frame05Routes, type RoutesProps } from "./frames/Frame05Routes";
import { Frame06Cost, ONCE_06, type CostProps } from "./frames/Frame06Cost";
import { Trans04bto05, Trans04oto04b, Trans05to06 } from "./frames/Transitions";
import { scene } from "./lib/scene";
import { LOOP, TRANS } from "./lib/theme";
import { Frame08Orbit } from "./frames/own/Frame08Orbit";
import { Frame10Close, LOOP_10 } from "./frames/own/Frame10Close";
import { Trans06to08, Trans08to10 } from "./frames/own/OwnTransitions";
import { Frame01Ship, LOOP_01 } from "./frames/intro/Frame01Ship";
import { Frame02Satellite, LOOP_02 } from "./frames/intro/Frame02Satellite";
import { Frame03Radar, LOOP_03 } from "./frames/intro/Frame03Radar";
import { Frame03bLayers, ONCE_03B } from "./frames/intro/Frame03bLayers";
import { T_01_02, T_02_03, T_03_03B, T_03B_04, Trans01to02, Trans02to03, Trans03bto04, Trans03to03b } from "./frames/intro/IntroTransitions";

const routes: RoutesProps = { shipClass: scene.hero?.ship_class ?? "PC7" };
// Hero scenes use the hero's scenario assumptions (docs/hero/<date>/compare.json): team choices, not market quotes.
export const COST: CostProps = scene.hero
  ? {
      shipClass: scene.hero.ship_class,
      bunkerUsdPerT: scene.hero.assumptions.fuel_usd_per_t,
      charterUsdPerDay: scene.hero.assumptions.day_rate_usd,
      assumptionsSource: "scenario values, not quotes (docs/hero)",
    }
  : {
      shipClass: "PC7",
      bunkerUsdPerT: 600, // PLACEHOLDER: replace with a sourced value
      charterUsdPerDay: 20000, // PLACEHOLDER: replace with a sourced value
      assumptionsSource: "", // empty = shown on screen as "PLACEHOLDER, source TBD"
    };

export type Clip = {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: React.ComponentType<any>;
  duration: number;
  props?: Record<string, unknown>;
};

export const CLIPS: Clip[] = [
  // 01–03b: illustrative intro, code-built (flat vector + grain), no text
  { id: "loop-01", component: Frame01Ship, duration: LOOP_01 },
  { id: "trans-01-02", component: Trans01to02, duration: T_01_02 },
  { id: "loop-02", component: Frame02Satellite, duration: LOOP_02 },
  { id: "trans-02-03", component: Trans02to03, duration: T_02_03 },
  { id: "loop-03", component: Frame03Radar, duration: LOOP_03 },
  { id: "trans-03-03b", component: Trans03to03b, duration: T_03_03B },
  { id: "loop-03b", component: Frame03bLayers, duration: ONCE_03B },
  { id: "trans-03b-04", component: Trans03bto04, duration: T_03B_04 },
  // 04: last week's chart, passage closed → 04o: today's chart, passage open, dromos route
  { id: "loop-04", component: Frame04Map, duration: LOOP },
  { id: "trans-04-04o", component: Trans04to04o, duration: T_04_04O },
  { id: "loop-04o", component: Frame04Open, duration: LOOP },
  { id: "trans-04o-04b", component: Trans04oto04b, duration: TRANS },
  { id: "loop-04b", component: Frame04bChalk, duration: LOOP },
  { id: "trans-04b-05", component: Trans04bto05, duration: TRANS, props: routes },
  { id: "loop-05", component: Frame05Routes, duration: LOOP, props: routes },
  { id: "trans-05-06", component: Trans05to06, duration: TRANS, props: { ...COST, from: routes } },
  { id: "loop-06", component: Frame06Cost, duration: ONCE_06, props: COST },
  // 08: own satellites (outlook, no text), then the close
  { id: "trans-06-08", component: Trans06to08, duration: TRANS, props: COST },
  { id: "loop-08", component: Frame08Orbit, duration: LOOP },
  { id: "trans-08-10", component: Trans08to10, duration: TRANS },
  { id: "loop-10", component: Frame10Close, duration: LOOP_10 },
];

export const clipById = (id: string) => CLIPS.find((c) => c.id === id);
