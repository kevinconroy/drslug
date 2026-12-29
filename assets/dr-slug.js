/**
 * dr-slug.js — Dr. Slug animation library
 *
 * A rigged SVG banana-slug lab technician who moves the way a real slug
 * does: pedal waves ripple along his foot, his body stretches forward,
 * then contracts and pulls his tail after him, in slow surges. Eyestalks
 * lag and spring, he blinks, breathes, looks around, and can hold
 * different props in his raised hand.
 *
 * Usage (ES module):
 *   import { createDrSlug } from "./dr-slug.js";
 *   const slug = createDrSlug(document.querySelector("#stage"), {
 *     size: 260,          // px wide
 *     prop: "flask",      // flask | test-tube | beaker | molecule | textbook | pointer | banana | none
 *     patrol: true,       // glide back and forth across the stage
 *     speed: 42,          // px per second, average (he surges and rests)
 *   });
 *   slug.hold("molecule");
 *   slug.glideTo(0.8);    // fraction of stage width, or px if > 1
 *   slug.wave();
 *   slug.setMood("thinking"); // happy | thinking | surprised | sleepy
 *
 * No dependencies. Honors prefers-reduced-motion (no auto movement).
 */

const SVG_INNER = `<g class="ds-root">
    <ellipse class="ds-shadow" cx="315" cy="588" rx="235" ry="20" fill="#1b3a4a" opacity="0.14"/>
    <path class="ds-trail" d="M28 584 Q190 566 360 582 Q470 590 540 584 L540 596 Q300 606 60 596 Q24 594 28 584 Z" fill="#bfe8f5" opacity="0.5"/>

    <!-- Slug foot / lower body: the part that ripples when he glides -->
    <g class="ds-foot">
      <path class="yellow ol" d="M60 570 C78 518 168 488 256 476 C342 464 428 462 452 502 C468 530 458 570 424 574 L116 578 C82 578 52 582 60 570 Z"/>
      <ellipse cx="150" cy="540" rx="17" ry="9" fill="#f7b733" opacity=".65"/>
      <ellipse cx="205" cy="526" rx="13" ry="7" fill="#f7b733" opacity=".55"/>
      <ellipse cx="118" cy="556" rx="11" ry="6" fill="#f7b733" opacity=".5"/>
      <g class="ds-ripples" fill="none" stroke="#e59a00" stroke-width="4" stroke-linecap="round" opacity=".42">
        <path class="ds-ripple" d="M120 512 Q132 542 122 574"/>
        <path class="ds-ripple" d="M185 502 Q197 538 188 576"/>
        <path class="ds-ripple" d="M252 496 Q264 536 256 577"/>
        <path class="ds-ripple" d="M320 493 Q332 535 325 577"/>
        <path class="ds-ripple" d="M386 497 Q398 536 392 576"/>
      </g>
      <path d="M70 572 Q260 560 440 570" fill="none" stroke="#ffe27a" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    </g>

    <g class="ds-upper">
      <!-- Neck + head -->
      <g class="ds-head">
        <g class="ds-stalks" fill="none" stroke-linecap="round">
          <path d="M368 152 C358 102 350 66 322 44 C312 36 300 36 292 46" stroke="#1b1b1b" stroke-width="27"/>
          <path d="M368 152 C358 102 350 66 322 44 C312 36 300 36 292 46" stroke="#ffc61a" stroke-width="16"/>
          <path d="M424 140 C452 96 492 70 532 66 C547 65 556 75 551 88" stroke="#1b1b1b" stroke-width="27"/>
          <path d="M424 140 C452 96 492 70 532 66 C547 65 556 75 551 88" stroke="#ffc61a" stroke-width="16"/>
        </g>
        <path class="yellow ol" d="M312 512 C298 430 300 340 328 272 C306 226 318 168 366 142 C420 114 492 140 518 186 C534 214 518 240 476 250 C438 259 412 252 400 278 C388 340 402 440 428 512 Z"/>
        <ellipse cx="392" cy="222" rx="17" ry="12" fill="#ffe27a" opacity=".85"/>
        <!-- Glasses temple arm + ear loop -->
        <path d="M404 182 L318 178" fill="none" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/>
        <path d="M318 178 C296 172 288 196 306 208 C318 216 332 208 330 194" fill="none" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/>
        <g class="ds-eyes">
          <ellipse cx="428" cy="188" rx="29" ry="37" fill="#ffffff" class="ol-thin"/>
          <ellipse cx="480" cy="188" rx="27" ry="35" fill="#ffffff" class="ol-thin"/>
          <g class="ds-pupils">
            <ellipse cx="439" cy="192" rx="8" ry="14" fill="#1b1b1b"/>
            <ellipse cx="491" cy="192" rx="8" ry="14" fill="#1b1b1b"/>
            <circle cx="441" cy="190" r="3" fill="#ffffff"/>
            <circle cx="493" cy="190" r="3" fill="#ffffff"/>
          </g>
        </g>
        <circle cx="428" cy="188" r="40" fill="#ffffff" fill-opacity="0.06" stroke="#1b1b1b" stroke-width="4"/>
        <circle cx="480" cy="188" r="38" fill="#ffffff" fill-opacity="0.06" stroke="#1b1b1b" stroke-width="4"/>
        <path d="M468 182 Q474 176 444 180" fill="none" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/>
        <path d="M398 142 Q408 134 418 140 M492 140 Q502 132 512 140" fill="none" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/>
        <path class="ds-mouth" d="M444 238 Q478 262 510 232" fill="none" stroke="#1b1b1b" stroke-width="5" stroke-linecap="round"/>
        <path d="M472 250 Q486 262 498 246 Q484 252 472 250 Z" fill="#ef5d8f" stroke="#1b1b1b" stroke-width="3" stroke-linejoin="round"/>
      </g>

      <!-- Torso: lab coat over teal shirt -->
      <g class="ds-torso">
        <path class="coat ol" d="M262 336 Q326 298 398 308 Q456 318 468 388 L456 508 Q356 528 250 508 Q238 430 262 336 Z"/>
        <path class="teal ol-thin" d="M334 312 L392 312 L374 448 L342 448 Z"/>
        <path class="coat ol-thin" d="M334 312 L308 348 L342 448 L326 510 L254 506 Q246 424 262 336 Q298 314 334 312 Z"/>
        <path class="coat ol-thin" d="M392 312 L422 350 L374 448 L390 512 L452 508 L466 388 Q456 320 392 312 Z"/>
        <path class="coat-shade" d="M254 506 L326 510 L322 476 Q286 488 256 476 Z" opacity=".8"/>
        <path class="coat-shade" d="M390 512 L452 508 L454 476 Q422 488 394 476 Z" opacity=".8"/>
        <!-- Name tag -->
        <g class="ds-nametag">
          <rect x="296" y="360" width="104" height="36" rx="7" fill="#ffffff" class="ol-thin"/>
          <path d="M312 368 L316 368 L320 380 L308 380 Z" fill="#25a9e0" stroke="#1b1b1b" stroke-width="2.5" stroke-linejoin="round"/>
          <text x="326" y="385" font-size="19" font-weight="bold" fill="#1b1b1b">Dr Slug</text>
        </g>
        <!-- Pocket with pens -->
        <g>
          <rect x="406" y="440" width="42" height="48" rx="5" fill="#ffffff" class="ol-thin"/>
          <path d="M418 440 L418 418 M433 440 L433 414" stroke="#20798c" stroke-width="6" stroke-linecap="round"/>
          <path d="M418 418 L418 410 M433 414 L433 406" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/>
        </g>
        <circle cx="382" cy="466" r="5" fill="#dce9f2" stroke="#1b1b1b" stroke-width="3"/>
        <circle cx="385" cy="496" r="5" fill="#dce9f2" stroke="#1b1b1b" stroke-width="3"/>
      </g>

      <!-- Rack arm (front, lower) -->
      <g class="ds-arm-rack">
        <path d="M288 356 C264 402 270 442 300 462" fill="none" stroke="#1b1b1b" stroke-width="48" stroke-linecap="round"/>
        <path d="M288 356 C264 402 270 442 300 462" fill="none" stroke="#ffffff" stroke-width="36" stroke-linecap="round"/>
        <g class="ds-rack">
          <g class="ol-thin">
            <rect x="238" y="402" width="26" height="76" rx="12" fill="#dff4fb"/>
            <rect x="282" y="402" width="26" height="76" rx="12" fill="#dff4fb"/>
            <rect x="326" y="402" width="26" height="76" rx="12" fill="#dff4fb"/>
          </g>
          <path d="M240 438 L262 438 L262 466 Q251 476 240 466 Z" fill="#37c978"/>
          <path d="M284 432 L306 432 L306 466 Q295 476 284 466 Z" fill="#25a9e0"/>
          <path d="M328 442 L350 442 L350 466 Q339 476 328 466 Z" fill="#d95fd0"/>
          <rect x="222" y="430" width="146" height="13" rx="5" fill="#ffffff" class="ol-thin"/>
          <rect x="222" y="478" width="146" height="12" rx="5" fill="#ffffff" class="ol-thin"/>
          <path d="M232 443 L232 478 M358 443 L358 478" stroke="#1b1b1b" stroke-width="4"/>
        </g>
        <ellipse cx="304" cy="476" rx="27" ry="18" class="yellow ol" transform="rotate(-14 304 476)"/>
        <path d="M286 468 Q304 460 322 468 M288 482 Q304 474 320 482" fill="none" stroke="#1b1b1b" stroke-width="3.5" stroke-linecap="round"/>
      </g>

      <!-- Raised arm + swappable prop -->
      <g class="ds-arm-raise">
        <path d="M448 362 C494 398 524 372 534 316" fill="none" stroke="#1b1b1b" stroke-width="56" stroke-linecap="round"/>
        <path d="M448 362 C494 398 524 372 534 316" fill="none" stroke="#ffffff" stroke-width="43" stroke-linecap="round"/>
        <!--PROP-->
        <g class="ds-prop">
          <g class="ds-prop-flask">
            <rect x="534" y="196" width="30" height="58" rx="7" class="glass ol-thin"/>
            <path d="M534 240 L500 322 Q498 338 516 338 L584 338 Q602 338 598 320 L564 240 Z" class="glass ol-thin"/>
            <path class="ds-liquid" d="M518 288 L582 288 L596 320 Q600 336 584 336 L516 336 Q500 336 504 320 Z" fill="#25a9e0"/>
            <circle cx="536" cy="312" r="5" fill="#bfe8f5"/>
            <circle cx="560" cy="300" r="4" fill="#bfe8f5"/>
            <circle cx="550" cy="322" r="3" fill="#bfe8f5"/>
            <rect x="528" y="188" width="42" height="14" rx="6" fill="#ffffff" class="ol-thin"/>
          </g>
        </g>
        <!--/PROP-->
        <g class="ds-hand-raise">
          <ellipse cx="524" cy="272" rx="17" ry="24" class="yellow ol" transform="rotate(18 524 272)"/>
          <ellipse cx="566" cy="258" rx="16" ry="13" class="yellow ol" transform="rotate(-24 566 258)"/>
          <ellipse cx="570" cy="282" rx="16" ry="13" class="yellow ol" transform="rotate(-18 570 282)"/>
          <ellipse cx="566" cy="305" rx="15" ry="12" class="yellow ol" transform="rotate(-12 566 305)"/>
        </g>
      </g>
    </g>
  </g>`;

