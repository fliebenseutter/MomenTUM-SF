// Live pitch deck: plays the Remotion scenes in the browser instead of video files. Rules it follows:
// no video in the deck (decoding and seeking caused the loop flicker), all motion rendered live,
// smoothness measured with ?perf=1 rather than judged by eye.
//
// One <Player> runs a long, always-playing timeline. Which clip shows is decided per render from the current
// segment (`Seg`): clip id + the global frame it started at. Switching clips never seeks or remounts the
// player, so there is no blank frame at a loop wrap or a hand-off (the cause of the flicker with <video>).
//
// Keys: → / space / click = next (starts the transition at once, from wherever the loop is; → again during a
// transition jumps to its end), ← back, 1–14 jump (two digits: 1 then 2 = slide 12), Home / End, F fullscreen, H hide the help line.
// URL: ?frame=<1–14> starts there, ?perf=1 runs every transition and reports frame times, ?clip=<id> loops one clip.
import { Player, type PlayerRef } from "@remotion/player";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AbsoluteFill, Freeze, useCurrentFrame } from "remotion";
import manifest from "../../player/manifest.json";
import { clipById, PAPERS_DEFAULT } from "../clips";
import { PAPER_VARIANTS } from "../frames/intro/Frame03Papers";
import { DEMO_TIMERS } from "../lib/story";
import { CHALK_ARRIVE } from "../frames/Frame04bChalk";
import { polarisBitmap, radarBitmaps, seaBitmap, seaFadeBitmap } from "../frames/intro/Frame03bLayers";
import { logoUrl } from "../lib/ChalkLogo";
import { baseMap, modelOutline, riskHatch } from "../lib/mapImage";
import { hasModel, scene } from "../lib/scene";
import { alpha, color, font, FPS, H, W } from "../lib/theme";
import { grainBitmap } from "../lib/ui";

type DeckFrame = { id: string; title: string; loop: string; trans?: string; once: boolean; demo?: string };

