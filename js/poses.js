/* Dr. Slug's drawn poses (poses/*.webp, made from assets/variants by tools/make_slug_poses.py). js/slug.js is the moving puppet. A pose takes his place for a moment, then the puppet comes back.
   One pose has one meaning, wherever you see it, so it tells you something before you read a word:
     thumbsup  you got it                  cheer     three or more in a row, or a whole problem
     scratch   not yet, let's look again   soot      a second miss on the same step (the experiment blew up. It's his fault, not yours)
     pointer   he's teaching: reviews, hints and worked answers        magnifier  check your own work
     clipboard a written question or exam  reading   a section of the book                shrug  something couldn't be found
     partyhat  three stars                 gradcap   three stars in Exam, or 90% on a practice exam      headphones  you turned the music on
   Levels each have an outfit (OUTFIT) on their setup sheet.
     POSE.hero(svg, name, { loops })   in a 200 by 180 SVG: a card or the results
     POSE.act(name, { ms, loops, stay }) beside the board, over the small one. stay: until POSE.rest()
     POSE.stand(name)                  the picture to animate instead of the puppet, or null if it hasn't loaded
   Nothing loops for long: he moves when you do something, then keeps still while you think. With calm motion on, he changes pose and doesn't move. */
(function (root) {
  const P = root.SLUG_POSES, doc = root.document, got = {}, W = 1418, H = 1480, calm = () => !!(root.POSE.calm && root.POSE.calm());
  const OUTFIT = { atom: 'magnifier', measure: 'clipboard', light: 'goggles', jump: 'goggles', fill: 'pointer', trend: 'thinking', ionic: 'beaker', tug: 'shrug', names: 'clipboard', first: 'molecule2', lone: 'molecule2', multi: 'molecule2', chains: 'molecule2', rules: 'surprised', charge: 'thinking', resonance: 'scratch',
    angle: 'magnifier', shape: 'molecule2', polar: 'thinking', hybrid: 'molecule2', sigma: 'molecule2', mo: 'goggles', line: 'pointer', forces: 'beaker', motion: 'headphones', mole: 'clipboard', crack: 'magnifier', molar: 'pipette', types: 'goggles', grams: 'beaker', recipe: 'box', energy: 'bunsen', final: 'gradcap',
    gaslaw: 'goggles', gasmix: 'beaker', warm: 'bunsen', enthalpy: 'bunsen', states: 'bunsen', solids: 'box', mixing: 'pipette', colli: 'scarf', spread: 'soot', laws: 'pointer', free: 'bunsen', ratio: 'beaker', push: 'shrug', ice: 'scarf', acids: 'phstrip', buffer: 'pipette', soluble: 'beaker',
    redox: 'goggles', cells: 'goggles', plate: 'beaker', rates: 'stopwatch', orders: 'stopwatch', path: 'thinking', groups: 'pointer', complex: 'molecule2', colors: 'phstrip', nuke: 'goggles', half: 'stopwatch', chain: 'box' };
  const url = n => `poses/${n}.webp`;
  function load(n) { return got[n] || (got[n] = new Promise(ok => { const i = new root.Image(); i.onload = () => { got[n].ready = true; ok(true); }; i.onerror = () => { delete got[n]; ok(false); }; i.src = url(n); })); }
  const ready = n => !!(got[n] && got[n].ready);
  /* The timing comes from assets/variants-anim.js. Its distances are for a figure 300 tall. */
  function move(el, n, tall, loops) {
    const s = P.spec[n]; if (!s || !loops || calm() || !el.animate) return null; el.style.transformBox = 'fill-box'; el.style.transformOrigin = '45% 99%';
    return el.animate(P.keyframes({ ...s, bob: s.bob * tall / 300 }), { duration: s.period * 1000, iterations: loops, easing: 'ease-in-out' });
  }
  function hero(svg, n, { loops = 2 } = {}) {
    if (!svg) return; const k = svg._pose = {}, tall = 172, wide = tall * W / H, put = ok => { if (svg._pose !== k) return; if (!ok) return root.SLUG.hero(svg); svg.innerHTML = `<g><image href="${url(n)}" x="${(200 - wide) / 2}" y="6" width="${wide}" height="${tall}"/></g>`; svg.dataset.pose = n; move(svg.firstChild, n, tall, loops); };
    ready(n) ? put(true) : load(n).then(put);
  }
  const wave = (svg, n, loops) => svg.firstChild && move(svg.firstChild, n, 172, loops); // the same picture, moving again

  /* ---------- beside the board ---------- */
  let now = null, t = 0;
  function frame() { const r = root.SLUG.runner && root.SLUG.runner(); if (!r) return null; let i = r.parentNode.querySelector('.pose'); if (!i) { i = doc.createElement('img'); i.className = 'pose'; i.alt = ''; i.hidden = true; r.after(i); } return [r, i]; }
  function stand(n, stay) { // put him up and hand back the picture
    if (!ready(n)) { load(n); return null; } const f = frame(); if (!f) return null; const [r, i] = f; root.clearTimeout(t); i.getAnimations && i.getAnimations().forEach(a => a.cancel()); if (i.dataset.n !== n) { i.src = url(n); i.dataset.n = n; } i.style.left = r.style.left; i.classList.toggle('stay', !!stay); i.hidden = false; r.classList.add('swap'); now = { n, stay: !!stay }; return i;
  }
  function rest() { root.clearTimeout(t); now = null; const f = frame(); if (f) { f[1].hidden = true; f[0].classList.remove('swap'); } }
  const later = ms => { root.clearTimeout(t); t = root.setTimeout(rest, ms); };
  function act(n, { ms = 1800, loops = 1, stay = false } = {}) {
    const go = () => { const i = stand(n, stay); if (!i) return; i.style.transformOrigin = '45% 99%'; if (!calm() && i.animate) { i.animate([{ transform: 'scale(.86,.8)' }, { transform: 'scale(1.05,1.08)', offset: .6 }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }).onfinish = () => { if (now && now.n === n) move(i, n, i.offsetHeight, loops); }; } if (!stay) later(ms); };
    if (ready(n)) return go(); const k = now = { n, wait: 1 }; load(n).then(ok => ok && now === k && go());
  }
  root.POSE = { OUTFIT, load, ready, hero, wave, act, stand, later, rest, get on() { return now && !now.wait ? now.n : ''; }, get staying() { return !!(now && now.stay); }, calm: null, names: P.names };
})(globalThis);
