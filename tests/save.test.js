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
console.log(bad.length ? 'save FAILED: ' + bad.join('; ') : 'save OK'); process.exitCode = bad.length ? 1 : 0;
