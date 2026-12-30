/* What to practice next. Everything here is worked out from the save, so it needs no screen and tests/next.test.js can play it through.
     NEXT.form(S)      how the player is doing: { n, rate, strong, shaky, fresh }. Right the first time counts, and recent rounds count more
     NEXT.lewis(S)     { kind, tier, n, count, charge, why }      which structures to build
     NEXT.level(S)     { lv, tier, why, step }                    step: new, again, back (an easier one first), skipped, exam or done
     NEXT.tier(S, lv)  { tier, why }                              Guided or Exam for a level
     NEXT.read(S)      { sec, tier, why }                         a section of the book
     NEXT.match(S)     { deck, why }
     NEXT.exam(S)      { parts, n, f, why }
     NEXT.test(S)      { levels, why } or null                    the topics that need work
     NEXT.due(S)       { ids, names, wait }                       ideas to refresh, and hours since the last session
     NEXT.home(S)      which of these comes first on the first page: 'run', 'due' or 'level'
     NEXT.log(S, r)    writes a finished round into S.past
   why is one short sentence for the player. Mode: 0 is Guided, 2 is Exam.
   S.past holds the last 30 rounds: { at, mode, id, kind, tier, ok, of }. ok: how many of the of problems were right the first time. */
(function (root) {
  const { LEVELS, PARTS, COMPOUNDS } = root.DATA, CO = root.COACH, HOUR = 36e5, MOST = 30, low = t => t[0].toLowerCase() + t.slice(1), list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
  const past = S => Array.isArray(S.past) ? S.past : [], share = r => r.of ? r.ok / r.of : 1, stars = (S, id) => Math.max(0, ...((S.stars || {})[id] || [0])), exam = (S, id) => ((S.stars || {})[id] || [])[2] || 0, rung = (S, id) => CO.rung(S.know || {}, id);
  const find = id => LEVELS.find(l => l.id === id), partOf = id => PARTS.find(p => p.ids.includes(id)), title = lv => lv.name;

  function form(S) {
    const K = Object.values(S.know || {}), n = K.reduce((s, k) => s + (k.n || 0), 0), miss = K.reduce((s, k) => s + (k.m || 0), 0), R = past(S).slice(-5), of = R.reduce((s, r) => s + r.of, 0), all = n ? 1 - miss / n : 0, now = of ? R.reduce((s, r) => s + r.ok, 0) / of : all, rate = of >= 5 ? .4 * all + .6 * now : all;
    return { n, rate, strong: n >= 8 && rate >= .85, shaky: n >= 5 && rate < .6, fresh: !n && !Object.keys(S.stars || {}).length };
  }

  /* ---------- Lewis structures ---------- */
  const KINDS = [['mix', 'Easy to hard', 'A bit of everything'], ['single', 'Single bonds', 'H₂O, NH₃, CH₄'], ['multi', 'Double and triple', 'CO₂, N₂, HCN'], ['chains', 'Longer chains', 'CH₃OH, C₂H₆'], ['ions', 'Ions', 'NO₃⁻, NH₄⁺'], ['rules', 'Rule breakers', 'BF₃, SF₆']];
  const poolOf = id => { const l = find(id); return [...new Set([...l.pool, l.boss])].filter(k => !k.includes(':')); };
  const ofKind = k => k === 'single' ? [...new Set([...poolOf('first'), ...poolOf('lone')])] : k === 'ions' ? Object.keys(COMPOUNDS).filter(x => root.CHEM.get(x).q && root.CHEM.get(x).centers.length) : k === 'mix' ? [...new Set(ORDER.flatMap(ofKind))] : poolOf(k);
  const ORDER = ['single', 'multi', 'chains', 'ions', 'rules'], SAY = { single: 'single bonds', multi: 'double and triple bonds', chains: 'longer chains', ions: 'ions', rules: 'rule breakers', mix: 'a mix of everything' }, HOLDS = {};
  /* Which ideas each kind of structure is about. */
  const about = k => HOLDS[k] || (HOLDS[k] = k === 'ions' ? ['charge/small-ions', 'charge/bigger-ions'].filter(id => CO.ALL[id]) : (k === 'single' ? ['first', 'lone'] : k === 'mix' ? [] : [k]).flatMap(l => CO.of(l).map(i => i.id)));
  const known = (S, k, need) => { const L = about(k), on = L.filter(id => rung(S, id) >= need).length, built = ofKind(k).filter(x => (S.built || {})[x]).length; return { part: L.length ? on / L.length : 0, built, any: built > 0 || L.some(id => (S.know || {})[id]) }; };
  function lewis(S) {
    const F = form(S), R = past(S).filter(r => r.mode === 'lewis'), last = R[R.length - 1], keep = S.lewis && [0, 1, 2].includes(S.lewis.n) ? S.lewis.n : 0, good = (S.stats || {}).count || [0, 0], sure = good[1] >= 12 && good[0] / good[1] >= .9;
    const out = (kind, tier, why, more = {}) => ({ kind, tier, n: F.shaky ? 0 : F.strong ? Math.max(1, keep) : keep, count: !sure || ['ions', 'rules'].includes(kind) && !known(S, kind, 1).any, charge: kind === 'ions' && known(S, 'ions', 1).any && known(S, 'ions', 1).part >= .5, why, ...more });
    const need = F.strong ? 1 : 2, rounds = k => R.filter(r => r.kind === k), fine = r => share(r) >= .8, solid = k => known(S, k, need).part >= .6 || rounds(k).slice(-need).filter(fine).length >= need, sharp = k => known(S, k, 3).part >= .6 || rounds(k).some(r => r.tier === 2 && fine(r));
    const started = R.length || ORDER.some(k => known(S, k, 1).any); if (!started) return out('single', 0, 'Start with single bonds. The tutor shows you each step.', { n: 0, fresh: true });
    if (last && share(last) < .5 && last.of >= 3) {
      if (last.tier === 2) return out(last.kind, 0, `Exam was hard last time. Take ${SAY[last.kind]} with the tutor.`, { n: 0 });
      const at = ORDER.indexOf(last.kind), two = R.slice(-2).length === 2 && R.slice(-2).every(r => r.kind === last.kind && share(r) < .5);
      if (at < 0) return out(ORDER.find(k => !solid(k)) || 'single', 0, 'The mix was hard last time. One kind at a time is easier.', { n: 0 });
      if (two && at) return out(ORDER[at - 1], 0, `Go back over ${SAY[ORDER[at - 1]]} first. ${SAY[last.kind][0].toUpperCase()}${SAY[last.kind].slice(1)} build on them.`, { n: 0 }); return out(last.kind, 0, `Another round of ${SAY[last.kind]}, to get more of them right the first time.`, { n: 0 });
    }
    const i = ORDER.findIndex(k => !solid(k));
    if (i >= 0) { const k = ORDER[i], K = known(S, k, 1), tried = K.any && (K.part > 0 || rounds(k).length), before = i && ORDER[i - 1]; return tried ? out(k, F.strong && K.part >= .6 ? 2 : 0, `Keep going with ${SAY[k]}. ${rounds(k).length || K.built > 1 ? 'You’re partway there.' : 'You’ve only just started them.'}`) : out(k, 0, before ? `You know ${SAY[before]}, so ${SAY[k]} are next.` : 'Start here. The tutor shows you each step.'); }
    // someone who gets nearly everything right goes straight to the mix
    const mixes = rounds('mix'), ready = F.strong && !(mixes.length && share(mixes[mixes.length - 1]) < .8), x = !ready && ORDER.find(k => !sharp(k)); if (x) return out(x, 2, `You know ${SAY[x]} with the tutor. Now try them with no help.`);
    return out('mix', 2, 'You know every kind. Mix them, with formal charges.', { n: Math.max(1, keep), charge: true, count: false });
  }

  /* ---------- levels ---------- */
  const cleared = (S, lv, need = 2) => { const L = CO.of(lv.id); return L.length > 0 && L.every(i => rung(S, i.id) >= need); };
  const rounds = (S, id) => past(S).filter(r => r.mode === 'level' && r.id === id);
  function tier(S, lv) {
    const R = rounds(S, lv.id), last = R[R.length - 1], g = Math.max(((S.stars || {})[lv.id] || [])[0] || 0, ((S.stars || {})[lv.id] || [])[1] || 0), e = exam(S, lv.id);
    if (last && last.tier === 2 && last.of >= 3 && share(last) < .5) return { tier: 0, why: 'Exam was hard last time. One round with the tutor first.' };
    if (e === 3) return { tier: 2, why: 'You have three stars in Exam. This is just to stay sharp.' }; if (e) return { tier: 2, why: 'You’ve started this one in Exam. Go for more stars.' };
    if (g === 3 || g && cleared(S, lv)) return { tier: 2, why: 'You know this with the tutor. Now try it in Exam.' }; if (form(S).strong && g >= 2) return { tier: 2, why: 'You’re getting these right the first time. Try it in Exam.' };
    return { tier: 0, why: g ? 'One more round with the tutor.' : '' };
  }
  function level(S) {
    const F = form(S), top = LEVELS.filter(l => stars(S, l.id)).pop(), R = past(S).filter(r => r.mode === 'level' && find(r.id)), last = R[R.length - 1], go = (lv, step, why, t) => ({ lv, step, why, tier: t === undefined ? tier(S, lv).tier : t });
    if (!top && !last) return go(LEVELS[0], 'new', 'A good place to start.', 0);
    if (last && share(last) < .5 && last.of >= 3) {
      const lv = find(last.id), hard = R.slice(-2).length === 2 && R.slice(-2).every(r => r.id === last.id && share(r) < .5), P = partOf(lv.id);
      if (hard && P) { const before = P.ids.slice(0, P.ids.indexOf(lv.id)).map(find), weak = before.map(l => [CO.of(l.id).reduce((s, i) => s + rung(S, i.id), 0) / Math.max(1, CO.of(l.id).length), l]).filter(x => x[0] < 2).sort((a, b) => a[0] - b[0])[0]; if (weak) return go(weak[1], 'back', `${lv.name} builds on this. Firm it up first, then go back.`, 0); }
      if (stars(S, lv.id) < 3) return go(lv, 'again', 'Another round, to get more of it right the first time.', 0);
    }
    const at = last && find(last.id).n > (top ? top.n : 0) ? find(last.id) : top; if (at && stars(S, at.id) < 2) return go(at, 'again', stars(S, at.id) ? `You have one star here. Two of them and you’re ready to move on.` : 'You started this one. Finish it off.');
    if (F.shaky && last && last.id === top.id && !cleared(S, top, 1)) { const L = CO.of(top.id).filter(i => rung(S, i.id) < 1).map(i => low(i.name)); return go(top, 'again', `One more round. Still to clear: ${list(L.slice(0, 2))}.`, 0); }
    const nx = LEVELS.slice(top.n).find(l => stars(S, l.id) < 2); if (nx) return go(nx, 'new', stars(S, (LEVELS[nx.n - 2] || top).id) ? `You’ve cleared ${title(LEVELS[nx.n - 2])}. This is next.` : `This comes after ${title(LEVELS[nx.n - 2])}.`);
    const sk = LEVELS.find(l => stars(S, l.id) < 2); if (sk) return go(sk, 'skipped', 'You skipped this one.');
    const ex = LEVELS.find(l => exam(S, l.id) < 2); if (ex) return go(ex, 'exam', 'You’ve been through every level. Now take them in Exam.', 2);
    return go(LEVELS.slice().sort((a, b) => ((S.best || {})[a.id] || 0) - ((S.best || {})[b.id] || 0))[0], 'done', 'Every level done, in Exam too. This one has your lowest score.', 2);
  }
  const skipped = S => { const top = LEVELS.filter(l => stars(S, l.id)).pop(); return top ? LEVELS.slice(0, top.n).filter(l => !stars(S, l.id)) : []; };

  /* ---------- the book ---------- */
  const SEC = () => root.READ.SECTIONS.filter(s => s.keys.length);
  function read(S) {
    const L = SEC(), R = past(S).filter(r => r.mode === 'book'), last = R[R.length - 1], done = L.filter(s => stars(S, '§' + s.n)), lastN = last ? last.id : done.length ? done[done.length - 1].n : '', i = L.findIndex(s => s.n === lastN), out = (s, why, t = 0) => ({ sec: s.n, name: s.t, tier: t, why });
    if (i >= 0) { const s = L[i], n = stars(S, '§' + s.n); if (n < 2) return out(s, n ? `You have one star on ${s.n}. Have another go.` : `You started ${s.n}. Have another go.`); const nx = L.slice(i + 1).find(x => stars(S, '§' + x.n) < 2); if (nx) return out(nx, `Next after ${s.n}.`); const old = L.find(x => stars(S, '§' + x.n) < 2); if (old) return out(old, 'You haven’t been quizzed on this one.'); return out(L.find(x => exam(S, '§' + x.n) < 2) || s, 'You’ve done every section. Now in Exam.', 2); }
    const lv = level(S).lv, s = lv.n > 1 && L.find(x => x.n === lv.sec) || L[0]; return out(s, lv.n > 1 ? `It goes with level ${lv.n}, ${title(lv)}.` : 'The start of the book.');
  }

  /* ---------- Match up ---------- */
  function match(S) {
    const F = root.FACTS || [], M = S.match || {}, on = F.map(d => { const got = d.pairs.filter(([t]) => (M[d.id] || {})[t] > 1).length, seen = Object.keys(M[d.id] || {}).length; return { d, got, seen, all: d.pairs.length }; }), open = on.filter(x => x.seen && x.got < x.all).sort((a, b) => b.got / b.all - a.got / a.all)[0];
    if (open) return { deck: open.d.id, name: open.d.name, why: `You know ${open.got} of ${open.all}.` }; const lv = level(S).lv, fit = F.filter(d => d.levels.includes(lv.id) && !(M[d.id])).sort((a, b) => a.levels.length - b.levels.length)[0]; if (fit) return { deck: fit.id, name: fit.name, why: lv.n > 1 || !form(S).fresh ? `It goes with level ${lv.n}, ${title(lv)}.` : 'A good place to start.' };
    const left = F.find(d => !M[d.id]); if (left) return { deck: left.id, name: left.name, why: 'You haven’t tried this one.' }; return { deck: '', name: 'A mix', why: 'You know every deck. Mix them to keep them.' };
  }

  /* ---------- Practice exam and Build a test ---------- */
  const weakest = (S, ids) => ids.map(find).map(l => { const L = CO.of(l.id), K = L.map(i => (S.know || {})[i.id]).filter(Boolean), n = K.reduce((s, k) => s + k.n, 0), m = K.reduce((s, k) => s + k.m, 0); return { l, n, rate: n ? 1 - m / n : 1, r: L.length ? L.reduce((s, i) => s + rung(S, i.id), 0) / L.length : 0 }; }).filter(x => x.n).sort((a, b) => a.rate + a.r / 6 - b.rate - b.r / 6);
  function examFor(S) {
    const O = S.examPick || {}, f = O.f || 'final', P = PARTS.filter(p => p.name !== 'The final'), played = P.filter(p => p.ids.some(id => stars(S, id))), ready = played.filter(p => p.ids.filter(id => stars(S, id) >= 2).length >= p.ids.length / 2), E = (S.exams || []).slice(-1)[0], pc = E && E.of ? E.got / E.of : null, n0 = [0, 1, 2].includes(O.n) ? O.n : 0;
    if (!played.length) return { parts: null, n: 1, f, why: '' }; const names = (ready.length ? ready : played).map(p => p.name);
    if (pc === null) return { parts: names, n: 0, f, why: `A short one on what you’ve covered: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' and more' : ''}.` };
    if (pc < .6) { const w = P.map(p => [weakest(S, p.ids), p]).filter(x => x[0].length).map(([L, p]) => [L.reduce((s, x) => s + x.rate + x.r / 6, 0) / L.length, p.name]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]); return { parts: w.length ? w : names, n: 0, f, why: `Last time was ${Math.round(100 * pc)}%. A short one on ${w.length ? w.join(', ') : 'the same topics'} next.` }; }
    if (pc >= .8) return { parts: names, n: Math.min(2, n0 + 1), f, why: `Last time was ${Math.round(100 * pc)}%. ${n0 < 2 ? 'Try a longer one.' : 'Keep it up with a full one.'}` };
    return { parts: names, n: n0, f, why: `Last time was ${Math.round(100 * pc)}%. Another one the same length.` };
  }
  function test(S) { const W = weakest(S, LEVELS.map(l => l.id)).filter(x => x.rate < .8 || x.r < 1.5).slice(0, 4); return W.length > 1 ? { levels: W.map(x => x.l.id), why: `Your shakiest topics: ${W.map(x => title(x.l)).join(', ')}.` } : null; }

  /* ---------- what comes first ---------- */
  function due(S, now = Date.now()) { const ids = CO.due(S.know || {}, now), at = Math.max(0, ...past(S).map(r => r.at)); return { ids, names: ids.map(id => CO.ALL[id].name), wait: at ? (now - at) / HOUR : ids.length ? 24 : 0 }; }
  const home = (S, now) => { const D = due(S, now); return D.ids.length >= 4 && D.wait >= 10 ? 'due' : 'level'; };
  function log(S, r) { if (!r || !r.of) return; S.past = [...past(S), { at: Date.now(), mode: r.mode, id: r.id || '', kind: r.kind || '', tier: r.tier || 0, ok: r.ok, of: r.of }].slice(-MOST); }

  root.NEXT = { form, lewis, level, tier, read, match, exam: examFor, test, due, home, log, skipped, KINDS, ofKind, poolOf, SAY, ORDER, MOST, about };
})(globalThis);
