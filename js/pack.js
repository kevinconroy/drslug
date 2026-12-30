/* A pack adds a part of the book to the game: levels, the ideas in them, cards, book sections with quick questions, and the reviews Guided shows.
   Each chapter file (ch12.js and up) calls PACK.add once. coach.js, book.js, review.js and game.js pick up what's here.

   PACK.add({
     part:     { name, what }                                         a heading on the opening page
     levels:   [{ id, name, sec, slug, teach, boss, ideas: { 'Idea name': 'card:one card:two …' } }]     at least four cards for each idea
     cards:    { kind: { has, make, info } }                          the same as CARDS.add
     asks:     { 'level/idea-name': [question, …] }                   quick questions, two on a card. A question is [ask, right, [wrong…], why, note, sub, clue]
     sections: [[number, title, what to play, words to search for, slug]]      '@level' plays a whole level
     play:     { '8.1': 'card:one card:two' }                         hands-on problems for a section book.js already has
     read:     { '12.1': [question, …] }                              what "I just read…" asks, three on a page
     reviews:  { 'level/idea-name': [picture, [points], [example question, step, …, answer]] }
     figs:     { name: (svg, T, GOLD) => svg(width, height, shapes, words) }      pictures a review can use as 'fig:name'
     paper:    { kind: maker }                                        how a card reads as an exam question. See paper.js
     skills:   { k: 'Name' }                                          for the record of how you're doing
     table:    ['kind', …]                                            cards where the periodic table helps }) */
