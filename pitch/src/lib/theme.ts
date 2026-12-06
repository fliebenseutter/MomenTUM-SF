import { loadFont as loadSans } from "@remotion/google-fonts/IBMPlexSans";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";

// Tokens from docs/ui/animation-brief.md §2. Shared with the app and slides: change them there first.
export const color = {
  ocean900: "#0B1D2E",
  ocean700: "#14324A",
  ocean500: "#25557A",
  ice100: "#F2F7FA",
  ice300: "#C9DCE6",
  ice500: "#8FB3C7",
  accent: "#FFB020", // dromos only
  danger: "#E5484D", // danger only
  neutral400: "#7A8A99",
  text: "#EAF2F7",
} as const;

export const font = {
  sans: loadSans("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily,
  mono: loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily,
};

// Numbers always use tabular figures so counters don't jitter.
export const num: React.CSSProperties = { fontFamily: font.mono, fontVariantNumeric: "tabular-nums" };

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const LOOP = 6 * FPS; // idle loop length
export const TRANS = Math.round(1.5 * FPS); // code-built transition length
