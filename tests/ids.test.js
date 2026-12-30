// Every id ever released still works. Saves and links hold these ids, so this is what keeps old progress and old links alive.
//   node tests/ids.test.js                      check
//   node tests/ids.test.js --accept             record new levels, ideas and questions, and small changes of wording
//   node tests/ids.test.js --reworded 12.1#4    this quick question is still the same one, though it reads very differently now
const fs = require('fs'), file = __dirname + '/ids.json', dir = process.env.GAME || __dirname + '/..'; globalThis.window = globalThis;
for (const f of [...require('./files.js'), 'facts', 'ids']) require(`${dir}/js/${f}.js`); require(`${dir}/js/chain.js`);
const text = q => { if (typeof q !== 'function') return q[0]; const r = Math.random; Math.random = () => .5; try { return q()[0]; } finally { Math.random = r; } };
const now = { level: DATA.LEVELS.map(l => l.id), idea: Object.keys(COACH.ALL), section: READ.SECTIONS.map(s => s.n), question: [...new Set([...Object.values(COACH.ALL).flatMap(i => i.keys), ...DATA.LEVELS.flatMap(l => [...l.pool, l.boss]), ...Object.keys(DATA.COMPOUNDS)])], deck: FACTS.map(d => d.id), part: DATA.PARTS.map(p => p.name), mol: Object.keys(CHAIN.MOLS) };
const lists = { ...Object.fromEntries(Object.entries(READ.ASK).map(([n, L]) => [n, L.map(text)])), ...Object.fromEntries(Object.entries(ATOMS.ASKS).map(([n, L]) => [n, L.map(text)])) };
const words = t => new Set(String(t).replace(/<[^>]+>/g, '').toLowerCase().match(/[a-z0-9₀-₉⁰-⁹]+/g) || []), like = (a, b) => { const A = words(a), B = words(b); let n = 0; A.forEach(w => B.has(w) && n++); return n / Math.max(1, Math.min(A.size, B.size)); };
const old = JSON.parse(fs.readFileSync(file, 'utf8')), bad = [], fresh = [], arg = process.argv.slice(2), accept = arg.includes('--accept') || arg.includes('--reworded'), same = arg.slice(arg.indexOf('--reworded') + 1);
for (const kind in now) { const has = new Set(now[kind]); for (const id of old[kind] || []) { const n = IDS.now(kind, id); if (n && !has.has(n)) bad.push(`${kind} "${id}" is gone. Put it back, or say what became of it in MOVED (js/ids.js)`); if (n !== id && has.has(id)) bad.push(`${kind} "${id}" is in MOVED but still in the game`); }
  const seen = new Set(old[kind] || []); now[kind].filter(id => !seen.has(id)).forEach(id => { fresh.push(`${kind} ${id}`); if (accept) (old[kind] = old[kind] || []).push(id); }); }
for (const n in old.lists) old.lists[n].forEach((was, i) => { const is = (lists[n] || [])[i], tag = `${n}#${i}`; if (was === is || is === undefined && IDS.now('section', n) !== n) return;
  if (is === undefined) return bad.push(`${tag} was taken out: "${was}". Later questions in a list keep their places, so replace it with another on the same point`);
  if (like(was, is) < .5 && !(arg.includes('--reworded') && same.includes(tag))) return bad.push(`${tag} is a different question now. It was "${was}" and is "${is}". Add new ones at the end of the list. If it's the same one reworded, run this with --reworded ${tag}`); if (accept) old.lists[n][i] = is; else fresh.push(tag); });
for (const n in lists) lists[n].slice((old.lists[n] || []).length).forEach((t, j) => { fresh.push(`${n} "${t.slice(0, 40)}"`); if (accept) (old.lists[n] = old.lists[n] || []).push(t); });
// MOVED must lead somewhere, and not in a circle
for (const kind in IDS.MOVED) for (const id in IDS.MOVED[kind]) { const n = IDS.now(kind, id); if (n && !new Set(now[kind]).has(n)) bad.push(`MOVED sends ${kind} "${id}" to "${n}", which doesn't exist`); }
if (accept && !bad.length) { const one = v => Array.isArray(v) ? JSON.stringify(v) : `{\n${Object.entries(v).map(([k, x]) => `  ${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n }`; fs.writeFileSync(file, `{\n${Object.entries(old).map(([k, v]) => ` ${JSON.stringify(k)}: ${one(v)}`).join(',\n')}\n}\n`); }
else if (fresh.length) bad.push(`${fresh.length} new or reworded: ${fresh.slice(0, 5).join('; ')}${fresh.length > 5 ? '…' : ''}. Record them with: node tests/ids.test.js --accept`);
console.log(bad.length ? 'ids FAILED:\n  ' + bad.slice(0, 20).join('\n  ') : `ids OK: ${Object.values(now).reduce((s, a) => s + a.length, 0)} ids and ${Object.values(lists).flat().length} quick questions${accept ? `, ${fresh.length} recorded` : ''}`); process.exitCode = bad.length ? 1 : 0;
