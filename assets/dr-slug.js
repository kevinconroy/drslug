/**
 * dr-slug.js — Dr. Slug animation library
 *
 * Renders the Dr. Slug SVG poses (vector conversions of the PNG
 * reference) so the static pose matches the PNG, then animates him the
 * way a slug actually moves:
 *   - pedal-wave locomotion: the foot ripples in traveling waves
 *     (horizontal slices of the artwork offset in phase), velocity
 *     surges and rests instead of sliding at constant speed
 *   - whole-body stretch / squash / lean / bob, origin at the foot
 *   - head lag: the head slice sways a beat behind the body
 *   - idle life: slow breathing, gentle sway, periodic blinking
 *   - soft shadow + fading slime trail
 * Props swap between poses: flask, test tube, molecule, textbook.
 *
 * Usage (ES module, served over http so the SVG poses can be fetched):
 *   import { createDrSlug } from "./assets/dr-slug.js";
 *   const slug = createDrSlug(document.querySelector("#stage"), {
 *     size: 260,          // px wide in the flask pose; height follows
 *     prop: "flask",      // flask | test-tube | molecule | textbook
 *     patrol: true,       // glide back and forth across the stage
 *     speed: 46,          // average px per second (he surges and rests)
 *     idle: true,         // breathing + blinking when still
 *     // assetBase: "./assets/",  // where the dr-slug*.svg poses live;
 *     // defaults to the folder this module was loaded from
 *   });
 *   await slug.ready;     // initial pose loaded and rendered
 *   slug.hold("molecule");
 *   slug.glideTo(0.8);    // fraction of stage width, or px if > 1
 *   slug.wave();          // happy bounce-tilt
 *   slug.blink();
 *
 * No dependencies. Honors prefers-reduced-motion (no auto movement,
 * no idle animation). At rest the rendering is the SVG untransformed:
 * it matches the PNG reference. Turning around mirrors the artwork
 * (name tag included).
 */

export const DR_SLUG_PROPS = {
  flask: "dr-slug.svg",
  "test-tube": "dr-slug-test-tube.svg",
  molecule: "dr-slug-molecule.svg",
  textbook: "dr-slug-textbook.svg",
};

/* Pose canvas sizes, for height-normalized swapping. */
const POSE_SIZE = {
  flask: [898, 1463],
  "test-tube": [896, 1453],
  molecule: [1148, 1499],
  textbook: [1125, 1459],
};

/* Visible extent of each pose's artwork in pose units: [left, right].
   The flask pose is drawn with its long banana tail out to the left
   (to x = -500), so its footprint starts at the tail tip; the other
   poses end at the body. "tail" marks artwork that draws the tail
   itself, so the old foot erase and hump uncoiling are skipped. */
const POSE_ART = {
  flask:       { left: -500, right: 898, tail: true },
  "test-tube": { left: 0, right: 896, tail: false },
  molecule:    { left: 0, right: 1148, tail: false },
  textbook:    { left: 0, right: 1125, tail: false },
};

/* Pupil centers per pose (measured from the PNGs), for blink lids.
   Lid center sits slightly up-right of the pupil, over the eye white. */
const EYES = {
  flask: [[485, 355], [605, 355]],
  "test-tube": [[494, 355], [614, 355]],
  molecule: [[532, 373], [652, 366]],
  textbook: [[478, 358], [597, 355]],
};


/* Arm anatomy, measured from the PNGs. Each arm is two bones:
   upper arm (coat sleeve) rotating at the shoulder, forearm + hand +
   held prop rotating at the elbow. Sprites are polygon-clipped from
   the pose artwork; a coat patch covers the arm in the body layer so
   no ghost of the original arm shows when it moves. */