const SVG_STYLE = `
  .dr-slug-svg .ol { stroke:#1b1b1b; stroke-width:5; stroke-linecap:round; stroke-linejoin:round; }
  .dr-slug-svg .ol-thin { stroke:#1b1b1b; stroke-width:3.5; stroke-linecap:round; stroke-linejoin:round; }
  .dr-slug-svg .yellow { fill:#ffc61a; }
  .dr-slug-svg .coat { fill:#ffffff; }
  .dr-slug-svg .coat-shade { fill:#dce9f2; }
  .dr-slug-svg .teal { fill:#20798c; }
  .dr-slug-svg .glass { fill:#eaf7fd; fill-opacity:.92; }
  .dr-slug-svg text { font-family:Verdana, Geneva, sans-serif; }
`;

/* Props are drawn around the raised hand at ~(549, 272) in the 640x640 rig. */
export const DR_SLUG_PROPS = {
  flask: `<g class="ds-prop-flask">
      <rect x="534" y="196" width="30" height="58" rx="7" class="glass ol-thin"/>
      <path d="M534 240 L500 322 Q498 338 516 338 L584 338 Q602 338 598 320 L564 240 Z" class="glass ol-thin"/>
      <path class="ds-liquid" d="M518 288 L582 288 L596 320 Q600 336 584 336 L516 336 Q500 336 504 320 Z" fill="#25a9e0"/>
      <circle cx="536" cy="312" r="5" fill="#bfe8f5"/><circle cx="560" cy="300" r="4" fill="#bfe8f5"/><circle cx="550" cy="322" r="3" fill="#bfe8f5"/>
      <rect x="528" y="188" width="42" height="14" rx="6" fill="#ffffff" class="ol-thin"/>
    </g>`,
  "test-tube": `<g class="ds-prop-test-tube">
      <rect x="532" y="186" width="36" height="148" rx="17" class="glass ol-thin"/>
      <path class="ds-liquid" d="M535 238 L565 238 L565 318 Q565 331 550 331 Q535 331 535 318 Z" fill="#37c978"/>
      <circle cx="545" cy="286" r="5" fill="#c9f2da"/><circle cx="556" cy="262" r="4" fill="#c9f2da"/><circle cx="550" cy="306" r="3" fill="#c9f2da"/>
      <rect x="526" y="178" width="48" height="15" rx="7" fill="#ffffff" class="ol-thin"/>
    </g>`,
  beaker: `<g class="ds-prop-beaker">
      <path d="M502 222 L598 222 L588 330 Q586 342 572 342 L528 342 Q514 342 512 330 Z" class="glass ol-thin"/>
      <path class="ds-liquid" d="M510 282 L592 282 L588 330 Q586 340 572 340 L528 340 Q514 340 512 330 Z" fill="#d95fd0"/>
      <circle cx="538" cy="312" r="5" fill="#f6c9f1"/><circle cx="562" cy="300" r="4" fill="#f6c9f1"/>
      <path d="M502 222 L486 208 L512 208" fill="none" class="ol-thin"/>
      <path d="M522 244 L546 244 M522 262 L540 262" stroke="#9fc6d8" stroke-width="4" stroke-linecap="round"/>
    </g>`,
  molecule: `<g class="ds-prop-molecule">
      <g stroke="#8fa5b3" stroke-width="11" stroke-linecap="round">
        <path d="M520 292 L556 238"/><path d="M556 238 L606 272"/><path d="M556 238 L522 182"/>
        <path d="M606 272 L616 326"/><path d="M520 292 L478 322"/>
      </g>
      <g class="ol-thin">
        <circle cx="522" cy="176" r="27" fill="#25a9e0"/>
        <circle cx="556" cy="238" r="23" fill="#7c4dff"/>
        <circle cx="610" cy="274" r="25" fill="#37c978"/>
        <circle cx="618" cy="334" r="19" fill="#ef5d5d"/>
        <circle cx="518" cy="296" r="21" fill="#ff9f1c"/>
        <circle cx="472" cy="328" r="16" fill="#25a9e0"/>
      </g>
      <circle cx="514" cy="168" r="7" fill="#ffffff" opacity=".75"/>
      <circle cx="602" cy="266" r="6" fill="#ffffff" opacity=".75"/>
    </g>`,
  textbook: `<g class="ds-prop-textbook">
      <path d="M552 214 Q596 192 632 206 L632 318 Q596 304 552 326 Q508 304 472 318 L472 206 Q508 192 552 214 Z" fill="#ffffff" class="ol-thin"/>
      <path d="M552 214 L552 326" stroke="#1b1b1b" stroke-width="3.5"/>
      <path d="M486 232 Q516 220 540 232 M486 254 Q516 242 540 254 M486 276 Q516 264 540 276" fill="none" stroke="#9fc6d8" stroke-width="4" stroke-linecap="round"/>
      <path d="M566 232 Q596 220 620 230 M566 276 Q596 264 620 274" fill="none" stroke="#9fc6d8" stroke-width="4" stroke-linecap="round"/>
      <path d="M588 238 L594 238 L602 258 L580 258 Z" fill="#25a9e0" stroke="#1b1b1b" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="510" cy="300" r="7" fill="#ef5d5d"/><circle cx="528" cy="292" r="6" fill="#25a9e0"/>
      <path d="M517 298 L523 294" stroke="#8fa5b3" stroke-width="4" stroke-linecap="round"/>
    </g>`,
  pointer: `<g class="ds-prop-pointer">
      <path d="M520 318 L612 176" stroke="#1b1b1b" stroke-width="15" stroke-linecap="round"/>
      <path d="M520 318 L612 176" stroke="#b07a45" stroke-width="8" stroke-linecap="round"/>
      <circle cx="616" cy="170" r="13" fill="#ef5d5d" class="ol-thin"/>
    </g>`,
  banana: `<g class="ds-prop-banana">
      <path d="M548 196 Q606 232 600 308 Q596 352 556 366 Q596 330 588 276 Q582 232 540 210 Z" fill="#ffd94d" class="ol-thin"/>
      <path d="M548 196 Q560 188 570 196 L556 214 Z" fill="#7a9a3d" class="ol-thin"/>
      <path d="M562 222 Q592 262 584 318" fill="none" stroke="#e0a800" stroke-width="4" stroke-linecap="round"/>
    </g>`,
  none: ``,
};

