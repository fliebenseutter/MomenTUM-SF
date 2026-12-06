// Story numbers that are not in the scene data. Each one carries its source; an empty source means the number
// is a placeholder and the frame shows it in coral with "PLACEHOLDER, source TBD" (storyboard rule: every number
// is real or marked).

/**
 * Frame 01's big number: Arctic sea route traffic growth (moved here from frame 02, feedback round 2). *reported*:
 * Zhao et al. 2025, "Arctic Sea Route access reshapes global shipping carbon emissions", Nat Commun 16:8431
 * (Europe PMC PMC12480068), Results: "Currently, dense sea ice limits Arctic voyages to less than 2000"; by 2050
 * ASR voyages "are projected to reach 12,218 under the PTS and 23,205 under the OTS". We show the pessimistic (PTS) value.
 */
export const NWP_GOODS: { value: string; label: string; source: string } = {
  value: "<2,000 → 12,218",
  label: "Arctic sea route voyages, today → 2050",
  source: "Zhao et al. 2025, Nature Communications 16:8431 (pessimistic trade scenario)",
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
