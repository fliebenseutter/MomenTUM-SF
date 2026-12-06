// Story numbers that are not in the scene data. Each one carries its source; an empty source means the number
// is a placeholder and the frame shows it in coral with "PLACEHOLDER, source TBD" (storyboard rule: every number
// is real or marked).

/**
 * Frame 01's big number. No published figure for the value of goods through the Northwest Passage exists (searched
 * 2026-12-06), so the frame shows traffic growth instead. *reported*: "the number of unique ships entering the NWP
 * area increased by 44% from 2013 – 2019" (Arctic Council data, quoted in J. Barnes, "The Northwest Passage",
 * Belfer Center explainer, 28 Jul 2025, https://www.belfercenter.org/research-analysis/explainer-northwest-passages-shipping-potential-legal-status-and-whats-stake).
 */
export const NWP_GOODS: { value: string; label: string; source: string } = {
  value: "+44 %",
  label: "more ships entering the passage, 2013 to 2019",
  source: "Arctic Council data, via Belfer Center (Barnes 2025)",
};

/**
 * Frame 04b's Chalk numbers. *verified*: docs/ws_a_model.md, "Results: run v2" (5 ensemble members, 50 min each,
 * all on one NVIDIA H100 80GB in one Chalk Sandbox, `ws-a-train-v2-x5-1c77`), and scripts/ws_a/launch_training.py
 * (`GPU = "nvidia-h100-80gb:1"`). 5 × 50 min = 250 min ≈ 4 h of training, run side by side in 50 min.
 */
export const CHALK_STATS = [
  { v: "5", k: "ice models trained in parallel" },
  { v: "4 h+", k: "of training, done in 50 min" },
  { v: "H100", k: "NVIDIA GPU, 80 GB" },
];

/**
 * Live-demo timers (frames 04 → 05). The two clocks are staged for the pitch, not measured: the Chalk clock stops
 * on frame 04b when the route signal reaches the ship, the laptop clock runs to the end. The team asked (feedback
 * round 2) for no on-screen disclaimer; the presenter says it (SPEAKER-SCRIPT.md).
 */
export const DEMO_TIMERS = { chalk: "Chalk | NVIDIA H100", local: "Laptop | CPU" };
