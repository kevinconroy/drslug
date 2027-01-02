/* The VSEPR tutorial: why molecules have the shapes they do. One idea at a time, on a 3D model that you push out of shape and let go.
   js/push.js moves the model, and js/game.js draws it. Each step has a title, a few sentences and something to do. Three steps check what you know. */
(function (root) {
  const C = root.CHEM, $ = id => document.getElementById(id);
  /* the models: center, outside atoms, bond orders, regions, lone pairs, real angle, which two bonds are ringed, formula, name */
  const M = {
    be: ['Be', 'H H', [1, 1], 2, 0, 180, [0, 1], 'BeH₂'], co2: ['C', 'O O', [2, 2], 2, 0, 180, [0, 1], 'CO₂'], bf3: ['B', 'F F F', [1, 1, 1], 3, 0, 120, [1, 2], 'BF₃'], h2co: ['C', 'O H H', [2, 1, 1], 3, 0, 118, [1, 2], 'H₂CO'], o3: ['O', 'O O', [2, 1], 3, 1, 116.8, [0, 1], 'O₃'],
    ch4: ['C', 'H H H H', [1, 1, 1, 1], 4, 0, 109.5, [1, 2], 'CH₄'], sih4: ['Si', 'H H H H', [1, 1, 1, 1], 4, 0, 109.5, [1, 2], 'SiH₄'], nh3: ['N', 'H H H', [1, 1, 1], 4, 1, 107, [0, 1], 'NH₃'], nf3: ['N', 'F F F', [1, 1, 1], 4, 1, 102, [0, 1], 'NF₃'], h2o: ['O', 'H H', [1, 1], 4, 2, 104.5, [0, 1], 'H₂O'], h2s: ['S', 'H H', [1, 1], 4, 2, 92, [0, 1], 'H₂S'],
    pf5: ['P', 'F F F F F', [1, 1, 1, 1, 1], 5, 0, 120, [2, 3], 'PF₅'], sf4: ['S', 'F F F F', [1, 1, 1, 1], 5, 1, 102, [2, 3], 'SF₄'], clf3: ['Cl', 'F F F', [1, 1, 1], 5, 2, 87.5, [2, 0], 'ClF₃'], krf2: ['Kr', 'F F', [1, 1], 5, 3, 180, [0, 1], 'KrF₂'], sf6: ['S', 'F F F F F F', [1, 1, 1, 1, 1, 1], 6, 0, 90, [2, 3], 'SF₆'], brf5: ['Br', 'F F F F F', [1, 1, 1, 1, 1], 6, 1, 85, [0, 1], 'BrF₅'], brf4: ['Br', 'F F F F', [1, 1, 1, 1], 6, 2, 90, [0, 1], 'BrF₄⁻']
  };
  const ALL = { '2,0': ['co2', '180°'], '3,0': ['bf3', '120°'], '3,1': ['o3', 'A bit under 120°'], '4,0': ['ch4', '109.5°'], '4,1': ['nh3', 'Under 109.5° (about 107°)'], '4,2': ['h2o', 'Well under 109.5° (about 104.5°)'], '5,0': ['pf5', '90° and 120°'], '5,1': ['sf4', 'A bit under 90° and 120°'], '5,2': ['clf3', 'A bit under 90°'], '5,3': ['krf2', '180°'], '6,0': ['sf6', '90°'], '6,1': ['brf5', 'A bit under 90°'], '6,2': ['brf4', '90°'] };
  const pull = 'Drag a ringed atom toward the other one. Then let go.';
  const STEPS = [
    { t: 'Electrons push each other away', m: 'be', from: 105, p: ['The electrons around an atom push each other away. So they spread out as far as they can.', 'That one idea gives you the shape of almost every molecule. It’s called <b>VSEPR</b>: valence shell electron pair repulsion.'], go: pull, need: 'swing', done: 'They swing back to 180°. Two groups of electrons can’t get farther apart than that. The shape is <b>linear</b>.' },
    { t: 'Three groups: 120°', m: 'bf3', p: ['A group of electrons is called a <b>region</b> (or a domain). Boron has three here, one for each bond.', 'Three regions spread out flat, like a triangle.'], go: pull, need: 'swing', done: 'Back to 120°. The shape is <b>trigonal planar</b>.' },
    { t: 'Four groups: 109.5°', m: 'ch4', p: ['On paper, four bonds look 90° apart. But a molecule isn’t flat.', 'In 3D, four regions can get 109.5° apart. That’s farther than 90°, so that’s where they settle.'], go: 'Drag the background to turn the model.', need: 'turn', done: 'This shape is <b>tetrahedral</b>. Every angle in it is 109.5°, whichever two bonds you pick.' },
    { ask: 'SiH₄ has 4 bonds and no lone pairs on Si. What’s the H–Si–H angle?', m: 'sih4', a: ['109.5°', '90°', '120°'], at: 1, why: 'Four regions spread to 109.5°. They only look 90° apart on flat paper.' },
    { t: 'A lone pair pushes harder', m: 'nh3', was: 'ch4', p: ['Take away one H and leave its bond’s electrons behind. Now they’re a <b>lone pair</b>, and this is ammonia.', 'A lone pair is a region too, so there are still four. But only one atom holds it, so it spreads out more and pushes harder.'], go: 'Pull the two ringed atoms wide apart and hold them. Look at the gold arrows. Then let go.', need: 'swing', done: 'They settle at 107°, a bit under 109.5°. The lone pair pushed the bonds closer together.' },
    { t: 'Two lone pairs push even more', m: 'h2o', was: 'nh3', p: ['Water has 2 bonds and 2 lone pairs on O. That’s still four regions.', 'Two lone pairs push the bonds closer than one does.'], go: pull, need: 'swing', done: 'About 104.5°. The arrows are the same length there, so nothing moves it. That’s what <b>stable</b> means.' },
    { ask: 'NF₃ has 3 bonds and 1 lone pair on N. What’s the F–N–F angle?', m: 'nf3', a: ['Under 109.5°', '109.5°', '120°'], at: 2, why: '3 bonds + 1 lone pair = 4 regions, so start at 109.5°. The lone pair pushes harder, so the angle is smaller.' },
    { t: 'A double bond counts once', m: 'co2', p: ['Count regions, not bonds. Each of these is <b>one</b> region: a single bond, a double bond, a triple bond, a lone pair.', 'The C in CO₂ has 2 double bonds. That’s 2 regions, so CO₂ is linear.'], go: pull, need: 'swing', done: '180°, the same as the first one. What counts is how many regions there are.' },
    { ask: 'How many regions are around the C in H₂CO? It has 2 single bonds and 1 double bond.', m: 'h2co', a: ['3', '2', '4'], at: 1, why: 'Each bond counts once, even the double bond. 3 regions, so the angles are about 120°.' },
    { t: 'The same rule works for three', m: 'o3', was: 'bf3', p: ['The middle O in ozone has 2 bonds and 1 lone pair. That’s 3 regions, so start at 120°.', 'The lone pair pushes harder, so the angle ends up a bit smaller.'], go: pull, need: 'swing', done: 'About 117°. Start with the number of regions, and then let the lone pairs push it smaller.' },
    { t: 'Two names for one molecule', m: 'nh3', was: 'ch4', p: ['<b>Electron geometry</b> counts every region. NH₃ has four, so it’s tetrahedral.', '<b>Molecular geometry</b>, or the shape, names only where the atoms are. You can’t see the lone pair, so NH₃ looks like a low pyramid: <b>trigonal pyramidal</b>.'], go: 'Turn the model, and picture it without the lone pair.', need: 'turn', done: 'With no lone pairs, the two names are the same.' },
    { ask: 'H₂S has 2 bonds and 2 lone pairs on S. What’s its shape?', m: 'h2s', a: ['Bent', 'Tetrahedral', 'Linear'], at: 2, why: 'The electron geometry is tetrahedral, from 4 regions. But the shape names only the atoms, and three atoms in a corner are bent.' },
    { t: 'Try every shape', play: 1, p: ['Pick how many regions, and how many of them are lone pairs.'] },
    { t: 'The whole method', m: 'h2o', end: 1, p: ['<ol class="vsO"><li>Draw the Lewis structure.</li><li>Count the regions on the atom in the middle. Each bond counts once, and so does each lone pair.</li><li>2 regions: 180°. 3 regions: 120°. 4 regions: 109.5°.</li><li>Any lone pairs? Then the angle is smaller. Two lone pairs make it smaller still.</li><li>Name the shape from the atoms only.</li></ol>'] }
  ];
  let H = null, i = 0, m = null, K = null, cx = null, T = 0, last = 0, W = 0, HH = 0, st = null, pick = [4, 0], rafOn = false;
  const key = s => s.play ? ALL[pick.join()][0] : s.m;
  function q(k) { const [c, out, o, sn, lp, real, [ai, bi]] = M[k]; return { D: C.dirs(sn, lp, real), ai, bi, real, el: [c, ...out.split(' ')], o }; }
  /* the model for this step. What was there before moves over to its new place, so a bond can turn into a lone pair. */
  function load(k, from) {
    const Q = q(k), old = m, n = root.PUSH.model(Q, { t: from || (old ? old.t : Q.real) }), F = n.P.at(n.t), to = [...F.oth, ...F.lob];
    if (old && old.X) { const pool = old.X.slice(2), dot = C.V.dot; n.X = [old.X[0], old.X[1], ...to.map(v => { let b = -1, s = -2; pool.forEach((p, j) => { const d = p ? dot(p, v) : -2; if (d > s) { s = d; b = j; } }); const g = b >= 0 && pool[b]; if (b >= 0) pool[b] = null; return g || v; })]; Object.assign(n, { rx: old.rx, ry: old.ry }); n.face(old.flat); }
    const at = [Q.ai, Q.bi, ...n.P.nb]; m = n; K = { k, el: Q.el[0], atoms: at.map(j => ({ el: Q.el[j + 1], o: Q.o[j], s: 1, al: 1 })) };
  }
  function size() { const c = $('vsCv'), r = c.parentNode.getBoundingClientRect(), d = Math.min(3, root.devicePixelRatio || 1); W = r.width; HH = r.height; if (c.width !== Math.round(W * d) || c.height !== Math.round(HH * d)) { c.width = Math.round(W * d); c.height = Math.round(HH * d); } cx = c.getContext('2d'); cx.setTransform(d, 0, 0, d, 0, 0); }
  function frame(now) {
    if (!$('vs').open) { rafOn = false; return; } root.requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (document.hidden || !m) return; T += dt; const still = H.calm();
    if (m.held !== 'swing') { const moving = m.free(dt); if (still && moving) { m.t = m.q.real; m.v = 0; } if (!moving && st.let) { st.let = 0; finish(); } }
    size(); const R = Math.min(W * .34, HH * .36), z = { x: W / 2, y: HH * .45, R }; m.lay(dt, z, T, still); cx.clearRect(0, 0, W, HH); const c = m.to([0, 0, 0]); K.atoms.forEach((a, j) => { a.x = m.at[j].x; a.y = m.at[j].y; a.z3 = m.at[j].z; }); const L = m.to([0, -1.27, 0]);
    H.paint(cx, { m, c: { x: c.x, y: c.y, el: K.el, s: 1 }, atoms: K.atoms, push: true, clouds: true, rings: true, label: [L.x, L.y, say(m.t) + '°', R > 130 ? 24 : 19] }, T, still); // the angle goes under the model
  }
  const say = t => { const v = Math.round(t * 2) / 2; return v % 1 ? v.toFixed(1) : String(v); };
  function finish() { const s = STEPS[i]; if (!s.done || st.ok) return; st.ok = 1; const d = $('vsD'); d.innerHTML = s.done; d.hidden = false; $('vsGo').classList.add('ok'); H.sfx('good', 0); if (root.matchMedia('(max-width:819px)').matches) d.scrollIntoView({ block: 'nearest', behavior: H.calm() ? 'auto' : 'smooth' }); }
  const tabs = () => $('vsV').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'flat') === m.flat)));
  function keepAt() { const V = H.S.vsepr = H.S.vsepr || { i: 0, far: 0 }; V.i = i; V.far = Math.max(V.far || 0, i); H.save(); }
  function table() {
    const [sn, lp] = pick, k = ALL[pick.join()], most = { 2: 0, 3: 1, 4: 2, 5: 3, 6: 2 }[sn], row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, set = (n, list, on, name) => `<div class="vsP"><b id="${n}">${name}</b><span role="group" aria-labelledby="${n}">${list.map(v => `<button data-${n}="${v}" aria-pressed="${v === on}">${v}</button>`).join('')}</span></div>`;
    $('vsX').innerHTML = `${set('reg', [2, 3, 4, 5, 6], sn, 'Regions')}${set('lone', [...Array(most + 1).keys()], lp, 'Lone pairs')}<dl class="vsK2">${row('Electron geometry', C.EPG[sn])}${row('Shape', C.SHAPE[pick.join()])}${row('Angle', k[1])}${row('Hybridization', C.HYB[sn])}${row('Example', M[k[0]][7])}</dl>`;
    const set_ = (a, b) => { pick = [a, Math.min(b, { 2: 0, 3: 1, 4: 2, 5: 3, 6: 2 }[a])]; H.sfx('tap'); load(key(STEPS[i])); table(); }; $('vsX').querySelectorAll('[data-reg]').forEach(b => b.onclick = () => set_(+b.dataset.reg, pick[1])); $('vsX').querySelectorAll('[data-lone]').forEach(b => b.onclick = () => set_(pick[0], +b.dataset.lone));
  }
  function show(n, first) {
    i = Math.max(0, Math.min(STEPS.length - 1, n)); const s = STEPS[i], end = i === STEPS.length - 1; st = { ok: 0, let: 0, turned: 0 };
    if (first) m = null; if (!m && s.was) { load(s.was); m.X = [...m.P.at(m.t).ab, ...m.P.at(m.t).oth, ...m.P.at(m.t).lob]; } load(key(s), s.from);
    $('vsN').textContent = `VSEPR, step ${i + 1} of ${STEPS.length}`; $('vsT').textContent = s.ask ? 'Quick check' : s.t; $('vsBar').style.width = 100 * (i + 1) / STEPS.length + '%';
    const more = m.P.lone + m.P.more, all = s.a && s.a.map((x, j) => [x, j]), mix = all && [...all.slice(1, s.at + 1), all[0], ...all.slice(s.at + 1)];
    $('vsB').innerHTML = s.ask ? `<h3>${s.ask.replace(/[₀-₉]/g, d => `<sub>${d.charCodeAt(0) - 0x2080}</sub>`)}</h3><div class="vsA">${mix.map(([x, j]) => `<button data-a="${j}">${x}</button>`).join('')}</div><p id="vsD" class="vsD" role="status" hidden></p>`
      : `${s.p.map(t => t[0] === '<' && t[1] === 'o' ? t : `<p>${t}</p>`).join('')}${s.play ? '<div id="vsX"></div>' : ''}${s.go ? `<div class="vsDo"><b>Try it</b><span>${s.go}</span><button id="vsShow">Show me</button></div>` : ''}<p id="vsD" class="vsD" role="status" hidden></p>${s.end ? '' : `<p class="vsKey"><span><i></i>The two ringed bonds push each other apart</span>${more && !s.play ? `<span><i class="${m.P.lone ? 'g' : ''}"></i>${m.P.lone ? 'Lone pairs and other bonds push them together' : 'The other bonds push them together'}</span>` : s.play && more ? '<span><i class="g"></i>Everything else pushes them together</span>' : ''}</p>`}${s.end && !st0 ? '<div class="vsE"><button class="big" data-go="angle">Practice bond angles</button><button class="big alt" data-go="shape">Practice shapes</button></div>' : ''}`;
    if (s.play) table(); $('vsBack').hidden = !i; $('vsGo').textContent = end ? st0 || 'Done' : 'Next'; $('vsGo').classList.toggle('ok', !s.need && !s.ask); $('vsM').classList.toggle('hid', !!s.ask); tabs();
    $('vsB').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const ok = b.dataset.a === '0', d = $('vsD'); b.classList.add(ok ? 'y' : 'x'); d.hidden = false; d.innerHTML = ok ? `Right. ${s.why}` : 'Not that one. Count the regions first, then think about the lone pairs.'; d.classList.toggle('no', !ok); H.sfx(ok ? 'good' : 'no', 0); if (ok) { $('vsM').classList.remove('hid'); $('vsGo').classList.add('ok'); $('vsB').querySelectorAll('[data-a]').forEach(x => x.disabled = true); } });
    $('vsB').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { $('vs').close(); H.play(b.dataset.go); });
    if ($('vsShow')) $('vsShow').onclick = () => { if (s.need === 'turn') { m.flat = false; m.vy += Math.PI * 2; st.turned = 9; setTimeout(finish, H.calm() ? 0 : 900); } else { m.v = 0; m.set(m.q.real > 115 ? m.q.real - 45 : /wide/.test(s.go) ? 150 : 70); st.let = 1; } tabs(); };
    $('vsS').scrollTop = 0; $('vs').scrollTop = 0; keepAt(); if (H.at && !st0) H.at({ page: 'vsepr', step: i + 1 }, 'Molecule shapes');
  }
  let st0 = ''; // opened on top of a question or a lesson: what the last button says. The address bar stays where it is
  function open(o = {}) {
    st0 = o.over || ''; const V = H.S.vsepr, n = o.step ? o.step - 1 : V && V.i < STEPS.length - 1 ? V.i : 0; if (!$('vs').open) $('vs').showModal(); show(n, true); last = 0; if (!rafOn) { rafOn = true; root.requestAnimationFrame(frame); }
  }
  function init(h) {
    H = h; const d = $('vs'), M_ = $('vsM'); d.addEventListener('cancel', e => e.preventDefault()); d.addEventListener('close', () => { m = null; if (!st0 && H.closed) H.closed(); });
    $('vsHome').onclick = () => d.close(); $('vsGo').onclick = () => { H.sfx('tap'); if (i === STEPS.length - 1) { H.S.vsepr.done = 1; H.S.vsepr.i = 0; H.save(); d.close(); } else show(i + 1); }; $('vsBack').onclick = () => { H.sfx('tap'); show(i - 1); };
    $('vsV').onclick = e => { const b = e.target.closest('button'); if (b && m) { m.face(b.dataset.v === 'flat'); tabs(); } };
    const pt = e => { const r = $('vsCv').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }; let id = null, t0 = 0, far = 0, y0 = 0;
    M_.addEventListener('pointerdown', e => { if (!m || e.button || e.target.closest('button') || M_.classList.contains('hid')) return; id = e.pointerId; m.grab(pt(e)); y0 = m.ry; far = 0; st.let = 0; try { M_.setPointerCapture(id); } catch (x) {} tabs(); e.preventDefault(); });
    M_.addEventListener('pointermove', e => { if (e.pointerId !== id || !m) return; m.drag(pt(e)); if (m.held === 'swing') { far = Math.max(far, Math.abs(m.t - m.q.real)); const t = Math.round(m.t / 3); if (t !== t0) { t0 = t; H.sfx('tick', m.t); } } else { st.turned += Math.abs(m.ry - y0); y0 = m.ry; } tabs(); });
    const up = e => { if (e.pointerId !== id || !m) return; id = null; const was = m.drop(), s = STEPS[i]; if (was === 'swing' && far > 7 && s.need === 'swing') st.let = 1; if (was === 'turn' && st.turned > .7 && s.need === 'turn') finish(); tabs(); }; M_.addEventListener('pointerup', up); M_.addEventListener('pointercancel', up);
  }
  const FOR = { 'angle/two-regions': 1, 'angle/three-regions': 2, 'angle/four-regions': 3, 'angle/four-regions-some-lone-pairs': 5 }, stepFor = id => FOR[id] || (/^shape/.test(id) ? 11 : 1); // where a review card opens it
  root.VSEPR = { init, open, stepFor, STEPS, MODELS: M, ALL, model: q };
  if (typeof module !== 'undefined') module.exports = root.VSEPR;
})(globalThis);
