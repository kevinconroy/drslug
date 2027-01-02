// js/push.js and the VSEPR tutorial: the pushes are equal at the measured angle and nowhere else, and the tutorial says what the model does.
const load = require('./files.js'); for (const f of load) require('../js/' + f + '.js'); require('../js/push.js'); require('../js/vsepr.js');
const C = CHEM, P = PUSH; let n = 0, bad = 0; const ok = (t, v) => { n++; if (!v) { bad++; console.log('BAD', t); } };
const one = (name, q) => { const m = P.make(q), win = t => { const r = m.at(t); return r.out - r.in; }; for (let t = P.LOW; t <= 180; t += .5) { const d = win(t); if (t < q.real - .6) ok(`${name} opens at ${t}`, d > 0); else if (t > q.real + .6) ok(`${name} closes at ${t}`, d < 0); } const r = m.at(Math.max(P.LOW, q.real)); ok(`${name} equal at ${q.real}`, Math.abs(r.out - r.in) < .004); return m; };
for (const k of Object.keys(DATA.COMPOUNDS)) { const c = C.get(k); if (c) C.angles(c).forEach((q, i) => one(`${k} ${i}`, q)); }
// one rule gives the three angles everyone learns: a lone pair pushes 1.25 times as hard as a bond
for (const k of ['CH4', 'NH3', 'H2O']) ok(`${k} needs no help`, Math.abs(P.make(C.angles(C.get(k))[0]).k - 1) < .03);
// letting go brings it back from either side
for (const k of ['CO2', 'BF3', 'CH4', 'NH3', 'H2O', 'SF6']) for (const from of [65, 100, 150, 178]) { const q = C.angles(C.get(k))[0], m = P.model(q, { t: from }); for (let i = 0; i < 600; i++) m.free(1 / 60); ok(`${k} from ${from} settles at ${q.real}: ${m.t}`, m.t === q.real); }
// the tutorial
const V = VSEPR, EN = { 180: '180°', 120: '120°', 109.5: '109.5°' }; for (const k of Object.keys(V.MODELS)) { const [, out, o, sn, lp, , ring] = V.MODELS[k], q = V.model(k); ok(`${k} atoms`, out.split(' ').length === sn - lp && o.length === sn - lp && q.D.b.length === sn - lp && q.D.l.length === lp && ring.every(i => i < sn - lp)); one('tutorial ' + k, q); }
for (const [k, [m]] of Object.entries(V.ALL)) { const [sn, lp] = k.split(',').map(Number); ok(`${k} shows ${m}`, V.MODELS[m][3] === sn && V.MODELS[m][4] === lp && C.SHAPE[k]); }
V.STEPS.forEach((s, i) => { ok(`step ${i + 1}`, (s.play || V.MODELS[s.m]) && (s.ask ? s.a.length === 3 && s.why && s.at < 3 : s.t && s.p.length) && (!s.need || s.go && s.done) && (!s.was || V.MODELS[s.was])); const r = s.done && (s.done.match(/(\d+(?:\.\d)?)°/) || [])[1]; if (r && s.need === 'swing') ok(`step ${i + 1} says ${r}`, Math.abs(r - V.MODELS[s.m][5]) < .6); });
console.log(bad ? `push: ${bad} of ${n} BAD` : `push OK: ${n} checks`); process.exit(bad ? 1 : 0);
