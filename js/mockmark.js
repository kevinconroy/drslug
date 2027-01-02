/* Practice midterms and finals: marking. It reads an answer, decides which lines of the scorecard it hits, and takes off those points, like a grader with the same card.
     MARK.part(part, answer, ask)      { got, of, lines: [which lines of part.card], blank }     ask(id): the answer to another part, for the ones that depend on it
     MARK.exam(test, answers, mine)    { got, of, qs: [{ got, of, parts: { id: result } }] }     mine: { id: [lines] }, marks the player changed
     MARK.right(part)                  an answer that gets full marks
     MARK.lines(part, lines)           the points for those lines
   What an answer looks like, by kind:
     pick, seg, fc       a number: which choice, or the formal charge
     int, sym, formula, conf   what was typed
     num                 { t: typed, u: unit, w: 1 if the work is on paper }
     levels              [from, to]          orb  [[shape, axis], …]          bal  ['2', '15', …]
     lewis               { o: bond orders, l: lone pairs, h: hydrogens, q: '2−', m: which atom is in the middle }
     reso                { f: [{ o, l }, …], q, a: which arrow }
     fcs                 [charge, …]         best { c: choice, t: reason }    why  { t: reason }
     limit               { e: coefficients, c: choice, t, u, w }
   No page here, so tests can run it. */
