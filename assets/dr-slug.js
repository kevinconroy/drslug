/**
 * dr-slug.js — Dr. Slug animation library
 *
 * Renders the traced Dr. Slug artwork (dr-slug.svg and friends, vector
 * traces of the PNG reference) so the static pose matches the PNG exactly,
 * then animates the whole character the way a slug moves: pedal-wave
 * surges — stretch forward, surge, contract, rest — with lean, bob, a
 * soft shadow, and a fading slime trail. Props swap between the traced
 * poses: flask, test tube, molecule, textbook.
 *
 * Usage (ES module, served over http so the SVG poses can be fetched):
 *   import { createDrSlug } from "./assets/dr-slug.js";
 *   const slug = createDrSlug(document.querySelector("#stage"), {
 *     size: 260,          // px wide in the flask pose; height follows
 *     prop: "flask",      // flask | test-tube | molecule | textbook
 *     patrol: true,       // glide back and forth across the stage
 *     speed: 46,          // average px per second (he surges and rests)
 *     // assetBase: "./assets/",  // where the dr-slug*.svg poses live;
 *     // defaults to the folder this module was loaded from
 *   });
 *   await slug.ready;     // initial pose loaded and rendered
 *   slug.hold("molecule");
 *   slug.glideTo(0.8);    // fraction of stage width, or px if > 1
 *   slug.wave();          // happy bounce-tilt
 *
 * No dependencies. Honors prefers-reduced-motion (no auto movement).
 * At rest the rendering is the traced SVG untransformed: it matches the
 * PNG reference. Turning around mirrors the artwork (name tag included).
 */

export const DR_SLUG_PROPS = {
  flask: "dr-slug.svg",
  "test-tube": "dr-slug-test-tube.svg",
  molecule: "dr-slug-molecule.svg",
  textbook: "dr-slug-textbook.svg",
};

/* Pose canvas sizes, for height-normalized swapping. */
const POSE_SIZE = {
  flask: [898, 1453],
  "test-tube": [896, 1453],
  molecule: [1148, 1499],
  textbook: [1125, 1459],
};