(function (root) {
  const OS = 'https://openstax.org/books/chemistry-atoms-first-2e/pages/', slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const P = root.PACK = { ideas: {}, sections: [], play: {}, read: {}, reviews: {}, figs: {}, skills: {}, kinds: new Set(), paper: {}, table: new Set(), sectionTable: new Set() };
  const EL = root.DATA.ELEMENTS, LIKE = { Ag: 'Si', I: 'Br', Zn: 'Mg', Cu: 'Fe', Ni: 'Fe', Co: 'Fe', Cr: 'Fe', Mn: 'Fe', Au: 'S', Pt: 'Si', Hg: 'Si', Pb: 'Si', Sn: 'Si', Cd: 'Mg', Ti: 'Si', V: 'Si', U: 'S', Ra: 'Ca', Th: 'S', Rn: 'Ar', Ba: 'Ca', Sr: 'Ca', Tc: 'Fe', Pu: 'S', Po: 'S', Cs: 'K', Xe: 'Ar' }; // the two colors of a pill come from elements that have one
  P.add = o => {
    const { LEVELS, PARTS } = root.DATA, A = root.ATOMS.ASKS, M = root.IDEA_MORE;
    if (o.cards) { Object.values(o.cards).forEach(c => { const f = c.info; c.info = r => { const i = f(r); return { ...i, els: i.els.map(e => EL[e] ? e : LIKE[e] || 'C') }; }; }); root.CARDS.add(o.cards); Object.keys(o.cards).forEach(k => P.kinds.add(k)); }
    (o.levels || []).forEach(l => {
      const ids = {}; Object.entries(l.ideas).forEach(([name, ks]) => { ids[name] = ks.trim(); });
      P.ideas[l.id] = ids; const pool = [...new Set(Object.values(ids).flatMap(s => s.split(/\s+/)))].filter(k => k !== l.boss);
      LEVELS.push({ skills: [], tier: 0, kind: 1, ...l, url: OS + l.slug, n: LEVELS.length + 1, pool });
    });
    if (o.part) PARTS.push({ ...o.part, ids: o.levels.map(l => l.id) });
    Object.entries(o.asks || {}).forEach(([id, q]) => { A[id] = [...(A[id] || []), ...q]; M[id] = [...(M[id] || []).filter(k => !k.startsWith('ask:')), ...[...Array(Math.ceil(A[id].length / 2))].map((_, n) => `ask:${id}/${n}`)]; });
    P.sections.push(...(o.sections || [])); Object.assign(P.read, o.read); Object.assign(P.play, o.play); Object.assign(P.reviews, o.reviews); Object.assign(P.figs, o.figs); Object.assign(P.skills, o.skills); Object.assign(P.paper, o.paper); (o.table || []).forEach(k => P.table.add(k)); (o.tableSections || []).forEach(k => P.sectionTable.add(k));
  };
  P.slug = slug;

  /* ---------- what the chapter files share ---------- */
  const C = root.CARDS.kit, SUP = { '+': '⁺', '-': '⁻', '−': '⁻' }, up = t => [...String(t)].map(c => SUP[c] || '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || c).join(''), dn = t => [...String(t)].map(c => '₀₁₂₃₄₅₆₇₈₉'[c] || c).join('');
  const n0 = x => String(x).replace('-', '−'), pl = (x, d = 1) => n0(x.toFixed(d)), sg = (x, d = 1) => (x > 0 ? '+' : '') + pl(x, d);
  const parse = f => { const m = f.match(/^(.+?)(?:\^(\d?[+-]))?(?:\((s|l|g|aq)\))?$/); return { base: m[1], q: m[2] || '', st: m[3] || '' }; }; // 'CO3^2-(aq)'
  const fh = (f, bare) => { const { base, q, st } = parse(f); return C.sub(base) + (q ? `<sup>${n0(q)}</sup>` : '') + (st && !bare ? `(${st})` : ''); }; // for the page
  const pf = (f, bare) => { const { base, q, st } = parse(f); return base.replace(/\d+/g, dn) + up(q) + (st && !bare ? `(${st})` : ''); }; // for the board and the tube
  const side = t => t.trim().split(' + ').map(x => { const m = x.match(/^(?:(\d+) )?(.+)$/); return { n: +(m[1] || 1), f: m[2] }; }), eq = t => { const [L, R] = t.split(/ [=>] /).map(side); return { L, R, two: t.includes(' = ') }; }, half = (l, bare) => l.map(x => (x.n > 1 ? x.n + ' ' : '') + fh(x.f, bare)).join(' + '), eqh = (r, bare) => `${half(r.L, bare)} ${r.two ? '⇌' : '→'} ${half(r.R, bare)}`;
  const sci = (x, n = 2, u = '') => { let p = Math.floor(Math.log10(Math.abs(x)) + 1e-12), m = (x / 10 ** p).toFixed(n - 1); if (Math.abs(+m) >= 10) { p++; m = (x / 10 ** p).toFixed(n - 1); } return `${n0(m)} × 10${up(p)}${u ? ' ' + u : ''}`; }; // n significant figures
  const num = (x, n = 3) => { const a = Math.abs(x); if (a && (a < .01 || a >= 10000)) return sci(x, n); const d = a ? Math.max(0, n - 1 - Math.floor(Math.log10(a) + 1e-12)) : 0; return n0(x.toFixed(d)); };
  /* a number question. f turns a value into the words on the button. wrong is a list of values people get by mistake. */
  const nq = (k, ask, v, f, wrong, why, x = {}) => { const tol = x.tol || .03, r = f(v), far = w => Number.isFinite(w) && (x.abs || x.zero || w !== 0) && Math.abs(w) < 1e60 && f(w) !== r && (x.abs ? Math.abs(w - v) > x.abs * 1.5 : Math.abs(w - v) > tol * Math.abs(v) * 1.5), W = []; [...wrong, v * 2, v / 2, v * 1.5, v * 10, v / 10, x.abs ? v + 1 : v * 3, x.abs ? v - 1 : v / 3].forEach(w => { if (far(w) && W.length < 3 && !W.some(q => f(q) === f(w)) && (x.lo === undefined || w >= x.lo) && (x.hi === undefined || w <= x.hi)) W.push(w); }); return C.quiz(k, ask, r, C.mix([r, ...W.map(w => f(w))]), why, { num: 1, tol, ...x }); };
  const card = o => ({ atoms: [], bonds: [], ring: new Set(), fact: '', st: {}, ...o }), els = l => { const e = [...new Set(l.flatMap(x => parse(x.f || x).base.match(/[A-Z][a-z]?/g) || []))].filter(e => EL[e] || LIKE[e]); return [e[0] || 'C', e[1] || e[0] || 'O']; };
  const asks = (id, n) => [...Array(n)].map((_, i) => `ask:${id}/${i}`).join(' '), salt = (k, m = 1) => ([...k].reduce((n, c) => n * 7 + c.charCodeAt(0), m) % 97) / 50;
  P.kit = { ...C, as: root.MATHS.as, up, dn, n0, pl, sg, parse, fh, pf, side, eq, half, eqh, sci, num, nq, card, els, asks, salt, has: o => r => r in o, words: s => s.split(' ') };
})(globalThis);
