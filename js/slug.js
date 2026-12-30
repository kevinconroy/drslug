/* Everything about Dr. Slug lives here: the big drawing on the first screen, the small one that crawls as the timer, how they move, and their moods.
   The drawing is the traced figure in js/slugart.js (built from assets/dr-slug.svg by tools/make_slug_art.py). This file rigs it like a
   2D game character: the figure is cut into parts with clip paths and each part hangs on a bone.

     ground ─ root ─ torso ─ neck ─ head ─ stalk A, stalk B (springs)
                       │       ├─ shoulder.L ─ elbow.L ─ rack ─ three test tubes (springs, liquid stays level)
                       │       └─ shoulder.R ─ elbow.R ─ flask (liquid stays level)
                       └─ tail.1 … tail.7 (drawn here, bent by its bones)

   Primary motion is keyed (crawl cycle, breathing, hop, cheer); the stalks, tubes and liquids are springs that lag, overshoot and settle.

     SLUG.mount({ hero, track })   puts the big one in an SVG group and the small one in a box
     SLUG.mood('hop' | 'sad' | 'nap' | '')
     SLUG.crawl(0 to 1, { go, flag })   how far along he is, whether he's moving, and what's written at the finish line
     SLUG.rest()                   stand still at the start: nobody is being timed
     SLUG.hero(svg)                the big one, anywhere (a 200 by 180 box)
     SLUG.cheer(svg, stars, still) how he celebrates 1, 2 or 3 stars */