const svgCache = new Map();
function loadSvg(url) {
  if (!svgCache.has(url)) {
    svgCache.set(url, fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Dr. Slug pose failed to load: ${url} (${r.status})`);
      return r.text();
    }));
  }
  return svgCache.get(url);
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function createDrSlug(el, options = {}) {
  if (!el) throw new Error("createDrSlug: an element is required");
  const opts = Object.assign(
    { size: 260, prop: "flask", patrol: false, speed: 46, x: 0.08, assetBase: null },
    options
  );
  const assetBase = opts.assetBase ?? new URL("./", import.meta.url).href;
  const reduced = typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.classList.add("dr-slug-stage");

  const height = Math.round(opts.size * (1453 / 898));
  const wrap = document.createElement("div");
  wrap.className = "dr-slug";
  wrap.style.cssText =
    `position:absolute;bottom:0;left:0;height:${height}px;` +
    `pointer-events:none;will-change:transform;`;
  wrap.innerHTML =
    `<div class="dr-slug-trail" style="position:absolute;bottom:1.5%;left:-70%;width:85%;height:3.2%;` +
    `border-radius:50%;background:radial-gradient(ellipse at center,rgba(140,210,235,.55),rgba(140,210,235,0) 70%);opacity:0"></div>` +
    `<div class="dr-slug-shadow" style="position:absolute;bottom:0.5%;left:4%;width:92%;height:3.6%;` +
    `border-radius:50%;background:radial-gradient(ellipse at center,rgba(20,45,60,.28),rgba(20,45,60,0) 70%)"></div>` +
    `<div class="dr-slug-art" style="position:absolute;inset:0;transform-origin:50% 100%"></div>`;
  el.appendChild(wrap);
  const art = wrap.querySelector(".dr-slug-art");
  const shadow = wrap.querySelector(".dr-slug-shadow");
  const trail = wrap.querySelector(".dr-slug-trail");

  const state = {
    x: 0, dir: 1, speed: opts.speed, moving: false,
    patrol: opts.patrol && !reduced, target: null,
    phase: Math.random() * Math.PI * 2, t: 0, prop: null,
    propPop: 0, waveUntil: -1, trailFade: 0, destroyed: false,
  };
  const poseWidth = (prop) => height * (POSE_SIZE[prop][0] / POSE_SIZE[prop][1]);
  const stageW = () => el.clientWidth || opts.size;
  const maxX = () => Math.max(0, stageW() - poseWidth(state.prop || opts.prop));
  state.x = clamp(opts.x <= 1 ? opts.x * Math.max(0, stageW() - opts.size) : opts.x, 0, maxX());
  if (state.patrol) state.moving = true;

  async function hold(name) {
    if (!(name in DR_SLUG_PROPS)) {
      throw new Error(`Dr. Slug cannot hold "${name}". Props: ${Object.keys(DR_SLUG_PROPS).join(", ")}`);
    }
    const svgText = await loadSvg(new URL(DR_SLUG_PROPS[name], assetBase).href);
    if (state.destroyed) return api;
    art.innerHTML = svgText;
    const svg = art.querySelector("svg");
    if (svg) {
      svg.setAttribute("width", "100%");
      svg.setAttribute("height", "100%");
      svg.setAttribute("preserveAspectRatio", "xMidYMax meet");
      svg.style.display = "block";
    }
    state.propPop = state.prop ? 1 : 0; // pop on swap, not first render
    state.prop = name;
    wrap.style.width = `${Math.round(poseWidth(name))}px`;
    state.x = clamp(state.x, 0, maxX());
    return api;
  }

  function glideTo(x) {
    state.target = clamp(x <= 1 ? x * maxX() : x, 0, maxX());
    state.patrol = false;
    state.moving = true;
    return api;
  }
  function move(dir = 1, speed = opts.speed) {
    state.dir = dir < 0 ? -1 : 1;
    state.speed = speed;
    state.target = null;
    state.patrol = false;
    state.moving = true;
    return api;
  }
  function stop() { state.moving = false; state.target = null; state.patrol = false; return api; }
  function patrol(on = true) {
    state.patrol = on && !reduced;
    state.moving = state.patrol;
    state.target = null;
    return api;
  }
  function wave() { state.waveUntil = state.t + 1.1; return api; }
  function destroy() {
    state.destroyed = true;
    cancelAnimationFrame(raf);
    wrap.remove();
  }

  const api = {
    hold, glideTo, move, stop, patrol, wave, destroy,
    ready: null,
    get x() { return state.x; },
    get direction() { return state.dir; },
    get prop() { return state.prop; },
    element: wrap,
  };
  api.ready = hold(opts.prop);

  let last = performance.now();
  let raf = 0;

  function frame(now) {
    if (state.destroyed) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    state.t += dt;
    const t = state.t;

    /* Locomotion: pedal-wave surges, not a constant slide. */
    let vel = 0;
    if (state.moving && !reduced) {
      if (state.target !== null) {
        const dx = state.target - state.x;
        if (Math.abs(dx) < 3) { state.x = state.target; state.target = null; state.moving = false; }
        else state.dir = dx > 0 ? 1 : -1;
      }
      if (state.moving) {
        state.phase += dt * (state.speed / 26) * Math.PI;
        const surge = Math.pow(Math.max(0, Math.sin(state.phase)), 1.6);
        const approach = state.target !== null
          ? clamp(Math.abs(state.target - state.x) / 140, 0.35, 1) : 1;
        vel = state.dir * state.speed * (0.15 + 2.2 * surge) * approach;
        state.x += vel * dt;
        if (state.x <= 0 || state.x >= maxX()) {
          state.x = clamp(state.x, 0, maxX());
          if (state.patrol) state.dir *= -1;
          else if (state.target === null) state.moving = false;
        }
      }
    } else {
      state.phase = lerp(state.phase, Math.round(state.phase / Math.PI) * Math.PI, dt * 2);
    }
    const stride = Math.sin(state.phase);
    const movingAmt = clamp(Math.abs(vel) / Math.max(1, state.speed), 0, 1.4);
    const stretch = stride * movingAmt;

    state.propPop = Math.max(0, state.propPop - dt * 3.2);
    const pop = 1 + Math.sin(Math.min(1, state.propPop) * Math.PI) * 0.05;
    const waving = t < state.waveUntil;
    const waveTilt = waving ? Math.sin((state.waveUntil - t) * 16) * 3.2 : 0;
    const waveHop = waving ? Math.abs(Math.sin((state.waveUntil - t) * 8)) * -height * 0.02 : 0;

    wrap.style.transform = `translateX(${state.x}px)`;
    /* Whole-character deformation. Identity at rest, so the static
       rendering matches the PNG. Origin at the foot. */
    const sx = (state.dir < 0 ? -1 : 1) * (1 + stretch * 0.045) * pop;
    const sy = (1 - Math.abs(stretch) * 0.022) * pop;
    const lean = stretch * 2.0 + waveTilt;
    const bob = -Math.abs(stride) * movingAmt * height * 0.008 + waveHop;
    art.style.transform =
      `translateY(${bob}px) rotate(${lean}deg) scale(${sx}, ${sy})`;
    shadow.style.transform = `scaleX(${1 + stretch * 0.05})`;
    shadow.style.opacity = String(1 - Math.abs(bob) / (height * 0.25));
    state.trailFade = clamp(
      state.trailFade + (movingAmt > 0.15 ? dt * 2 : -dt * 0.25), 0, 1);
    trail.style.opacity = String(state.trailFade * 0.85);
    trail.style.transform = state.dir < 0 ? "scaleX(-1)" : "";
    trail.style.left = state.dir < 0 ? "85%" : "-70%";

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return api;
}

if (typeof window !== "undefined") {
  window.DrSlug = { createDrSlug, props: DR_SLUG_PROPS };
}
export default createDrSlug;
