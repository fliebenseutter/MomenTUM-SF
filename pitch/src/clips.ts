// One table of every clip: Root.tsx registers them as Remotion compositions (for rendering to video), and the
// live deck (src/deck/) plays the same components in the browser. Ids match player/manifest.json.
import type React from "react";
import { Frame04Map } from "./frames/Frame04Map";
import { Frame04bChalk } from "./frames/Frame04bChalk";
import { Frame05Routes, type RoutesProps } from "./frames/Frame05Routes";
import { Frame06Cost, ONCE_06, type CostProps } from "./frames/Frame06Cost";
import { Trans04bto05, Trans04to04b, Trans05to05b, Trans05to06 } from "./frames/Transitions";
import { scene } from "./lib/scene";
import { LOOP, TRANS } from "./lib/theme";
import { Frame07Why, ONCE_07 } from "./frames/own/Frame07Why";
import { Frame08Orbit } from "./frames/own/Frame08Orbit";
import { Frame09Pays, ONCE_09 } from "./frames/own/Frame09Pays";
import { Trans06to07, Trans07to08, Trans08to09 } from "./frames/own/OwnTransitions";
import { Frame01Ship, LOOP_01 } from "./frames/intro/Frame01Ship";
import { Frame02Satellite, LOOP_02 } from "./frames/intro/Frame02Satellite";
import { Frame03Radar, LOOP_03 } from "./frames/intro/Frame03Radar";
import { Frame03bLayers, ONCE_03B } from "./frames/intro/Frame03bLayers";
import { T_01_02, T_02_03, T_03_03B, T_03B_04, Trans01to02, Trans02to03, Trans03bto04, Trans03to03b } from "./frames/intro/IntroTransitions";

const routes: RoutesProps = { shipClass: "PC7" };
// 05b: hero scenes show the conventional ship's week-old chart; other scenes the same day for a non-ice-class ship.
const routes05b: RoutesProps = scene.hero ? { shipClass: scene.hero.ship_class, chart: "stale" } : { shipClass: "none" };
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
  // 01–03b: illustrative intro, code-built (flat vector + grain), no numbers (brief §1)
  { id: "loop-01", component: Frame01Ship, duration: LOOP_01 },
  { id: "trans-01-02", component: Trans01to02, duration: T_01_02 },
  { id: "loop-02", component: Frame02Satellite, duration: LOOP_02 },
  { id: "trans-02-03", component: Trans02to03, duration: T_02_03 },
  { id: "loop-03", component: Frame03Radar, duration: LOOP_03 },
  { id: "trans-03-03b", component: Trans03to03b, duration: T_03_03B },
  { id: "loop-03b", component: Frame03bLayers, duration: ONCE_03B },
  { id: "trans-03b-04", component: Trans03bto04, duration: T_03B_04 },
  { id: "loop-04", component: Frame04Map, duration: LOOP },
  { id: "trans-04-04b", component: Trans04to04b, duration: TRANS },
  { id: "loop-04b", component: Frame04bChalk, duration: LOOP },
  { id: "trans-04b-05", component: Trans04bto05, duration: TRANS, props: routes },
  { id: "loop-05", component: Frame05Routes, duration: LOOP, props: routes },
  // 05b: hero = last week's chart (the conventional ship's view); else same day, non-ice-class
  { id: "trans-05-05b", component: Trans05to05b, duration: TRANS, props: { from: routes, to: routes05b } },
  { id: "loop-05b", component: Frame05Routes, duration: LOOP, props: routes05b },
  { id: "trans-05b-06", component: Trans05to06, duration: TRANS, props: { ...COST, from: routes05b } },
  { id: "trans-05-06", component: Trans05to06, duration: TRANS, props: { ...COST, from: routes } },
  { id: "loop-06", component: Frame06Cost, duration: ONCE_06, props: COST },
  // 07–09: own satellites (why, orbit, business case). Numbers: docs/research/fliebenseutter/2026-12-05-own-satellite/
  { id: "trans-06-07", component: Trans06to07, duration: TRANS, props: COST },
  { id: "loop-07", component: Frame07Why, duration: ONCE_07 },
  { id: "trans-07-08", component: Trans07to08, duration: TRANS },
  { id: "loop-08", component: Frame08Orbit, duration: LOOP },
  { id: "trans-08-09", component: Trans08to09, duration: TRANS },
  { id: "loop-09", component: Frame09Pays, duration: ONCE_09 },
];

export const clipById = (id: string) => CLIPS.find((c) => c.id === id);