(function (root) {
  const Q = root.MOCKQ, SUBS = '₀₁₂₃₄₅₆₇₈₉', SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹', plain = t => String(t === undefined || t === null ? '' : t).replace(/[₀-₉]/g, c => SUBS.indexOf(c)).replace(/[⁰¹²³⁴-⁹]/g, c => SUPS.indexOf(c)).replace(/⁺/g, '+').replace(/[⁻−–—]/g, '-').trim(), none = x => x === undefined || x === null || x === '';

  /* ---------- numbers ---------- */
  function read(t) { // '3.05e-7', '3.05 x 10^-7', '3.05 × 10⁻⁷' and '1,250' all work. n: how many significant figures were written, as [fewest, most] because 650 could be 2 or 3
    let s = plain(t).replace(/,/g, '').replace(/\s+/g, '').replace(/[°a-zA-Z/%]*$/, x => /^e?$/i.test(x) ? x : ''); const m = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:(?:[x×*·]?10\^?([+-]?\d+))|(?:e([+-]?\d+)))?$/i.exec(s); let M = m && m[1], E = m ? +(m[2] || m[3] || 0) : 0;
    if (!m) { const p = /^(?:10\^([+-]?\d+))$/.exec(s); if (!p) return null; M = '1'; E = +p[1]; } else if (m[2] !== undefined && !/[x×*·]/i.test(s) && !/10\^/.test(s)) { M = s; E = 0; } // 21013 is a number, not 2 × 10¹³
    const v = +M * 10 ** E; if (!isFinite(v)) return null; const d = M.replace(/^[+-]/, ''), core = d.replace('.', '').replace(/^0+/, ''), most = core.length || 1, few = d.includes('.') ? most : core.replace(/0+$/, '').length || 1; return { v, n: [few, most], M: Math.abs(+M) };
  }
  const ulp = (x, n) => 10 ** (Math.floor(Math.log10(Math.abs(x)) + 1e-12) - n + 1), near = (x, y, r) => Math.abs(x - y) <= Math.abs(y) * r;
  function number(p, a, ask) { // the lines a typed number hits
    const o = typeof a === 'object' && a ? a : { t: a }, r = read(o.t); if (!r) return none(o.t) ? null : ['wrong']; const out = [], V = [p.v, ...(p.alt || [])], unit = p.units && o.u !== p.unit ? ['unit'] : [], sig = p.any || !p.sf || r.n[0] <= p.sf && r.n[1] >= p.sf ? [] : ['sf'], same = (x, y, n) => Math.abs(x - y) <= .5001 * ulp(y, n);
    const has = k => p.card.some(c => c[1].split(' ').includes(k)), done = (...L) => [...L, ...sig, ...unit, ...(p.work && !o.w && !L.length ? ['work'] : [])];
    if (p.any) { if (V.some(v => near(r.v, v, 1e-6) || p.d && Math.abs(r.v - v) < 10 ** -p.d / 2)) return [...unit]; if (V.some(v => near(r.v, -v, 1e-6))) return p.d || p.loose ? [...unit] : p.pos ? ['sign', ...unit] : ['wrong']; if (p.near && Math.abs(r.v - p.v) <= p.near) return ['near']; }
    if (p.diff) { const [x, y] = p.diff.map(id => read((ask(id) || {}).t)); if (x && y && [Math.abs(x.v), x.v].some(v => near(r.v, v - Math.abs(y.v), 1e-6))) return ['ownok', ...unit]; } if (p.any) return ['wrong'];
    const n = Math.min(p.sf, Math.max(r.n[1], 1)); if (V.some(v => same(r.v, v, n))) return done();
    if (V.some(v => near(r.v, v, .015))) return done(has('round') ? 'round' : 'calc'); // close, so something was rounded on the way
    if (p.own) { const x = read((ask(p.own[0]) || {}).t); if (x && x.v > 0 && near(r.v, p.own[1] / x.v, .01)) return done('own'); }
    for (const [v, k] of p.slips || []) if (near(r.v, v, .015)) return done(...k.split(' '));
    if (V.some(v => { const e = Math.log10(Math.abs(r.v / v)); return Math.abs(e - Math.round(e)) < .006 && r.v * v > 0; })) return done(has('conv') ? 'conv' : has('exp') ? 'exp' : 'wrong').filter((x, i, L) => !L.includes('wrong') || x === 'wrong');
    return ['wrong'];
  }

  /* ---------- formulas and configurations ---------- */
  const norm = t => plain(t).replace(/\s+/g, '').replace(/\[|\]/g, ''), lazy = (x, k) => x === k || !/[A-Z]/.test(x.slice(1)) && x.toLowerCase() === k.toLowerCase(); // phones don't always capitalize
  const parts_ = f => f.match(/[A-Z][a-z]?\d*/g) || [];
  function formula(p, a) {
    const x = norm(a), k = p.key, also = [k, ...(p.also || [])]; if (!x) return null; if (also.some(y => lazy(x, y))) return []; const c = x.replace(/\^/g, '');
    if (/[+-]/.test(c)) { const S = t => { const i = t.search(/[+-]/); return i < 0 ? [t] : [[i - 1, i + 1], [i, i + 1], [i, i + 2]].flatMap(([x, y]) => S(t.slice(0, x).replace(/\($/, '') + t.slice(y))); }; if (S(c.replace(/\(([A-Z][a-z]?\d?[+-])\)/g, '$1')).some(s => also.some(y => lazy(s, y)))) return ['charge']; }
    if (p.card.some(l => l[1] === 'swap') && parts_(x).length === 2 && parts_(x).reverse().join('') === k) return ['swap'];
    if (p.near) { const A = Q.count(x), B = Q.count(k), E = [...new Set([...Object.keys(A), ...Object.keys(B)])], d = E.map(e => Math.abs((A[e] || 0) - (B[e] || 0))); if (!d.some(Boolean)) return []; if (parts_(x).join('') === x && E.every((e, i) => d[i] <= (e === 'C' || e === 'H' ? 1 : 0))) return ['off1']; } return ['wrong'];
  }
  function config(t) { const s = plain(t).replace(/\s+/g, '').replace(/\^/g, '').replace(/[(){}]/g, ''), m = /^\[?([A-Z][a-z])\]?(?=\d|$)/i.exec(s), core = m && Q.CORE[m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()] ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : '', rest = core ? s.slice(m[0].length) : s, L = {}; let bad = !rest && !core, left = rest.toLowerCase(); const re = /^(\d)([spdf])(\d{1,2}?)(?=\d[spdf]|$)/; while (left) { const x = re.exec(left); if (!x) { bad = true; break; } L[x[1] + x[2]] = +x[3]; left = left.slice(x[0].length); } return { core, L, bad, e: (Q.CORE[core] || 0) + Object.values(L).reduce((a, b) => a + b, 0) }; }
  function conf(p, a) { if (!plain(a)) return null; const x = config(a), k = config(p.key), same = !x.bad && x.core === k.core && Object.keys({ ...x.L, ...k.L }).every(i => (x.L[i] || 0) === (k.L[i] || 0)); return same ? [] : !x.bad && x.e === p.e && x.core ? ['count'] : ['wrong']; }

  /* ---------- structures ---------- */
  const ones = s => s.B.map(() => 1), zeros = s => s.A.map(() => 0), fill = (p, a) => ({ o: a.o || p.start || ones(p.s), l: a.l || zeros(p.s), h: a.h || (p.edit && p.edit.includes('h') ? zeros(p.s) : null) }), touched = (p, a) => !!a && (none(a.m) ? false : true) || !!a && ((a.o || []).some((x, i) => x !== (p.start ? p.start[i] : 1)) || (a.l || []).some(Boolean) || (a.h || []).some(Boolean) || !none(a.q) && a.q !== '');
  const sign = q => q ? (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−') : '0', els = s => s.A.map(a => a[0]);
  function diff(s, k, x) { // where an answer differs from one right form. A lone pair that only follows from a wrong bond isn't counted twice, as long as the electrons still add up
    const all = z => 2 * (z.o.reduce((a, b) => a + b, 0) + z.l.reduce((a, b) => a + b, 0) + (z.h ? z.h.reduce((a, b) => a + b, 0) : 0)), o = s.B.map((_, i) => i).filter(i => k.o[i] !== x.o[i]), at = new Set(all(k) === all(x) ? o.flatMap(i => s.B[i]) : []), h = k.h ? k.h.map((v, i) => i).filter(i => k.h[i] !== x.h[i] && !(at.has(i) && Q.sum(s, x.o, i) + x.h[i] === Q.BONDS[s.A[i][0]])) : [];
    const l = s.A.map((_, i) => i).filter(i => k.l[i] !== x.l[i] && !(at.has(i) && s.A[i][0] !== 'H' && 2 * x.l[i] + 2 * Q.sum(s, x.o, i) + (x.h ? 2 * x.h[i] : 0) === 8)); return { o, l, h, n: o.length * 2 + l.length + h.length };
  }
  const best = (s, K, x) => K.map(k => ({ k, d: diff(s, k, x) })).sort((a, b) => a.d.n - b.d.n)[0];
  const valid = (s, x, H) => s.A.every((a, i) => { const e = a[0], b = Q.sum(s, x.o, i) + x.h[i]; return b === Q.BONDS[e] && x.l[i] === ({ N: 1, O: 2 }[e] || 0); }) && x.h.reduce((a, b) => a + b, 0) === H; // any real isomer with that skeleton counts
  function lewis(p, a) {
    if (!touched(p, a)) return null; const s = p.s, x = fill(p, a), out = []; if (p.mid && p.mid.length > 1 && a.m !== p.key) return ['wrong']; if (p.free && valid(s, x, p.free)) return [];
    const { k, d } = best(s, p.keys, x), c = s.B.length > 1 ? s.A.findIndex((_, i) => s.B.filter(b => b.includes(i)).length > 1) : 0, mid = i => 'CH'.includes(s.A[i][0]) || p.mid && i === c; // electrons that don't belong on C or H, or the middle atom's own
    const over = s.A.some((e, i) => e[0] === 'C' && Q.sum(s, x.o, i) + (x.h ? x.h[i] : 0) > 4); if (p.edit === 'l') return d.l.length ? ['wrong'] : [];
    if (over && p.card.some(l => l[1].split(' ').includes('tex'))) out.push('tex'); if (d.o.length && !(over && out.length && d.o.every(i => x.o[i] > k.o[i]))) out.push('bond'); d.l.forEach(i => { out.push(mid(i) ? 'lpc' : 'lp' + i, ...(mid(i) ? [] : ['lp'])); }); if (d.h.length) out.push('h');
    if (p.askq) { const q = none(a.q) ? '0' : a.q; if (q !== sign(s.q)) out.push('q'); } return out;
  }
  function reso(p, a) {
    const s = p.s, L = ((a && a.f) || []).filter(f => f && ((f.o || []).some(x => x > 1) || (f.l || []).some(Boolean))).map(f => fill(p, f)); if (!L.length) return null; const key = f => p.keys.findIndex(k => k.o.every((v, i) => v === f.o[i])), c = s.A.map((_, i) => i).filter(i => s.B.filter(b => b.includes(i)).length > 1)[0];
    if (p.n === 2) { const ok = L.map(f => { const k = key(f); return k >= 0 && p.keys[k].l.every((v, i) => v === f.l[i]) ? k : -1; }).filter(k => k >= 0), n = new Set(ok).size; return n > 1 ? [] : !n ? ['wrong'] : [ok.length > 1 ? 'same' : 'one']; }
    const over = L.map(f => key(f) < 0 && Q.sum(s, f.o, c) > 4), good = new Set(L.map((f, i) => key(f) >= 0 || over[i] ? f.o.join() : '').filter(Boolean)), out = []; if (!good.size) return ['wrong']; if (good.size < 3) out.push(good.size > 1 ? 'two' : 'one'); if (over.some(Boolean)) out.push('octet');
    const pairs = L.map(f => { const k = key(f), want = i => k >= 0 ? p.keys[k].l[i] : Math.max(0, 4 - Q.sum(s, f.o, i)); return s.A.map((e, i) => i === c || e[0] === 'H' ? 0 : f.l[i] - want(i)); }); if (L.every(f => !f.l.some(Boolean))) out.push('nolp'); else { if (pairs.some(r => r.some(x => x < 0))) out.push('lp'); if (pairs.some(r => r.some(x => x > 0)) || L.some(f => f.l[c])) out.push('lpx'); }
    if ((none(a.q) ? '0' : a.q) !== sign(s.q)) out.push('q'); if (a.a !== 0 && good.size > 1) out.push('arrow'); return out;
  }
  function charges(p, a, ask, D) { // formal charges that go with a drawing: either one can be right on its own
    if (!Array.isArray(a) || a.every(none)) return null; const d = D || { s: null }, s = d.s, x = fill(d, ask(p.draw) || {}), { k } = best(s, d.keys, x), T = p.at.map((i, j) => { const draw = Q.sum(s, x.o, i) === Q.sum(s, k.o, i) && x.l[i] === k.l[i], own = Q.VAL[s.A[i][0]] - 2 * x.l[i] - Q.sum(s, x.o, i), want = Q.charge(s, k, i); return { draw, fit: !none(a[j]) && a[j] === own, ok: a[j] === want, bond: Q.sum(s, x.o, i) === Q.sum(s, k.o, i) }; });
    if (p.at.length === 1) { const t = T[0]; return t.draw ? t.ok ? [] : ['fc'] : t.fit ? ['own'] : ['wrong']; }
    const off = T.filter(t => t.draw ? !t.ok : !t.fit); if (!off.length) return T.every(t => t.draw) ? [] : [...(T.some(t => !t.draw && t.bond) ? ['ownlp'] : []), ...(T.some(t => !t.bond) ? ['ownb'] : [])]; if (off.length === 1) return off[0].draw ? ['fc1'] : ['one']; return T.every(t => t.draw) ? ['fc'] : ['wrong'];
  }

  /* ---------- the rest ---------- */
  const frac = t => { const s = plain(t).replace(/\s+/g, ''); if (!s) return 1; const m = /^(\d+)\/(\d+)$/.exec(s); return m ? m[1] / m[2] : /^\d*\.?\d+$/.test(s) ? +s : NaN; }; // an empty box means 1, as it does on paper
  function balance(k, e) { if (!Array.isArray(e) || e.every(x => none(x) || !plain(x))) return null; const x = k.map((_, i) => frac(e[i])); if (x.some(v => !(v > 0))) return ['wrong']; const r = x[0] / k[0]; if (!x.every((v, i) => Math.abs(v / k[i] - r) < 1e-6)) return ['wrong']; return r === 1 || Math.abs(x[0] - 1) < 1e-9 ? [] : ['mult']; }
  const words = (p, t) => { const s = plain(t).toLowerCase(); if (!s) return null; const on = L => (L || []).map(r => new RegExp(r, 'i').test(s)); return on(p.kw).every(Boolean) ? [] : on(p.some).some(Boolean) ? ['part'] : ['wrong']; };
  function limit(p, a) {
    const o = a || {}, r = read(o.t), e = p.eq ? balance(p.eq.key, o.e) : [], eq = !p.eq || !!e && !e.length; if (none(o.c) && !r && (!p.eq || !e)) return null; const lr = o.c === p.lr, n = r && [p.v].some(v => near(r.v, v, .015) || Math.abs(r.v - v) <= .5001 * ulp(v, p.sf)), fine = n && r.n[0] <= p.sf && r.n[1] >= p.sf && Math.abs(r.v - p.v) <= .5001 * ulp(p.v, p.sf) && (!o.u || o.u === p.unit), w = !!o.w, sf = n && !fine ? ['sf'] : [];
    if (lr && n) return !w ? ['nowork', ...sf] : [...(eq ? [] : ['eq']), ...sf]; if (n) return w ? ['lrx', ...(eq ? [] : ['eq']), ...sf] : ['wrong']; const tried = w && r && near(r.v, p.other, .02);
    if (p.eq) return lr ? eq && w ? ['amt'] : ['lronly'] : eq ? ['eqonly'] : ['wrong']; return lr ? w && r ? ['amt'] : ['lronly'] : tried ? ['some'] : ['wrong'];
  }
  function orb(p, a) {
    if (!Array.isArray(a) || a.every(x => !x || none(x[0]))) return null; if (p.key.length === 1) return a[0] && a[0][0] === 's' ? [] : ['wrong']; const on = a.filter(x => x && !none(x[0])), n = on.filter(x => x[0] === 'p').length; if (!n) return on.length === 3 ? ['shape'] : ['m3']; if (on.length === 3 && n < 3) return ['m' + (3 - n)];
    return [...(n < 3 ? ['m' + (3 - n)] : []), ...(a.some((x, i) => x && x[0] === 'p' && x[1] !== p.key[i]) ? ['axis'] : [])];
  }
  const KIND = {
    pick: (p, a) => none(a) ? null : a === p.key ? [] : ['wrong'], seg: (p, a) => none(a) ? null : (Array.isArray(p.key) ? p.key.includes(a) : a === p.key) ? [] : p.key === 2 && p.card.some(c => c[1] === 'half') && a < 2 ? ['half'] : ['wrong'],
    fc: (p, a) => none(a) ? null : a === p.key ? [] : ['wrong'], int: (p, a) => { if (!plain(a)) return null; const r = read(a); return r && r.v === p.key ? [] : p.near && r && Math.abs(r.v - p.key) === 1 ? ['off1'] : ['wrong']; }, sym: (p, a) => { const x = norm(a); return !x ? null : x.toLowerCase() === p.key.toLowerCase() ? [] : ['wrong']; },
    num: number, formula, conf, lewis, reso, fcs: charges, limit, orb, levels: (p, a) => !Array.isArray(a) || a.length < 2 ? null : a[0] === p.key[0] && a[1] === p.key[1] ? [] : a[0] === p.key[1] && a[1] === p.key[0] && p.card.some(c => c[1] === 'flip') ? ['flip'] : ['wrong'], bal: (p, a) => balance(p.key, a),
    best: (p, a) => !a || none(a.c) ? null : a.c !== p.key ? ['wrong'] : (words(p, a.t) || ['x']).length ? ['reason'] : [], why: (p, a) => words(p, a && a.t)
  };
  /* Which lines of the card go with what was found. "lp" on a card means any lone pair, and "lp3" means the ones on atom 3. */
  function match(p, hits) {
    const L = new Set(), wrong = p.card.findIndex(c => c[1].split(' ').includes('wrong')); let lost = false;
    hits.forEach(h => { const i = p.card.findIndex(c => c[1].split(' ').includes(h)); if (i >= 0) L.add(i); else if (!/^lp\d+$/.test(h) && !(h === 'lp' && p.card.some(c => /^lp\d/.test(c[1])))) lost = true; else if (/^lp\d+$/.test(h) && !p.card.some(c => c[1].split(' ').includes('lp')) && p.pts) lost = true; });
    if (lost && !L.size || L.has(wrong)) return wrong >= 0 ? [wrong] : [...L]; return [...L].sort((a, b) => a - b);
  }
  const points = (p, lines) => Math.max(0, Math.round(100 * (p.pts - lines.reduce((s, i) => s + (p.card[i] ? p.card[i][0] : 0), 0))) / 100);
  function part(p, a, ask = () => undefined, D) { const h = KIND[p.kind](p, a, ask, D); if (h === null) return { got: 0, of: p.pts, lines: [], blank: true, ok: false }; const lines = match(p, h); return { got: points(p, lines), of: p.pts, lines, blank: false, ok: !lines.some(i => p.card[i][0] > 0) && !(p.pts === 0 && lines.length) }; }
  function exam(T, A, mine = {}) { const all = {}; T.qs.forEach(q => q.parts.forEach(p => { all[p.id] = p; })); const ask = id => A[id]; let got = 0;
    const qs = T.qs.map(q => { const R = {}; q.parts.forEach(p => { const r = part(p, A[p.id], ask, p.draw && all[p.draw]); R[p.id] = mine[p.id] ? { ...r, lines: mine[p.id], got: points(p, mine[p.id]), blank: false, ok: points(p, mine[p.id]) === p.pts, mine: 1 } : r; }); const g = Math.round(100 * Object.values(R).reduce((s, r) => s + r.got, 0)) / 100; got += g; return { id: q.id, n: q.n, got: g, of: q.pts, parts: R }; }); return { got: Math.round(got * 100) / 100, of: T.pts, qs }; }

  /* An answer that gets full marks, for the key and for the tests. */
  function right(p, D) {
    const k = p.key; switch (p.kind) {
      case 'pick': case 'fc': return k; case 'seg': return Array.isArray(k) ? k[0] : k; case 'int': case 'sym': case 'formula': case 'conf': return String(k); case 'num': return { t: String(k), u: p.unit, w: 1 }; case 'levels': return k.slice(); case 'bal': return k.map(String);
      case 'lewis': { const f = p.keys[k]; return { o: f.o.slice(), l: f.l.slice(), ...(f.h ? { h: f.h.slice() } : {}), ...(p.askq ? { q: p.s.q ? sign(p.s.q) : '' } : {}), ...(p.mid ? { m: p.key } : {}) }; } case 'reso': return { f: p.keys.slice(0, p.n).map(f => ({ o: f.o.slice(), l: f.l.slice() })), q: p.s.q ? sign(p.s.q) : '', a: 0 };
      case 'fcs': return p.at.map((i, j) => k[j]); case 'orb': return p.key.length === 1 ? [['s', '']] : p.key.map(x => ['p', x]); case 'best': return { c: k, t: p.why }; case 'why': return { t: p.why }; case 'limit': return { ...(p.eq ? { e: p.eq.key.map(String) } : {}), c: p.lr, t: p.key, u: p.unit, w: 1 };
    } }
  root.MARK = { part, exam, right, lines: points, read, config, balance, sign, fill, plain, touched };
})(globalThis);
