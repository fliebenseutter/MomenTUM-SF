// Story numbers that are not in the scene data. Each one carries its source; an empty source means the number
// is a placeholder and the frame shows it in coral with "PLACEHOLDER, source TBD" (storyboard rule: every number
// is real or marked).

/**
 * Frame 01's big number: value of goods shipped through the Northwest Passage per year.
 * No published figure was found on 2026-12-06 (searches turned up transit counts only: 38 complete transits in
 * 2024, SPRI record via the Belfer Center explainer, *reported*). Fill in `value` and `source` once the team has one.
 */
export const NWP_GOODS: { value: string; label: string; source: string } = {
  value: "$?bn",
  label: "of goods through the passage a year",
  source: "",
};

/**
 * Frame 04b's Chalk numbers. *verified*: docs/ws_a_model.md, "Results: run v2" (5 ensemble members, 50 min each,
 * all on one NVIDIA H100 80GB in one Chalk Sandbox, `ws-a-train-v2-x5-1c77`).
 */
export const CHALK_STATS = [
  { v: "5", k: "ice models trained at once" },
  { v: "50 min", k: "per model, side by side" },
  { v: "H100", k: "NVIDIA GPU on Chalk" },
];

/**
 * Live-demo timers (frames 04 → 05). The two clocks are staged for the pitch, not measured: the Chalk clock stops
 * when the presenter moves on to the result (frame 05), the laptop clock runs to the end. The overlay says so in
 * one line ("timing illustrative").
 */
export const DEMO_TIMERS = { chalk: "Chalk · NVIDIA H100", local: "Laptop · CPU", note: "timing illustrative" };
