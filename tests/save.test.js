// Saves: damaged ones, two copies becoming one, and two open tabs.
const store = {}, fake = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true });
const file = require.resolve(__dirname + '/../js/save.js'), tab = () => { delete require.cache[file]; require(file); return globalThis.SAVE; };
const bad = [], ok = (name, v) => v || bad.push(name), KEY = 'octet-grove-1', saved = () => JSON.parse(store[KEY]);
const run = { mode: 'level', lv: 'first', name: 'First bonds', skills: ['lone'], keys: ['H2O'], left: ['H2O'], tier: 0 }, S = tab();
// damaged rounds are dropped, good ones stay
ok('a good round stays', S.clean({ stars: {}, run }).run);
[['no keys', { keys: undefined }], ['junk left', { left: [null] }], ['nothing left', { left: [] }], ['no name', { name: undefined }], ['no skills', { skills: undefined }]].forEach(([n, c]) => ok('dropped: ' + n, !S.clean({ stars: {}, run: { ...run, ...c } }).run));
ok('a broken log is removed, not the round', (r => r && !('log' in r))(S.clean({ stars: {}, run: { ...run, log: null } }).run));
ok('a saved test always has a length', S.clean({ stars: {}, test: { levels: ['lone'], skills: ['lone'], tier: 0 } }).test.n === 1);
// merging keeps the best of both, and the round in progress
const m = S.merge({ stars: { first: [3, 0, 0] }, best: { first: 10 }, at: 1, run }, { stars: { first: [1, 2, 0], lone: [1, 0, 0] }, best: { first: 20 }, at: 2 });
ok('best stars', m.stars.first.join() === '3,2,0' && m.stars.lone[0] === 1); ok('best score', m.best.first === 20); ok('the round survives a newer save', !!m.run);
ok('an erase beats an older save', !S.merge({ stars: {}, wiped: 5, at: 5 }, { stars: { first: [3, 0, 0] }, at: 2 }).stars.first);
// two tabs
const A = tab(), a = A.load(), B = tab(), b = B.load(); b.stars = { first: [3, 0, 0] }; B.write(); a.sound = false; A.write();
ok('the other tab’s stars stay', saved().stars.first && saved().stars.first[0] === 3); ok('and this tab’s change too', saved().sound === false);
// ---- updates ----
const fs = require('fs'), path = require('path'), dir = process.env.GAME || __dirname + '/..'; globalThis.window = globalThis; for (const f of [...require('./files.js'), 'ids', 'worked', 'molfig', 'paper', 'given', 'sets', 'facts', 'exam']) require(`${dir}/js/${f}.js`);
const wipe = () => Object.keys(store).forEach(k => delete store[k]), put = d => { store[KEY] = JSON.stringify(d); }, real = k => k.includes(':') ? CARDS.has(k) : !!DATA.COMPOUNDS[k], N = tab(), copy = d => JSON.parse(JSON.stringify(d));
// a real save from each old release opens with everything in it
const files = fs.readdirSync(__dirname + '/saves').filter(f => f.endsWith('.json')); ok('there are old saves to try', files.length > 5);
files.forEach(f => { const v = path.basename(f, '.json'), d = JSON.parse(fs.readFileSync(`${__dirname}/saves/${f}`, 'utf8')), had = copy(d), o = N.clean(d);
  ok(`${v}: stars`, JSON.stringify(o.stars) === JSON.stringify(had.stars) && Object.keys(o.stars).every(id => id[0] === '§' || DATA.LEVELS.some(l => l.id === id))); ok(`${v}: scores`, JSON.stringify(o.best) === JSON.stringify(had.best));
  ok(`${v}: what you know`, Object.keys(had.know).every(k => o.know[k] && o.know[k].r === had.know[k].r && o.know[k].due === had.know[k].due && COACH.ALL[k]) && Object.keys(o.know).length === Object.keys(had.know).length);
  ok(`${v}: the round`, o.run && o.run.left.join() === had.run.left.join() && o.run.left.every(real) && DATA.LEVELS.some(l => l.id === o.run.lv)); ok(`${v}: settings`, o.sound === had.sound && o.table.tint === had.table.tint); ok(`${v}: the original isn't touched`, JSON.stringify(d) === JSON.stringify(had));
  if (had.exam) ok(`${v}: the exam`, o.exam.L.length === had.exam.L.length && o.exam.L.every(x => x.key === 'mc' ? x.mc.length : x.key.startsWith('set:') || real(x.key))); ok(`${v}: today's format`, o.v === N.FORMAT); });
