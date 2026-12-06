// Renders the Remotion compositions to clips/ (MP4) or keyframes/ (PNG rest frames).
// Usage: npm run render [-- loop-05 trans-05-06]   |   npm run still
// File names follow docs/ui/animation-brief.md §6: loop-04 -> loop_04.mp4, trans-04-04b -> trans_04_04b.mp4.
// Set REMOTION_BROWSER to a local Chrome/Chromium to skip Remotion's headless-shell download.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const cli = path.join(path.dirname(createRequire(import.meta.url).resolve("@remotion/cli/package.json")), "remotion-cli.js");

// Default: every clip the deck plays (player/manifest.json order), plus the papers layouts a–d for review.
const manifest = JSON.parse(readFileSync(new URL("../player/manifest.json", import.meta.url), "utf8"));
const idOf = (file) => file.replace(/^.*\//, "").replace(/\.mp4$/, "").replace(/_/g, "-");
const ALL = [
  ...manifest.frames.flatMap((f) => [idOf(f.loop), ...(f.trans ? [idOf(f.trans)] : [])]),
  ...["a", "b", "c", "d"].map((v) => `loop-03p-${v}`),
];
const args = process.argv.slice(2);
const stills = args.includes("--stills");
const ids = args.filter((a) => !a.startsWith("--"));
// Rest keyframe = frame 0 of a loop (a transition's frame 0 is the same picture), so stills render loops only.
const targets = ids.length ? ids : stills ? ALL.filter((id) => id.startsWith("loop-")) : ALL;
const browser = process.env.REMOTION_BROWSER ? [`--browser-executable=${process.env.REMOTION_BROWSER}`] : [];

mkdirSync(stills ? "keyframes" : "clips", { recursive: true });
for (const id of targets) {
  const file = id.replace(/-/g, "_");
  const cmd = stills
    ? ["still", id, `keyframes/${file.replace(/^loop_/, "rest_")}.png`, "--frame=0", ...browser]
    : ["render", id, `clips/${file}.mp4`, "--codec=h264", "--crf=18", "--pixel-format=yuv420p", ...browser];
  console.log(`> remotion ${cmd.join(" ")}`);
  // Run the CLI through node directly (no shell), so paths with spaces survive on Windows.
  const r = spawnSync(process.execPath, [cli, ...cmd], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