const MOODS = {
  happy:     { mouth: "M444 238 Q478 262 510 232", lid: 0,    pupilY: 0 },
  thinking:  { mouth: "M458 248 Q482 254 502 246", lid: 0.45, pupilY: -4 },
  surprised: { mouth: "M470 244 Q484 232 494 246 Q486 264 472 256 Q464 250 470 244 Z", lid: -0.12, pupilY: -2 },
  sleepy:    { mouth: "M460 250 Q482 258 500 248", lid: 0.78, pupilY: 3 },
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function createDrSlug(el, options = {}) {
  if (!el) throw new Error("createDrSlug: an element is required");
  const opts = Object.assign(
    { size: 260, prop: "flask", patrol: false, speed: 42, x: 0.08, mood: "happy", followPointer: false },
    options
  );
  const reduced = typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.classList.add("dr-slug-stage");

  const wrap = document.createElement("div");
  wrap.className = "dr-slug";
  wrap.style.cssText =
    `position:absolute;bottom:0;left:0;width:${opts.size}px;` +
    `aspect-ratio:1/1;pointer-events:none;will-change:transform;`;
  wrap.innerHTML =
    `<style>${SVG_STYLE}</style>` +
    `<svg class="dr-slug-svg" viewBox="0 0 640 640" width="100%" height="100%" ` +
    `role="img" aria-label="Dr. Slug">${SVG_INNER}</svg>`;
  el.appendChild(wrap);

  const q = (sel) => wrap.querySelector(sel);
  const parts = {
    flip: q(".ds-root"), foot: q(".ds-foot"), upper: q(".ds-upper"),
    head: q(".ds-head"), stalks: q(".ds-stalks"), eyes: q(".ds-eyes"),
    pupils: q(".ds-pupils"), mouth: q(".ds-mouth"), arm: q(".ds-arm-raise"),
    rack: q(".ds-arm-rack"), prop: q(".ds-prop"), trail: q(".ds-trail"),
    shadow: q(".ds-shadow"), nametag: q(".ds-nametag"),
    ripples: [...wrap.querySelectorAll(".ds-ripple")],
  };

  const state = {
    x: 0, dir: 1, speed: opts.speed, moving: false, patrol: opts.patrol && !reduced,
    target: null, phase: Math.random() * Math.PI * 2, t: 0,
    stalk: 0, stalkVel: 0, prevVel: 0, blinkAt: 1.6 + Math.random() * 3,
    blink: 0, waveUntil: -1, propPop: 0, lookX: 0, lookY: 0, mood: opts.mood,
    trailFade: 0, destroyed: false,
  };

  const stageW = () => el.clientWidth || opts.size;
  const maxX = () => Math.max(0, stageW() - opts.size * 0.94);
  state.x = clamp(opts.x <= 1 ? opts.x * maxX() : opts.x, 0, maxX());
  if (state.patrol) state.moving = true;

  function hold(name) {
    if (!(name in DR_SLUG_PROPS)) throw new Error(`Dr. Slug cannot hold "${name}". Props: ${Object.keys(DR_SLUG_PROPS).join(", ")}`);
    parts.prop.innerHTML = DR_SLUG_PROPS[name];
    state.prop = name;
    state.propPop = 1;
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
  function patrol(on = true) { state.patrol = on && !reduced; state.moving = state.patrol; state.target = null; return api; }
  function wave() { state.waveUntil = state.t + 1.4; return api; }
  function blink() { state.blinkAt = state.t; return api; }
  function setMood(mood) {
    if (!MOODS[mood]) throw new Error(`Unknown mood "${mood}". Moods: ${Object.keys(MOODS).join(", ")}`);
    state.mood = mood;
    parts.mouth.setAttribute("d", MOODS[mood].mouth);
    return api;
  }
  function destroy() {
    state.destroyed = true;
    cancelAnimationFrame(raf);
    if (opts.followPointer) el.removeEventListener("pointermove", onPointer);
    wrap.remove();
  }

  function onPointer(e) {
    const r = el.getBoundingClientRect();
    state.lookX = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
    state.lookY = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  }
  if (opts.followPointer) el.addEventListener("pointermove", onPointer);

  const api = {
    hold, glideTo, move, stop, patrol, wave, blink, setMood, destroy,
    get x() { return state.x; },
    get direction() { return state.dir; },
    get prop() { return state.prop; },
    element: wrap,
  };

  hold(opts.prop);
  setMood(opts.mood);

  let last = performance.now();
  let raf = 0;

  function frame(now) {
    if (state.destroyed) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    state.t += dt;
    const t = state.t;

    /* --- Locomotion: pedal-wave surges, not a constant slide --- */
    let vel = 0;
    if (state.moving && !reduced) {
      if (state.target !== null) {
        const dx = state.target - state.x;
        if (Math.abs(dx) < 3) { state.x = state.target; state.target = null; state.moving = false; }
        else state.dir = dx > 0 ? 1 : -1;
      }
      if (state.moving) {
        // Stride cycle: stretch forward, surge, contract, rest a beat.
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
    const stride = Math.sin(state.phase);              // -1 contracted .. 1 stretched
    const movingAmt = clamp(Math.abs(vel) / Math.max(1, state.speed), 0, 1.4);

    /* --- Eyestalk spring: lag behind acceleration, wobble, settle --- */
    const accel = dt > 0 ? (vel - state.prevVel) / dt : 0;
    state.prevVel = vel;
    const stalkTarget = clamp(-accel * 0.012, -7, 7) + Math.sin(t * 1.7) * 1.6 + stride * movingAmt * 2.2;
    state.stalkVel += ((stalkTarget - state.stalk) * 42 - state.stalkVel * 7.5) * dt;
    state.stalk += state.stalkVel * dt;

    /* --- Blink --- */
    if (t >= state.blinkAt) { state.blink = 1; state.blinkAt = t + 2.4 + Math.random() * 3.4; }
    state.blink = Math.max(0, state.blink - dt * 7);
    const lid = clamp(MOODS[state.mood].lid + Math.sin(Math.min(1, state.blink) * Math.PI), 0, 1);
    const eyeScale = Math.max(0.07, 1 - lid * 0.93);

    /* --- Compose transforms --- */
    const breathe = Math.sin(t * 2.0) * 2.2;
    const stretch = stride * movingAmt;
    const lean = stretch * 2.4 + Math.sin(t * 1.3) * 0.5;
    const waveAmt = t < state.waveUntil ? Math.sin((state.waveUntil - t) * 14) * 16 : 0;
    state.propPop = Math.max(0, state.propPop - dt * 3.2);
    const pop = 1 + Math.sin(Math.min(1, state.propPop) * Math.PI) * 0.16;

    wrap.style.transform = `translateX(${state.x}px)`;
    parts.flip.setAttribute("transform",
      state.dir < 0 ? "translate(640 0) scale(-1 1)" : "");
    // Keep the name tag readable even when he turns around.
    parts.nametag.setAttribute("transform",
      state.dir < 0 ? "matrix(-1 0 0 1 696 0)" : "");

    parts.foot.setAttribute("transform",
      `translate(320 578) scale(${1 + stretch * 0.05} ${1 - Math.abs(stretch) * 0.02}) translate(-320 -578)`);
    parts.ripples.forEach((r, i) => {
      const wavePhase = state.phase * 2 - i * 0.95;
      const amp = movingAmt * Math.max(0, Math.sin(wavePhase));
      r.setAttribute("transform", `translate(${amp * 7} ${-amp * 3})`);
      r.setAttribute("opacity", String(0.25 + amp * 0.75));
    });

    parts.upper.setAttribute("transform",
      `translate(${stretch * 13} ${breathe - Math.abs(stride) * movingAmt * 3}) rotate(${lean} 360 520)`);
    parts.head.setAttribute("transform",
      `rotate(${Math.sin(t * 1.1) * 1.4 + stretch * 2} 400 270)`);
    parts.stalks.setAttribute("transform", `rotate(${state.stalk} 400 150)`);
    parts.eyes.setAttribute("transform",
      `translate(452 188) scale(1 ${eyeScale}) translate(-452 -188)`);
    const lookX = state.moving ? state.dir * 4 : state.lookX * 6 + Math.sin(t * 0.6) * 2.5;
    const lookY = MOODS[state.mood].pupilY + (opts.followPointer ? state.lookY * 4 : Math.cos(t * 0.8) * 1.6);
    parts.pupils.setAttribute("transform", `translate(${lookX} ${lookY})`);

    parts.arm.setAttribute("transform",
      `rotate(${-4 + Math.sin(t * 1.8) * 2.5 - stretch * 4 + waveAmt} 448 362)`);
    parts.prop.setAttribute("transform",
      `translate(549 272) scale(${pop}) rotate(${Math.sin(t * 2.3) * 1.8 - stretch * 3}) translate(-549 -272)`);
    const liquid = parts.prop.querySelector(".ds-liquid");
    if (liquid) liquid.setAttribute("transform",
      `rotate(${Math.sin(t * 3.1) * 2.4 - stretch * 5} 550 300)`);
    parts.rack.setAttribute("transform",
      `translate(0 ${Math.sin(t * 2.0 + 0.7) * 2 - stretch * 2}) rotate(${Math.sin(t * 1.6) * 1.2} 300 430)`);

    state.trailFade = clamp(state.trailFade + (movingAmt > 0.15 ? dt * 2 : -dt * 0.25), 0, 1);
    parts.trail.setAttribute("opacity", String(0.14 + state.trailFade * 0.42));
    parts.shadow.setAttribute("transform",
      `translate(315 588) scale(${1 + stretch * 0.04} 1) translate(-315 -588)`);

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return api;
}

if (typeof window !== "undefined") {
  window.DrSlug = { createDrSlug, props: DR_SLUG_PROPS };
}
export default createDrSlug;