// manifest paths "clips/loop_03b.mp4" → composition ids "loop-03b" (the same names, rendered as videos by render.mjs)
const idOf = (file: string) => file.replace(/^.*\//, "").replace(/\.mp4$/, "").replace(/_/g, "-");
const FRAMES_BASE: DeckFrame[] = manifest.frames.map((f: { id: string; title: string; loop: string; trans?: string; once?: boolean; demo?: string }) => ({
  id: f.id,
  title: f.title,
  loop: idOf(f.loop),
  trans: f.trans ? idOf(f.trans) : undefined,
  once: !!f.once,
  demo: f.demo,
}));

// Frame 03 (papers) comes in layouts a–d (feedback: choose one). ?papers=<v> picks one at load, V cycles live.
const PAPERS = PAPER_VARIANTS as readonly string[];
const PAPER_IDS = new Set(["loop-03p", "trans-02-03p", "trans-03p-03c"]);
let papers = PAPERS.includes(new URLSearchParams(location.search).get("papers") ?? "") ? new URLSearchParams(location.search).get("papers")! : PAPERS_DEFAULT;
const withPapers = (id: string | undefined) => (id && PAPER_IDS.has(id) ? `${id}-${papers}` : id);
let FRAMES: DeckFrame[] = [];
const applyPapers = () => {
  FRAMES = FRAMES_BASE.map((f) => ({ ...f, loop: withPapers(f.loop)!, trans: withPapers(f.trans) }));
};
applyPapers();
const DEMO_START = FRAMES.findIndex((f) => f.demo === "start");
const DEMO_STOP = FRAMES.findIndex((f) => f.demo === "chalk-stop");
const DEMO_DONE = FRAMES.findIndex((f) => f.demo === "chalk-done");
const DEMO_END = FRAMES.findIndex((f) => f.demo === "end");
const DEMO_HIDE_CHALK = FRAMES.findIndex((f) => f.demo === "chalk-hide");

/** Transitions that take the outgoing loop's frame as `phase` and continue it exactly (no cross-fade needed). */
const PHASE_AWARE = new Set(["trans-01-02", "trans-02-03", "trans-03-03b"]);
/** Other transitions start from the loop's frame 0; if → came mid-loop, the frozen loop frame fades out over this. */
const FADE = 10;
/** Spacing (frames) of the hidden mounts at the start of a loop: transition, its middle frame, next loop. */
const PRELOAD_AFTER = 15;

type Seg =
  | { kind: "loop"; idx: number; start: number }
  | { kind: "trans"; idx: number; start: number; from: number; fade: boolean };

const TIMELINE = FPS * 60 * 60 * 6; // six hours of always-playing timeline

const localFrame = (g: number, start: number, duration: number, wrap: boolean) => {
  const l = g - start;
  return wrap ? ((l % duration) + duration) % duration : Math.max(0, Math.min(duration - 1, l));
};

/** ?clip=<id>: loop one clip on its own (for checking frame times of a single transition). */
const SOLO = new URLSearchParams(location.search).get("clip");

// `papers` is passed only so the player re-renders when the layout changes (Scene reads FRAMES).
const Stage: React.FC<{ seg: Seg; papers: string }> = ({ seg }) => {
  const g = useCurrentFrame();
  const solo = SOLO ? clipById(SOLO) : undefined;
  if (solo) {
    const S = solo.component;
    return (
      <Freeze frame={g % solo.duration}>
        <S {...solo.props} />
      </Freeze>
    );
  }
  return (
    <AbsoluteFill>
      <Scene seg={seg} g={g} />
    </AbsoluteFill>
  );
};

/** One clip at one frame. Memoized: a frozen (preloaded) slot does no React work on later player frames. */
const SlotView = React.memo(
  ({ clip, frame, phase }: { clip: string; frame: number; phase?: number }) => {
    const c = clipById(clip)!;
    return (
      <Freeze frame={frame}>
        <c.component {...c.props} {...(phase !== undefined ? { phase } : {})} />
      </Freeze>
    );
  },
  (a, b) => a.clip === b.clip && a.frame === b.frame && a.phase === b.phase,
);

type Slot = { key: string; clip: string; frame: number; opacity: number; z: number; props?: Record<string, unknown> };

/**
 * Every clip near the current position stays mounted in a fixed slot (keyed by clip): the current loop, its
 * transition and the loop after it. Clips that are not showing sit frozen at opacity 0.002 (preload
 * rule), so their layers are already rastered when they appear: → only changes a slot's opacity and frame,
 * never mounts new DOM. Stacking is by z-index, not DOM order, so slots never move.
 */
const Scene: React.FC<{ seg: Seg; g: number }> = ({ seg, g }) => {
  const f = FRAMES[seg.idx]!;
  const nxt = FRAMES[seg.idx + 1];
  const loop = clipById(f.loop)!;
  const slots: Slot[] = [];
  if (seg.kind === "loop") {
    slots.push({ key: `${f.loop}@${seg.idx}`, clip: f.loop, frame: localFrame(g, seg.start, loop.duration, !f.once), opacity: 1, z: 2 });
    // mount what comes next a moment after the hand-off (not on it), so the mount cost never lands in a transition
    // (staggered, one mount at a time). The transition's middle frame is drawn once too, in its own slot, so
    // first-time costs (shader compiles, path caches) for scenes that only appear mid-transition are paid here.
    const into = g - seg.start;
    if (f.trans && into >= PRELOAD_AFTER) slots.push({ key: `${f.trans}@${seg.idx}`, clip: f.trans, frame: 1, opacity: 0.002, z: 1 });
    if (f.trans && into >= PRELOAD_AFTER * 2 && into < PRELOAD_AFTER * 4) {
      const mid = Math.floor(clipById(f.trans)!.duration * 0.6);
      slots.push({ key: `${f.trans}@${seg.idx}#mid`, clip: f.trans, frame: mid, opacity: 0.002, z: 0 });
    }
    if (nxt && into >= PRELOAD_AFTER * 3) slots.push({ key: `${nxt.loop}@${seg.idx + 1}`, clip: nxt.loop, frame: 0, opacity: 0.002, z: 0 });
  } else {
    const t = clipById(f.trans!)!;
    const local = localFrame(g, seg.start, t.duration, false);
    const fading = seg.fade && local < FADE;
    slots.push({ key: `${f.loop}@${seg.idx}`, clip: f.loop, frame: seg.from, opacity: fading ? 1 - local / FADE : 0.002, z: 2 });
    slots.push({ key: `${f.trans}@${seg.idx}`, clip: f.trans!, frame: local, opacity: 1, z: 1, props: PHASE_AWARE.has(t.id) ? { phase: seg.from } : undefined });
    if (nxt) slots.push({ key: `${nxt.loop}@${seg.idx + 1}`, clip: nxt.loop, frame: 0, opacity: 0.002, z: 0 });
  }
  return (
    <AbsoluteFill>
      {slots.map((sl) => (
        <AbsoluteFill key={sl.key} style={{ opacity: sl.opacity, zIndex: sl.z, pointerEvents: "none" }}>
          <SlotView clip={sl.clip} frame={sl.frame} phase={sl.props?.phase as number | undefined} />
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

const clock = (ms: number) => {
  const s = Math.max(0, ms) / 1000;
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(1).padStart(4, "0")}`;
};

type Demo = { start: number | null; chalkEnd: number | null; doneAt: number | null };
const NO_DEMO: Demo = { start: null, chalkEnd: null, doneAt: null };
const DONE_MS = 1800; // length of the "Chalk done" animation on entering frame 05

/**
 * Live-demo overlay, top right under the lockup (HTML over the player, sized in container units of #stage so it
 * scales with the slide). Frame 04 shows the start button; once started, two clocks side by side, large enough for
 * the back row (feedback round 2): Chalk (stops on 04b when the routes reach the ship) and the laptop (runs to the
 * last main frame). Frame 05 opens with a short "done" animation on the Chalk clock. Frames keep this corner free
 * (x ≥ 1300 px, y 100–215 px on the 1920 × 1080 slide). Re-renders with the deck on every player frame.
 */
const DemoOverlay: React.FC<{ demo: Demo; showButton: boolean; show: boolean; showChalk: boolean; onStart: () => void }> = ({ demo, showButton, show, showChalk, onStart }) => {
  const box: React.CSSProperties = { position: "absolute", right: "3.65cqw", top: "5.6cqw", display: "flex", gap: "0.8cqw", fontFamily: font.mono, zIndex: 10 };
  const now = performance.now();
  if (showButton) {
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    const sweep = ((now / 1600) % 1) * 160 - 30; // shine sweeping across the button, in %
    return (
      <div style={box}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onStart();
          }}
          style={{
            position: "relative",
            overflow: "hidden",
            fontFamily: font.sans,
            fontWeight: 800,
            fontSize: "1.3cqw",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: color.badge,
            background: `linear-gradient(100deg, ${color.accent} ${sweep - 12}%, ${color.ice100} ${sweep}%, ${color.accent} ${sweep + 12}%)`,
            border: "none",
            borderRadius: "2cqw",
            padding: "0.95cqw 2cqw",
            cursor: "pointer",
            transform: `scale(${(1 + 0.045 * pulse).toFixed(4)})`,
            boxShadow: `0 0 ${(0.6 + 1.6 * pulse).toFixed(2)}cqw ${alpha(color.accent, 0.35 + 0.4 * pulse)}, 0 0 0 ${(0.2 + 0.5 * pulse).toFixed(2)}cqw ${alpha(color.accent, 0.25 * (1 - pulse))}`,
          }}
        >
          ▶ Start live demo
        </button>
      </div>
    );
  }
  if (!demo.start || !show) return null;
  // done animation: 0 → 1 over DONE_MS after entering frame 05
  const d = demo.doneAt === null ? null : Math.min(1, (now - demo.doneAt) / DONE_MS);
  const card = (label: string, ms: number, done: boolean, celebrate: number | null) => {
    const pop = celebrate === null ? 0 : Math.sin(Math.PI * Math.min(1, celebrate * 1.6)); // 0 → 1 → 0
    const ring = celebrate === null ? 1 : celebrate;
    return (
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          gap: "0.25cqw",
          minWidth: "13.6cqw",
          background: alpha(color.ocean900, 0.92),
          border: `${done ? 2 : 1}px solid ${done ? color.text : color.line}`,
          borderRadius: "0.45cqw",
          padding: "0.55cqw 0.9cqw 0.6cqw",
          transform: `scale(${(1 + 0.04 * pop).toFixed(4)})`,
          transformOrigin: "100% 0",
          boxShadow: pop > 0 ? `0 0 ${(2.4 * pop).toFixed(2)}cqw ${alpha(color.ice100, 0.55 * pop)}` : undefined,
        }}
      >
        {ring < 1 && (
          <span style={{ position: "absolute", inset: 0, borderRadius: "0.45cqw", border: `2px solid ${color.ice100}`, transform: `scale(${(1 + 0.18 * ring).toFixed(3)})`, opacity: 1 - ring }} />
        )}
        <span style={{ display: "flex", alignItems: "center", gap: "0.45cqw", fontSize: "0.95cqw", letterSpacing: "0.08em", textTransform: "uppercase", color: color.ice300, whiteSpace: "nowrap" }}>
          <span style={{ width: "0.6cqw", height: "0.6cqw", borderRadius: "50%", background: done ? color.text : color.ice500, opacity: done ? 1 : 0.4 + 0.6 * Math.abs(Math.sin(now / 400)) }} />
          {label}
        </span>
        <span style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "0.8cqw" }}>
          <span style={{ fontSize: "2.5cqw", fontWeight: 500, lineHeight: 1, fontVariantNumeric: "tabular-nums", color: done ? color.text : color.ice300 }}>{clock(ms)}</span>
          <span
            style={{
              fontFamily: font.sans,
              fontWeight: 800,
              fontSize: "1cqw",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: done ? color.badge : color.ice500,
              background: done ? color.text : "transparent",
              borderRadius: "0.3cqw",
              padding: done ? "0.15cqw 0.45cqw" : 0,
              transform: celebrate !== null ? `scale(${(1 + 0.12 * pop).toFixed(3)})` : undefined,
              transformOrigin: "100% 50%",
              whiteSpace: "nowrap",
            }}
          >
            {done ? "✓ done" : "running"}
          </span>
        </span>
      </div>
    );
  };
  return (
    <div style={box}>
      {(showChalk || demo.chalkEnd === null) && card(DEMO_TIMERS.chalk, (demo.chalkEnd ?? now) - demo.start, demo.chalkEnd !== null, d !== null && d < 1 ? d : null)}
      {card(DEMO_TIMERS.local, now - demo.start, false, null)}
    </div>
  );
};
const q = new URLSearchParams(location.search);
const startIdx = Math.max(0, Math.min(FRAMES.length - 1, (Number(q.get("frame")) || 1) - 1));

const Deck: React.FC = () => {
  const player = useRef<PlayerRef>(null);
  const [seg, setSeg] = useState<Seg>({ kind: "loop", idx: startIdx, start: 0 });
  const segRef = useRef(seg);
  segRef.current = seg;
  const [g, setG] = useState(0);
  const [hud, setHud] = useState(true);
  const [papersV, setPapersV] = useState(papers);
  // Live-demo timers (lib/story.ts DEMO_TIMERS): started on frame 04; the Chalk clock stops on 04b when the route
  // lines reach the ship (loop frame CHALK_ARRIVE), or when the presenter leaves 04b before that; 05 plays "done".
  const [demo, setDemo] = useState<Demo>(NO_DEMO);
  const startDemo = useCallback(() => setDemo((d) => (d.start ? d : { ...NO_DEMO, start: performance.now() })), []);
  useEffect(() => {
    if (!demo.start || demo.chalkEnd || DEMO_STOP < 0) return;
    const arrived = seg.idx === DEMO_STOP && seg.kind === "loop" && g - seg.start >= CHALK_ARRIVE;
    const left = seg.idx > DEMO_STOP || (seg.idx === DEMO_STOP && seg.kind === "trans");
    if (arrived || left) setDemo((d) => ({ ...d, chalkEnd: performance.now() }));
  }, [g, seg, demo.start, demo.chalkEnd]);
  useEffect(() => {
    if (demo.chalkEnd && demo.doneAt === null && seg.idx === DEMO_DONE && seg.kind === "loop") setDemo((d) => ({ ...d, doneAt: performance.now() }));
  }, [seg, demo.chalkEnd, demo.doneAt]);

  const now = () => player.current?.getCurrentFrame() ?? 0;
  const cutTo = useCallback((idx: number) => setSeg({ kind: "loop", idx, start: now() }), []);

  const next = useCallback(() => {
    const s = segRef.current;
    const f = FRAMES[s.idx]!;
    if (s.kind === "trans") {
      // → during a transition: jump to its end (the next loop's frame 0)
      setSeg({ kind: "loop", idx: s.idx + 1, start: now() });
      return;
    }
    if (!f.trans) return;
    const loop = clipById(f.loop)!;
    const at = localFrame(now(), s.start, loop.duration, !f.once);
    const rest = f.once ? at === loop.duration - 1 : at === 0;
    setSeg({ kind: "trans", idx: s.idx, start: now() + 1, from: at, fade: !rest && !PHASE_AWARE.has(f.trans) });
  }, []);

  // transition finished → next loop, starting on the transition's last frame (= that loop's frame 0)
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      setG(e.detail.frame);
      const s = segRef.current;
      if (s.kind !== "trans") return;
      const d = clipById(FRAMES[s.idx]!.trans!)!.duration;
      if (e.detail.frame >= s.start + d - 1) setSeg({ kind: "loop", idx: s.idx + 1, start: s.start + d - 1 });
    };
    p.addEventListener("frameupdate", onFrame);
    return () => p.removeEventListener("frameupdate", onFrame);
  }, []);

  useEffect(() => {
    // number keys: "4" jumps to slide 4 at once; a second digit within 0.8 s makes it two-digit ("1", "2" → 12)
    let digits = "";
    let digitAt = 0;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (["ArrowRight", " ", "PageDown", "Enter"].includes(k)) {
        e.preventDefault();
        next();
      } else if (["ArrowLeft", "PageUp"].includes(k)) {
        e.preventDefault();
        cutTo(Math.max(0, segRef.current.idx - (segRef.current.kind === "trans" ? 0 : 1)));
      } else if (/^[0-9]$/.test(k)) {
        const two = digits.length === 1 && performance.now() - digitAt < 800 ? digits + k : "";
        if (two && Number(two) <= FRAMES.length) {
          cutTo(Number(two) - 1);
          digits = "";
        } else if (k !== "0" && Number(k) <= FRAMES.length) {
          cutTo(Number(k) - 1);
          digits = k;
          digitAt = performance.now();
        } else digits = "";
      }
      else if (k.toLowerCase() === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      else if (k.toLowerCase() === "h") setHud((v) => !v);
      else if (k.toLowerCase() === "s") startDemo();
      else if (k.toLowerCase() === "r") setDemo(NO_DEMO);
      else if (k.toLowerCase() === "v") {
        papers = PAPERS[(PAPERS.indexOf(papers) + 1) % PAPERS.length]!;
        applyPapers();
        setPapersV(papers);
        cutTo(segRef.current.idx);
      }
      else if (k === "Home") cutTo(0);
      else if (k === "End") cutTo(FRAMES.length - 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [next, cutTo, startDemo]);

  useEffect(() => {
    history.replaceState(null, "", `?frame=${seg.idx + 1}&papers=${papersV}${q.get("perf") ? "&perf=1" : ""}`);
  }, [seg.idx, papersV]);

  // ?perf=1: run every transition from a mid-loop point and report rAF gaps (target: none over 25 ms)
  useEffect(() => {
    if (!q.get("perf")) return;
    (async () => {
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const res: string[] = [];
      const measure = async (label: string, ms: number) => {
        const d: number[] = [];
        let last = performance.now();
        let run = true;
        const tick = (t: number) => {
          d.push(t - last);
          last = t;
          if (run) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        await sleep(ms);
        run = false;
        res.push(`${label}: max ${Math.max(...d).toFixed(1)} ms, >25 ms: ${d.filter((x) => x > 25).length}/${d.length}`);
      };
      setSeg({ kind: "loop", idx: 0, start: now() });
      await sleep(2500);
      for (let i = 0; i < FRAMES.length; i++) {
        const f = FRAMES[i]!;
        const loop = clipById(f.loop)!;
        await measure(`${f.id} loop`, Math.min(4000, (loop.duration / FPS) * 1000));
        if (!f.trans) break;
        const tr = clipById(f.trans)!;
        next();
        await measure(`  ${f.trans}`, (tr.duration / FPS) * 1000 + 300);
      }
      console.log("PERF\n" + res.join("\n"));
      document.title = "PERF " + res.join(" | ");
      (window as unknown as { __perf: string[] }).__perf = res;
    })();
  }, [next]);

  const f = FRAMES[seg.idx]!;
  let state: string = seg.kind === "trans" ? "transition" : "loop";
  if (seg.kind === "loop" && f.once) state = g - seg.start >= clipById(f.loop)!.duration - 1 ? "held" : "playing once";

  return (
    <>
      <main id="stage" onClick={next}>
        <Player
          ref={player}
          component={Stage}
          inputProps={{ seg, papers: papersV }}
          durationInFrames={TIMELINE}
          compositionWidth={W}
          compositionHeight={H}
          fps={FPS}
          autoPlay
          loop={false}
          controls={false}
          clickToPlay={false}
          doubleClickToFullscreen={false}
          spaceKeyToPlayOrPause={false}
          moveToBeginningWhenEnded={false}
          style={{ width: "100%", height: "100%" }}
        />
        <DemoOverlay demo={demo} showButton={seg.idx === DEMO_START && !demo.start} show={DEMO_END < 0 || seg.idx <= DEMO_END} showChalk={DEMO_HIDE_CHALK < 0 || seg.idx < DEMO_HIDE_CHALK} onStart={startDemo} />
      </main>
      {hud && (
        <footer id="hud">
          <span>
            {seg.idx + 1}/{FRAMES.length} | {f.id} {f.title}
            {f.loop.startsWith("loop-03p") ? ` | layout ${papersV}` : ""}
          </span>
          <span id="hud-state">{state}</span>
          <span className="keys">→ / space next | ← back | 1–{FRAMES.length} jump | S start demo | R reset demo | V papers layout | F fullscreen | H hide</span>
        </footer>
      )}
    </>
  );
};

// Static artwork is cached bitmaps built on first use (≈0.3 s each at 3840×2160; lib/bitmap.ts): build and
// decode all of it before the deck starts, so no frame waits for a bitmap.
const warmImages = async () => {
  const urls = [baseMap(), ...(["PC7", "none"] as const).flatMap((c) => [riskHatch(c, 1), riskHatch(c, 2)])];
  // Hero scenes: the conventional ship's week-old chart (frame 05b) has its own base map and hatch.
  if (scene.stale) {
    const c = scene.hero?.ship_class ?? "PC7";
    urls.push(baseMap("stale"), riskHatch(c, 1, "stale"), riskHatch(c, 2, "stale"));
  }
  if (hasModel()) urls.push(modelOutline());
  urls.push(grainBitmap(), ...radarBitmaps(), polarisBitmap(), seaBitmap(), seaFadeBitmap(), logoUrl(color.text));
  await Promise.all(
    urls.map((u) => {
      const img = new Image();
      img.src = u;
      return img.decode().catch(() => undefined);
    }),
  );
};

warmImages().then(() => createRoot(document.getElementById("root")!).render(<Deck />));
