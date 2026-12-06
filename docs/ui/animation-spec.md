# Animation spec: dromos pitch in the Chalk brand

Status: draft by fabianfrankwerner, 2026-12-06, pending review by rhat27 (owner of [`animation-brief.md`](animation-brief.md) and [`pitch/STORYBOARD.md`](../../pitch/STORYBOARD.md)).

**Scope.** Every new or changed frame, transition and overlay in [`pitch/`](../../pitch/README.md). For **look and text**, this spec replaces these parts of the brief: §1 rows *Palette*, *Type* and *Style*, all of §2, and the colours in §3. For **story, honesty and data**, the brief and the storyboard still apply.

**Code is the source of truth.** Tokens live in `pitch/src/lib/theme.ts`, shared components in `pitch/src/lib/ui.tsx` and the logo in `pitch/src/lib/ChalkLogo.tsx`. Use them, and don't copy hex values into frames. If this spec and `theme.ts` disagree, fix one of them in the same PR.

Claim labels follow `AGENTS.md`. Values marked *verified* were read from chalk.ai's production CSS and HTML on 2026-12-06: the three `/_next/static/chunks/*.css` files and the nav bar markup.

---

## 1. Brand idea

dromos is pitched as **built on Chalk**. The deck borrows Chalk's visual language so the jury reads one product family:
- a dark chalkboard-green stage;
- one lime accent;
- white headlines set in a light weight;
- mono uppercase labels;
- soft mint glows behind everything.

The flat-vector illustrations and paper grain (brief §1 *Style*) stay, recoloured to this palette.

## 2. Colour

