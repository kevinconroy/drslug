/* Plays thousands of simulated rounds against js/coach.js. Run: node tests/coach.test.js */
const path = require('path'), assert = require('assert'); for (const f of [...require('./files.js')]) require(path.join(process.env.GAME || path.join(__dirname, '..'), 'js', f + '.js'));
const { LEVELS } = DATA, diff = k => (k.includes(':') ? CARDS.get(k) : CHEM.get(k)).d, DAY = 864e5; let n = 0;
// every problem in every level belongs to exactly one idea of that level, and every idea is real
for (const l of LEVELS) { const I = COACH.of(l.id), mine = I.flatMap(i => i.keys), all = [...new Set([...l.pool, l.boss])]; assert(I.length, l.id + ' has no ideas'); assert.equal(new Set(mine).size, mine.length, l.id + ' lists a problem twice'); for (const k of all) assert(mine.includes(k), `${l.id}: ${k} has no idea`); for (const k of mine) { assert(k.includes(':') ? CARDS.has(k) : DATA.COMPOUNDS[k], `${l.id}: ${k} doesn't exist`); diff(k); } }
// a round, played by someone who gets each problem right with chance p (or by a rule)
function play(l, know, right, now = 0, exam = false, drill = false) {
  let q = (drill ? COACH.drill : COACH.plan)(l, know, diff, now), len = 0, seen = new Set(), last = '', again = {}, brk = {}, slips = {}; const start = q.length; assert.equal(q[q.length - 1], l.boss); assert(new Set(q).size === q.length, 'same pill twice'); assert(start >= Math.min(4, l.pool.length) && start <= (drill ? 13 : 8), l.id + ' starts with ' + start);
  for (const i of COACH.of(l.id)) assert(q.some(k => i.keys.includes(k)), `${l.id} skips ${i.name}`);
  while (q.length) { const k = q.shift(), I = COACH.idea(k, l.id), ok = right(I, len); len++; assert(len < 400, 'never ends'); if (!ok && !brk[k] && (slips[I.id] = (slips[I.id] || 0) + 1) <= 3) { const e = COACH.extra(I, k, know, diff, q, l.id); assert(I.keys.includes(e.key), 'extra is about something else'); if (I.keys.some(x => x !== k && !q.includes(x))) assert.notEqual(e.key, k); q.splice(e.at, 0, e.key); if (e.breather) { q.unshift(e.breather); brk[e.breather] = 1; assert.notEqual(COACH.idea(e.breather, l.id).id, I.id); } if (q.length > 1 && COACH.of(l.id).length > 1) assert(q[0] !== e.key, 'no break before the extra'); }
    delete brk[k]; COACH.mark(know, I.id, { clean: ok, exam, key: k, now }); n++; }
  return { start, len };
}
let worst = 0; for (const l of LEVELS) {
  for (let r = 0; r < 40; r++) { const a = play(l, {}, () => true); assert.equal(a.len, a.start, 'extras with no misses'); const b = play(l, {}, (I, i) => i !== 0); assert(b.len > b.start && b.len <= b.start + 2, 'one miss adds one pill, and at most one breather'); const c = play(l, {}, () => Math.random() < .5); worst = Math.max(worst, c.len - c.start); }
  // two clean rounds in Guided gets every idea ready for Exam, one clean round in Exam finishes it, and a miss takes a step back
  const know = {}; for (let d = 0; d < 2; d++) play(l, know, () => true, d * 8 * DAY); for (const i of COACH.of(l.id)) assert.equal(COACH.rung(know, i.id), 2, `${l.id}/${i.name}`); play(l, know, () => true, 30 * DAY, true); for (const i of COACH.of(l.id)) assert.equal(COACH.rung(know, i.id), 3);
  const i0 = COACH.of(l.id)[0]; COACH.mark(know, i0.id, { clean: false, exam: true, key: i0.keys[0] }); assert.equal(COACH.rung(know, i0.id), 2); assert(COACH.of(l.id).every(i => i.keys.length >= 4), `${l.id} is thin: ${COACH.of(l.id).filter(i => i.keys.length < 4).map(i => i.name)}`);
}
// Guided: a new idea comes up twice (the last problem counts), not back to back when that can be helped, and one clean round gets every idea ready for Exam
for (const l of LEVELS) for (let r = 0; r < 25; r++) { const q = COACH.drill(l, {}, diff, 0), I = COACH.of(l.id), at = i => q.map((k, n) => i.keys.includes(k) ? n : -1).filter(n => n >= 0); assert.equal(q[q.length - 1], l.boss); assert.equal(new Set(q).size, q.length); if (I.length <= 5) I.forEach(i => assert(at(i).length >= 2, `${l.id}: ${i.name} comes up once`)); if (I.length > 2) I.forEach(i => { const p = at(i); assert(p.length < 2 || p[1] - p[0] > 1, `${l.id}: ${i.name} twice in a row`); });
  const know = {}; play(l, know, () => true, 0, false, true); if (I.length <= 5) I.forEach(i => assert.equal(COACH.rung(know, i.id), 2, `${l.id}/${i.name}`)); const w = play(l, {}, () => Math.random() < .5, 0, false, true); worst = Math.max(worst, w.len - w.start); }
// every book section with quick questions belongs to one level, and a few Guided rounds get through all of them
{ const S = READ.SECTIONS.filter(s => s.keys.some(k => k.startsWith('q:'))).map(s => s.n); assert.deepEqual(Object.values(COACH.FACTS).flat().sort(), S.slice().sort()); for (const l of LEVELS) { const F = COACH.FACTS[l.id] || [], know = {}; for (let r = 0; r < 6; r++) play(l, know, () => true, 0, false, true); F.forEach(n => assert(know['§' + n], `${l.id} never asks about ${n}`)); } }
// reviews: nothing is due right away, everything is due a month later, and gaps grow
{ const know = {}; play(LEVELS[0], know, () => true, 0); assert.equal(COACH.due(know, 1000).length, 0); assert.equal(COACH.due(know, 31 * DAY).length, 4); assert(COACH.review(know, diff, 6, 31 * DAY).length === 4); let g = 0; for (let i = 0; i < 6; i++) { const o = COACH.mark(know, 'atom/isotopes', { clean: true, exam: true, key: 'atom:H-2', now: 0 }); assert(o.gap >= g); g = o.gap; } assert(g === 30); }
// getting better shows harder problems
{ const avg = r => { let s = 0; for (let i = 0; i < 600; i++) s += diff(COACH.example(COACH.ALL['fill/filling-order'], { 'fill/filling-order': { r } }, diff)); return s / 600; }; assert(avg(0) + 1 < avg(2)); }
console.log(`coach OK: ${n.toLocaleString()} simulated problems, at most ${worst} extra pills for someone guessing half of them wrong`);
