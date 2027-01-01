// Every idea has a review, it isn't about the question that follows, and its pictures draw.
const J = process.env.GAME ? process.env.GAME + '/js/' : __dirname + '/../js/';
for (const f of [...require('./files.js'), 'molfig', 'review']) require(J + f + '.js');
const bad = [], used = new Set(); let n = 0, pics = 0;
// every pill has two real colors and a name
Object.values(COACH.ALL).flatMap(i => i.keys).filter(k => k.includes(':')).forEach(k => { const i = CARDS.get(k); if (!i.els || i.els.length < 2 && !/^(size|ie)/.test(k) && !i.els.length || i.els.some(e => !DATA.ELEMENTS[e]) || !i.text || !(i.d > 0)) bad.push([k, 'pill', JSON.stringify(i.els), i.text, i.d]); });
Object.entries(COACH.ALL).forEach(([id, i]) => { if (/§|^q/.test(id) || !i.name) return; const R = REVIEW.of(id); if (!R) return bad.push([id, 'no review']); n++; used.add(REVIEW.SAME[id] || id);
  if (R.points.length !== 3) bad.push([id, 'points']); if (R.ex.length < 3 || R.ex.length > 4) bad.push([id, 'example steps', R.ex.length]);
  [...R.points, ...R.ex].forEach(t => { if (/undefined|NaN|  /.test(t) || t.length > 215) bad.push([id, t.length, t]); });
  i.keys.forEach(k => { const m = DATA.COMPOUNDS[k] && CHEM.get(k); if (R.fig) { const f = REVIEW.fig(R.fig, k); pics++; if (R.fig.startsWith('lewis') ? !f || m && f.includes(`<figcaption>${m.name},`) : !f.startsWith('<svg')) bad.push([id, k, 'the picture is missing or gives it away']); if (/NaN|undefined/.test(f)) bad.push([id, k, 'picture broken']); }
    if (m && new RegExp(`(^|[^A-Za-z₀-₉])${m.text.replace(/[()]/g, '\\$&')}([^A-Za-z₀-₉⁺⁻²³]|$)`).test(R.ex[0])) bad.push([id, k, 'the example is the question']); }); });
Object.keys(REVIEW.LESSONS).forEach(k => { if (!used.has(k)) bad.push([k, 'never used']); });
console.log(bad.length ? 'BAD ' + JSON.stringify(bad.slice(0, 20), null, 1) : `review OK: ${n} ideas, ${Object.keys(REVIEW.LESSONS).length} lessons, ${pics} pictures`);
