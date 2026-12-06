// Live pitch deck: plays the Remotion scenes in the browser instead of video files. Rules it follows:
// no video in the deck (decoding and seeking caused the loop flicker), all motion rendered live,
// smoothness measured with ?perf=1 rather than judged by eye.
//
// One <Player> runs a long, always-playing timeline. Which clip shows is decided per render from the current
// segment (`Seg`): clip id + the global frame it started at. Switching clips never seeks or remounts the
// player, so there is no blank frame at a loop wrap or a hand-off (the cause of the flicker with <video>).
//
// Keys: → / space / click = next (starts the transition at once, from wherever the loop is; → again during a
// transition jumps to its end) · ← back · number keys jump (two digits: 1 then 0 = slide 10) · Home / End · F fullscreen · H hide the help line.
// URL: ?frame=<1–12> starts there · ?perf=1 runs every transition and reports frame times · ?clip=<id> loops one clip.
import { Player, type PlayerRef } from "@remotion/player";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AbsoluteFill, Freeze, useCurrentFrame } from "remotion";
import manifest from "../../player/manifest.json";
import { clipById } from "../clips";
import { baseMap, riskHatch } from "../lib/mapImage";
import { scene } from "../lib/scene";
import { FPS, H, W } from "../lib/theme";

type DeckFrame = { id: string; title: string; loop: string; trans?: string; once: boolean };

// manifest paths "clips/loop_03b.mp4" → composition ids "loop-03b" (the same names, rendered as videos by render.mjs)
const idOf = (file: string) => file.replace(/^.*\//, "").replace(/\.mp4$/, "").replace(/_/g, "-");
const FRAMES: DeckFrame[] = manifest.frames.map((f: { id: string; title: string; loop: string; trans?: string; once?: boolean }) => ({
  id: f.id,
  title: f.title,
  loop: idOf(f.loop),
  trans: f.trans ? idOf(f.trans) : undefined,
  once: !!f.once,
}));

/** Transitions that take the outgoing loop's frame as `phase` and continue it exactly (no cross-fade needed). */
const PHASE_AWARE = new Set(["trans-01-02", "trans-02-03", "trans-03-03b"]);
/** Other transitions start from the loop's frame 0; if → came mid-loop, the frozen loop frame fades out over this. */
const FADE = 10;
/** Spacing (frames) of the hidden mounts at the start of a loop: transition, its middle frame, next loop. */
const PRELOAD_AFTER = 15;
/**
 * Hidden slots draw at opacity 0.002 for their first WARM frames (so their layers get rastered once), then
 * at 0. With will-change: opacity the layers and their tiles stay, but the GPU no longer composites a hidden
 * scene every frame. At 0.002 forever, every preloaded 3D stack (03b, 04) was drawn each frame, and the
 * GPU fell behind: 03→03b had 35–46 slow frames of 130 in the deck, loop 03b 16–19 (2026-12-06).
 */
const WARM = 8;
const HIDDEN = -1;
const firstSeen = new Map<string, number>();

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

const Stage: React.FC<{ seg: Seg }> = ({ seg }) => {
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
 * transition and the loop after it. Clips that are not showing sit frozen, drawn at opacity 0.002 for WARM
 * frames and then at 0, so their layers are already rastered when they appear: → only changes a slot's opacity and frame,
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
    if (f.trans && into >= PRELOAD_AFTER) slots.push({ key: `${f.trans}@${seg.idx}`, clip: f.trans, frame: 1, opacity: HIDDEN, z: 1 });
    if (f.trans && into >= PRELOAD_AFTER * 2 && into < PRELOAD_AFTER * 4) {
      const mid = Math.floor(clipById(f.trans)!.duration * 0.6);
      slots.push({ key: `${f.trans}@${seg.idx}#mid`, clip: f.trans, frame: mid, opacity: HIDDEN, z: 0 });
    }
    if (nxt && into >= PRELOAD_AFTER * 3) slots.push({ key: `${nxt.loop}@${seg.idx + 1}`, clip: nxt.loop, frame: 0, opacity: HIDDEN, z: 0 });
  } else {
    const t = clipById(f.trans!)!;
    const local = localFrame(g, seg.start, t.duration, false);
    const fading = seg.fade && local < FADE;
    slots.push({ key: `${f.loop}@${seg.idx}`, clip: f.loop, frame: seg.from, opacity: fading ? 1 - local / FADE : HIDDEN, z: 2 });
    slots.push({ key: `${f.trans}@${seg.idx}`, clip: f.trans!, frame: local, opacity: 1, z: 1, props: PHASE_AWARE.has(t.id) ? { phase: seg.from } : undefined });
    if (nxt) slots.push({ key: `${nxt.loop}@${seg.idx + 1}`, clip: nxt.loop, frame: 0, opacity: HIDDEN, z: 0 });
  }
  for (const k of [...firstSeen.keys()]) if (!slots.some((sl) => sl.key === k)) firstSeen.delete(k);
  const opacityOf = (sl: Slot) => {
    if (!firstSeen.has(sl.key)) firstSeen.set(sl.key, g);
    if (sl.opacity !== HIDDEN) return sl.opacity;
    return g - firstSeen.get(sl.key)! < WARM ? 0.002 : 0;
  };
  return (
    <AbsoluteFill>
      {slots.map((sl) => (
        <AbsoluteFill key={sl.key} style={{ opacity: opacityOf(sl), zIndex: sl.z, pointerEvents: "none", willChange: "opacity" }}>
          <SlotView clip={sl.clip} frame={sl.frame} phase={sl.props?.phase as number | undefined} />
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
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
      else if (k === "Home") cutTo(0);
      else if (k === "End") cutTo(FRAMES.length - 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [next, cutTo]);

  useEffect(() => {
    history.replaceState(null, "", `?frame=${seg.idx + 1}${q.get("perf") ? "&perf=1" : ""}`);
  }, [seg.idx]);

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
          inputProps={{ seg }}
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
      </main>
      {hud && (
        <footer id="hud">
          <span>
            {seg.idx + 1}/{FRAMES.length} · {f.id} {f.title}
          </span>
          <span id="hud-state">{state}</span>
          <span className="keys">→ / space next · ← back · 1–{FRAMES.length} jump (type 1 0 for 10) · F fullscreen · H hide this</span>
        </footer>
      )}
    </>
  );
};

// The map layers are PNG data URLs built on first use (≈0.3 s each at 3840×2160): build and decode them
// before the deck starts, so no frame waits for them.
const warmImages = async () => {
  const urls = [baseMap(), ...(["PC7", "none"] as const).flatMap((c) => [riskHatch(c, 1), riskHatch(c, 2)])];
  // Hero scenes: the conventional ship's week-old chart (frame 05b) has its own base map and hatch.
  if (scene.stale) {
    const c = scene.hero?.ship_class ?? "PC7";
    urls.push(baseMap("stale"), riskHatch(c, 1, "stale"), riskHatch(c, 2, "stale"));
  }
  await Promise.all(
    urls.map((u) => {
      const img = new Image();
      img.src = u;
      return img.decode().catch(() => undefined);
    }),
  );
};

warmImages().then(() => createRoot(document.getElementById("root")!).render(<Deck />));
