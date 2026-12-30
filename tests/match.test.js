/* Reads every deck in js/facts.js and plays rounds without a screen. Run: node tests/match.test.js */
const path = require('path'), dir = process.env.GAME || path.join(__dirname, '..'); for (const f of [...require('./files.js'), 'facts', 'match']) require(path.join(dir, 'js', f + '.js'));
const bad = []; let n = 0; const ids = new Set(), LV = new Set(DATA.LEVELS.map(l => l.id));
for (const d of FACTS) {
  if (ids.has(d.id)) bad.push([d.id, 'twice']); ids.add(d.id); if (d.pairs.length < 7) bad.push([d.id, 'too few']); d.levels.forEach(l => { if (!LV.has(l)) bad.push([d.id, 'no level', l]); });
  const T = new Set(); for (const p of d.pairs) { n++; if (p.length !== 2 || !p[0] || !p[1]) bad.push([d.id, p]); else { if (T.has(p[0])) bad.push([d.id, 'word twice', p[0]]); T.add(p[0]); if (p[0].length > 36 || p[1].length > 58) bad.push([d.id, 'long', p]); if (/  |undefined/.test(p.join())) bad.push([d.id, p]); if (p[0] === p[1]) bad.push([d.id, p]); } }
}
for (const l of DATA.LEVELS) if (!MATCH.forLevel(l.id).length && !['tug', 'line', 'crack', 'final'].includes(l.id)) bad.push(['no deck for', l.id]);
// names on the shape decks agree with the chemistry engine, and ions with the compound names
{ const S = MATCH.find('molecules'); for (const [f, s] of S.pairs) { const k = f.replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)), m = DATA.COMPOUNDS[k] && CHEM.get(k); if (!m) { if (k !== 'XeF4' || s !== CHEM.SHAPE['6,2']) bad.push(['no compound', k]); continue; } const g = CHEM.site(m.forms[0], m.centers[0]).shape; if (g.toLowerCase() !== s.toLowerCase()) bad.push([k, g, s]); } }
{ const seen = new Set(); for (const [t, s] of MATCH.find('shapes').pairs) { const [b, l] = t.match(/\d/g).map(Number), g = CHEM.SHAPE[`${b + l},${l}`]; if (!g) bad.push(['shape', t]); else { const nm = Array.isArray(g) ? g : [g]; if (!nm.some(x => String(x).toLowerCase() === s.toLowerCase())) bad.push([t, g, s]); } } }
// deal never puts up two pairs that could be mistaken for each other, and always finishes
for (let r = 0; r < 4000; r++) { const d = FACTS[r % FACTS.length], q = r % 7 ? MATCH.pick(d, {}) : MATCH.mixed({}); let on = [], left = q.length, guard = 0; while (left && guard++ < 200) { const got = MATCH.deal(q, on, MATCH.SEEN - on.length); on.push(...got); if (new Set(on.map(p => p.t)).size !== on.length || new Set(on.map(p => p.m)).size !== on.length) { bad.push([d.id, 'clash']); break; } if (!on.length) { bad.push([d.id, 'stuck']); break; } on.shift(); left--; } if (left) bad.push([d.id, 'never ends']); }
if (bad.length) { console.log(bad.slice(0, 30)); process.exit(1); } console.log(`match OK: ${FACTS.length} decks, ${n} pairs`);
