/* Every sound is made on the spot with the Web Audio API, so there are no files to load. */
(function (root) {
  let ac, out, bus, ear, on = true, tune = true;
  /* Browsers only allow sound after a tap or key press, and phones pause it after a call or a switch to another app. wake() runs on every tap and gets it going again. */
  const wake = () => { if (!ac || ac.state === 'closed') { const A = root.AudioContext || root.webkitAudioContext; if (!A) return Promise.reject(); ac = new A(); out = ac.createGain(); out.gain.value = .5; bus = ac.createGain(); bus.gain.value = .0001;
    const c = ac.createDynamicsCompressor(); ear = ac.createAnalyser(); out.connect(c); bus.connect(c); c.connect(ear); ear.connect(ac.destination); ac.onstatechange = () => { if (ac.state === 'running') jam(); }; }
    if (ac.state === 'running') { jam(); return Promise.resolve(); } return ac.resume().then(jam); };
  function tone(f, t = 0, d = .15, type = 'sine', v = .3, to) {
    const s = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, s);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g); g.connect(out); o.start(s); o.stop(s + d + .03); }
  function puff(t = 0, d = .12, v = .2, hz = 1200) {
    const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = hz; g.gain.value = v; s.connect(f); f.connect(g); g.connect(out); s.start(ac.currentTime + t); }
  const P = [392, 440, 494, 587, 659, 784, 880, 988, 1175, 1319];
  const S = {
    pick: z => tone(180 + (z || 1) * 14, 0, .12, 'triangle', .3, 330 + (z || 1) * 14),
    bond: () => { tone(320, 0, .09, 'sine', .4, 720); tone(960, .07, .12, 'sine', .2); },
    order: o => [...Array(o)].forEach((_, i) => tone([523, 659, 784][i], i * .07, .16, 'triangle', .28)),
    pair: () => { tone(880, 0, .07, 'sine', .25, 1300); tone(1100, .08, .08, 'sine', .25, 1600); },
    unpair: () => tone(900, 0, .14, 'sine', .2, 300),
    snap: () => { tone(500, 0, .22, 'sawtooth', .12, 90); puff(0, .08, .25, 2200); },
    drop: () => { tone(150, 0, .16, 'sine', .5, 70); puff(0, .06, .15, 500); },
    tick: a => tone(500 + a * 5, 0, .035, 'square', .05),
    mag: () => { tone(110, 0, .1, 'sine', .55, 62); tone(1500, .015, .05, 'square', .09); tone(980, .03, .12, 'triangle', .2, 1320); },
    pop: c => { const f = 420 + 70 * Math.min(8, c || 0); tone(f, 0, .11, 'sine', .5, f * 2.6); puff(0, .09, .4, 2600); [1, 1.26, 1.5].forEach((k, i) => tone(f * 2 * k, .07 + i * .05, .2, 'triangle', .2)); },
    tap: () => tone(620, 0, .05, 'triangle', .18),
    no: () => { tone(233, 0, .16, 'triangle', .35, 196); tone(175, .14, .26, 'triangle', .35, 130); },
    good: c => { const b = Math.min(5, c || 0); [0, 2, 4, 5].forEach((k, i) => tone(P[Math.min(9, b + k)], i * .075, .24, 'triangle', .28)); },
    bull: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .055, .32, 'sine', .25)); puff(.05, .4, .06, 6000); },
    solve: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .09, .4, 'triangle', .25)); tone(262, 0, .6, 'sine', .3); puff(.2, .5, .07, 5000); },
    star: n => { tone([659, 880, 1175][n] || 659, 0, .4, 'triangle', .32); puff(0, .2, .08, 5000); },
    slug: () => { tone(260, 0, .18, 'sine', .3, 420); tone(420, .16, .2, 'sine', .25, 240); },
    over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * .17, .3, 'triangle', .3))
  };
  /* ---------- music: a slow marimba tune, made up as it goes from four chords, so it never loops exactly ---------- */
  const CH = [[41, 60, 64, 67, 69], [43, 59, 62, 67, 69], [40, 59, 62, 64, 67], [45, 60, 64, 67, 72]], LEAD = [72, 74, 76, 79, 81, 84], hz = m => 440 * 2 ** ((m - 69) / 12), BEAT = 60 / 84 / 2;
  let timer = 0, next = 0, step = 0, spot = 2;
  function note(m, t, d, v, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz(m); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05); }
  const marimba = (m, t, v) => { note(m, t, .7, v); note(m + 24, t, .12, v * .22); };
  function beat(t) { // one eighth note
    const bar = Math.floor(step / 8) % 4, k = step % 8, c = CH[bar]; if (k === 0) { note(c[0], t, 1.5, .5, 'triangle'); c.slice(1).forEach((m, i) => note(m - 12, t + i * .02, 2.6, .07)); } if (k === 4) note(c[0] + 7, t, .9, .3, 'triangle');
    if (k % 2 === 0 || Math.random() < .45) marimba(c[1 + (k * 3 + bar) % 4], t, k % 4 ? .15 : .2);
    if (Math.floor(step / 32) % 2 && Math.random() < (k % 2 ? .22 : .6)) { spot = Math.max(0, Math.min(LEAD.length - 1, spot + [-1, -1, 0, 1, 1, 2, -2][Math.floor(Math.random() * 7)])); marimba(LEAD[spot], t, .17); } step++; }
  function jam() { // start or stop the tune to match the switch and whether the page is showing
    const go = tune && ac && ac.state === 'running' && !(root.document && root.document.hidden); if (!ac) return;
    if (go && !timer) { next = ac.currentTime + .1; bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(.13, ac.currentTime, .8); timer = setInterval(() => { if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .6) { beat(next); next += BEAT; } }, 120); }
    if (!go && timer) { clearInterval(timer); timer = 0; bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(.0001, ac.currentTime, .12); } }
  if (root.document) root.document.addEventListener('visibilitychange', () => { if (!ac) return; if (!root.document.hidden && ac.state !== 'running') ac.resume().then(jam, () => {}); jam(); });

  const hit = (n, x) => { try { S[n](x); } catch (e) {} };
  root.SFX = { wake: () => wake().catch(() => {}), set: v => { on = v; }, music: v => { tune = v; jam(); }, state: () => ac ? ac.state : 'none',
    play: (n, x) => { if (!on || !S[n] || !ac) return; if (ac.state === 'running') return hit(n, x); const t = Date.now(); ac.resume().then(() => { if (Date.now() - t < 400) hit(n, x); }, () => {}); }, // the very first tap used to be silent
    level: () => { if (!ear) return 0; const b = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(b); return Math.sqrt(b.reduce((s, v) => s + v * v, 0) / b.length); } };
})(globalThis);
