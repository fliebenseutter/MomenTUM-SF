// Builds the live deck as a static site in <repo>/deck/, served by GitHub Pages (source: main, /) at
// https://fliebenseutter.github.io/MomenTUM-SF/deck/. Usage (from pitch/): node scripts/build-pages.mjs
// Re-run after every deck change, then commit deck/ via a PR.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pitch = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(pitch, "..", "deck");

execFileSync(process.execPath, [path.join(pitch, "scripts", "build-deck.mjs")], { cwd: pitch, stdio: "inherit" });

rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, "team"), { recursive: true });
copyFileSync(path.join(pitch, "player", "deck.js"), path.join(out, "deck.js"));
copyFileSync(path.join(pitch, "player", "player.css"), path.join(out, "player.css"));
for (const f of readdirSync(path.join(pitch, "public", "team"))) copyFileSync(path.join(pitch, "public", "team", f), path.join(out, "team", f));

// Pages serves this folder under /MomenTUM-SF/deck/: point Remotion's staticFile() at this page's folder.
writeFileSync(
  path.join(out, "index.html"),
  `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>dromos | pitch deck</title>
  <link rel="stylesheet" href="player.css" />
  <script>window.remotion_staticBase = location.pathname.replace(/[^/]*$/, "").replace(/\\/$/, "");</script>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="deck.js"></script>
</body>
</html>
`,
);
console.log(`static deck written to ${out}`);
