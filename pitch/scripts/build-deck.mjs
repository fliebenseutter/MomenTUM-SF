// Bundles the live deck (src/deck/main.tsx) into player/deck.js. Usage: npm run deck
import { build } from "esbuild";

await build({
  entryPoints: ["src/deck/main.tsx"],
  outfile: "player/deck.js",
  bundle: true,
  format: "esm",
  minify: true,
  sourcemap: true,
  jsx: "automatic",
  target: "chrome120",
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "info",
});