const ARMS = {
  flask: {
    prop: { shoulder: [545, 690], elbow: [665, 905],
      upper: "505,640 620,690 735,875 655,950 520,790",
      fore: "630,780 700,545 905,545 905,860 705,925",
      patch: "505,640 620,690 735,875 700,925 560,900 500,760" },
    rack: { shoulder: [235, 720], elbow: [185, 1000],
      upper: "150,690 315,720 320,1050 135,1030",
      fore: "175,825 455,825 455,1130 195,1130",
      patch: "150,690 260,710 255,1010 135,1030" },
  },
  "test-tube": {
    prop: { shoulder: [545, 690], elbow: [665, 905],
      upper: "505,640 620,690 735,875 655,950 520,790",
      fore: "630,780 675,520 830,520 800,860 705,925",
      patch: "505,640 620,690 735,875 700,925 560,900 500,760" },
    rack: { shoulder: [235, 720], elbow: [185, 1000],
      upper: "150,690 315,720 320,1050 135,1030",
      fore: "175,825 455,825 455,1130 195,1130",
      patch: "150,690 260,710 255,1010 135,1030" },
  },
  molecule: {
    prop: { shoulder: [625, 725], elbow: [770, 835],
      upper: "585,675 700,700 845,800 770,895 600,815",
      fore: "735,850 800,540 1148,240 1148,720 880,900",
      patch: "585,675 700,700 845,800 800,880 620,840" },
    rack: { shoulder: [270, 745], elbow: [215, 1030],
      upper: "175,715 350,745 355,1080 160,1060",
      fore: "205,855 490,855 490,1160 225,1160",
      patch: "175,715 290,735 285,1040 160,1060" },
  },
  textbook: {
    prop: { shoulder: [560, 700], elbow: [690, 915],
      upper: "520,650 640,700 760,885 680,960 540,800",
      fore: "650,790 760,470 1125,430 1125,760 730,935",
      patch: "520,650 640,700 760,885 720,935 580,910 515,770" },
    rack: { shoulder: [240, 730], elbow: [190, 1010],
      upper: "155,700 320,730 325,1060 140,1040",
      fore: "180,835 460,835 460,1140 200,1140",
      patch: "155,700 265,720 260,1020 140,1040" },
  },
};


/* Per-object arm motion: how each held thing changes the arm.
   Liquids (flask, test tube) get strong hand stabilization — the
   elbow counter-bends so the liquid stays level. The textbook is
   heavy: stiffer, slower, smaller motion, and the wave becomes a
   modest lift. The molecule model is light and bouncy. */
const PROP_MOTION = {
  flask:       { shoulderAmp: 2.6, elbowAmp: -6.0, lag: 1.3,
                 waveRaise: -10, waveBend: 18, waveOsc: 9 },
  "test-tube": { shoulderAmp: 2.8, elbowAmp: -6.4, lag: 1.3,
                 waveRaise: -10, waveBend: 18, waveOsc: 10 },
  molecule:    { shoulderAmp: 3.8, elbowAmp: -4.2, lag: 1.7,
                 waveRaise: -8,  waveBend: 12, waveOsc: 15 },
  textbook:    { shoulderAmp: 1.7, elbowAmp: -2.8, lag: 0.9,
                 waveRaise: -7, waveBend: 12, waveOsc: 5 },
};


/* ------------------------------------------------------------------
   Skeleton (game-engine style, cf. Spine/DragonBones):
   a bone tree with local rotations, forward kinematics, art bound
   to bones, clips blended by weight, and secondary motion simulated
   on top (spring chains for the tail — the body is animated, the
   tail is simulated, like hair/cape/tail bones in Unity/Unreal).

     root (foot) ─ hip ─ spine ─ chest ─ neck ─ head
                    │       ├─ shoulder.R ─ elbow.R ─ wrist.R (prop)
                    │       └─ shoulder.L ─ elbow.L ─ wrist.L (rack)
                    └─ tail.1 ─ tail.2 ─ ... ─ tail.6 (spring chain)

   Bind pose = the PNG artwork. Clips (idle / crawl / wave / blink)
   only ever add local rotation deltas, so at rest the rendering is
   the artwork untransformed. Body bands are linear-blend-skinned
   between spine/hip/tail bones (weighted offsets, weights sum to 1);
   arms and head are rigid bone attachments; the tail is a tapered
   ribbon skinned to the tail chain.
   ------------------------------------------------------------------ */
const TAIL = {
  /* Joint targets in flask-pose units. Rest: tucked under the body,
     matching the artwork stub. Extended: long tail out to the left,
     tip curling up (UCSC banana slug reference). */
  rest:     [[430,1160],[330,1255],[240,1330],[165,1385],[120,1415],[95,1430],[85,1438]],
  extended: [[430,1120],[275,1215],[95,1295],[-105,1348],[-315,1365],[-515,1330],[-685,1240]],
  widths:   [280, 252, 218, 178, 132, 80, 20],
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
/* Padding (pose units) around the artwork, for arm swing and the crawl
   stretch. Equal margins on both sides of the visible extent keep the
   artwork centered in its box, so turning around mirrors him in place. */
const MARGIN = 200;
const padFor = (prop) => ({
  l: MARGIN - POSE_ART[prop].left,
  r: MARGIN + POSE_ART[prop].right - POSE_SIZE[prop][0],
  t: 40, b: 10,
});
function shrinkPoly(points, k) {
  const pts = points.trim().split(/\s+/).map((pair) => pair.split(",").map(Number));
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, y]) => `${(cx + (x - cx) * k).toFixed(1)},${(cy + (y - cy) * k).toFixed(1)}`).join(" ");
}
const lerp = (a, b, t) => a + (b - a) * t;
let uid = 0;

