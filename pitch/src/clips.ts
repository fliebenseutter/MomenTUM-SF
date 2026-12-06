// One table of every clip: Root.tsx registers them as Remotion compositions (for rendering to video), and the
// live deck (src/deck/) plays the same components in the browser. Ids match player/manifest.json.
import type React from "react";
import { Frame04Map } from "./frames/Frame04Map";
import { Frame04bChalk } from "./frames/Frame04bChalk";
import { Frame05Routes, type RoutesProps } from "./frames/Frame05Routes";
import { Frame06Cost, ONCE_06, type CostProps } from "./frames/Frame06Cost";
import { Trans04to04b, Trans05to05b, Trans05to06 } from "./frames/Transitions";
import { scene } from "./lib/scene";
import { LOOP, TRANS } from "./lib/theme";
import { Frame07Why, ONCE_07 } from "./frames/own/Frame07Why";
import { Frame08Orbit } from "./frames/own/Frame08Orbit";
import { Frame09Pays, ONCE_09 } from "./frames/own/Frame09Pays";
import { Trans07to08, Trans08to09 } from "./frames/own/OwnTransitions";
import { Frame03Papers, ONCE_03P, PAPER_VARIANTS, type PapersVariant } from "./frames/intro/Frame03Papers";
import { FrameCompetitors, FrameMarket, FrameTeam, FrameThanks, ONCE_CLOSE } from "./frames/close/Closing";
import { CrossFade } from "./lib/crossfade";
import { Frame03cContext, ONCE_03C } from "./frames/intro/Frame03cContext";
import { Frame00Title, Frame01Ship, LOOP_01, T_00_01, Trans00to01 } from "./frames/intro/Frame01Ship";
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

/** Frame 03's layout in the default deck (feedback: pick one of a–d). The deck can override it with ?papers=<v> or V. */
export const PAPERS_DEFAULT: PapersVariant = "a";

const fade = (id: string, from: React.ComponentType<any>, to: React.ComponentType<any>, extra: { fromLast?: number; fromProps?: object; toProps?: object } = {}): Clip => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
  id,
  component: CrossFade,
  duration: TRANS,
  props: { from, to, ...extra },
});

/** Pitch order after feedback round 2 (player/manifest.json): 00 → 01 → 02 → 03p → 04 → 04b → 05 → 06 → team → final → backups. */
const STORY: Clip[] = [
  { id: "loop-00", component: Frame00Title, duration: LOOP_01 },
  { id: "trans-00-01", component: Trans00to01, duration: T_00_01 },
  fade("trans-04b-05", Frame04bChalk, Frame05Routes, { toProps: routes }),
  ...PAPER_VARIANTS.flatMap((v): Clip[] => [
    { id: `loop-03p-${v}`, component: Frame03Papers, duration: ONCE_03P, props: { variant: v } },
    fade(`trans-02-03p-${v}`, Frame02Satellite, Frame03Papers, { toProps: { variant: v } }),
    fade(`trans-03p-03c-${v}`, Frame03Papers, Frame03cContext, { fromLast: ONCE_03P - 1, fromProps: { variant: v } }),
  ]),
  { id: "loop-03p", component: Frame03Papers, duration: ONCE_03P, props: { variant: PAPERS_DEFAULT } },
  fade("trans-02-03p", Frame02Satellite, Frame03Papers, { toProps: { variant: PAPERS_DEFAULT } }),
  fade("trans-03p-03c", Frame03Papers, Frame03cContext, { fromLast: ONCE_03P - 1, fromProps: { variant: PAPERS_DEFAULT } }),
  // 03c (feedback round 2): how added sensor context improves the model (docs/ws_a_model.md, run v2)
  { id: "loop-03c", component: Frame03cContext, duration: ONCE_03C },
  fade("trans-03c-04", Frame03cContext, Frame04Map, { fromLast: ONCE_03C - 1 }),
  fade("trans-06-team", Frame06Cost, FrameTeam, { fromLast: ONCE_06 - 1, fromProps: COST }),
  { id: "loop-team", component: FrameTeam, duration: ONCE_CLOSE },
  fade("trans-team-thanks", FrameTeam, FrameThanks, { fromLast: ONCE_CLOSE - 1 }),
  { id: "loop-thanks", component: FrameThanks, duration: ONCE_CLOSE }, // plays its entry once, then holds (manifest once)
  fade("trans-thanks-08", FrameThanks, Frame08Orbit, { fromLast: ONCE_CLOSE - 1 }),
  fade("trans-09-market", Frame09Pays, FrameMarket, { fromLast: ONCE_09 - 1 }),
  { id: "loop-market", component: FrameMarket, duration: ONCE_CLOSE },
  fade("trans-market-competitors", FrameMarket, FrameCompetitors, { fromLast: ONCE_CLOSE - 1 }),
  { id: "loop-competitors", component: FrameCompetitors, duration: ONCE_CLOSE },
];

export const CLIPS: Clip[] = [
  ...STORY,
  // 01–03b: illustrative intro, code-built (flat vector + grain). 03/03b are out of the deck since the 2026-12-06
  // feedback (replaced by 03p, papers) but stay registered for Remotion Studio.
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
  { id: "loop-05", component: Frame05Routes, duration: LOOP, props: routes },
  // 05b: hero = last week's chart (the conventional ship's view); else same day, non-ice-class
  { id: "trans-05-05b", component: Trans05to05b, duration: TRANS, props: { from: routes, to: routes05b } },
  { id: "loop-05b", component: Frame05Routes, duration: LOOP, props: routes05b },
  { id: "trans-05b-06", component: Trans05to06, duration: TRANS, props: { ...COST, from: routes05b } },
  { id: "trans-05-06", component: Trans05to06, duration: TRANS, props: { ...COST, from: routes } },
  { id: "loop-06", component: Frame06Cost, duration: ONCE_06, props: COST },
  // 07–09: own satellites (why, orbit, business case). 07 left the deck in feedback round 2 (still registered). Numbers: docs/research/fliebenseutter/2026-12-05-own-satellite/
  { id: "loop-07", component: Frame07Why, duration: ONCE_07 },
  { id: "trans-07-08", component: Trans07to08, duration: TRANS },
  { id: "loop-08", component: Frame08Orbit, duration: LOOP },
  { id: "trans-08-09", component: Trans08to09, duration: TRANS },
  { id: "loop-09", component: Frame09Pays, duration: ONCE_09 },
];

export const clipById = (id: string) => CLIPS.find((c) => c.id === id);
