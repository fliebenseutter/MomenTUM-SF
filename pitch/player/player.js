// dromos pitch player: each frame loops seamlessly until → is pressed; the current loop
// then plays to its end, the transition clip plays once, and the next frame's loop starts.
// Clips are listed in manifest.json. A missing clip shows a placeholder card (with the rest
// keyframe behind it if one exists), so the deck can be rehearsed before every clip exists.

const $ = (id) => document.getElementById(id);
const manifest = await fetch("manifest.json", { cache: "no-store" }).then((r) => r.json());
const frames = manifest.frames;
const base = "../"; // manifest paths are relative to pitch/

// --- which files exist
const exists = new Map();
const check = async (p) => {
  if (!p || exists.has(p)) return;
  try {
    exists.set(p, (await fetch(base + p, { method: "HEAD", cache: "no-store" })).ok);
  } catch {
    exists.set(p, false);
  }
};
const restOf = (f) => `keyframes/rest_${f.id}.png`;
await Promise.all(frames.flatMap((f) => [check(f.loop), check(f.trans), check(restOf(f))]));
const has = (p) => Boolean(p && exists.get(p));

// --- video pool: two preloaded <video> elements per clip (slot 0 and 1). Loops alternate between the two
// instead of using the native `loop` attribute: a native loop seeks back to 0, stalls with no decoded frame
// and drops frame 0, which shows as a blink at every wrap.
const pool = new Map();
const video = (p, slot = 0) => {
  const key = `${p}#${slot}`;
  let v = pool.get(key);
  if (!v) {
    v = document.createElement("video");
    v.src = base + p;
    v.muted = true; // sound bed and SFX play separately (brief §1); keeps autoplay allowed
    v.playsInline = true;
    v.preload = "auto";
    $("videos").appendChild(v);
    pool.set(key, v);
  }
  return v;
};
const preload = (p) => has(p) && (video(p, 0), video(p, 1));
let shown = null;
let tokens = 0;
/**
 * Play `v` from the start and reveal it only once it holds a decoded frame; until then the previous clip
 * stays visible on its last frame. No blank frame between clips.
 */
const playFrom0 = (v, onEnded) => {
  v.onended = onEnded ?? null;
  if (v.currentTime !== 0) v.currentTime = 0;
  const reveal = () => {
    for (const other of pool.values()) {
      if (other !== v) {
        other.classList.remove("on");
        if (!other.paused) other.pause();
        other.onended = null;
      }
    }
    v.classList.add("on");
    shown = v;
    $("placeholder").hidden = true;
  };
  // A rewound, preloaded clip already holds frame 0: show it right away. Otherwise wait until it does.
  // The token drops stale waits (the clip may be rewound again as a spare before its wait fires).
  const token = (v.dataset.token = String(++tokens));
  const ready = () => v.readyState >= 2 && !v.seeking;
  const check = () => {
    if (v.dataset.token !== token) return;
    if (ready()) reveal();
    else requestAnimationFrame(check);
  };
  check();
  v.play().catch(() => onEnded?.());
};
const showPlaceholder = (f, kind, file) => {
  for (const v of pool.values()) {
    v.classList.remove("on");
    v.pause();
    v.onended = null;
  }
  shown = null;
  const ph = $("placeholder");
  ph.hidden = false;
  ph.className = kind;
  ph.style.background = has(restOf(f)) ? `center / cover no-repeat url(${base + restOf(f)})` : "";
  ph.querySelector(".ph-id").textContent = kind === "trans" ? `${f.id} → next` : `frame ${f.id}`;
  ph.querySelector(".ph-title").textContent = f.title;
  ph.querySelector(".ph-file").textContent = `${file ?? "—"} not found`;
};

// --- overlay text for frames whose text is not baked into the clip
const renderOverlay = (f, step) => {
  const ov = $("overlay");
  ov.classList.remove("fade");
  $("caption").textContent = f.baked ? "" : f.caption ?? "";
  const label = $("label");
  label.hidden = f.baked || !f.label;
  if (f.label) {
    label.textContent = f.label.text;
    label.style.left = `${f.label.x * 100}%`;
    label.style.top = `${f.label.y * 100}%`;
  }
  const ul = $("steps");
  ul.replaceChildren(
    ...(f.baked ? [] : f.steps ?? []).map((s, k) => {
      const li = document.createElement("li");
      li.textContent = s;
      if (k < step) li.classList.add("on");
      return li;
    }),
  );
};