(function (root) {
  const NS = 'http://www.w3.org/2000/svg', D2R = Math.PI / 180;

  /* ---------- rig geometry, in the art's units: body 0 to 898, tail to x = -500, ground y = 1463 ---------- */
  const R = {
    ground: [470, 1462],
    torso: [520, 1300],                      // the torso leans and breathes around the top of the foot
    neck: [375, 650],
    head: { clip: '230,0 905,0 905,538 700,543 520,558 486,575 483,650 375,657 262,650 228,602',
            hole: '230,0 905,0 905,538 700,543 520,532 486,548 483,620 375,626 262,620 228,574' },
    stalkA: { pivot: [413, 296], clip: '360,335 452,272 472,236 560,110 668,62 668,-6 515,-6 420,120 330,200',
              hole: '377,313 469,250 472,236 560,110 668,62 668,-6 515,-6 420,120 330,200' },
    stalkB: { pivot: [516, 268], clip: '452,270 600,212 720,166 750,157 806,188 842,236 806,268 700,229 585,273',
              hole: '480,265 600,212 720,166 750,157 806,188 842,236 806,268 700,229 613,268' },
    eyes: [[495, 357], [610, 357]],
    rack: { shoulder: [235, 720], elbow: [185, 1000],
            upper: '150,690 284,712 286,860 292,1050 135,1030', patch: '150,690 260,710 255,1010 135,1030',
            fore: '168,921 250,924 300,931 462,946 478,1000 478,1138 186,1138' },
    flask: { shoulder: [545, 690], elbow: [665, 905],
             upper: '505,640 620,690 735,875 655,950 520,790', patch: '505,640 620,690 735,875 700,925 560,900 500,760',
             fore: '630,780 700,545 905,545 905,860 705,925' },
    /* Test tubes: slot on the rack shelf, height above it, liquid depth, colour. */
    tubes: [{ at: [272, 939], h: 73, fill: 27, c: '#42C452', hole: '244,862 300,862 300,941 244,935' },
            { at: [333, 946], h: 72, fill: 27, c: '#3DB4E8', hole: '307,871 359,871 359,949 307,943' },
            { at: [398, 954], h: 67, fill: 20, c: '#C047B0', hole: '371,883 427,883 427,957 371,951' }],
    flaskInside: { tf: 'translate(700 690) scale(.025 -.025) translate(0 -6800)', surface: [796, 736],
      d: 'M2485 6788c-2-7-38-110-79-228-136-395-373-1034-701-1890-92-239-207-543-257-675-49-132-177-467-283-745-446-1164-449-1173-410-1463 116-870 827-1092 3150-983 759 35 1318 86 1885 171 973 146 1375 452 1375 1045 0 332-65 489-715 1745-119 231-297 575-395 765-488 947-446 896-773 911-721 32-1011 287-1062 931-13 168-11 164-67 173-90 13-195 74-330 192l-72 63-631 0c-495 0-632-3-635-12z' },
    /* Tail outline, back band, foot fringe and spots (same numbers that drew assets/dr-slug.svg). */
    tail: {
      spine: [[300, 1345], [120, 1345], [-40, 1350], [-190, 1350], [-320, 1338], [-405, 1310], [-455, 1272], [-476, 1212]],
      top: [[205, 1205], [140, 1224], [40, 1244], [-80, 1262], [-200, 1275], [-300, 1280], [-380, 1274], [-432, 1258], [-466, 1234], [-478, 1196]],
      bot: [[-478, 1196], [-480, 1246], [-458, 1302], [-410, 1350], [-330, 1394], [-200, 1428], [-40, 1448], [120, 1458], [300, 1460], [450, 1450], [540, 1428], [592, 1393], [625, 1340], [640, 1270], [641, 1180], [627, 1100], [600, 1030]],
      band: [[-478, 1196], [-472, 1238], [-430, 1290], [-360, 1318], [-250, 1325], [-120, 1312], [20, 1290], [110, 1262], [170, 1236], [200, 1212], [215, 1198]],
      fringe: [[-478, 1262], [-452, 1312], [-402, 1356], [-325, 1390], [-200, 1414], [-40, 1430], [120, 1438], [300, 1440], [450, 1432], [535, 1412], [585, 1384], [620, 1336], [640, 1290]],
      spots: [[-430, 1275, 6, 3], [-350, 1298, 13, 5.5], [-290, 1304, 5, 2.5], [-210, 1300, 9, 4], [-150, 1293, 4, 2], [-90, 1287, 17, 6.5], [-20, 1281, 6, 3], [50, 1265, 12, 5], [110, 1250, 5, 2.5]],
    },
    box: [-505, -12, 1418, 1480],          // everything he can reach, for fitting him in a frame
  };

  /* ---------- small helpers ---------- */
  const el = (tag, attrs = {}, parent) => { const n = root.document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const pts = s => s.split(' ').map(p => p.split(',').map(Number));
  const shrink = (s, k) => { const p = pts(s), cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length; return p.map(([x, y]) => `${(cx + (x - cx) * k).toFixed(1)},${(cy + (y - cy) * k).toFixed(1)}`).join(' '); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const rot = (a, [x, y]) => `rotate(${a.toFixed(3)} ${x} ${y})`;
  /* Catmull-Rom through points, as cubic Béziers. */
  function curve(p, first = true) {
    let d = first ? `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}` : '';
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
    }
    return d;
  }
  /* A damped spring: it chases its target, overshoots a little and settles. */
  const spring = (k, c) => ({ x: 0, v: 0, k, c });
  function step(s, target, dt) { s.v += (s.k * (target - s.x) - s.c * s.v) * dt; s.x += s.v * dt; }

  /* Tail skinning: every outline point is pinned to the spine by (bone, t along it, offset from it). */
  const T = R.tail, BONES = T.spine.length - 1, REST = [];
  for (let i = 0; i < BONES; i++) { const [ax, ay] = T.spine[i], [bx, by] = T.spine[i + 1]; REST.push({ len: Math.hypot(bx - ax, by - ay), ang: Math.atan2(by - ay, bx - ax) }); }
  function pin([x, y]) {
    let best = null;
    for (let i = 0; i < BONES; i++) {
      const [ax, ay] = T.spine[i], { len, ang } = REST[i], ux = Math.cos(ang), uy = Math.sin(ang);
      let t = ((x - ax) * ux + (y - ay) * uy) / len; const tc = i === 0 ? Math.min(t, 1) : i === BONES - 1 ? Math.max(t, 0) : clamp(t, 0, 1);
      const px = ax + ux * tc * len, py = ay + uy * tc * len, dist = Math.hypot(x - px, y - py);
      if (!best || dist < best.dist) best = { i, t, n: (x - ax) * -uy + (y - ay) * ux, dist };
    }
    return best;
  }
  const PINS = { top: T.top.map(pin), bot: T.bot.map(pin), band: T.band.map(pin), fringe: T.fringe.map(pin), spots: T.spots.map(s => pin(s)) };

  let uid = 0;
  const live = new Set();

  /* ---------- one rigged Dr. Slug inside an SVG group ---------- */
  function rig(host, fit) {
    const id = `ds${++uid}`, A = root.SLUG_ART;
    const g = el('g', { class: 'drslug' }, host);
    const defs = el('defs', {}, g);
    defs.innerHTML = A.defs.replace(/drslug-/g, `${id}-`) + `<g id="${id}-art">${A.body.replace(/drslug-/g, `${id}-`)}</g>`;
    const ref = () => { const u = el('use'); u.setAttribute('href', `#${id}-art`); return u; };
    const clip = (name, shape) => { const c = el('clipPath', { id: `${id}-${name}` }, defs); if (typeof shape === 'string') el('polygon', { points: shape }, c); else c.appendChild(shape); return `url(#${id}-${name})`; };
    const mask = (name, holes) => { const m = el('mask', { id: `${id}-${name}`, maskUnits: 'userSpaceOnUse', x: -600, y: -100, width: 1700, height: 1700 }, defs); el('rect', { x: -600, y: -100, width: 1700, height: 1700, fill: '#fff' }, m); holes.forEach(h => el('polygon', { points: h, fill: '#000' }, m)); return `url(#${id}-${name})`; };
    const sprite = (parent, clipName, poly, maskUrl) => { const s = el('g', { 'clip-path': clip(clipName, poly) }, parent); const u = ref(); if (maskUrl) { const m = el('g', { mask: maskUrl }, s); m.appendChild(u); } else s.appendChild(u); return s; };

    const tubeHoles = R.tubes.map(t => t.hole);
    const armHoles = [shrink(R.rack.upper, .94), shrink(R.rack.fore, .97), shrink(R.flask.upper, .94), R.flask.fore];   // the flask hand sits on white, so its hole is cut whole
    const top = el('g', {}, g);                         // fit to the frame
    const body = el('g', {}, top);                      // ground squash, hop, surge

    /* Tail: drawn by the rig, behind everything else. */
    const tailG = el('g', {}, body);
    const tailShape = el('path', { id: `${id}-tail` }, defs);
    clip('tailclip', (() => { const u = el('use'); u.setAttribute('href', `#${id}-tail`); return u; })());
    const tailFill = el('use', { fill: '#FFC61A' }, tailG); tailFill.setAttribute('href', `#${id}-tail`);
    const tailIn = el('g', { 'clip-path': `url(#${id}-tailclip)` }, tailG);
    const band = el('path', { fill: '#ECA814' }, tailIn), fringe = el('path', { fill: '#FFE59A' }, tailIn);
    const pedal = el('path', { fill: 'none', stroke: '#F2B53A', 'stroke-width': 13, 'stroke-dasharray': '16 54', 'stroke-linecap': 'round', opacity: 0 }, tailIn);
    const spotG = el('g', { fill: '#7A4F0E', opacity: .7 }, tailIn), spots = T.spots.map(([, , rx, ry]) => el('ellipse', { rx, ry }, spotG));
    const tailLine = el('path', { fill: 'none', stroke: '#1A1A1A', 'stroke-width': 6.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, tailG);

    /* Torso: the whole figure minus the parts that move on their own, over patches that hide the holes. */
    const torso = el('g', {}, body);
    const patch = el('g', { fill: '#F4F8FB' }, torso);
    [R.rack.patch, R.flask.patch].forEach(p => el('polygon', { points: p, filter: `url(#${id}-soft)` }, patch));
    const soft = el('filter', { id: `${id}-soft`, x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs); el('feGaussianBlur', { stdDeviation: 6 }, soft);
    tubeHoles.forEach(h => el('polygon', { points: shrink(h, 1.04), fill: '#FFFFFF' }, torso));
    const torsoMask = mask('torso', [R.head.hole, ...armHoles, ...tubeHoles]);
    const torsoArt = el('g', { mask: torsoMask }, torso); torsoArt.appendChild(ref());

    /* Head, with blinking lids and two eyestalks on springs. */
    const head = el('g', {}, torso);
    sprite(head, 'head', R.head.clip, mask('headm', [R.stalkA.hole, R.stalkB.hole]));
    const lids = R.eyes.map(([cx, cy], i) => {
      const c = el('clipPath', { id: `${id}-eye${i}` }, defs); el('ellipse', { cx, cy, rx: 41, ry: 60 }, c);
      const w = el('g', { 'clip-path': `url(#${id}-eye${i})` }, head), lid = el('g', {}, w);
      el('rect', { x: cx - 48, y: cy - 66, width: 96, height: 132, fill: '#FFC61A' }, lid);
      el('path', { d: `M${cx - 44} ${cy + 60}Q${cx} ${cy + 82} ${cx + 44} ${cy + 60}`, fill: 'none', stroke: '#1A1A1A', 'stroke-width': 7, 'stroke-linecap': 'round' }, lid);
      return lid;
    });
    const stalkA = sprite(head, 'sa', R.stalkA.clip), stalkB = sprite(head, 'sb', R.stalkB.clip);

    /* Lower arm: rack of test tubes. The tubes are drawn here so they can rattle and slosh. */
    const tubeMask = mask('tubes', tubeHoles);
    const rackUp = sprite(torso, 'ru', R.rack.upper, tubeMask);
    const rackFore = el('g', {}, torso);
    const tubes = R.tubes.map((t, i) => {
      const w = el('g', {}, rackFore), tilt = el('g', {}, w), H = t.h;
      el('rect', { x: -22, y: -H + 4, width: 44, height: H + 6, rx: 3, fill: '#F2F7FA', stroke: '#1A1A1A', 'stroke-width': 6 }, tilt);
      const ci = el('clipPath', { id: `${id}-tube${i}` }, defs); el('rect', { x: -19, y: -H + 7, width: 38, height: H + 2 }, ci);
      const inner = el('g', { 'clip-path': `url(#${id}-tube${i})` }, tilt);
      el('rect', { x: -19, y: -H + 7, width: 9, height: H, fill: '#D3E2EE' }, inner);
      const liquid = el('g', {}, inner); el('rect', { x: -40, y: -t.fill, width: 80, height: 60, fill: t.c }, liquid);
      el('rect', { x: -40, y: -t.fill - 1, width: 80, height: 5, fill: '#fff', opacity: .28 }, liquid);
      const bubbles = [0, 1, 2].map(() => el('circle', { r: 0, fill: '#fff', opacity: 0 }, inner));
      el('path', { d: `M-11 ${-H + 16}V-10`, stroke: '#fff', 'stroke-width': 4.5, 'stroke-linecap': 'round', opacity: .9 }, tilt);
      el('rect', { x: -26, y: -H - 3, width: 52, height: 10, rx: 4, fill: '#F2F7FA', stroke: '#1A1A1A', 'stroke-width': 5.5 }, tilt);
      return { ...t, w, tilt, liquid, bubbles, s: spring(150 + i * 40, 7 + i), slosh: spring(90, 5), seed: i * 1.7 };
    });
    sprite(rackFore, 'rf', R.rack.fore, tubeMask);

    /* Upper arm: the flask, with liquid that stays level. */
    const flaskUp = sprite(torso, 'fu', R.flask.upper);
    const flaskFore = el('g', {}, torso);
    sprite(flaskFore, 'ff', R.flask.fore);
    const fi = R.flaskInside, fin = el('path', { d: fi.d, transform: fi.tf });
    const flaskIn = el('g', { 'clip-path': clip('fin', fin) }, flaskFore), flaskLow = el('g', { 'clip-path': clip('flow', '640,702 960,702 960,900 640,900') }, flaskIn);
    el('rect', { x: 640, y: 702, width: 320, height: 200, fill: '#D3E2EE' }, flaskLow);
    const flaskLiq = el('g', {}, flaskLow);
    el('rect', { x: 600, y: fi.surface[1], width: 400, height: 260, fill: '#3DB4E8' }, flaskLiq);
    el('rect', { x: 600, y: fi.surface[1] - 1, width: 400, height: 6, fill: '#fff', opacity: .3 }, flaskLiq);
    const fBubbles = [0, 1, 2, 3].map(() => el('circle', { r: 0, fill: '#fff', opacity: 0 }, flaskLow));
    el('path', { d: 'M774 760c-8 18-14 38-18 58', fill: 'none', stroke: '#fff', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: .75 }, flaskLow);

    /* Sleep "z"s, for napping. */
    const zz = el('g', { fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0 }, body);
    const zs = [0, 1, 2].map(() => { const z = el('g', {}, zz); el('path', { d: 'M-22 -22h44l-44 44h44', stroke: '#fff', 'stroke-width': 22 }, z); el('path', { d: 'M-22 -22h44l-44 44h44', stroke: '#003c6c', 'stroke-width': 10 }, z); return z; });

    /* ---------- state ---------- */
    const st = {
      t: Math.random() * 10, phase: 0, go: 0, moving: false, mood: '', moodT: 0,
      hop: -1, hopK: 1, wave: -1, blinkAt: 1.5 + Math.random() * 2, blinkT: -1, nod: 0,
      head: spring(70, 9), sa: spring(38, 4.2), sb: spring(44, 4.8), lean: 0, leanV: 0, bob: 0, bobV: 0, foreV: 0, foreA: 0, droop: 0,
      flaskSlosh: spring(60, 3.2), gain: fit && fit.gain || 1,
    };
    if (fit && fit.box) top.setAttribute('transform', fit.box);

    function tailPose(stretch, wave, lift) {
      /* Forward kinematics down the spine; each bone adds its wave angle. */
      const J = [T.spine[0].slice()], U = [], L = [];
      let ang = 0;
      for (let i = 0; i < BONES; i++) {
        ang += (i ? REST[i].ang - REST[i - 1].ang : REST[0].ang) + wave[i];   // angles accumulate down the chain
        const len = REST[i].len * stretch;
        J.push([J[i][0] + Math.cos(ang) * len, J[i][1] + Math.sin(ang) * len]);
      }
      for (let i = 1; i <= BONES; i++) J[i][1] -= lift[i];              // the foot wave lifts each joint off the ground
      for (let i = 0; i < BONES; i++) { const dx = J[i + 1][0] - J[i][0], dy = J[i + 1][1] - J[i][1], l = Math.hypot(dx, dy); U.push([dx / l, dy / l]); L.push(l); }
      const place = p => {
        const i = p.i, t = p.t, u = U[i];
        let nx = -u[1], ny = u[0];
        const nb = t > .7 && i < BONES - 1 ? U[i + 1] : t < .3 && i > 0 ? U[i - 1] : null;
        if (nb) { const w = t > .7 ? (t - .7) / .6 : (.3 - t) / .6; nx = nx * (1 - w) - nb[1] * w; ny = ny * (1 - w) + nb[0] * w; const l = Math.hypot(nx, ny); nx /= l; ny /= l; }
        return [J[i][0] + u[0] * t * L[i] + nx * p.n, J[i][1] + u[1] * t * L[i] + ny * p.n];
      };
      const top = PINS.top.map(place), bot = PINS.bot.map(place);
      const outline = curve(top) + curve(bot, false);
      tailShape.setAttribute('d', outline + 'L300 1030Z');
      tailLine.setAttribute('d', outline);
      const b = PINS.band.map(place); band.setAttribute('d', curve(b) + 'L230 1020L-560 1020L-560 1190Z');
      const f = PINS.fringe.map(place); fringe.setAttribute('d', curve(f) + 'L690 1290L690 1500L-560 1500L-560 1262Z');
      pedal.setAttribute('d', curve(f.map(([x, y]) => [x, y + 9])));
      PINS.spots.forEach((p, k) => { const [x, y] = place(p); spots[k].setAttribute('cx', x.toFixed(1)); spots[k].setAttribute('cy', y.toFixed(1)); });
    }

    function frame(dt) {
      st.t += dt; const t = st.t, calm = still();
      st.go += ((st.moving && !calm ? 1 : 0) - st.go) * Math.min(1, dt * 3);
      const go = st.go, idle = calm ? 0 : 1 - go;
      const speed = st.mood === 'nap' ? .35 : 1;
      if (go > .01) st.phase += dt * 2 * Math.PI / .95 * speed;
      const u = st.phase;

      /* Crawl cycle keys (stick-figure poses): compress → reach (front surges, tail stretches, body rises) → pull (tail catches up). */
      /* e runs 0 to 1 over one stride: gather (0) → push, a hump runs up the tail (0 to .45) → reach, front surges (.45) → settle, tail pulls in (.6 to 1).
         Fast out, slow back: the reach eases out quickly, the pull drags. */
      const e = (u / (2 * Math.PI)) % 1, G = st.gain;
      const reach = e < .6 ? smooth((e - .04) / .42) : 1 - smooth((e - .6) / .4);
      const surge = reach * 78 * G * go;                         // front slides ahead, the tail tip stays planted
      const tailLen = 820, stretch = 1 + surge / tailLen;
      const leanKey = (reach - .35) * 3.4 * G * go;                 // leans into the reach, rocks back to gather
      const bobKey = -Math.sin(Math.PI * clamp((e - .04) / .56, 0, 1)) * 12 * G * go;
      const humpAt = 1 - clamp(e / .48, 0, 1), humpH = (e < .52 ? 1 : 0) * 30 * G * go;   // hump travels tip → body
      const breath = Math.sin(t * (st.mood === 'nap' ? 1.1 : 1.9)) * idle;

      /* Hop: anticipation squash, stretch up, hang, land squash. */
      let hopY = 0, hopSx = 1, hopSy = 1, hopTail = 0;
      if (st.hop >= 0) {
        const h = (t - st.hop) / .62;
        if (h >= 1) st.hop = -1;
        else if (h < .18) { const k = Math.sin(h / .18 * Math.PI / 2); hopSy = 1 - .12 * k; hopSx = 1 + .08 * k; }
        else if (h < .78) { const k = (h - .18) / .6; hopY = -Math.sin(k * Math.PI) * 230 * st.hopK; const s = Math.cos(k * Math.PI) * .08; hopSy = 1 + s; hopSx = 1 - s * .6; hopTail = -Math.cos(k * Math.PI) * .9; }   // tail trails: down going up, up coming down
        else { const k = Math.sin((h - .78) / .22 * Math.PI); hopSy = 1 - .1 * k; hopSx = 1 + .07 * k; }
      }
      /* Wave/cheer: raise the flask, wave it at the elbow. */
      let wRaise = 0, wOsc = 0;
      if (st.wave >= 0) {
        const w = t - st.wave;
        if (w > 2.4) st.wave = -1;
        wRaise = smooth(w / .35) * (1 - smooth((w - 1.95) / .4));
        wOsc = Math.sin(w * Math.PI * 2 * 1.5) * smooth((w - .3) / .2) * (1 - smooth((w - 1.8) / .2));
      }

      /* Body lean and bob have mass: they chase the keys. */
      const prevLean = st.lean, prevBob = st.bob;
      st.leanV += ((leanKey + Math.sin(t * .9) * .6 * idle) - st.lean) * 90 * dt - st.leanV * 14 * dt; st.lean += st.leanV * dt;
      st.bobV += (bobKey - st.bob) * 160 * dt - st.bobV * 18 * dt; st.bob += st.bobV * dt;
      const leanVel = (st.lean - prevLean) / Math.max(dt, 1e-3), bobVel = (st.bob - prevBob) / Math.max(dt, 1e-3);
      const hopVel = st.hop >= 0 ? Math.cos(clamp((t - st.hop - .11) / .37, 0, 1) * Math.PI) * 3 : 0;

      /* Mood targets. */
      const droopT = st.mood === 'sad' ? 1 : st.mood === 'nap' ? 1.25 : 0;
      st.droop += (droopT - st.droop) * Math.min(1, dt * 4);

      /* Head lags the torso (overlapping action); stalks lag the head and flop (follow-through). */
      st.head.v += -leanVel * .55 * dt * 60 * .016 + bobVel * .004;
      step(st.head, st.droop * 7 + breath * .6 + st.nod, dt);
      const headVel = st.head.v;
      st.sa.v += -headVel * .9 * dt * 60 * .016 * 6 - bobVel * .02 - hopVel * .9 * dt * 60;
      st.sb.v += -headVel * .8 * dt * 60 * .016 * 6 - bobVel * .016 - hopVel * .7 * dt * 60;
      step(st.sa, st.droop * 26 + Math.sin(t * 1.3) * 1.6 * idle, dt);
      step(st.sb, st.droop * 20 + Math.sin(t * 1.1 + 1) * 1.8 * idle, dt);

      /* Arms. The flask elbow counter-bends so the flask stays upright (hand stabilization). */
      const rackSh = Math.sin(u - .7) * 2 * go + Math.sin(t * 1.9 - .5) * .5 * idle;
      const rackEl = Math.sin(u - 1.3) * -3 * go + Math.sin(t * 1.9 - 1) * -.7 * idle + (st.mood === 'nap' ? 4 : 0) * st.droop;
      const flSh = Math.sin(u - 1.1) * 2.6 * go + Math.sin(t * 1.9 - .8) * .8 * idle - wRaise * 14 + wOsc * 2;
      const flEl = -flSh * .85 - st.lean * .9 - wRaise * 7 + wOsc * 9 + (st.mood === 'nap' ? 8 : 0) * st.droop;
      const foreAng = st.lean + rackSh + rackEl, foreVel = (foreAng - st.foreA) / Math.max(dt, 1e-3); st.foreA = foreAng;

      /* Blink: fast close, short hold, slower open; sometimes twice. Asleep: lids shut. */
      let lid = st.mood === 'nap' ? 1 : st.mood === 'sad' ? .38 : 0;
      if (!calm && t >= st.blinkAt && st.blinkT < 0) { st.blinkT = t; st.twice = Math.random() < .2; st.blinkAt = t + 2.4 + Math.random() * 3; }
      if (st.blinkT >= 0) { let b = t - st.blinkT; const len = st.twice ? .62 : .3; if (b > len) st.blinkT = -1; else { if (st.twice && b > .31) b -= .31; const c = b < .07 ? b / .07 : b < .13 ? 1 : 1 - (b - .13) / .17; lid = Math.max(lid, smooth(c)); } }

      /* ---------- apply ---------- */
      const [gx, gy] = R.ground;
      const squash = (1 - reach) * (1 - Math.abs(bobKey) / (12 * G + 1e-6)) * .05 * G * go;   // gathered = squat and wide
      const sx = hopSx * (1 + squash * .7), sy = hopSy * (1 + breath * .006 - squash);
      body.setAttribute('transform', `translate(${surge.toFixed(2)} ${(hopY + st.bob).toFixed(2)}) translate(${gx} ${gy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-gx} ${-gy})`);
      torso.setAttribute('transform', rot(st.lean, R.torso));
      head.setAttribute('transform', rot(st.head.x, R.neck));
      stalkA.setAttribute('transform', rot(st.sa.x, R.stalkA.pivot));
      stalkB.setAttribute('transform', rot(st.sb.x, R.stalkB.pivot));
      lids.forEach(l => l.setAttribute('transform', `translate(0 ${(-134 * (1 - lid)).toFixed(1)})`));
      const arm = (up, fore, a, sh, elb) => {
        up.setAttribute('transform', rot(sh, a.shoulder));
        const r = sh * D2R, dx = a.elbow[0] - a.shoulder[0], dy = a.elbow[1] - a.shoulder[1];
        const ex = a.shoulder[0] + dx * Math.cos(r) - dy * Math.sin(r), ey = a.shoulder[1] + dx * Math.sin(r) + dy * Math.cos(r);
        fore.setAttribute('transform', `translate(${(ex - a.elbow[0]).toFixed(2)} ${(ey - a.elbow[1]).toFixed(2)}) ${rot(sh + elb, a.elbow)}`);
      };
      arm(rackUp, rackFore, R.rack, rackSh, rackEl);
      arm(flaskUp, flaskFore, R.flask, flSh, flEl);

      /* Tubes rattle in their slots; the liquid keeps its surface level and sloshes. */
      tubes.forEach((tb, i) => {
        tb.s.v += (-foreVel * .9 - bobVel * .05 - hopVel * 1.4 * 60 * dt) * dt * 60 * .04 + (calm ? 0 : Math.sin(t * 7.3 + tb.seed) * .4 * go * dt * 60);
        step(tb.s, Math.sin(t * .8 + tb.seed) * .5 * idle, dt);
        const tilt = tb.s.x, world = foreAng + tilt;
        tb.slosh.v += -tb.s.v * .25 * dt * 60 * .016 * 6;
        step(tb.slosh, 0, dt);
        tb.w.setAttribute('transform', `translate(${tb.at[0]} ${tb.at[1]})`);
        tb.tilt.setAttribute('transform', `rotate(${tilt.toFixed(2)})`);
        tb.liquid.setAttribute('transform', `rotate(${(-world + tb.slosh.x * 2).toFixed(2)} 0 ${-tb.fill})`);
        const rate = (st.wave >= 0 ? 2.4 : .7) * (calm ? 0 : 1);
        tb.bubbles.forEach((b, k) => {
          const life = ((t * rate * .5 + k / 3 + tb.seed) % 1), y = -tb.fill - 6 - life * (tb.h - tb.fill + 18), x = Math.sin(life * 9 + k * 2 + i) * 6 + (k - 1) * 6;
          const show = rate && life < .82 ? Math.sin(life / .82 * Math.PI) * .85 : 0;
          b.setAttribute('cx', x.toFixed(1)); b.setAttribute('cy', y.toFixed(1)); b.setAttribute('r', (2.5 + k).toFixed(1)); b.setAttribute('opacity', show.toFixed(2));
        });
      });
      const flaskWorld = st.lean + flSh + flEl;
      st.flaskSlosh.v += -(flaskWorld - (st.fw || 0)) / Math.max(dt, 1e-3) * .02 * dt * 60 * .3; st.fw = flaskWorld;
      step(st.flaskSlosh, 0, dt);
      flaskLiq.setAttribute('transform', `rotate(${(-flaskWorld + st.flaskSlosh.x * 3).toFixed(2)} ${fi.surface[0]} ${fi.surface[1]})`);
      fBubbles.forEach((b, k) => {
        const life = ((t * .45 + k / 4) % 1), show = calm ? 0 : Math.sin(life * Math.PI) * .7;
        b.setAttribute('cx', (790 + Math.sin(life * 7 + k * 1.9) * 9 + (k - 1.5) * 18).toFixed(1)); b.setAttribute('cy', (826 - life * 78).toFixed(1)); b.setAttribute('r', (3 + (k % 2) * 2.5).toFixed(1)); b.setAttribute('opacity', show.toFixed(2));
      });

      /* Tail: a lift wave travels forward along the body (banana slugs' foot waves run tail to head); the tip lags and curls. */
      const wave = [], lift = [0];
      for (let i = 0; i < BONES; i++) {
        const k = (i + 1) / BONES;
        const hump = Math.exp(-Math.pow((k - humpAt) / .16, 2)) * humpH;
        /* The tip curls up as the tail is dragged in (follow-through), and settles flat on the reach. */
        const curl = (1 - reach) * k * k * 9 * G * go + hopTail * k * k * 14;
        wave.push((-curl + Math.sin(t * .8 - k * 2) * 1.4 * k * idle - st.droop * 2 * k) * D2R);
        lift.push(hump + st.bob * smooth((k - .05) / .6));   // the body rises, the tail arches back down to the ground
      }
      tailPose(stretch, wave, lift);
      pedal.setAttribute('opacity', (go * .55).toFixed(2));
      pedal.setAttribute('stroke-dashoffset', (-(u / (2 * Math.PI)) * 70).toFixed(1));

      zz.setAttribute('opacity', st.mood === 'nap' ? 1 : 0);
      if (st.mood === 'nap') zs.forEach((z, k) => { const l = (t * .35 + k / 3) % 1, s = .5 + l * .6; z.setAttribute('transform', `translate(${720 + l * 120 + Math.sin(l * 6) * 20} ${250 - l * 260}) scale(${s})`); z.setAttribute('opacity', Math.sin(l * Math.PI).toFixed(2)); });
    }

    const api = {
      g, st, frame,
      set moving(v) { st.moving = !!v; },
      mood(m) { st.mood = m || ''; if (m === 'hop') api.hop(); },
      hop(k) { if (!still()) { st.hop = st.t; st.hopK = k || 1; } },
      wave() { if (!still()) st.wave = st.t; },
      host,
    };
    frame(0);
    live.add(api);
    return api;
  }

  /* ---------- one clock for every Dr. Slug on the page ---------- */
  let calmSeen = 0, calmNow = false, last = 0, running = false;
  function still() {
    if (root.SLUG_MOTION === true) return false;   // assets/rig.html turns this on to preview motion regardless of settings
    const now = Date.now();
    if (now - calmSeen > 2000) {
      calmSeen = now;
      let saved = false; try { saved = !!JSON.parse(root.localStorage.getItem('octet-grove-1') || '{}').calm; } catch (e) {}   // read only: SAVE.load() would swap the game's save object
      calmNow = saved || !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    return calmNow;
  }
  function tick(now) {
    const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
    for (const r of live) {
      if (!r.g.isConnected) { live.delete(r); continue; }
      if (root.document.hidden) continue;
      const svg = r.g.ownerSVGElement; if (svg && !svg.getClientRects().length) continue;   // on a screen that isn't showing
      for (let left = dt; left > 1e-4; left -= 1 / 90) r.frame(Math.min(left, 1 / 90));
    }
    if (live.size) root.requestAnimationFrame(tick); else running = false;
  }
  function run() { if (!running && root.requestAnimationFrame) { running = true; last = 0; root.requestAnimationFrame(tick); } }

  /* Fit him into a 200 by 180 box, standing on y = 177. */
  const [bx, by, bw, bh] = R.box, HERO_S = 172 / (R.ground[1] - by + 4);
  const HERO_FIT = `translate(${((200 - bw * HERO_S) / 2 - bx * HERO_S).toFixed(2)} ${(177 - R.ground[1] * HERO_S).toFixed(2)}) scale(${HERO_S.toFixed(5)})`;

  const CSS = `.track{position:relative;height:30px;max-width:1000px;width:100%;margin:0 auto -5px;z-index:4;pointer-events:none}
.track .slime{position:absolute;left:0;bottom:4px;height:4px;border-radius:3px;background:#cde6f6;opacity:.65;width:0}
.track .flag{position:absolute;right:10px;bottom:6px;font:900 13px/1.5 Nunito,sans-serif;padding:0 8px;border-radius:8px;background:#14191d;color:#fdc700;white-space:nowrap;font-variant-numeric:tabular-nums}.track .flag:empty{display:none}.track .flag.out{color:#c3d1dc}
@media(min-width:1000px){.track .flag{right:22px;bottom:9px;font-size:16px}}
@media(max-height:620px){.track{height:24px}}
.track svg{position:absolute;bottom:1px;width:var(--slugw,58px);height:calc(var(--slugw,58px)*${(bh / bw).toFixed(4)});left:0;overflow:visible}
@media(max-width:600px){.track svg{--slugw:38px}}`;

  let runner, runnerRig, heroRig, slime, track, flag, last2 = '', reach = 0;
  function mount({ hero, track: box }) {
    if (!root.document.getElementById('slugCss')) { const s = root.document.createElement('style'); s.id = 'slugCss'; s.textContent = CSS; root.document.head.append(s); }
    if (hero) { hero.innerHTML = ''; heroRig = rig(hero, { box: HERO_FIT }); }
    if (box) {
      track = box; box.innerHTML = `<i class="slime"></i><svg viewBox="${R.box.join(' ')}" aria-hidden="true"></svg><b class="flag"></b>`;
      slime = box.firstChild; runner = box.children[1]; flag = box.lastChild; runnerRig = rig(runner, { gain: 1.5 });
    }
    run();
  }
  function mood(m) { if (!runner) return; runner.setAttribute('class', m || ''); if (runnerRig) runnerRig.mood(m); }
  function crawl(k, { go = false, flag: text = '' } = {}) {
    if (!runner) return; const size = parseFloat(root.getComputedStyle(runner).width) || 58; if (text !== last2) { last2 = text; flag.textContent = text; flag.classList.toggle('out', k >= 1); reach = text ? flag.offsetWidth + 22 : 0; }
    const w = track.clientWidth - size - reach; runner.style.left = k * w + 'px'; slime.style.width = k * w + size * .3 + 'px'; track.classList.toggle('go', !!go);
    if (runnerRig) runnerRig.moving = go;
  }
  const rest = () => crawl(0);
  function hero(svg) { svg.innerHTML = ''; const r = rig(svg, { box: HERO_FIT }); svg._slug = r; run(); return r; }
  function cheer(svg, n, calm) {
    const r = svg._slug; if (calm || !r) return;
    /* The rig does the jumping itself (squash, stretch, trailing tail), so more stars means more and higher hops, with a flask wave. */
    const hops = [0, 1, 2, 4][n], k = [0, .6, .9, 1.25][n]; let i = 0;
    r.wave();
    const go = () => { if (!svg.isConnected || i >= hops) return; r.hop(k); i++; setTimeout(go, 680); }; go();
  }
  root.SLUG = { runner: () => runner, rig: () => runnerRig, mount, mood, crawl, rest, hero, cheer, is: m => !!runner && runner.classList.contains(m), _rig: rig, _R: R };
})(globalThis);
