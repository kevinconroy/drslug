/* Chain mode. Atoms sit in staggered columns. Swipe from one to a neighbor and they share a pair, one electron from each. Swipe the same two again
   to share a second pair. When every atom in a molecule is full (8 electrons, or 2 for hydrogen) it clears, the rest fall, and new atoms drop in.
   Give an atom too many and the whole molecule snaps. The tube says what to build.

   The top half is rules only, with no drawing, so tests can play it:
     new CHAIN.Board(cols, rows)     the grid: deal(), link(), unlink(), piece(), judge(), clear(), solve(goal), ready(goal)
     CHAIN.goal('H2O')               a goal: H2O by formula, ?NH3 by name only, ~triple by what it's like. goal.fits(molecule) says if it counts
     CHAIN.name(molecule)            the key of a molecule we have a name for, or null
   The bottom half adds the 'chain' card (CARDS), how it's played (SCENES.task.chain) and how it looks (SCENES.draw.chain). */
(function (root) {
  const SC = root.SCENES || { task: {}, draw: {} }, EL = root.DATA.ELEMENTS, COMPOUNDS = root.DATA.COMPOUNDS, C = root.CHEM, rnd = n => Math.floor(Math.random() * n), low = s => /^[A-Z]-/.test(s) ? s : s[0].toLowerCase() + s.slice(1), s_ = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const full = el => el === 'H' ? 2 : 8, hooks = el => full(el) - EL[el].v, lone = el => (EL[el].v - hooks(el)) / 2; // hooks: single electrons, so how many bonds it makes

  /* ---------- molecules we know the name of ---------- */
  // Written as SMILES: letters are atoms, = and # are double and triple bonds, ( ) is a branch. Hydrogens are left out and filled in.
  const MOLS = {
    H2: ['[H]', 'Hydrogen'], HF: ['F', 'Hydrogen fluoride'], HCl: ['Cl', 'Hydrogen chloride'], F2: ['FF', 'Fluorine'], Cl2: ['ClCl', 'Chlorine'], ClF: ['ClF', 'Chlorine monofluoride'],
    H2O: ['O', 'Water'], HOCl: ['OCl', 'Hypochlorous acid'], HOF: ['OF', 'Hypofluorous acid'], H2O2: ['OO', 'Hydrogen peroxide'], OF2: ['FOF', 'Oxygen difluoride'], Cl2O: ['ClOCl', 'Dichlorine monoxide'], O2: ['O=O', 'Oxygen'],
    NH3: ['N', 'Ammonia'], NH2Cl: ['NCl', 'Chloramine'], NHCl2: ['ClNCl', 'Dichloramine'], NCl3: ['ClN(Cl)Cl', 'Nitrogen trichloride'], NF3: ['FN(F)F', 'Nitrogen trifluoride'], N2H4: ['NN', 'Hydrazine'], NH2OH: ['NO', 'Hydroxylamine'], N2H2: ['N=N', 'Diazene'], N2F2: ['FN=NF', 'Dinitrogen difluoride'], HNO: ['N=O', 'Nitroxyl'], NOCl: ['ClN=O', 'Nitrosyl chloride'], NOF: ['FN=O', 'Nitrosyl fluoride'], HNO2: ['ON=O', 'Nitrous acid'], N2: ['N#N', 'Nitrogen'],
    CH4: ['C', 'Methane'], CH3F: ['CF', 'Fluoromethane'], CH2F2: ['FCF', 'Difluoromethane'], CHF3: ['FC(F)F', 'Trifluoromethane'], CF4: ['FC(F)(F)F', 'Carbon tetrafluoride'], CH3Cl: ['CCl', 'Chloromethane'], CH2Cl2: ['ClCCl', 'Dichloromethane'], CHCl3: ['ClC(Cl)Cl', 'Chloroform'], CCl4: ['ClC(Cl)(Cl)Cl', 'Carbon tetrachloride'],
    CH3OH: ['CO', 'Methanol'], CH3NH2: ['CN', 'Methylamine'], H2CO: ['C=O', 'Formaldehyde'], CO2: ['O=C=O', 'Carbon dioxide'], HCN: ['C#N', 'Hydrogen cyanide'], HCOOH: ['OC=O', 'Formic acid'], H2CO3: ['OC(O)=O', 'Carbonic acid'], COCl2: ['ClC(Cl)=O', 'Phosgene'], COF2: ['FC(F)=O', 'Carbonyl fluoride'], ClCN: ['ClC#N', 'Cyanogen chloride'], HNCO: ['N=C=O', 'Isocyanic acid'], HOCN: ['OC#N', 'Cyanic acid'], NH2CN: ['NC#N', 'Cyanamide'], CH2NH: ['C=N', 'Methanimine'], HCONH2: ['NC=O', 'Formamide'], CH3OOH: ['COO', 'Methyl hydroperoxide'], CH3NHOH: ['CNO', 'N-Methylhydroxylamine'], 'CO(NH2)2': ['NC(N)=O', 'Urea'],
    C2H6: ['CC', 'Ethane'], C2H4: ['C=C', 'Ethylene'], C2H2: ['C#C', 'Acetylene'], CH3CH2OH: ['CCO', 'Ethanol'], CH3OCH3: ['COC', 'Dimethyl ether'], CH3CHO: ['CC=O', 'Acetaldehyde'], CH2CHOH: ['C=CO', 'Vinyl alcohol'], CH2CO: ['C=C=O', 'Ketene'], CH3CN: ['CC#N', 'Acetonitrile'], CH2CHCl: ['C=CCl', 'Vinyl chloride'], CH3CH2Cl: ['CCCl', 'Chloroethane'], CH3CH2NH2: ['CCN', 'Ethylamine'], CH3NHCH3: ['CNC', 'Dimethylamine'], C2N2: ['N#CC#N', 'Cyanogen'], OCHCHO: ['O=CC=O', 'Glyoxal'], CH3COOH: ['CC(O)=O', 'Acetic acid'], HOCH2CH2OH: ['OCCO', 'Ethylene glycol'], CH3NCO: ['CN=C=O', 'Methyl isocyanate'],
    CH3CH2CH3: ['CCC', 'Propane'], CH3CHCH2: ['CC=C', 'Propene'], CH3CCH: ['CC#C', 'Propyne'], CH2CCH2: ['C=C=C', 'Allene'], HCCCN: ['C#CC#N', 'Cyanoacetylene'], CH3COCH3: ['CC(C)=O', 'Acetone'],
    H2S: ['S', 'Hydrogen sulfide'], SCl2: ['ClSCl', 'Sulfur dichloride'], CS2: ['S=C=S', 'Carbon disulfide'], OCS: ['O=C=S', 'Carbonyl sulfide'], CH3SH: ['CS', 'Methanethiol'], H2S2: ['SS', 'Hydrogen disulfide'], PH3: ['P', 'Phosphine'], PCl3: ['ClP(Cl)Cl', 'Phosphorus trichloride'], SiH4: ['[Si]', 'Silane'],
  };
  function read(smi) { // SMILES to { atoms: [{ el }], bonds: [{ a, b, o }] }, hydrogens included
    const atoms = [], bonds = [], stack = []; let at = -1, o = 1;
    for (const t of smi.match(/\[\w+\]|Cl|[A-Z]|[=#()]/g)) {
      if (t === '(') stack.push(at); else if (t === ')') at = stack.pop(); else if (t === '=') o = 2; else if (t === '#') o = 3;
      else { atoms.push({ el: t.replace(/\W/g, '') }); if (at >= 0) bonds.push({ a: at, b: atoms.length - 1, o }); at = atoms.length - 1; o = 1; }
    }
    atoms.slice().forEach((a, i) => { for (let n = hooks(a.el) - bonds.reduce((s, b) => s + (b.a === i || b.b === i ? b.o : 0), 0); n > 0; n--) { atoms.push({ el: 'H' }); bonds.push({ a: i, b: atoms.length - 1, o: 1 }); } });
    return { atoms, bonds };
  }
  // The same string for the same molecule, however it was drawn. Null if it's too big to be one of ours.
  function canon(m) {
    const heavy = m.atoms.map((a, i) => i).filter(i => m.atoms[i].el !== 'H'); if (!heavy.length) return m.atoms.length === 2 ? 'HH' : null; if (heavy.length > 6) return null;
    const nh = i => m.bonds.filter(b => b.a === i && m.atoms[b.b].el === 'H' || b.b === i && m.atoms[b.a].el === 'H').length, lab = {}, order = (i, j) => (m.bonds.find(b => b.a === i && b.b === j || b.a === j && b.b === i) || { o: 0 }).o;
    heavy.forEach(i => { lab[i] = m.atoms[i].el + nh(i) + heavy.map(j => order(i, j)).sort().join(''); }); const sorted = heavy.slice().sort((a, b) => lab[a] < lab[b] ? -1 : lab[a] > lab[b] ? 1 : 0); let best = null;
    (function go(p, rest) { if (!rest.length) { const s = p.map(i => lab[i]).join() + '|' + p.map((i, x) => p.slice(0, x).map(j => order(i, j)).join('')).join(); if (best === null || s < best) best = s; return; } rest.filter(i => lab[i] === lab[rest[0]]).forEach(i => go([...p, i], rest.filter(x => x !== i))); })([], sorted);
    return best;
  }
  const GRAPH = {}, BYCANON = {}; Object.entries(MOLS).forEach(([k, [smi]]) => { GRAPH[k] = read(smi); BYCANON[canon(GRAPH[k])] = k; });
  const name = m => BYCANON[canon(m)] || null, counts = m => m.atoms.reduce((c, a) => { c[a.el] = (c[a.el] || 0) + 1; return c; }, {});
  const hill = m => { const c = counts(m), ks = Object.keys(c).sort(); return [...(c.C ? ['C', ...(c.H ? ['H'] : [])] : c.H ? ['H'] : []), ...ks.filter(k => k !== 'H' && k !== 'C')].map(k => k + (c[k] > 1 ? c[k] : '')).join(''); };
  const sub = (f, html) => f.replace(/\d+/g, d => html ? `<sub>${d}</sub>` : [...d].map(x => '₀₁₂₃₄₅₆₇₈₉'[x]).join(''));
  const drawing = m => ({ atoms: m.atoms.map(a => ({ el: a.el, lp: lone(a.el), rad: 0 })), bonds: m.bonds }); // the finished Lewis structure, the way chem.js wants it

  /* ---------- goals ---------- */
  const total = m => m.atoms.reduce((s, a) => s + EL[a.el].v, 0), pairs = m => m.atoms.reduce((s, a) => s + lone(a.el), 0), mids = m => m.atoms.map((a, i) => i).filter(i => m.bonds.filter(b => b.a === i || b.b === i).length > 1), shape = m => { const c = mids(m); return c.length === 1 ? C.site(drawing(m), c[0]).shape : ''; };
  const has = o => m => m.bonds.some(b => b.o === o);
  const LIKE = { // short name, the goal in words, examples, how hard, a clue, and the test
    double: ['Double bond', 'Any molecule with a double bond', 'O2 H2CO C2H4 HNO CO2', 7, 'Swipe the same two atoms twice. Hydrogen, fluorine and chlorine can’t do it, because they each have one single electron.', has(2)],
    triple: ['Triple bond', 'Any molecule with a triple bond', 'N2 HCN C2H2', 9, 'You need two atoms with at least 3 single electrons each. That’s nitrogen and carbon.', has(3)],
    eight: ['8 electrons', 'Any molecule with 8 valence electrons in all', 'H2O NH3 CH4 HF', 8, 'Add up the column numbers. Oxygen brings 6, so two hydrogens make 8.', m => total(m) === 8],
    ten: ['10 electrons', 'Any molecule with 10 valence electrons in all', 'N2 HCN C2H2', 11, 'Carbon brings 4, nitrogen 5 and hydrogen 1.', m => total(m) === 10],
    twelve: ['12 electrons', 'Any molecule with 12 valence electrons in all', 'O2 H2CO C2H4 HNO', 11, 'Oxygen brings 6, carbon 4 and hydrogen 1.', m => total(m) === 12],
    fourteen: ['14 electrons', 'Any molecule with 14 valence electrons in all', 'H2O2 N2H4 CH3OH C2H6 HOCl', 12, 'Oxygen brings 6, chlorine 7, carbon 4 and hydrogen 1.', m => total(m) === 14],
    twolone: ['2 lone pairs', 'Any molecule with exactly 2 lone pairs', 'H2O H2CO N2 N2H4 CH3OH', 10, 'Oxygen always keeps 2 lone pairs here. Nitrogen keeps 1, and carbon keeps none.', m => pairs(m) === 2],
    nolone: ['No lone pairs', 'Any molecule with no lone pairs at all', 'CH4 C2H4 C2H2 C2H6 H2', 8, 'Carbon and hydrogen share every electron they have.', m => pairs(m) === 0],
    bent: ['Bent', 'A bent molecule with three atoms', 'H2O HOCl OF2 HNO', 10, 'The middle atom needs lone pairs to push the bonds down.', m => m.atoms.length === 3 && shape(m) === 'Bent'],
    linear: ['Straight', 'A straight molecule with three atoms', 'CO2 HCN', 12, 'The middle atom can’t have any lone pairs. Carbon works.', m => m.atoms.length === 3 && shape(m) === 'Linear'],
    pyramid: ['Pyramid', 'A trigonal pyramidal molecule', 'NH3 NH2Cl', 11, 'Three atoms around the middle one, plus a lone pair on top.', m => shape(m) === 'Trigonal pyramidal'],
    tetra: ['Tetrahedral', 'A tetrahedral molecule', 'CH4 CH3Cl', 11, 'Four atoms around the middle one, and no lone pairs on it.', m => shape(m) === 'Tetrahedral'],
    planar: ['Flat', 'A trigonal planar molecule', 'H2CO COCl2', 13, 'Three atoms around the middle one, and no lone pairs on it. One of them needs a double bond.', m => shape(m) === 'Trigonal planar'],
    big: ['7 atoms or more', 'Any molecule with 7 atoms or more', 'CH3NH2 C2H6 CH3CHO', 15, 'Join carbons first, then fill every single electron that’s left with hydrogen.', m => m.atoms.length > 6],
  };
  const DOWN = /S|P/, known = {}; // goals, once made
  function goal(r) {
    if (known[r]) return known[r]; if (r[0] === '~') { const L = LIKE[r.slice(1)]; if (!L) return null; const eg = L[2].split(' '); return known[r] = { key: r, like: 1, name: L[1], text: L[0], html: L[0], eg: eg.map(k => GRAPH[k]), els: ['C', 'N'], d: L[3], clue: L[4], fits: L[5] }; }
    const k = r.replace('?', ''), m = GRAPH[k]; if (!m) return null; const f = hill(m), nm = MOLS[k][1], quiz = r[0] === '?', c = counts(m), big = Object.keys(c).sort((a, b) => hooks(b) - hooks(a) || c[a] - c[b])[0], els = Object.keys(c).sort((a, b) => (a === 'H') - (b === 'H'));
    const multis = m.bonds.filter(b => b.o > 1), multi = multis[0], other = multi && EL[m.atoms[m.atoms[multi.a].el === big ? multi.b : multi.a].el].name.toLowerCase(), same2 = multi && m.atoms[multi.a].el === m.atoms[multi.b].el, kinds = multi && [...new Set(multis.map(b => EL[m.atoms[m.atoms[b.a].el === big ? b.b : b.a].el].name.toLowerCase()))], many = multi && !same2 && m.atoms.filter(a => EL[a.el].name.toLowerCase() === other).length, clue = m.atoms.length === 2 ? `Each atom has ${s_(hooks(big), 'single electron')}, so they share ${s_(hooks(big), 'pair')}.` : `Start with ${low(EL[big].name)}. It has ${s_(hooks(big), 'single electron')}, so it makes ${s_(hooks(big), 'bond')}.${multi ? ` It shares ${multi.o} pairs with ${same2 ? `the other ${EL[m.atoms[multi.a].el].name.toLowerCase()}` : multis.length > 1 ? kinds.length > 1 ? kinds.join(' and with ') : `each ${other}` : many > 1 ? `one ${other}` : other}.` : ''}`;
    return known[r] = { key: r, name: quiz ? nm : nm, text: quiz ? nm : sub(k), html: quiz ? nm : sub(k, 1), quiz, eg: [m], els, d: m.atoms.length + 2 * m.bonds.reduce((s, b) => s + b.o - 1, 0) + 1.5 * (mids(m).length - 1) + (quiz ? 3 : 0) + (DOWN.test(k) ? 1 : 0), clue, near: x => hill(x) === f, fits: x => hill(x) === f && (quiz || name(x) === k) };
  }

  /* ---------- the board ---------- */
  const BASE = { H: 4.4, O: 2, C: 2.2, N: 1.6, Cl: 1 };
  class Board {
    constructor(cols, rows) { this.cols = cols; this.rows = rows; this.cell = Array.from({ length: cols }, () => Array(rows).fill(null)); this.bonds = []; this.id = 1; } // row 0 is the bottom. Odd columns sit half a step higher.
    get atoms() { return this.cell.flat().filter(Boolean); }
    around(c, r) { const u = c % 2; return [[c, r + 1], [c, r - 1], [c - 1, r + u], [c - 1, r + u - 1], [c + 1, r + u], [c + 1, r + u - 1]].filter(([x, y]) => x >= 0 && x < this.cols && y >= 0 && y < this.rows); }
    near(a, b) { return this.around(a.c, a.r).some(([c, r]) => c === b.c && r === b.r); }
    bond(a, b) { return this.bonds.find(x => x.a === a && x.b === b || x.a === b && x.b === a); }
    shared(a) { return this.bonds.reduce((s, b) => s + (b.a === a || b.b === a ? b.o : 0), 0); }
    count(a) { return 2 * lone(a.el) + Math.max(0, hooks(a.el) - this.shared(a)) + 2 * this.shared(a); } // every electron around it now, shared ones counted whole
    link(a, b) { const x = this.bond(a, b); if (x && x.o > 2) return 0; if (x) return ++x.o; this.bonds.push({ a, b, o: 1 }); return 1; }
    unlink(a, b) { const x = this.bond(a, b); if (x && !--x.o) this.bonds.splice(this.bonds.indexOf(x), 1); }
    piece(a) { const seen = new Set([a]), q = [a]; while (q.length) { const x = q.pop(); this.bonds.forEach(b => { const y = b.a === x ? b.b : b.b === x ? b.a : null; if (y && !seen.has(y)) { seen.add(y); q.push(y); } }); } return [...seen]; }
    molecule(list) { return { atoms: list.map(a => ({ el: a.el })), bonds: this.bonds.filter(b => list.includes(b.a)).map(b => ({ a: list.indexOf(b.a), b: list.indexOf(b.b), o: b.o })) }; }
    judge(a) { const list = this.piece(a), need = x => hooks(x.el) - this.shared(x); return { list, over: list.filter(x => need(x) < 0), short: list.filter(x => need(x) > 0), full: list.length > 1 && list.every(x => !need(x)) }; }
    drop(list) { this.bonds = this.bonds.filter(b => !list.includes(b.a) && !list.includes(b.b)); }
    put(c, r, el) { return this.cell[c][r] = { id: this.id++, el, c, r }; }
    // Take these away, let the rest fall, and return the empty cells at the top. Anything half-built comes apart, since its atoms move.
    clear(list) { this.bonds = []; list.forEach(a => { this.cell[a.c][a.r] = null; }); const holes = []; this.cell.forEach((col, c) => { const keep = col.filter(Boolean); for (let r = 0; r < this.rows; r++) { col[r] = keep[r] || null; if (col[r]) col[r].r = r; else holes.push([c, r]); } }); return holes; }
    /* Find a molecule on the board: the cells to use, one for each of its atoms, or null. free(c, r) marks a cell that could still become anything. */
    find(m, free) {
      const n = m.atoms.length, deg = i => m.bonds.filter(b => b.a === i || b.b === i).length, seq = [], from = [], seen = new Set(), start = m.atoms.map((_, i) => i).sort((a, b) => deg(b) - deg(a))[0], q = [[start, -1]]; seen.add(start);
      while (q.length) { const [i, p] = q.shift(); seq.push(i); from.push(p); m.bonds.forEach(b => { const j = b.a === i ? b.b : b.b === i ? b.a : -1; if (j >= 0 && !seen.has(j)) { seen.add(j); q.push([j, i]); } }); }
      const at = Array(n), used = new Set(), mixed = L => { for (let i = L.length - 1; i > 0; i--) { const j = rnd(i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L; }, fits = (i, c, r) => !used.has(c * 99 + r) && (free && free(c, r) || this.cell[c][r] && this.cell[c][r].el === m.atoms[i].el); let tries = 0;
      const go = k => { if (k === n) return true; if (tries++ > 20000) return false; const i = seq[k], L = k ? this.around(...at[from[k]]) : this.cell.flatMap((col, c) => col.map((_, r) => [c, r])); for (const [c, r] of mixed(L)) if (fits(i, c, r)) { at[i] = [c, r]; used.add(c * 99 + r); if (go(k + 1)) return true; used.delete(c * 99 + r); } return false; };
      return go(0) ? at : null;
    }
    solve(g) { for (let n = 0; n < 2; n++) for (const m of g.eg) { const at = this.find(m); if (at) return { m, at }; } return null; }
    /* Fill the empty cells. Mostly at random, with more of what's coming up, but the goal can always be built. Returns the new atoms, and moved: true if the old ones had to be shaken up. */
    deal(holes, g, soon = []) {
      const W = { ...BASE }, add = (x, k) => x && x.eg.forEach(m => m.atoms.forEach(a => { W[a.el] = (W[a.el] || 0) + k / x.eg.length; })); add(g, 1.1); soon.forEach(x => add(x, .4)); const els = Object.keys(W), sum = els.reduce((s, e) => s + W[e], 0), size = this.cols * this.rows;
      const fill = () => { holes.forEach(([c, r]) => { this.cell[c][r] = null; }); const n = {}; this.atoms.forEach(a => { n[a.el] = (n[a.el] || 0) + 1; }); // whatever the board is short of is likelier, so hydrogen doesn't pile up
        return holes.map(([c, r]) => { const w = els.map(e => Math.max(.15, W[e] / sum * size - (n[e] || 0))); let x = Math.random() * w.reduce((s, v) => s + v, 0), i = 0; while ((x -= w[i]) > 0 && i < els.length - 1) i++; n[els[i]] = (n[els[i]] || 0) + 1; return this.put(c, r, els[i]); }); }; let fresh = fill(); if (!g) return { fresh, moved: false }; for (let i = 0; i < 6; i++) { if (this.solve(g)) return { fresh, moved: false }; fresh = fill(); }
      const open = new Set(holes.map(([c, r]) => c * 99 + r)), eg = g.eg.slice().sort(() => Math.random() - .5); for (const m of eg) { const at = this.find(m, (c, r) => open.has(c * 99 + r)); if (at) { at.forEach(([c, r], i) => { this.cell[c][r].el = m.atoms[i].el; }); return { fresh: fresh.map(a => this.cell[a.c][a.r]), moved: false }; } }
      return { fresh, moved: this.ready(g) };
    }
    /* Make sure the goal can be built, shaking the board if it can't. True if atoms moved. */
    ready(g) {
      if (this.solve(g)) return false; this.bonds = []; const spots = this.cell.flatMap((col, c) => col.map((_, r) => [c, r])), all = this.atoms;
      const lay = () => spots.forEach(([c, r], i) => { const a = all[i]; this.cell[c][r] = a; a.c = c; a.r = r; }); for (let i = 0; i < 40; i++) { spots.sort(() => Math.random() - .5); lay(); if (this.solve(g)) return true; }
      const m = g.eg[rnd(g.eg.length)], at = this.find(m, () => true); at.forEach(([c, r], i) => { this.cell[c][r].el = m.atoms[i].el; }); return true; // still no luck: swap in what's missing
    }
  }

  /* ---------- the level, and its ideas ---------- */
  const IDEAS = { 'Two atoms': 'HCl H2 Cl2 HF ClF', 'Oxygen': 'H2O HOCl OF2 H2O2 Cl2O', 'Nitrogen': 'NH3 NH2Cl N2H4 NH2OH NCl3', 'Carbon': 'CH4 CH3Cl CH2Cl2 CH3OH CH3NH2 C2H6', 'Double bonds': 'O2 H2CO CO2 C2H4 HNO2 HCOOH COCl2 HNCO CH3CHO ~double', 'Triple bonds': 'N2 HCN C2H2 ClCN CH3CN ~triple', 'From the name': '?NH3 ?CH4 ?H2O2 ?CO2 ?OF2 ?NCl3 ?HCN ?CH3OH ?NF3 ?C2H4', 'Electrons in all': '~eight ~nolone ~ten ~twelve ~twolone ~fourteen', 'Shapes': '~bent ~tetra ~pyramid ~linear ~planar', 'One row down': 'H2S PH3 SCl2 CS2 SiH4 PCl3 OCS' };
  const pre = l => l.split(' ').map(k => 'chain:' + k), LEVEL = { id: 'chain', name: 'Chain mode', kind: 'chain', skills: [], tier: 0, most: 7, modes: { 0: 'Shows each atom’s electrons', 2: 'No electrons shown, no counts, no hints' }, sec: '4.4', url: 'https://openstax.org/books/chemistry-atoms-first-2e/pages/4-4-lewis-symbols-and-structures', teach: 'Swipe from atom to atom. Each swipe shares one pair of electrons, and swiping the same two again shares another. When every atom is full, the molecule clears.', pool: Object.values(IDEAS).flatMap(pre), boss: 'chain:~big' };
  if (root.COACH) root.COACH.add('chain', Object.fromEntries(Object.entries(IDEAS).map(([k, v]) => [k, pre(v).join(' ')])));

  root.CARDS.add({ chain: { has: r => !!goal(r), info: r => { const g = goal(r); return { name: g.name, text: g.text, html: g.html, els: g.els, d: g.d }; }, make: r => { const g = goal(r); return { atoms: [], bonds: [], ring: new Set(), fact: '', name: g.like ? g.name : g.quiz ? 'Work out the formula' : g.name, html: g.html, goal: g, scene: 'chain', phases: [{ t: 'chain', k: 'link', base: 60 + 10 * Math.round(g.d), clue: g.clue }] }; } } });

  /* ---------- playing it ---------- */
  let B = null, run = null, d = 60, ox = 0, oy = 0, path = [], sel = null, tip = null, lock = 0, undo = [], glow = null, helped = 0, snaps = 0, cur = null, T = {}; // cur: where the arrow keys are
  const X = a => ox + a.c * d * .866, Y = a => oy - (a.r + (a.c % 2) / 2) * d;
  function fit(A, now) { // as big as the space allows
    const b = A.box(); d = Math.min(b.w / (.866 * (B.cols - 1) + 1), b.h / (B.rows + .5)); ox = b.x + (b.w - .866 * d * (B.cols - 1)) / 2; oy = b.y + b.h - d / 2 - Math.max(0, b.h - d * (B.rows + .5)) / 2; B.atoms.forEach(a => { a.tx = X(a); a.ty = Y(a); if (now || a.x === undefined) { a.x = a.tx; a.y = a.ty; } });
  }
  const rain = (list, still) => { const n = {}; list.slice().sort((a, b) => a.r - b.r).forEach(a => { n[a.c] = (n[a.c] || 0) + 1; a.tx = X(a); a.ty = Y(a); a.x = a.tx; a.y = still ? a.ty : oy - (B.rows + n[a.c] - .3) * d - a.c * 9; a.vy = 0; }); };
  const why = (x, n) => EL[x.el].p > 2 ? `${EL[x.el].name} had ${n} electrons. It can go past 8 in some molecules, but in this game every atom stops at 8.` : `${EL[x.el].name} had ${n} electrons. It only has room for ${full(x.el)}.`;
  function status(A, g) { // what's still missing, in words
    const e = A.$('cnt'); if (!e || !A.tier.gauge) return; const parts = [], seen = new Set(), over = B.atoms.find(x => B.count(x) > full(x.el)); if (over) { e.textContent = `${EL[over.el].name} has ${B.count(over)}. That’s ${B.count(over) - full(over.el)} too many. Slide back before you let go.`; return; } B.bonds.forEach(b => { if (seen.has(b.a)) return; const j = B.judge(b.a); j.list.forEach(x => seen.add(x)); const by = {}; j.short.forEach(x => { by[x.el + B.count(x)] = by[x.el + B.count(x)] || [x, 0]; by[x.el + B.count(x)][1]++; }); Object.values(by).forEach(([x]) => parts.push(`${EL[x.el].name} has ${B.count(x)}, and needs ${full(x.el)}.`)); });
    e.textContent = parts.length ? parts.slice(0, 2).join(' ') : 'Each swipe shares one pair.';
  }
  function bump(a, b, A) { // share a pair
    const o = B.link(a, b); if (!o) { A.play('tap'); A.say('Three pairs is the most two atoms can share.'); return false; } undo.push([a, b]); const x = B.bond(a, b); x.pl = 1; a.sv = b.sv = 5; A.play(o > 1 ? 'order' : 'bond', o); A.say(''); A.seen(o > 1 ? 'twice' : 'link'); return true;
  }
  function settle(a, A) { // you let go: full, too many, or not done yet?
    const j = B.judge(a), g = A.card.goal; status(A, g); if (j.list.length < 2) return;
    if (j.over.length) { const x = j.over[0], n = B.count(x); j.list.forEach(q => { q.sh = 1; }); j.over.forEach(q => { q.bad = 1.6; }); B.bonds.filter(b => j.list.includes(b.a)).forEach(b => A.burst((b.a.x + b.b.x) / 2, (b.a.y + b.b.y) / 2, 5)); B.drop(j.list); undo = []; sel = null; snaps++; A.slip(); A.play('snap'); A.say(why(x, n), true); status(A, g); return; }
    if (!j.full) return;
    const m = B.molecule(j.list), k = name(m), hit = g.fits(m), cx = j.list.reduce((s, q) => s + q.x, 0) / j.list.length, ys = j.list.map(q => q.y), up = Math.min(...ys) - d * .78, cy = up > oy - (B.rows + .1) * d ? up : Math.max(...ys) + d * 1.25, word = k ? MOLS[k][1] : sub(hill(m)), fresh = k && A.found(k), sh = shape(m), s = COMPOUNDS[k] && C.get(k).fact;
    lock = 1; T = { list: j.list, t: 0, x: cx, y: cy, after: null }; path = []; sel = null; undo = []; const say = hit ? `${word}. ${sh ? `${sh}. ` : ''}${s || ''}` : `${k ? `That’s ${low(word)}` : `${word}, and every atom is full`}.${fresh ? ' One more for your collection.' : ''} ${!g.like && g.near && g.near(m) ? `Same atoms as ${g.text}, joined in a different order. Try again.` : 'Now for the one in the tube.'}`;
    if (hit) { const f = Math.max(.3, 1 - .4 * snaps - (helped > 1 ? .4 : 0)); T.goal = 1; A.win(f, cx, cy, word); T.next = A.next(); } else { A.bonus(5 * j.list.length, cx, cy, word); A.play('good', 1); }
    if (fresh) A.pop(cx + d * 1.5, cy + 12, 'New!'); A.say(say);
  }
  function go(a, A) { // the swipe reaches an atom
    const last = path[path.length - 1]; if (!a || a === last) return; if (a === path[path.length - 2]) { path.pop(); B.unlink(last, a); undo.pop(); A.play('unpair'); status(A, A.card.goal); return; } // back the way you came takes the last pair back
    if (!B.near(last, a) || !bump(last, a, A)) return; path.push(a); status(A, A.card.goal);
  }
  const hit = (p, r = .46) => { let b = null; B.atoms.forEach(a => { const q = Math.hypot(a.tx - p.x, a.ty - p.y); if (q < d * r && (!b || q < b.q)) b = { a, q }; }); return b && b.a; };
  function tap(a, A) { // two taps do the same as a swipe
    if (sel && sel !== a && B.near(sel, a)) { const s = sel; if (bump(s, a, A)) { sel = a; settle(a, A); } return; } sel = sel === a ? null : a; A.play('tap'); a.sv = 4;
  }
  function drop(A) { // the cleared molecule goes, everything falls
    const still = A.still, g = T.goal && T.next || A.card.goal, // after a molecule that wasn't the goal, the goal still has to be there
      holes = B.clear(T.list), o = B.deal(holes, g, A.soon()); B.atoms.forEach(a => { a.tx = X(a); a.ty = Y(a); }); rain(o.fresh, still); A.play('drop'); if (o.moved) A.say('No way to build it from there, so the board got a shake.'); glow = null; T = {}; cur = null;
  }
  const arms = e => { const n = hooks(e), at = n === 3 ? [-90, 30, 150] : Array.from({ length: n }, (_, i) => 360 / n * i); // an atom with a line for each bond it makes. No numbers: they read as a count of what's left
    return `<svg viewBox="-20 -20 40 40" role="img" aria-label="${EL[e].name} makes ${s_(n, 'bond')}">${at.map(t => `<path d="M0 0L${(18 * Math.cos(t * Math.PI / 180)).toFixed(1)} ${(18 * Math.sin(t * Math.PI / 180)).toFixed(1)}"/>`).join('')}<circle r="11.5" fill="${EL[e].col}"/><text y="4.6" fill="${EL[e].dark ? '#0b2136' : '#fff'}">${e}</text></svg>`; };
  SC.task.chain = {
    check: () => ({ ok: false, soft: 1, msg: '' }), fix() {},
    deck(p, A) {
      const g = A.card.goal, phone = A.phone; helped = snaps = 0; glow = null; path = []; sel = null; tip = null;
      if (run !== A.run || !B) { run = A.run; undo = []; T = {}; lock = 0; cur = null; const b = A.box(), want = phone ? 66 : b.h / 6.5, cols = Math.max(5, Math.min(9, Math.floor((b.w / want - 1) / .866) + 1)), size = b.w / (.866 * (cols - 1) + 1); B = new Board(cols, phone ? Math.max(4, Math.min(9, Math.floor(b.h / size - .45))) : 6); B.deal(B.cell.flatMap((c, x) => c.map((_, y) => [x, y])), g, A.soon()); fit(A, true); rain(B.atoms, A.still); }
      else if (B.ready(g)) { fit(A); undo = []; }
      const need = [...new Set(['H', 'Cl', 'O', 'N', 'C', ...(g.like ? [] : g.els)])].sort((a, b) => hooks(a) - hooks(b)), chips = A.teach && !g.like ? `<div class="hooks"><span>Bonds each atom makes</span>${need.map(arms).join('')}</div>` : '';
      A.con.innerHTML = `<h3 class="q goalQ">${g.like ? g.name : `Build ${g.quiz ? low(g.name) : g.html}`}</h3>${chips}<p id="cnt">${A.tier.gauge ? '' : 'Clear it when every atom is full.'}</p><p id="note" role="status"></p>`; status(A, g);
    },
    down(p, ph, A) { if (lock > 0 || A.busy) return false; const a = hit(p, .55); if (!a) { sel = null; return false; } path = [a]; tip = p; a.sv = 4; A.play('pick', EL[a.el].z); return true; },
    move(p, ph, A) { if (!path.length || lock > 0) return; const o = tip || p, n = Math.max(1, Math.ceil(Math.hypot(p.x - o.x, p.y - o.y) / (d / 4))); for (let i = 1; i <= n; i++) { const a = hit({ x: o.x + (p.x - o.x) * i / n, y: o.y + (p.y - o.y) * i / n }, .42); if (a) { if (path.length === 1 && a !== path[0]) sel = null; go(a, A); } } tip = p; },
    up(p, ph, A) { const a = path[path.length - 1], n = path.length, moved = undo.moved; path = []; tip = null; if (!a || lock > 0) return; if (n === 1) return tap(a, A); sel = null; settle(a, A); },
    undo(A) { const u = undo.pop(); if (!u || lock > 0) return; B.unlink(...u); sel = null; A.play('unpair'); status(A, A.card.goal); A.say(''); },
    wipe(A) { if (!B.bonds.length || lock > 0) return; B.bonds = []; undo = []; sel = null; A.play('snap'); status(A, A.card.goal); A.say(''); },
    hint(A) { if (lock > 0) return; const g = A.card.goal; if (B.ready(g)) fit(A); if (!helped) A.slip(); helped = 2; B.bonds = []; undo = []; const s = B.solve(g); if (!s) return; const at = s.at.map(([c, r]) => B.cell[c][r]), k = name(s.m); glow = { at, bonds: s.m.bonds.map(b => ({ a: at[b.a], b: at[b.b], o: b.o })) }; status(A, g); A.say(`${g.clue}${g.like && k ? ` ${MOLS[k][1]} works.` : ''} Swipe the dashed lines.`); }, // the answer, drawn in dashes
    key(k, A) { // arrows move, Enter or space picks an atom and shares with the next one
      if (lock > 0) return false; const mv = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; if (mv) { cur = cur || { c: Math.floor(B.cols / 2), r: Math.floor(B.rows / 2) - mv[1] }; cur = { c: Math.max(0, Math.min(B.cols - 1, cur.c + mv[0])), r: Math.max(0, Math.min(B.rows - 1, cur.r + mv[1])) }; A.play('tick', 60); return true; }
      if ((k === 'Enter' || k === ' ') && cur) { tap(B.cell[cur.c][cur.r], A); return true; } if (k === 'Escape' && sel) { sel = null; return true; } return false;
    },
    // where the first-time hand should point: two neighbors that belong together, and which lesson it is
    lesson(A) { if (lock > 0 || path.length || !B) return null; const s = B.solve(A.card.goal); if (!s) return null; const b = s.m.bonds.find(b => !B.bond(B.cell[s.at[b.a][0]][s.at[b.a][1]], B.cell[s.at[b.b][0]][s.at[b.b][1]])) || s.m.bonds[0]; return { m: s.m, a: B.cell[s.at[b.a][0]][s.at[b.a][1]], b: B.cell[s.at[b.b][0]][s.at[b.b][1]] }; },
    where: a => ({ x: a.tx, y: a.ty, r: d * .4 }), get board() { return B; }, get size() { return d; }, get locked() { return lock > 0; }, get cursor() { return cur; },
  };

  /* ---------- drawing it ---------- */
  SC.draw.chain = A => {
    if (!B || run !== A.run) return; const { g, dt, still } = A, r = d * .34; if (dt) { fit(A); if (lock > 0 && (lock -= dt) <= 0 && T.list) drop(A); if (T.list) T.t += dt; }
    const holes = A.tier.gauge, live = new Set(B.bonds.flatMap(b => [b.a, b.b])); path.forEach(a => live.add(a)); if (sel) live.add(sel);
    B.atoms.forEach(a => { // fall, bounce, settle
      a.s = a.s === undefined ? 1 : a.s; a.sv = (a.sv || 0) + ((1 - a.s) * 260 - (a.sv || 0) * 14) * dt; a.s += a.sv * dt; a.sh = Math.max(0, (a.sh || 0) - dt * 2); a.bad = Math.max(0, (a.bad || 0) - dt); if (still) { a.x = a.tx; a.y = a.ty; return; } a.x += (a.tx - a.x) * Math.min(1, dt * 14);
      if (a.y < a.ty - .5 || a.vy < 0) { a.vy = (a.vy || 0) + 2600 * dt; a.y += a.vy * dt; if (a.y > a.ty) { a.y = a.ty; a.vy = a.vy > 260 ? -a.vy * .22 : 0; } } else { a.y += (a.ty - a.y) * Math.min(1, dt * 14); a.vy = 0; } });
    const px = a => a.x + (a.sh ? Math.sin(A.T * 60) * 6 * a.sh : 0), done = T.list || [], glowOn = done.length ? Math.min(1, T.t * 6) : 0, gone = a => { const i = done.indexOf(a); return i < 0 ? 0 : Math.max(0, Math.min(1, (T.t - .7 - i * .02) / .2)); };
    if (cur) { const a = B.cell[cur.c][cur.r]; g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.arc(a.tx, a.ty, d * .47, 0, 7); g.stroke(); g.setLineDash([]); }
    if (glow) { g.fillStyle = `rgba(253,199,0,${still ? .6 : .55 + .25 * Math.sin(A.T * 6)})`; glow.at.forEach(a => { g.beginPath(); g.arc(a.x, a.y, d * .5, 0, 7); g.fill(); }); }
    if (live.size || done.length) { g.strokeStyle = done.length ? `rgba(253,199,0,${.4 * glowOn})` : '#fdc70038'; g.lineWidth = d * .8; g.lineCap = 'round'; B.bonds.forEach(b => A.line(px(b.a), b.a.y, px(b.b), b.b.y)); }
    B.bonds.forEach(b => { b.pl = Math.max(0, (b.pl || 0) - dt * 2); const k = 1 - gone(b.a); if (k <= 0) return; g.globalAlpha = k; A.rods(px(b.a), b.a.y, px(b.b), b.b.y, b.o, Math.max(3.5, d * .075), still ? 0 : Math.sin(A.T * 40) * 8 * b.pl); g.globalAlpha = 1; });
    if (glow) { g.strokeStyle = '#fdc700'; g.lineWidth = 4; g.lineCap = 'round'; glow.bonds.forEach(b => { const o = (B.bond(b.a, b.b) || { o: 0 }).o, n = b.o - o, dx = b.b.x - b.a.x, dy = b.b.y - b.a.y, l = Math.hypot(dx, dy) || 1; for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 9; g.setLineDash([5, 6]); g.lineDashOffset = still ? 0 : -A.T * 16; A.line(b.a.x - dy / l * k, b.a.y + dx / l * k, b.b.x - dy / l * k, b.b.y + dx / l * k); } }); g.setLineDash([]); }
    if (path.length && tip) { const a = path[path.length - 1]; g.strokeStyle = '#fdc700'; g.lineWidth = 4; g.lineCap = 'round'; g.setLineDash([2, 10]); A.line(a.x, a.y, tip.x, tip.y); g.setLineDash([]); }
    const dir = {}; B.bonds.forEach(b => { [[b.a, b.b], [b.b, b.a]].forEach(([a, z]) => { (dir[a.id] = dir[a.id] || []).push(Math.atan2(z.ty - a.ty, z.tx - a.tx)); }); });
    B.atoms.forEach(a => {
      const k = gone(a); if (k >= 1) { if (!a.burst) { a.burst = 1; A.burst(a.x, a.y, still ? 0 : 7); } return; } const x = px(a), D = dir[a.id] || [], left = Math.max(0, hooks(a.el) - B.shared(a)), lp = lone(a.el), show = holes || done.includes(a), z = r * a.s * (1 + .5 * k); g.globalAlpha = 1 - k;
      if (a === sel || path.includes(a)) { g.strokeStyle = '#fdc700'; g.lineWidth = 4; g.beginPath(); g.arc(x, a.y, r + 7, 0, 7); g.stroke(); }
      A.ball(x, a.y, z, a.el, { bad: a.bad > 0 });
      if (show && a.y > -d) { const at = A.spread(D, lp + left), R = r + d * .1; at.forEach((t, i) => { if (i >= lp) return A.dots(x, a.y, t, R, 1, '#fdc700', d * 1.15); g.fillStyle = '#a9c4d8'; [-1, 1].forEach(k => { g.beginPath(); g.arc(x + Math.cos(t) * (R - d * .02) - Math.sin(t) * k * d * .058, a.y + Math.sin(t) * (R - d * .02) + Math.cos(t) * k * d * .058, d * .038, 0, 7); g.fill(); }); }); // single electrons are big and gold, lone pairs small and pale
        if (D.length) { const n = B.count(a), kind = n > full(a.el) ? 'over' : n === full(a.el) ? 'full' : 'room', away = [...D, ...at]; let bt = Math.PI / 4, bs = -1; for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, s = Math.min(...away.map(u => Math.abs(Math.atan2(Math.sin(u - t), Math.cos(u - t))))); if (s > bs + .02) { bs = s; bt = t; } } A.tag(x + Math.cos(bt) * r * .95, a.y + Math.sin(bt) * r * .95, n, kind, Math.max(11, d * .2)); } }
      g.globalAlpha = 1; });
  };
  root.CHAIN = { Board, MOLS, GRAPH, LIKE, IDEAS, LEVEL, goal, name, hill, sub, read, canon, hooks, lone, full, shape, total, pairs };
})(globalThis);