| Token (`color.*`) | Hex | Chalk source (*verified*) | Use |
|---|---|---|---|
| `ocean900` | `#173029` | `marketing-text-primary-dark` | Stage background (under `backdrop`), deep water, night sky |
| `ocean700` | `#224A41` | `marketing-green-1` / `darkgreen-bg` (Chalk's hero green) | Map sea, cards, raised panels |
| `ocean500` | `#32645B` | `marketing-green-300` | Shallow water, globe highlight |
| `line` | `#2A574E` | `marketing-green-18` | 1 px card borders, dividers |
| `badge` | `#264A42` | `marketing-badge` | Eyebrow badge background |
| `ice100` | `#EEFEF7` | `marketing-green-19` | Sea ice, snow, brightest fills |
| `ice300` | `#B9CFC7` | `marketing-green-6` (≈ logo sage `#B8CEC6`) | Secondary text, thin ice |
| `ice500` | `#7BA392` | `marketing-green-100` | Muted labels, eyebrows, credits |
| `neutral400` | `#94A8A3` | grey-green used across the CSS | The conventional / detour route (dashed) |
| `text` | `#FFFFFF` | Chalk headlines are white on green | Headlines and primary text |
| `accent` | `#BADE61` | Chalk lime (the most-used hex in their CSS; CTA buttons) | **Only** dromos: its route, ship stripe, savings figures, live progress |
| `danger` | `#F8947F` | `marketing-orange` (coral) | **Only** danger text and marks: blocked, no route, GEO |
| `dangerInk` | `#E2553B` | derived, *not* a Chalk token | Risk hatching on near-white ice, where coral is too faint |
| `mint` | `#73D19C` | `hero-glow-*.svg` gradient start | Backdrop glows only |

Map ice ramp (`ICE_BANDS` in `mapImage.ts`): `ocean700` → `#3F7067` (`marketing-green-200`) → `ice500` → `ice300` → `ice100`. Land is `#1B2A26` (derived), darker than the sea.

**Rules**
- Lime means dromos. Never use it for Chalk, for decoration, or for a competitor or baseline.
- Coral means danger. Never use it as a second accent.
- Each frame gets one lime focal point at most, plus the lime ship stripe and route where they appear.
- Transparency goes through `alpha(color.x, a)`. Never write `rgba(…)` literals.
- Backgrounds use `backdrop`, never a flat colour: `<AbsoluteFill style={{ background: backdrop }}>`. It's static, so loops stay seamless.

## 3. Type

Chalk sets everything in **TWK Everett** and **Everett Mono** (*verified*, `@font-face` in their CSS). Both are commercial (Weltkern) and we have no licence. The stand-ins are **Inter** and **JetBrains Mono**, the faces Chalk's own dashboard ships (*verified*: "Chalk Dashboard Inter" and "Chalk Dashboard JetBrains Mono" in the same CSS). With a licence, swap them in `theme.ts` (`font.sans`, `font.mono`).

| Role (`typeset.*` / `num`) | Face | Weight | Tracking | Size at 1080p |
|---|---|---|---|---|
| `display`: headlines, big words | Inter | 400 | −0.025em | 46–52 (headline), up to 96 |
| `label`: names, layer labels, short lines | Inter | 500 | −0.01em | 22–34 |
| `eyebrow`: section badges, stat keys, legend titles | JetBrains Mono, UPPERCASE | 400 | 0.1em | 13–18 |
| `num`: every number | JetBrains Mono, `tabular-nums` | 500 | (−0.02em when ≥ 80 px) | 28–132 |

Light-weight headlines are the Chalk voice: don't use weight 600 or bold. Numbers are always `num`, so counters don't jitter.

## 4. Text on screen

Use frames 01–03b as the reference. Each frame gets **one short headline at most**, said the way the presenter would say it. Everything else is a label. The speaker script carries the explanation.

| Allowed | Limit |
|---|---|
| Headline (`<Title title=…>`) | One sentence, ≤ 8 words, ends with a full stop. No eyebrow, except datelines on map frames (`kicker`) |
| Labels | ≤ 5 words each (layer names, ship classes, legend entries, "Svalbard") |
| Figures | ≤ 3 big numbers per frame, each with a ≤ 6-word label under it |
| `*` footnote | One line, ≤ 15 words, bottom right (or under the card it belongs to) |
| Credits (`<DataTag>`) | One line, bottom left: `Ice: <required credit>` |

**Not on screen:**
- paragraphs and sub-captions under stats;
- file paths beyond one source pointer;
- model versions;
- KPI tables;
- a second headline.

Details that used to be on screen (days, fuel split, CO₂, scenario caveats, low/high cases) belong in `pitch/SPEAKER-SCRIPT.md` with their claim label.

**Honesty still applies** (brief §1, storyboard rules):
- A number that is assumed, estimated or a scenario carries `*`, and the frame carries the one-line footnote that says which.
- Required data credits stay. Copernicus Marine needs "E.U. Copernicus Marine Service Information".
- Synthetic data keeps the loud "illustrative" tag.

## 5. Logos

- **Lockup, top right of every frame** (`<Wordmark />`): "dromos" (Inter 500, white, −0.04em) | 1 px `ice500` rule | the Chalk wordmark at 25 px high, white. No "powered by" text.
- **Chalk wordmark**: `<ChalkLogo height fill />`. It is the single-path SVG from the chalk.ai nav bar (viewBox `0 0 91 21`), copied unchanged on 2026-12-06 (*verified*). It's Chalk's trademark, so we use it only to credit Chalk as our platform.
  - Do: show it white (`color.text`) on green, at 25 px high or more, with clear space of at least its own height.
  - Don't: recolour it lime, outline it, stretch it, animate its shape, or rebuild it as text.
- **Large Chalk** on 04b (46 px, bottom centre) and next to the savings figure on 06 ("COMPUTED ON" eyebrow + logo, 30 px). It goes on the closing frame too, when that frame is built.
- Chalk's separate QED-square mark (`scribble-square.svg`) is not used.

## 6. Layout and components

- **Canvas** 1920×1080 at 30 fps. Outer margins are 70 px left and right. Headlines sit at top 60 px (46 px with an eyebrow). Bottom lines sit 44 px from the bottom.
- **Fixed slots**:
  - headline: top left;
  - lockup: top right;
  - credits: bottom left;
  - `*` assumptions: bottom right;
  - legends: bottom right, above the assumptions.
- **Cards and panels**:
  - fill `ocean700`, or `alpha(ocean900, 0.9)` over maps;
  - 1 px `line` border;
  - **6 px radius** (Chalk uses 0.375rem);
  - optional 4 px lime top border for a row of equal cards.
  - No drop shadows, except the tile lift on 04b.
- **Eyebrow badge** (`<Eyebrow>`): mono uppercase on `badge`, 8 × 14 px padding, square corners, lime text. Use it for datelines only.
- **Pills and buttons** (if a frame needs one): 20 px radius, mono uppercase 13–16 px. Primary is lime fill with `badge` text. Secondary is a 1 px lime outline with lime text.
- **Grain**: `<Grain />` is the last layer on every frame.

## 7. Motion

The rules from brief §1 still hold:
- every loop is seamless, with frame 0 equal to the last frame;
- each transition starts on frame N's rest frame and ends on frame N+1's;
- one-shot frames hold their last frame.

On top of that:
- **Easing**: `Easing.inOut(Easing.cubic)` for camera moves and cross-fades, `Easing.out(Easing.cubic)` for elements that enter.
- **Entrances**: fade in plus 30 px rise, staggered 10–12 frames per item, done within the first 2 s of a one-shot frame.
- **Counters**: numbers count up with `grow` (0 → 1) over about 2 s, then hold. Labels fade in with the number.
- **Never two headlines at once**: in a transition, the outgoing headline is gone by `t = 0.5` before the incoming one appears (see `Transitions.tsx`).
- **Background is still**: glows and grain don't move. Motion belongs to data, routes, ships and satellites.
- **Lime moves**: moving or pulsing things (route dashes, ship, ping, progress) may be lime. Static decoration may not.
- **Static decoration is a bitmap**: grain, blurred layers, large patterns and logos are painted once to a canvas with `cachedBitmap()` (`src/lib/bitmap.ts`), shown as `<Img>`, and pre-decoded in `warmImages` (`src/deck/main.tsx`). Don't use SVG filters (`feTurbulence`, `feGaussianBlur`) or big SVG patterns in the live deck: Chrome re-rasterizes them every time a slide mounts, which makes the deck stall for 0.3–2 s. Animate those layers with opacity or transform only.

## 8. AI clips (optional, brief §4)

Use this block in place of the brief's §3 colours:

```
Flat vector illustration in the style of a modern animated educational explainer video.
Bold simple geometric shapes, clean silhouettes, no outlines or very thin outlines,
limited palette: deep chalkboard green #173029, mid green #224A41, sea green #32645B,
near-white mint ice #EEFEF7, pale sage #B9CFC7, muted sage #7BA392,
one bright lime accent #BADE61 used sparingly (ship stripe, radar ping).
Subtle paper grain / risograph noise texture over everything, soft flat shading with
one level of shadow, soft mint glow in the upper-right corner. Calm, clear, precise.
No text, no letters, no numbers, no logos, no watermarks, no UI.
16:9 widescreen composition, generous negative space for overlay text.
```

Add "blue ocean, navy, orange, red hull" to the negative prompt.

## 9. Checklist for a new or changed frame

- [ ] Background is `backdrop` (or the map), and `<Grain />` and `<Wordmark />` are present.
- [ ] Colours come from `color.*` and `alpha()` only. Lime is dromos only, coral is danger only.
- [ ] Type uses `typeset.*` and `num`. There is no weight 600.
- [ ] Text meets §4: one headline of ≤ 8 words, short labels, ≤ 3 figures, and `*` with a one-line footnote for every assumed number.
- [ ] The required credit line is present on data frames.
- [ ] Loops are seamless and transitions match their rest frames. No two headlines overlap.
- [ ] `npm run typecheck` passes. Stills of the frame and its transitions were checked by eye.
