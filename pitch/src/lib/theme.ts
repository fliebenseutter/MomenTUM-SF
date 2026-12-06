import type React from "react";
import { loadFont as loadSans } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

/*
 * Chalk brand (pitch only). Values come from chalk.ai's production CSS (Tailwind `marketing-*` tokens, read
 * 2026-12-06). The token names are kept from the old ocean palette (docs/ui/animation-brief.md §2) so the frames
 * didn't have to change: read `ocean*` as "chalkboard greens" and `ice*` as "chalk sage/mint".
 * The app and the brief still use the ocean palette.
 * Rules for using these tokens (colour roles, type, text limits, logo, motion): docs/ui/animation-spec.md.
 */
export const color = {
  ocean900: "#173029", // marketing-text-primary-dark: deepest chalkboard green, page backdrop
  ocean700: "#224A41", // marketing-green-1 / darkgreen-bg: Chalk's hero green, map sea
  ocean500: "#32645B", // marketing-green-300 / mediumgreen-bg: raised surfaces
  ice100: "#EEFEF7", // marketing-green-19: near-white mint
  ice300: "#B9CFC7", // marketing-green-6: the sage of Chalk's logo (#B8CEC6)
  ice500: "#7BA392", // marketing-green-100: muted labels
  accent: "#BADE61", // Chalk lime (most-used accent; CTA buttons, badges). Reserved for dromos
  danger: "#F8947F", // marketing-orange (coral): danger only
  dangerInk: "#E2553B", // deeper coral (derived, not a Chalk token): risk hatching, which sits on near-white ice
  neutral400: "#94A8A3", // muted grey-green
  text: "#FFFFFF", // Chalk headlines are white on green
  badge: "#264A42", // marketing-badge: eyebrow pill background
  line: "#2A574E", // marketing-green-18: card borders and dividers
  mint: "#73D19C", // hero glow (hero-glow-*.svg gradient start)
} as const;

/** `#RRGGBB` + alpha (0–1) → `#RRGGBBAA`. */
export const alpha = (hex: string, a: number): string =>
  hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");

/*
 * Chalk sets everything in TWK Everett / Everett Mono (commercial, Weltkern), which we have no licence for.
 * Stand-ins: Inter and JetBrains Mono, the faces Chalk's own dashboard ships ("Chalk Dashboard Inter",
 * "Chalk Dashboard JetBrains Mono" in the same CSS).
 */
export const font = {
  sans: loadSans("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily,
  mono: loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily,
};

// Numbers always use tabular figures so counters don't jitter.
export const num: React.CSSProperties = { fontFamily: font.mono, fontVariantNumeric: "tabular-nums" };

/**
 * Chalk's type voice: regular-weight headlines with tight tracking, medium labels, and mono uppercase eyebrows
 * with wide tracking (their buttons and section badges).
 */
export const typeset = {
  display: { fontFamily: font.sans, fontWeight: 400, letterSpacing: "-0.025em" },
  label: { fontFamily: font.sans, fontWeight: 500, letterSpacing: "-0.01em" },
  eyebrow: { fontFamily: font.mono, fontWeight: 400, textTransform: "uppercase", letterSpacing: "0.1em" },
} satisfies Record<string, React.CSSProperties>;

/**
 * Scene background: chalkboard green with Chalk's two soft mint glows (top right, bottom left), as on the
 * chalk.ai hero. Static, so loops stay seamless; the paper grain on top stands in for their noise filter.
 */
export const backdrop = [
  `radial-gradient(900px circle at 96% -6%, ${alpha(color.mint, 0.2)} 0%, ${alpha(color.ocean700, 0.35)} 38%, transparent 62%)`,
  `radial-gradient(760px circle at -4% 106%, ${alpha(color.mint, 0.12)} 0%, ${alpha(color.ocean700, 0.3)} 40%, transparent 64%)`,
  color.ocean900,
].join(", ");

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const LOOP = 6 * FPS; // idle loop length
export const TRANS = Math.round(1.5 * FPS); // code-built transition length
