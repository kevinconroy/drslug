/* A pack adds a part of the book to the game: levels, the ideas in them, cards, book sections with quick questions, and the reviews Guided shows.
   Each chapter file (ch12.js and up) calls PACK.add once. coach.js, book.js, review.js and game.js pick up what's here.

   PACK.add({
     part:     { name, what }                                         a heading on the opening page
     levels:   [{ id, name, sec, slug, teach, boss, ideas: { 'Idea name': 'card:one card:two …' } }]     at least four cards for each idea
     cards:    { kind: { has, make, info } }                          the same as CARDS.add
     asks:     { 'level/idea-name': [question, …] }                   quick questions, two on a card. A question is [ask, right, [wrong…], why, note, sub, clue]
     sections: [[number, title, what to play, words to search for, slug]]      '@level' plays a whole level
     read:     { '12.1': [question, …] }                              what "I just read…" asks, three on a page
     reviews:  { 'level/idea-name': [picture, [points], [example question, step, …, answer]] }
     figs:     { name: (svg, T, GOLD) => svg(width, height, shapes, words) }      pictures a review can use as 'fig:name'
     skills:   { k: 'Name' }                                          for the record of how you're doing
     table:    ['kind', …]                                            cards where the periodic table helps }) */
(function (root) {
  const OS = 'https://openstax.org/books/chemistry-atoms-first-2e/pages/', slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const P = root.PACK = { ideas: {}, sections: [], read: {}, reviews: {}, figs: {}, skills: {}, kinds: new Set(), table: new Set(), sectionTable: new Set() };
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
    P.sections.push(...(o.sections || [])); Object.assign(P.read, o.read); Object.assign(P.reviews, o.reviews); Object.assign(P.figs, o.figs); Object.assign(P.skills, o.skills); (o.table || []).forEach(k => P.table.add(k)); (o.tableSections || []).forEach(k => P.sectionTable.add(k));
  };
  P.slug = slug;
})(globalThis);
