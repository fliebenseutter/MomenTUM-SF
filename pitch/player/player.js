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

// --- video pool: one preloaded <video> per clip
const pool = new Map();
const video = (p) => {
  let v = pool.get(p);
  if (!v) {
    v = document.createElement("video");
    v.src = base + p;
    v.muted = true; // sound bed and SFX play separately (brief §1); keeps autoplay allowed
    v.playsInline = true;
    v.preload = "auto";
    $("videos").appendChild(v);
    pool.set(p, v);
  }
  return v;
};
const preload = (p) => has(p) && video(p);
const showVideo = (v) => {
  for (const other of pool.values()) {
    if (other !== v) {
      other.classList.remove("on");
      other.pause();
      other.onended = null;
    }
  }
  v.classList.add("on");
  $("placeholder").hidden = true;
};
const showPlaceholder = (f, kind, file) => {
  for (const v of pool.values()) {
    v.classList.remove("on");
    v.pause();
  }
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
let idx = 0;
let phase = "loop";
let step = 0;
let pending = false;

const hud = () => {
  const f = frames[idx];
  $("hud-frame").textContent = `${idx + 1}/${frames.length} · ${f.id} ${f.title}`;
  const s = $("hud-state");
  s.textContent = phase === "trans" ? "transition" : pending ? "finishing loop…" : f.steps?.length ? `loop · step ${step}/${f.steps.length}` : "loop";
  s.className = pending ? "pending" : "";
};

const enterLoop = (i) => {
  idx = i;
  phase = "loop";
  step = 0;
  pending = false;
  const f = frames[i];
  renderOverlay(f, step);
  if (has(f.loop)) {
    const v = video(f.loop);
    v.loop = true;
    v.currentTime = 0;
    showVideo(v);
    v.play().catch(() => {});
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
    const v = video(f.trans);
    v.loop = false;
    v.currentTime = 0;
    showVideo(v);
    v.onended = () => enterLoop(next);
    v.play().catch(() => enterLoop(next));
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
  const v = has(f.loop) ? video(f.loop) : null;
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
  pending = true;
  hud();
  if (v) {
    v.loop = false; // let the current cycle finish, then hand off: seamless
    v.onended = startTrans;
    if (v.ended || v.paused) startTrans();
  } else {
    startTrans();
  }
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