// 1.5 had no electron count. It's switched on where the level has one, once
const old15 = { stars: { lone: [2, 0, 0] }, pick: { lone: { skills: ['lone'], tier: 0 } } }, u = N.clean(old15); ok('1.5: counting is on', u.pick.lone.skills.join() === 'count,lone'); ok('and off stays off after that', N.clean({ ...u, pick: { lone: { skills: ['lone'], tier: 0 } } }).pick.lone.skills.join() === 'lone');
// a newer save in an older page: nothing it doesn't know is lost, here or in a merge, and the format number isn't lowered
const next = { v: 9, stars: { first: [3, 0, 0] }, know: { 'atom/isotopes': { r: 2, n: 3, m: 0, k: '', gap: 1, due: 5, streak: 4 } }, badges: { gold: 1 }, at: 5 }, kept = N.merge({ stars: { lone: [1, 0, 0] }, at: 9 }, next); ok('new kinds of data are kept', kept.badges && kept.badges.gold === 1 && kept.know['atom/isotopes'].streak === 4 && kept.v === 9 && kept.stars.lone);
// renamed, merged and removed things
const M = IDS.MOVED; M.level.oldlone = 'lone'; M.idea['atom/old'] = 'atom/isotopes'; M.question.OLD1 = 'H2O'; M.question.OLD2 = 'OLD1'; M.question.GONE = ''; M.section['4.9'] = '4.4';
const mv = N.clean({ stars: { oldlone: [3, 0, 0], lone: [1, 2, 0], '§4.9': [2, 0, 0] }, know: { 'atom/old': { r: 3, n: 9, m: 0, k: 'OLD2', gap: 1, due: 1 }, 'atom/isotopes': { r: 1, n: 1, m: 0, k: '', gap: 1, due: 1 } }, tricky: { GONE: ['lone'], OLD2: ['lone'] }, built: { OLD1: 1 }, run: { ...run, lv: 'oldlone', keys: ['OLD2', 'GONE', 'NH3'], left: ['GONE', 'OLD2'], seed: { OLD1: 5 }, ids: { OLD1: 'atom/old' } } });
ok('stars follow a renamed level', mv.stars.lone.join() === '3,2,0' && !mv.stars.oldlone && mv.stars['§4.4'][0] === 2); ok('what you know follows', mv.know['atom/isotopes'].r === 3 && mv.know['atom/isotopes'].k === 'H2O' && !mv.know['atom/old']); ok('misses and drawings follow', mv.tricky.H2O && !('GONE' in mv.tricky) && mv.built.H2O);
ok('a round carries on without what was removed', mv.run.left.join() === 'H2O' && mv.run.keys.join() === 'H2O,NH3' && mv.run.lv === 'lone' && mv.run.seed.H2O === 5 && mv.run.ids.H2O === 'atom/isotopes'); ok('a round with nothing left ends', N.clean({ stars: {}, run: { ...run, left: ['GONE'] } }).run === null); ['oldlone'].forEach(k => delete M.level[k]); delete M.idea['atom/old']; ['OLD1', 'OLD2', 'GONE'].forEach(k => delete M.question[k]); delete M.section['4.9'];
// earlier saves: one before an update, one a day, one before erasing, and you can go back
wipe(); globalThis.SLUG_INFO = { version: '9.1' }; put({ v: 3, app: '9.0', stars: { first: [3, 0, 0] }, at: 100 }); let T = tab(), t = T.load(); ok('an update keeps a copy first', T.earlier().length === 1 && T.earlier()[0].why === 'update' && T.earlier()[0].save.app === '9.0'); T = tab(); t = T.load(); ok('and only one', T.earlier().length === 1); T.write(); ok('the save says which version wrote it', saved().app === '9.1' && saved().v === T.FORMAT);
T.keep('erase', t); Object.assign(t, { stars: {}, know: {}, wiped: Date.now() }); T.write(); ok('erased', !saved().stars.first); T.back(T.earlier().findIndex(x => x.why === 'erase')); ok('and back again', saved().stars.first[0] === 3); ok('an older copy can’t undo that', !T.merge(saved(), { stars: { lone: [3, 0, 0] }, at: 50 }).stars.lone);
const room = fake.setItem; let cap = 900; fake.setItem = (k, v) => { if (k === KEY + '-old' && v.length > cap) throw new Error('full'); room(k, v); }; t.at = 7e12; T.keep('day', t); ok('out of room: the oldest goes, the save stays', T.earlier().length >= 1 && T.earlier()[0].why === 'day' && saved().stars.first); fake.setItem = room; delete globalThis.SLUG_INFO;
// the list of recent rounds: bad ones are dropped, two devices are put together, and it stays at 30
{ const A = tab(), r = (at, o = {}) => ({ at, mode: 'level', id: 'lone', kind: '', tier: 0, ok: 3, of: 5, ...o }), c = A.clean({ past: [r(1), r(2, { ok: 9 }), { at: 3 }, 'x', r(4, { of: 0 }), r(5, { tier: 7 })] }).past; ok('rounds are tidied', c.length === 3 && c[1].ok === 5 && c[2].tier === 0); ok('a save without them stays without', A.clean({}).past === undefined);
  const m = A.merge({ at: 1, past: [r(1), r(3)] }, { at: 2, past: [r(2), r(3)] }).past; ok('rounds from both devices, in order', m.map(x => x.at).join() === '1,2,3'); ok('at most 30', A.merge({ at: 1, past: Array.from({ length: 30 }, (_, i) => r(i + 1)) }, { at: 2, past: Array.from({ length: 30 }, (_, i) => r(i + 100)) }).past.length === 30); }
console.log(bad.length ? 'save FAILED: ' + bad.join('; ') : `save OK: ${files.length} old releases`); process.exitCode = bad.length ? 1 : 0;