// --- state machine: loop -> (→) finish loop -> trans -> next loop
// A frame with `once: true` plays its clip a single time and holds the last frame (no loop); → then goes
// straight to the transition. `holdAt` (last frame only) freezes the clip at that second on →.
let idx = 0;
let phase = "loop";
let step = 0;
let pending = false;
let slot = 0;
let held = false;

const hud = () => {
  const f = frames[idx];
  $("hud-frame").textContent = `${idx + 1}/${frames.length} · ${f.id} ${f.title}`;
  const s = $("hud-state");
  s.textContent =
    phase === "trans" ? "transition" : pending ? "finishing loop…" : f.once ? (held ? "held" : "playing once") : f.steps?.length ? `loop · step ${step}/${f.steps.length}` : "loop";
  s.className = pending ? "pending" : "";
};

/** One pass of the current loop clip; at its end either hand off (→ was pressed), hold, or play the other slot. */
const loopPass = () => {
  const f = frames[idx];
  const v = video(f.loop, slot);
  const spare = video(f.loop, 1 - slot);
  playFrom0(v, () => {
    if (phase !== "loop" || frames[idx] !== f) return;
    if (pending) return startTrans();
    if (f.once) {
      held = true; // an ended <video> keeps showing its last frame
      return hud();
    }
    slot = 1 - slot;
    loopPass();
  });
  // rewind the spare copy now, while it is hidden, so the next pass starts without a seek
  if (spare !== v) {
    spare.dataset.token = "";
    spare.pause();
    if (spare.currentTime !== 0) spare.currentTime = 0;
  }
};

const enterLoop = (i) => {
  idx = i;
  phase = "loop";
  step = 0;
  pending = false;
  held = false;
  slot = 0;
  const f = frames[i];
  renderOverlay(f, step);
  if (has(f.loop)) {
    preload(f.loop);
    loopPass();
  } else {
    showPlaceholder(f, "loop", f.loop);
  }
  preload(f.trans);
  if (frames[i + 1]) preload(frames[i + 1].loop);
  hud();
};

const startTrans = () => {
  const f = frames[idx];
  const next = idx + 1;
  phase = "trans";
  pending = false;
  $("overlay").classList.add("fade");
  hud();
  if (has(f.trans)) {
    playFrom0(video(f.trans), () => enterLoop(next));
  } else {
    showPlaceholder(f, "trans", f.trans);
    setTimeout(() => enterLoop(next), 700);
  }
};

const advance = () => {
  if (phase !== "loop" || pending) return;
  const f = frames[idx];
  if (f.steps && step < f.steps.length) {
    step += 1;
    renderOverlay(f, step);
    hud();
    return;
  }
  const v = shown;
  if (idx === frames.length - 1) {
    // Last frame: freeze on the held value (e.g. the savings number) instead of looping.
    if (v && f.holdAt !== undefined) {
      pending = true;
      hud();
      const freeze = () => {
        if (v.currentTime >= f.holdAt) {
          v.pause();
          v.currentTime = f.holdAt;
          pending = false;
          $("hud-state").textContent = "held";
        } else requestAnimationFrame(freeze);
      };
      freeze();
    }
    return;
  }
  if (!v || held || v.ended) return startTrans(); // held once-frames hand off at once
  pending = true; // let the current pass finish, then hand off: seamless
  hud();
};

addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
    e.preventDefault();
    advance();
  } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
    e.preventDefault();
    enterLoop(Math.max(0, idx - 1)); // back = hard cut, no transition
  } else if (/^[1-9]$/.test(e.key) && Number(e.key) <= frames.length) {
    enterLoop(Number(e.key) - 1);
  } else if (e.key === "f" || e.key === "F") {
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  } else if (e.key === "h" || e.key === "H") {
    $("hud").classList.toggle("hidden");
  }
});
// Clickers that send mouse clicks advance too.
$("stage").addEventListener("click", advance);

const start = Number(new URLSearchParams(location.search).get("frame") ?? 1) - 1;
enterLoop(Math.min(Math.max(start, 0), frames.length - 1));