export function createDrSlug(el, options = {}) {
  if (!el) throw new Error("createDrSlug: an element is required");
  const opts = Object.assign(
    { size: 260, prop: "flask", patrol: false, speed: 46, x: 0.08,
      idle: true, assetBase: null },
    options
  );
  const assetBase = opts.assetBase ?? new URL("./", import.meta.url).href;
  const reduced = typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const idleOn = opts.idle && !reduced;
  const id = `drslug${++uid}`;

  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.classList.add("dr-slug-stage");

  const height = Math.round(opts.size * (POSE_SIZE.flask[1] / POSE_SIZE.flask[0]));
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
    propPop: 0, waveUntil: -1, waveStart: -1, trailFade: 0, destroyed: false,
    nextBlink: 2 + Math.random() * 2.5, blinkStart: -1, doubleBlink: false,
    velSmooth: 0, anticipation: 0, settle: 0, settleVel: 0,
    slices: [], lids: [], footErase: null, tailPath: null, tailJoints: null, tailVel: null, tailAmt: 0,
  };
  /* px per pose unit; state.x is the left edge of the visible artwork
     (the tail tip in the flask pose). */
  const unit = (prop) => height / POSE_SIZE[prop][1];
  const footprint = (prop) => (POSE_ART[prop].right - POSE_ART[prop].left) * unit(prop);
  const stageW = () => el.clientWidth || opts.size;
  const maxX = () => Math.max(0, stageW() - footprint(state.prop || opts.prop));
  state.x = clamp(opts.x <= 1 ? opts.x * Math.max(0, stageW() - opts.size) : opts.x, 0, maxX());
  if (state.patrol) state.moving = true;

  /* Build the sliced artwork: head slice (lag), body slice, and six
     foot slices (pedal-wave ripple). Each slice is a clipped clone of
     the pose; at rest every offset is zero and the slices reassemble
     into the exact static artwork. */
  function buildSlices(svgText, prop) {
    const [w, h] = POSE_SIZE[prop];
    const PAD = padFor(prop);
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const src = doc.querySelector("svg");
    const defs = src.querySelector("defs");
    const body = [...src.children].filter((n) => n.tagName !== "defs" &&
      n.tagName !== "title" && n.tagName !== "desc");
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    /* Padded viewBox: the raised arm swings past the pose canvas;
       pad so the hand and held object are never cut off. Wrap size
       and offset compensate so the character itself stays put. */
    svg.setAttribute("viewBox", `${-PAD.l} ${-PAD.t} ${w + PAD.l + PAD.r} ${h + PAD.t + PAD.b}`);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("preserveAspectRatio", "xMidYMax meet");
    svg.style.display = "block";
    if (defs) svg.appendChild(document.importNode(defs, true));

    const pose = document.createElementNS(NS, "g");
    for (const node of body) pose.appendChild(document.importNode(node, true));
    /* Blink lids: a yellow lid slides down over each eye, clipped to
       the eye shape, with an ink lash line on its lower edge. Real
       blinks close fast and open slower; the head dips a touch. */
    EYES[prop].forEach(([cx, cy], i) => {
      const clip = document.createElementNS(NS, "clipPath");
      clip.setAttribute("id", `${id}-eye${i}`);
      const eyeShape = document.createElementNS(NS, "ellipse");
      eyeShape.setAttribute("cx", cx); eyeShape.setAttribute("cy", cy);
      eyeShape.setAttribute("rx", 47); eyeShape.setAttribute("ry", 67);
      clip.appendChild(eyeShape);
      pose.appendChild(clip);
      const g = document.createElementNS(NS, "g");
      g.setAttribute("clip-path", `url(#${id}-eye${i})`);
      const lid = document.createElementNS(NS, "g");
      lid.setAttribute("class", "dr-slug-lid");
      lid.dataset.cy = cy;
      const cover = document.createElementNS(NS, "rect");
      cover.setAttribute("x", cx - 50); cover.setAttribute("y", cy - 70);
      cover.setAttribute("width", 100); cover.setAttribute("height", 140);
      cover.setAttribute("fill", "#FFC61A");
      lid.appendChild(cover);
      const lash = document.createElementNS(NS, "path");
      lash.setAttribute("d",
        `M${cx - 47} ${cy + 58} Q${cx} ${cy + 84} ${cx + 47} ${cy + 58}`);
      lash.setAttribute("fill", "none");
      lash.setAttribute("stroke", "#1B1B1B");
      lash.setAttribute("stroke-width", 6);
      lash.setAttribute("stroke-linecap", "round");
      lid.appendChild(lash);
      lid.setAttribute("transform", "translate(0 -142)");
      g.appendChild(lid);
      pose.appendChild(g);
    });

    const headCut = h * 0.30, footTop = h * 0.44, bands = 16;
    const bandH = (h - footTop) / bands;
    const regions = [
      { kind: "head", y: -4, height: headCut + 6 },
      { kind: "body", y: headCut - 2, height: footTop - headCut + 4 },
    ];
    /* Peristaltic body bands: horizontal slices from midriff to tail.
       A traveling wave runs head-to-tail through them while crawling,
       like a worm: extend, contract, tail pulls up behind. */
    for (let i = 0; i < bands; i++) {
      regions.push({ kind: "foot", band: i, bands,
        y: footTop + i * bandH - 2, height: bandH + 4 });
    }
    /* Arms as independent two-bone chains (see ARMS), drawn last. */
    regions.push(
      { kind: "arm", arm: "rack", bone: "upper" },
      { kind: "arm", arm: "rack", bone: "fore" },
      { kind: "arm", arm: "prop", bone: "upper" },
      { kind: "arm", arm: "prop", bone: "fore" },
    );
    /* Arm-erase mask shared by body + peristaltic band clones. */
    const mask = document.createElementNS(NS, "mask");
    mask.setAttribute("id", `${id}-bodymask`);
    const maskBg = document.createElementNS(NS, "rect");
    maskBg.setAttribute("x", -PAD.l); maskBg.setAttribute("y", -h * 0.1);
    maskBg.setAttribute("width", w + PAD.l + PAD.r); maskBg.setAttribute("height", h * 1.2);
    maskBg.setAttribute("fill", "#fff");
    mask.appendChild(maskBg);
    for (const armName of ["rack", "prop"]) {
      for (const bone of ["upper", "fore"]) {
        const hole = document.createElementNS(NS, "polygon");
        hole.setAttribute("points", shrinkPoly(ARMS[prop][armName][bone], 0.93));
        hole.setAttribute("fill", "#000");
        mask.appendChild(hole);
      }
    }
    svg.appendChild(mask);
    /* Tail ribbon: tapered shape skinned to the spring tail chain,
       drawn behind the body. At rest it sits under the artwork. */
    const tailPath = document.createElementNS(NS, "path");
    tailPath.setAttribute("fill", "url(#slugGrad)");
    tailPath.setAttribute("stroke", "#1B1B1B");
    tailPath.setAttribute("stroke-width", "7");
    tailPath.setAttribute("stroke-linejoin", "round");
    svg.appendChild(tailPath);
    state.tailPath = tailPath;
    const tsx = w / 898, tsy = h / 1453;
    state.tailJoints = TAIL.rest.map(([x, y]) => [x * tsx, y * tsy]);
    state.tailVel = TAIL.rest.map(() => [0, 0]);

    /* Foot mask: body mask plus an animated erase over the front
       foot (right-pointing hump), so crawling keeps only the
       center body. Erase strength follows tailAmt. */
    const footMask = document.createElementNS(NS, "mask");
    footMask.setAttribute("id", `${id}-footmask`);
    footMask.setAttribute("maskUnits", "userSpaceOnUse");
    footMask.setAttribute("x", -w); footMask.setAttribute("y", -h * 0.1);
    footMask.setAttribute("width", w * 2.4); footMask.setAttribute("height", h * 1.2);
    const fmBg = document.createElementNS(NS, "rect");
    fmBg.setAttribute("x", -w); fmBg.setAttribute("y", -h * 0.1);
    fmBg.setAttribute("width", w * 2.4); fmBg.setAttribute("height", h * 1.2);
    fmBg.setAttribute("fill", "#fff");
    footMask.appendChild(fmBg);
    for (const armName of ["rack", "prop"]) {
      for (const bone of ["upper", "fore"]) {
        const hole = document.createElementNS(NS, "polygon");
        hole.setAttribute("points", shrinkPoly(ARMS[prop][armName][bone], 0.93));
        hole.setAttribute("fill", "#000");
        footMask.appendChild(hole);
      }
    }
    /* Older poses draw a front foot hump; erase it. Poses whose
       artwork draws the tail (flask) have no front foot. */
    let footErase = null;
    if (!POSE_ART[prop].tail) {
      footErase = document.createElementNS(NS, "polygon");
      const fx = w / 898, fy = h / 1453;
      footErase.setAttribute("points",
        [[585,1315],[750,1315],[805,1470],[568,1470]].map(([x,y]) => `${x*fx},${y*fy}`).join(" "));
      footErase.setAttribute("fill", "#000");
      footErase.setAttribute("opacity", "1");
      footMask.appendChild(footErase);
    }
    svg.appendChild(footMask);
    state.footErase = footErase;
    state.slices = [];
    regions.forEach((region, i) => {
      const clip = document.createElementNS(NS, "clipPath");
      clip.setAttribute("id", `${id}-clip${i}`);
      if (region.kind === "arm") {
        const poly = document.createElementNS(NS, "polygon");
        poly.setAttribute("points", ARMS[prop][region.arm][region.bone]);
        clip.appendChild(poly);
      } else {
        const rect = document.createElementNS(NS, "rect");
        /* Full padded width, so the drawn tail (left of x = 0) is kept. */
        rect.setAttribute("x", region.x ?? -PAD.l);
        rect.setAttribute("y", region.y);
        rect.setAttribute("width", region.width ?? w + PAD.l + PAD.r);
        rect.setAttribute("height", region.height);
        clip.appendChild(rect);
      }
      svg.appendChild(clip);
      const g = document.createElementNS(NS, "g");
      g.setAttribute("clip-path", `url(#${id}-clip${i})`);
      const clone = pose.cloneNode(true);
      if (region.kind === "body") {
        /* Erase the arms from the body layer (mask), over a coat patch
           shaped like the torso, so moving arms leave no ghost and
           the coat shows behind them. Arm sprites draw on top. */
        const blur = document.createElementNS(NS, "filter");
        blur.setAttribute("id", `${id}-patchblur`);
        blur.setAttribute("x", "-20%"); blur.setAttribute("y", "-20%");
        blur.setAttribute("width", "140%"); blur.setAttribute("height", "140%");
        const fe = document.createElementNS(NS, "feGaussianBlur");
        fe.setAttribute("stdDeviation", "7");
        blur.appendChild(fe);
        svg.appendChild(blur);
        for (const armName of ["rack", "prop"]) {
          const patch = document.createElementNS(NS, "polygon");
          patch.setAttribute("points", ARMS[prop][armName].patch);
          patch.setAttribute("fill", "#F7FBFD");
          patch.setAttribute("filter", `url(#${id}-patchblur)`);
          g.appendChild(patch);
        }
        const masked = document.createElementNS(NS, "g");
        masked.setAttribute("mask", `url(#${id}-bodymask)`);
        masked.appendChild(clone);
        g.appendChild(masked);
      } else if (region.kind === "foot") {
        const masked = document.createElementNS(NS, "g");
        masked.setAttribute("mask", `url(#${id}-footmask)`);
        masked.appendChild(clone);
        g.appendChild(masked);
      } else {
        g.appendChild(clone);
      }
      svg.appendChild(g);
      state.slices.push({ g, ...region });
    });
    state.lids = [...svg.querySelectorAll(".dr-slug-lid")];
    art.replaceChildren(svg);
  }

  async function hold(name) {
    if (!(name in DR_SLUG_PROPS)) {
      throw new Error(`Dr. Slug cannot hold "${name}". Props: ${Object.keys(DR_SLUG_PROPS).join(", ")}`);
    }
    const svgText = await loadSvg(new URL(DR_SLUG_PROPS[name], assetBase).href);
    if (state.destroyed) return api;
    buildSlices(svgText, name);
    state.propPop = state.prop ? 1 : 0; // pop on swap, not first render
    if (state.prop) {
      /* Keep the body where it was when the footprint changes (the
         flask pose's tail extends his box to the left). */
      state.x += POSE_ART[name].left * unit(name) - POSE_ART[state.prop].left * unit(state.prop);
    }
    state.prop = name;
    const [pw, ph] = POSE_SIZE[name];
    const PAD = padFor(name);
    wrap.style.width = `${Math.round((pw + PAD.l + PAD.r) * unit(name))}px`;
    wrap.style.height = `${Math.round((ph + PAD.t + PAD.b) * unit(name))}px`;
    wrap.style.bottom = `${Math.round(-PAD.b * unit(name))}px`;
    state.x = clamp(state.x, 0, maxX());
    return api;
  }

  function startMoving() {
    if (!state.moving && Math.abs(state.velSmooth) < 4 && !reduced) {
      state.anticipation = 0.28; // crouch-and-stretch before launch
    }
    state.moving = true;
  }
  function glideTo(x) {
    state.target = clamp(x <= 1 ? x * maxX() : x, 0, maxX());
    state.patrol = false;
    startMoving();
    return api;
  }
  function move(dir = 1, speed = opts.speed) {
    state.dir = dir < 0 ? -1 : 1;
    state.speed = speed;
    state.target = null;
    state.patrol = false;
    startMoving();
    return api;
  }
  function stop() { state.moving = false; state.target = null; state.patrol = false; return api; }
  function patrol(on = true) {
    state.patrol = on && !reduced;
    if (state.patrol) startMoving(); else state.moving = false;
    state.target = null;
    return api;
  }
  function wave() { state.waveStart = state.t; state.waveUntil = state.t + 2.6; return api; }
  function blink() { if (state.blinkStart < 0) { state.blinkStart = state.t; state.doubleBlink = false; } return api; }
  function destroy() {
    state.destroyed = true;
    cancelAnimationFrame(raf);
    wrap.remove();
  }

  const api = {
    hold, glideTo, move, stop, patrol, wave, blink, destroy,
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
        if (Math.abs(dx) < 3) {
          state.x = state.target; state.target = null; state.moving = false;
          state.settleVel = -2.6; state.velSmooth = 0;
        }
        else state.dir = dx > 0 ? 1 : -1;
      }
      if (state.moving && state.anticipation > 0) {
        state.anticipation = Math.max(0, state.anticipation - dt);
        if (state.target !== null) {
          state.dir = state.target >= state.x ? 1 : -1;
        }
      } else if (state.moving) {
        state.phase += dt * (state.speed / 26) * Math.PI;
        const surge = Math.pow(Math.max(0, Math.sin(state.phase)), 1.6);
        /* Slow-in near the target: ease by remaining distance. */
        const approach = state.target !== null
          ? clamp(Math.sqrt(Math.abs(state.target - state.x) / 160), 0.22, 1) : 1;
        const targetVel = state.dir * state.speed * (0.30 + 1.9 * surge) * approach;
        /* Acceleration smoothing: mass, not instant velocity. */
        const rate = Math.abs(targetVel) > Math.abs(state.velSmooth) ? 2.6 : 4.5;
        state.velSmooth = lerp(state.velSmooth, targetVel, clamp(dt * rate, 0, 1));
        vel = state.velSmooth;
        state.x += vel * dt;
        if (state.x <= 0 || state.x >= maxX()) {
          state.x = clamp(state.x, 0, maxX());
          if (state.patrol) {
            state.dir *= -1;
            state.anticipation = 0.18; // pause, gather, turn
            state.velSmooth = 0;
          } else if (state.target === null) {
            state.moving = false;
            state.settleVel = -2.2; // squash-settle on arrival
          }
        }
      }
    } else {
      state.phase = lerp(state.phase, Math.round(state.phase / Math.PI) * Math.PI, dt * 2);
      state.velSmooth = lerp(state.velSmooth, 0, clamp(dt * 6, 0, 1));
    }
    /* Settle spring: damped oscillation after stopping. */
    state.settleVel += (-state.settle * 90 - state.settleVel * 9) * dt;
    state.settle += state.settleVel * dt;
    const stride = Math.sin(state.phase);
    const movingAmt = clamp(Math.abs(vel) / Math.max(1, state.speed), 0, 1.4);
    const stretch = stride * movingAmt;

    state.propPop = Math.max(0, state.propPop - dt * 3.2);
    const pop = 1 + Math.sin(Math.min(1, state.propPop) * Math.PI) * 0.05;
    const waving = t < state.waveUntil;
    /* Wave is a keyframed arm clip (see arm code); the body only
       adds a small head-tilt toward the wave and a gentle bounce. */
    const waveEnv = waving ? Math.sin(clamp((t - state.waveStart) / 2.6, 0, 1) * Math.PI) : 0;
    const waveTilt = waveEnv * 1.6;
    const waveHop = waveEnv * -height * 0.006;

    /* Idle life: breathing + sway, fading out while moving. */
    const idleAmt = idleOn ? clamp(1 - movingAmt, 0, 1) : 0;
    const breathe = Math.sin(t * 1.7) * 0.004 * idleAmt;
    const sway = Math.sin(t * 0.9) * 0.35 * idleAmt;

    /* Pose x = POSE_ART.left sits at state.x; the box starts MARGIN before it. */
    wrap.style.transform = `translateX(${state.x - MARGIN * unit(state.prop || opts.prop)}px)`;
    const antic = state.anticipation > 0
      ? Math.sin((0.28 - state.anticipation) / 0.28 * Math.PI) : 0;
    const sx = (state.dir < 0 ? -1 : 1) *
      (1 + stretch * 0.045 + antic * 0.03 - state.settle * 0.012) * pop;
    const sy = (1 - Math.abs(stretch) * 0.022 + breathe
      - antic * 0.035 + state.settle * 0.016) * pop;
    const banking = clamp(state.velSmooth / Math.max(1, state.speed), -1.4, 1.4) * 1.1;
    const lean = stretch * 2.0 + waveTilt + sway + banking
      - antic * state.dir * 2.4;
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

    let blinkDip = 0;
    /* Blinking. */
    if (idleOn && state.blinkStart < 0 && t >= state.nextBlink) {
      state.blinkStart = t;
      state.doubleBlink = Math.random() < 0.22;
      state.nextBlink = t + 2.6 + Math.random() * 2.8;
    }
    if (state.blinkStart >= 0) {
      /* Asymmetric blink: 70ms close, brief hold, 160ms open.
         Occasionally a double blink. */
      const bt = t - state.blinkStart;
      const total = state.doubleBlink ? 0.62 : 0.30;
      if (bt >= total) {
        state.blinkStart = -1;
        for (const lid of state.lids) lid.setAttribute("transform", "translate(0 -142)");
      } else {
        const phase = state.doubleBlink && bt > 0.31 ? bt - 0.31 : bt;
        let close;
        if (phase < 0.07) close = phase / 0.07;
        else if (phase < 0.14) close = 1;
        else close = Math.max(0, 1 - (phase - 0.14) / 0.16);
        close = close * close * (3 - 2 * close); // smoothstep
        blinkDip = close;
        for (const lid of state.lids) {
          lid.setAttribute("transform",
            `translate(0 ${(-142 * (1 - close)).toFixed(1)})`);
        }
      }
    }

    /* Slice animation: foot ripple + head lag. Offsets are in pose
       units; zero when still, so the static pose is exact. */
    const [pw, ph] = POSE_SIZE[state.prop || opts.prop];
    for (const slice of state.slices) {
      if (slice.kind === "foot") {
        /* Worm crawl: peristaltic wave traveling head-to-tail.
           Upper bands barely move (head leads, steady), amplitude
           grows toward the tail which lags and pulls up behind.
           A slight arch (dy) rides the same wave. */
        const depth = slice.band / Math.max(1, slice.bands - 1); // 0 midriff, 1 tail
        const wavePhase = state.phase * 2 - depth * 3.4;
        const amp = 3 + depth * depth * 17;
        /* Tail trails out behind him (to the left when facing right):
           a leftward bias growing toward the tail, strongest as the
           wave contracts, so the tail stretches back then pulls up. */
        const trail = depth * depth * 30 * (0.55 + 0.45 * Math.sin(wavePhase - 1.2));
        const dx = (Math.sin(wavePhase) * amp - trail) * movingAmt;
        const dy = -Math.max(0, Math.cos(wavePhase)) * (1 + depth * 5) * movingAmt;
        /* The rear foot hump is the tail coiled up: as the tail
           extends, the lowest bands uncoil — flatten toward the
           ground and stretch back, feeding length into the tail. */
        const drawnTail = POSE_ART[state.prop || opts.prop].tail;
        const uncoil = drawnTail ? 0
          : Math.pow(Math.max(0, depth - 0.4) / 0.6, 1.6) * state.tailAmt;
        /* One tail only: the artwork's coiled humps fade out as the
           ribbon tail extends, so he doesn't sprout three tails. */
        slice.g.setAttribute("opacity", "1");
        slice.g.setAttribute("transform",
          `translate(${(dx - uncoil * 105).toFixed(2)} ${(dy + uncoil * 16).toFixed(2)})`);
      } else if (slice.kind === "arm") {
        /* Independent two-bone arms. Shoulder swings with lag behind
           the stride; the elbow counter-bends so the held prop stays
           steadier than the body (hand stabilization). The forearm
           sprite is translated to follow the elbow as the upper arm
           rotates — a real kinematic chain, not a rigid slice. */
        const arm = ARMS[state.prop || opts.prop][slice.arm];
        const isProp = slice.arm === "prop";
        let shoulderRot, elbowRot;
        if (isProp) {
          const pm = PROP_MOTION[state.prop || opts.prop];
          shoulderRot = Math.sin(state.phase - pm.lag) * pm.shoulderAmp * movingAmt
            + Math.sin(t * 1.7 - 0.8) * 1.0 * idleAmt;
          elbowRot = Math.sin(state.phase - pm.lag - 0.6) * pm.elbowAmp * movingAmt
            + Math.sin(t * 1.7 - 1.3) * -1.6 * idleAmt;
          if (waving) {
            /* Stick-figure wave, keyframed on the joints:
               anticipate (dip) -> raise (shoulder lifts upper arm to
               near-horizontal, elbow bends forearm vertical) -> wave
               (oscillation lives at the elbow, shoulder nearly still,
               slight lag) -> lower. Angles are deltas from bind pose. */
            const wt = t - state.waveStart;
            const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
            const raise = smooth((wt - 0.28) / 0.52) * (1 - smooth((wt - 2.02) / 0.52));
            const anticipate = Math.sin(clamp(wt / 0.28, 0, 1) * Math.PI) * (wt < 0.28 ? 1 : 0);
            const osc = wt > 0.80 && wt < 2.02
              ? Math.sin((wt - 0.80) * Math.PI * 2 * 1.4) : 0;
            const oscEnv = smooth((wt - 0.80) / 0.18) * (1 - smooth((wt - 1.84) / 0.18));
            shoulderRot = shoulderRot * (1 - raise)
              + raise * pm.waveRaise + anticipate * 6
              + osc * oscEnv * 3;            // shoulder barely moves
            elbowRot = elbowRot * (1 - raise)
              + raise * pm.waveBend + anticipate * -8
              + osc * oscEnv * pm.waveOsc;   // wave lives at the elbow
          }
        } else {
          shoulderRot = Math.sin(state.phase - 0.6) * 1.6 * movingAmt
            + Math.sin(t * 1.7 - 0.4) * 0.5 * idleAmt;
          elbowRot = Math.sin(state.phase - 1.1) * -2.6 * movingAmt
            + Math.sin(t * 1.7 - 0.9) * -0.8 * idleAmt;
        }
        if (slice.bone === "upper") {
          slice.g.setAttribute("transform",
            `rotate(${shoulderRot.toFixed(3)} ${arm.shoulder[0]} ${arm.shoulder[1]})`);
        } else {
          const a = shoulderRot * Math.PI / 180;
          const dx = arm.elbow[0] - arm.shoulder[0];
          const dy = arm.elbow[1] - arm.shoulder[1];
          const ex = arm.shoulder[0] + dx * Math.cos(a) - dy * Math.sin(a);
          const ey = arm.shoulder[1] + dx * Math.sin(a) + dy * Math.cos(a);
          slice.g.setAttribute("transform",
            `translate(${(ex - arm.elbow[0]).toFixed(2)} ${(ey - arm.elbow[1]).toFixed(2)}) ` +
            `rotate(${(shoulderRot + elbowRot).toFixed(3)} ${arm.elbow[0]} ${arm.elbow[1]})`);
        }
      } else if (slice.kind === "head") {
        const lag = Math.sin(state.phase - 0.9) * movingAmt * 1.6
          + Math.sin(t * 0.9 - 0.6) * 0.5 * idleAmt + blinkDip * 0.7;
        const neckX = pw * 0.42, neckY = ph * 0.30;
        slice.g.setAttribute("transform",
          `rotate(${lag.toFixed(3)} ${neckX.toFixed(0)} ${neckY.toFixed(0)})`);
      }
    }

    /* Tail secondary motion: spring-damper chain. Each joint springs
       toward its clip target (rest <-> extended by crawl amount,
       plus the peristaltic wave traveling down the chain) with
       stiffness falling toward the tip, so the tail lags, overshoots
       and settles like a real tail bone chain. */
    if (state.tailPath && state.tailJoints) {
      state.tailAmt = lerp(state.tailAmt, state.moving ? 1 : 0, clamp(dt * 2.2, 0, 1));
      if (state.footErase) state.footErase.setAttribute("opacity", "1"); // front foot removed from drawing
      const tsx = pw / 898, tsy = ph / 1453;
      const joints = state.tailJoints;
      for (let i = 1; i < joints.length; i++) {
        const depth = i / (joints.length - 1);
        const wave = Math.sin(state.phase * 2 - depth * 3.4) * 26 * depth * state.tailAmt;
        const tx = lerp(TAIL.rest[i][0], TAIL.extended[i][0], state.tailAmt) * tsx;
        const ty = (lerp(TAIL.rest[i][1], TAIL.extended[i][1], state.tailAmt)
          - Math.max(0, Math.cos(state.phase * 2 - depth * 3.4)) * 20 * depth * state.tailAmt) * tsy;
        const stiff = 90 * (1 - depth * 0.65);
        const damp = 2 * Math.sqrt(stiff) * 0.72;
        const v = state.tailVel[i];
        v[0] += ((tx + wave * tsx - joints[i][0]) * stiff - v[0] * damp) * dt;
        v[1] += ((ty - joints[i][1]) * stiff - v[1] * damp) * dt;
        joints[i][0] += v[0] * dt;
        joints[i][1] += v[1] * dt;
      }
      joints[0] = [TAIL.rest[0][0] * tsx, TAIL.rest[0][1] * tsy];
      /* Skin: tapered ribbon through the joints. */
      const left = [], right = [];
      for (let i = 0; i < joints.length; i++) {
        const a = joints[Math.max(0, i - 1)], b = joints[Math.min(joints.length - 1, i + 1)];
        let nx = -(b[1] - a[1]), ny = b[0] - a[0];
        const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
        const half = TAIL.widths[i] * tsx / 2;
        left.push([joints[i][0] + nx * half, joints[i][1] + ny * half]);
        right.push([joints[i][0] - nx * half, joints[i][1] - ny * half]);
      }
      const smoothPath = (pts) => {
        let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
          d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
        }
        const last = pts[pts.length - 1];
        return d + ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
      };
      state.tailPath.setAttribute("d",
        smoothPath(left) + " " + smoothPath(right.reverse()).replace(/^M/, "L") + " Z");
      state.tailPath.setAttribute("opacity", "0"); // center body is the tail; no added ribbon
    }

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return api;
}

if (typeof window !== "undefined") {
  window.DrSlug = { createDrSlug, props: DR_SLUG_PROPS };
}
export default createDrSlug;
