/* Chemistry engine: no drawing code here, so it can be tested on its own. */
(function (root) {
  const { ELEMENTS, COMPOUNDS } = root.DATA;
  const ORD = { '=': 2, '#': 3 };
  const cache = {};

  function form(key, b, o) {
    const els = COMPOUNDS[key][1].split(' ');
    const bonds = b.split(' ').map(t => ({ a: parseInt(t[0], 16), b: parseInt(t[1], 16), o: ORD[t[2]] || 1 }));
    const atoms = els.map((el, i) => {
      const sum = bonds.reduce((s, x) => s + (x.a === i || x.b === i ? x.o : 0), 0);
      const lp = o.lp && i in o.lp ? o.lp[i] : el === 'H' ? 0 : Math.max(0, 4 - sum);
      return { el, lp, rad: (o.rad && o.rad[i]) || 0 };
    });
    return { atoms, bonds };
  }
  function get(key) {
    if (cache[key]) return cache[key];
    const [name, , b, o] = COMPOUNDS[key];
    const forms = [form(key, b, o), ...(o.alt || []).map(a => form(key, a.b, { ...o, ...a }))];
    const f = forms[0], q = o.q || 0;
    const m = { key, name, q, forms, opt: o, fact: o.fact, res: o.res || 1,
      total: f.atoms.reduce((s, a) => s + ELEMENTS[a.el].v, 0) - q, count: {} };
    f.atoms.forEach(a => m.count[a.el] = (m.count[a.el] || 0) + 1);
    m.html = label(key, q, 1); m.text = label(key, q, 0);
    m.centers = centers(m);
    m.d = f.atoms.length + 2 * f.bonds.filter(x => x.o > 1).length + 2 * Math.abs(q) +
      2 * Math.max(0, f.atoms.filter((_, i) => nb(f, i).length > 1).length - 1) + (o.lp || o.rad ? 3 : 0) + (m.res > 1 ? 1 : 0);
    return cache[key] = m;
  }
  function label(key, q, html) {
    let f = key;
    if (q) f = f.replace(Math.abs(q) > 1 ? /\d[+-]$/ : /[+-]$/, '');
    const sub = '₀₁₂₃₄₅₆₇₈₉', sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    const c = q ? (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−') : '';
    if (html) return f.replace(/\d+/g, d => `<sub>${d}</sub>`) + (c ? `<sup>${c}</sup>` : '');
    return f.replace(/\d/g, d => sub[d]) + c.replace(/\d/g, d => sup[d]).replace('+', '⁺').replace('−', '⁻');
  }

  const nb = (g, i) => g.bonds.filter(b => b.a === i || b.b === i).map(b => ({ i: b.a === i ? b.b : b.a, o: b.o }));
  const sumO = (g, i) => nb(g, i).reduce((s, n) => s + n.o, 0);
  const around = (g, i) => 2 * sumO(g, i) + 2 * g.atoms[i].lp + g.atoms[i].rad;
  const fc = (g, i) => ELEMENTS[g.atoms[i].el].v - 2 * g.atoms[i].lp - g.atoms[i].rad - sumO(g, i);
  const placed = g => g.bonds.reduce((s, b) => s + 2 * b.o, 0) + g.atoms.reduce((s, a) => s + 2 * a.lp + a.rad, 0);

  /* Every way to lay drawing g over target t with the same atoms joined. Orientation never matters. */
  function maps(g, t, cap = 400) {
    const n = t.atoms.length, out = [];
    if (g.atoms.length !== n || g.bonds.length !== t.bonds.length) return out;
    const adj = (x) => { const M = x.atoms.map(() => new Array(n).fill(0)); x.bonds.forEach(b => M[b.a][b.b] = M[b.b][b.a] = b.o); return M; };
    const A = adj(g), T = adj(t), deg = M => M.map(r => r.filter(Boolean).length), dA = deg(A), dT = deg(T);
    const map = new Array(n).fill(-1), used = new Array(n).fill(false);
    (function go(i) {
      if (out.length >= cap) return;
      if (i === n) { out.push(map.slice()); return; }
      for (let j = 0; j < n; j++) {
        if (used[j] || g.atoms[i].el !== t.atoms[j].el || dA[i] !== dT[j]) continue;
        let ok = true;
        for (let k = 0; k < i && ok; k++) if (!!A[i][k] !== !!T[j][map[k]]) ok = false;
        if (!ok) continue;
        map[i] = j; used[j] = true; go(i + 1); used[j] = false; map[i] = -1;
      }
    })(0);
    return out;
  }
  function wrong(g, t, map, lone) {
    const bad = new Set();
    const T = {}; t.bonds.forEach(b => { T[b.a + ',' + b.b] = T[b.b + ',' + b.a] = b.o; });
    g.bonds.forEach(b => { if (T[map[b.a] + ',' + map[b.b]] !== b.o) { bad.add(b.a); bad.add(b.b); } });
    if (lone) g.atoms.forEach((a, i) => { const x = t.atoms[map[i]]; if (a.lp !== x.lp || a.rad !== x.rad) bad.add(i); });
    return bad;
  }

  const list = els => els.length < 2 ? els.join('') : els.slice(0, -1).join(', ') + ' and ' + els[els.length - 1];
  function parts(g) {
    const seen = new Set(), out = [];
    g.atoms.forEach((_, i) => { if (seen.has(i)) return; const s = [i], c = []; seen.add(i);
      while (s.length) { const x = s.pop(); c.push(x); nb(g, x).forEach(n => { if (!seen.has(n.i)) { seen.add(n.i); s.push(n.i); } }); } out.push(c); });
    return out;
  }

  const low = el => ELEMENTS[el].name.toLowerCase(), heavy = (g, i) => nb(g, i).filter(n => g.atoms[n.i].el !== 'H'), pairsOf = g => g.bonds.map(b => [g.atoms[b.a].el, g.atoms[b.b].el].sort().join('-')).filter(x => !/^H-|-H$/.test(x)).sort().join();
  function order(g, m) { // the right atoms, joined the wrong way: say what goes where
    const f = m.forms[0], hv = f.atoms.map((_, i) => i).filter(i => f.atoms[i].el !== 'H'), onH = x => new Set(x.bonds.flatMap(b => x.atoms[b.a].el === 'H' ? [x.atoms[b.b].el] : x.atoms[b.b].el === 'H' ? [x.atoms[b.a].el] : []));
    if (pairsOf(g) === pairsOf(f)) { const want = onH(f), off = [...onH(g)].find(e => !want.has(e)); return off && want.size === 1 ? `The hydrogen goes on ${low([...want][0])}, not on ${low(off)}.` : `Some atoms are on the wrong neighbor. The formula shows what each one holds: ${m.text}.`; }
    const mids = hv.filter(i => heavy(f, i).length > 1); if (hv.length > 2 && hv.every(i => heavy(f, i).length < 3)) { const ends = hv.filter(i => heavy(f, i).length === 1); if (ends.length === 2) { const path = [ends[0]]; for (let last = -1, at = ends[0]; ;) { const n = heavy(f, at).find(x => x.i !== last); if (!n) break; last = at; at = n.i; path.push(at); } return `The atoms are joined in a different order. The chain is ${path.map(i => f.atoms[i].el).join('–')}.`; } }
    const c = mids.length ? mids : f.atoms.map((_, i) => i).filter(i => nb(f, i).length > 1).slice(0, 1); if (c.length === 1) return `The atoms are joined in the wrong order. ${ELEMENTS[f.atoms[c[0]].el].name} belongs in the center.`;
    return `The atoms are joined in a different order. The middle of the chain is ${c.map(i => f.atoms[i].el).join('–')}, and the other atoms branch off it.`;
  }

  /* Look at a drawing and say what to fix first. */
  function check(g, m, lone) {
    const have = {}; g.atoms.forEach(a => have[a.el] = (have[a.el] || 0) + 1);
    const miss = Object.keys(m.count).filter(e => (have[e] || 0) < m.count[e]);
    if (miss.length) return { stage: 'atoms', msg: 'Still to add: ' + list(miss.map(e => (m.count[e] - (have[e] || 0)) + ' ' + e)) + '.', bad: [] };
    const ps = parts(g);
    if (ps.length > 1) { const p = ps.sort((a, b) => a.length - b.length)[0]; return { stage: 'float', msg: p.length < 2 ? `${ELEMENTS[g.atoms[p[0]].el].name} has no bond yet. Drag it closer to its neighbor.` : `Your drawing is in ${ps.length} pieces. Join this ${low(g.atoms[p.find(i => g.atoms[i].el !== 'H') ?? p[0]].el)} to the rest of the molecule.`, bad: p.length < 2 ? p : [p.find(i => g.atoms[i].el !== 'H') ?? p[0]] }; }
    let best = null;
    m.forms.forEach(t => maps(g, t).forEach(map => { const bad = wrong(g, t, map, lone); if (!best || bad.size < best.bad.size) best = { t, map, bad }; }));
    if (best && !best.bad.size) return { ok: true, form: best.t, map: best.map, bad: [] };
    const twoH = g.atoms.findIndex((a, i) => a.el === 'H' && nb(g, i).length > 1);
    if (twoH >= 0) return { stage: 'skeleton', msg: 'Hydrogen can hold only 2 electrons. So it makes 1 bond and goes on the outside.', bad: [twoH] };
    if (!best) {
      return { stage: 'skeleton', msg: order(g, m), bad: [] };
    }
    const bad = [...best.bad];
    if (lone) {
      const p = placed(g);
      if (p > m.total) return { stage: 'count', msg: `That’s ${p} electrons, but ${m.text} only has ${m.total} to share. Take ${p - m.total} away.`, bad };
      if (p < m.total) return { stage: 'count', short: 1, msg: `You’ve used ${p} of ${m.total} electrons. ${m.total - p} more to place.`, bad };
      const odd = best.t.atoms.findIndex(a => a.rad); if (odd >= 0 && !g.atoms[best.map.indexOf(odd)].rad) return { stage: 'octet', msg: root.WORKED ? root.WORKED.odd(m).say : `The single electron goes on ${ELEMENTS[best.t.atoms[odd].el].name.toLowerCase()}.`, bad: [best.map.indexOf(odd)] };
      for (const i of bad) { const e = ELEMENTS[g.atoms[i].el], need = around(best.t, best.map[i]), now = around(g, i); if (now <= need || g.atoms[i].el === 'H') continue;
        if (need < 8 && !best.t.atoms[best.map[i]].rad) return { stage: 'octet', msg: g.atoms[i].lp ? `${e.name} has only ${e.v} electrons to share, so it stops at ${need}. Move its lone pair to an atom that is short.` : `${e.name} has only ${e.v} electrons to share, so it stops at ${need}. ${(n => n ? `${ELEMENTS[n].name} keeps its own pairs, because it pulls electrons harder.` : '')((nb(best.t, best.map[i]).map(x => best.t.atoms[x.i].el).find(x => x !== 'H')))}`, bad: [i] };
        if (e.p > 2 && m.opt.usual) return { stage: 'octet', msg: `${e.name} can go past 8, but the usual drawings here use ${m.opt.usual}.`, bad: [i] }; }
      for (const i of bad) { const need = around(best.t, best.map[i]), now = around(g, i), nm = ELEMENTS[g.atoms[i].el].name;
        if (now < need) return { stage: 'octet', msg: `${nm} has ${now} electrons and needs ${need}${need === 8 ? ' to fill its outer shell' : ''}. ${need > 8 ? `The outside atoms are full, so the last electrons go on ${nm.toLowerCase()}. Atoms from row 3 down can hold more than 8.` : best.t.bonds.some(b => b.o > 1) ? 'If no electrons are left, a neighbor can share another pair.' : 'Move a lone pair onto it.'}`, bad: [i] };
        if (now > need) return { stage: 'octet', msg: ELEMENTS[g.atoms[i].el].p === 2 && need === 8 ? `${nm} has ${now} electrons. It is in row 2, and row 2 atoms can hold only 8.` : best.t.atoms[best.map[i]].rad && root.WORKED ? `${nm} has ${now}, but it stops at ${need}. ${root.WORKED.odd(m).say}` : `${nm} has ${now} electrons, but it needs only ${need} here.`, bad: [i] }; }
      const off = bad.filter(i => fc(g, i) !== fc(best.t, best.map[i])), ch = off.sort((a, b) => fc(g, b) - fc(g, a))[0]; // an atom whose charge is wrong here, a + first
      if (ch !== undefined) { const e = g.atoms[ch].el, n = sumO(g, ch), use = 8 - ELEMENTS[e].v; return { stage: 'charge', msg: `Every atom has enough electrons, but this ${low(e)} makes ${n} bond${n > 1 ? 's' : ''}, and ${low(e)} usually makes ${use}. That gives it a formal charge of ${sign(fc(g, ch))}. The best drawing keeps the charges closest to 0.`, bad: [ch] }; }
      return { stage: 'octet', msg: 'The atoms and the total are correct, but some electrons are on the wrong atom. Check the number beside each atom.', bad };
    }
    for (const i of bad) { const need = sumO(best.t, best.map[i]), now = sumO(g, i), nm = ELEMENTS[g.atoms[i].el].name;
      if (now !== need) return { stage: 'octet', msg: `${nm} has ${ELEMENTS[g.atoms[i].el].v} valence electron${ELEMENTS[g.atoms[i].el].v > 1 ? 's' : ''}, so it makes ${need} bond${need > 1 ? 's' : ''}. You have ${now}. Tap a bond to change it.`, bad: [i] }; }
    return { stage: 'octet', msg: 'Close. Check which bonds are double or triple.', bad };
  }
  const sign = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';

  /* ---- geometry ---- */
  const EPG = { 2: 'Linear', 3: 'Trigonal planar', 4: 'Tetrahedral', 5: 'Trigonal bipyramidal', 6: 'Octahedral' };
  const SHAPE = { '2,0': 'Linear', '3,0': 'Trigonal planar', '3,1': 'Bent', '4,0': 'Tetrahedral', '4,1': 'Trigonal pyramidal', '4,2': 'Bent',
    '5,0': 'Trigonal bipyramidal', '5,1': 'Seesaw', '5,2': 'T-shaped', '5,3': 'Linear', '6,0': 'Octahedral', '6,1': 'Square pyramidal', '6,2': 'Square planar' };
  const HYB = { 2: 'sp', 3: 'sp²', 4: 'sp³', 5: 'sp³d', 6: 'sp³d²' };
  function site(g, i) { const n = nb(g, i).length, lp = g.atoms[i].lp + (g.atoms[i].rad ? 1 : 0), sn = n + lp;
    return { n, lp, sn, epg: EPG[sn], shape: SHAPE[sn + ',' + lp], hyb: HYB[sn] }; }
  function centers(m) {
    if (m.opt.cen) return m.opt.cen;
    const f = m.forms[0], seen = new Set(), out = [];
    f.atoms.forEach((a, i) => { const N = nb(f, i); if (N.length < 2) return;
      const sig = a.el + a.lp + N.map(n => f.atoms[n.i].el + n.o).sort().join('');
      if (seen.has(sig)) return; seen.add(sig);
      out.push({ i, w: (a.lp ? 3 : 0) + (N.some(n => n.o > 1) ? 2 : 0) + (N.filter(n => f.atoms[n.i].el === 'H').length === 3 && N.length === 4 ? -2 : 0) }); });
    const keep = out.sort((x, y) => y.w - x.w || x.i - y.i).slice(0, 2).map(x => x.i);
    return keep;
  }
  /* The angle questions for one compound. */
  function angles(m) {
    if (m.opt.na) return [];
    const f = m.forms[0], out = [];
    m.centers.forEach(c => {
      const s = site(f, c), N = nb(f, c).map(n => n.i), real = m.opt.ang && m.opt.ang[c];
      const D = dirs(s.sn, s.lp, real), pick = (want) => { // two bonds whose real angle is closest to `want`
        let best = null; N.forEach((p, x) => N.forEach((q, y) => { if (y <= x) return;
          const same = f.atoms[p].el === f.atoms[q].el ? 0 : 1, h = f.atoms[p].el === 'H' ? 0 : 0.5, leaf = nb(f, p).length + nb(f, q).length > 2 ? 0.3 : 0;
          const e = Math.abs(ang3(D.b[x], D.b[y]) - want) * 10 + same + h + leaf; if (!best || e < best.e) best = { e, p, q, x, y }; })); return best; };
      const add = (ideal, r, note) => { const p = pick(r || ideal); out.push({ c, a: p.p, b: p.q, ai: p.x, bi: p.y, ideal, real: r || ideal, note, site: s, nbs: N, D }); };
      if (s.sn === 2) add(180);
      else if (s.sn === 3) add(120, real || (s.lp ? 117 : 0));
      else if (s.sn === 4) add(109.5, real || (s.lp === 1 ? 107 : s.lp === 2 ? 104.5 : 0));
      else if (s.sn === 5 && !s.lp) { add(120, 0, 'around the middle'); add(90, 0, 'from a pole to the middle'); }
      else if (s.sn === 5 && s.lp === 1) add(120, real || 102, 'around the middle');
      else if (s.sn === 5 && s.lp === 2) add(90, real || 87.5, 'between the stem and an arm of the T');
      else if (s.sn === 5) add(180);
      else add(90, real || 0, s.lp === 1 ? 'from the top to the base' : 'between neighbors');
    });
    return out;
  }
  function gradeAngle(th, q, tol) {
    const lo = Math.min(q.ideal, q.real), hi = Math.max(q.ideal, q.real), e = Math.abs(th - q.real);
    const squeezed = q.site.lp > 0 && q.real < q.ideal - 1.6;
    if (e <= tol || (!q.site.lp && th >= lo - tol && th <= hi + tol)) return { r: 'bull', f: 1 };
    if (squeezed && th < q.ideal - 1 && th > q.real - 7) return { r: 'great', f: q.ideal - q.real > 12 ? 1 : 0.85 };
    if (squeezed && Math.abs(th - q.ideal) <= tol) return { r: 'ideal', f: 0.6 };
    if ((!squeezed && Math.abs(th - q.ideal) <= 10) || e <= 10) return { r: 'near', f: 0.4 };
    return { r: 'miss', f: 0 };
  }

  /* ---- 3D ---- */
  const R = Math.PI / 180, V = { add: (a, b) => a.map((x, i) => x + b[i]), mul: (a, k) => a.map(x => x * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a) };
  V.unit = a => V.mul(a, 1 / (V.len(a) || 1)); V.sub = (a, b) => V.add(a, V.mul(b, -1));
  const ang3 = (a, b) => Math.acos(Math.max(-1, Math.min(1, V.dot(V.unit(a), V.unit(b))))) / R;
  const pyr = (n, th) => { const s = Math.sin(th * R / 2) / Math.sin(Math.PI / n), c = Math.sqrt(Math.max(0, 1 - s * s)); return [...Array(n)].map((_, i) => { const p = i * 2 * Math.PI / n; return [s * Math.cos(p), -c, s * Math.sin(p)]; }); };
  const bent = th => [[Math.sin(th * R / 2), -Math.cos(th * R / 2), 0], [-Math.sin(th * R / 2), -Math.cos(th * R / 2), 0]];
  const ring = (n, y = 0, off = 0) => [...Array(n)].map((_, i) => [Math.cos(off + i * 2 * Math.PI / n), y, Math.sin(off + i * 2 * Math.PI / n)]);
  function dirs(sn, lp, th) { // bond and lone-pair directions for one center
    const up = [0, 1, 0], dn = [0, -1, 0];
    if (sn <= 1) return { b: lp ? [] : [up], l: lp ? [up] : [] };
    if (sn === 2) return lp ? { b: [dn], l: [up] } : { b: [[1, 0, 0], [-1, 0, 0]], l: [] };
    if (sn === 3) return lp === 0 ? { b: [90, 210, 330].map(a => [Math.cos(a * R), Math.sin(a * R), 0]), l: [] }
      : lp === 1 ? { b: bent(th || 117), l: [up] } : { b: [dn], l: [[Math.sin(60 * R), .5, 0], [-Math.sin(60 * R), .5, 0]] };
    if (sn === 4) return lp === 0 ? { b: [up, ...pyr(3, 109.47)], l: [] } : lp === 1 ? { b: pyr(3, th || 107), l: [up] }
      : lp === 2 ? { b: bent(th || 104.5), l: [[0, .55, .83], [0, .55, -.83]] } : { b: [dn], l: pyr(3, 109.47).map(v => V.mul(v, -1)) };
    if (sn === 5) { const eq = ring(3);
      if (!lp) return { b: [up, dn, ...eq], l: [] };
      if (lp === 1) { const h = (th || 102) * R / 2; return { b: [[.06, 1, 0], [.06, -1, 0], [Math.cos(h), 0, Math.sin(h)], [Math.cos(h), 0, -Math.sin(h)]].map(V.unit), l: [[-1, 0, 0]] }; }
      if (lp === 2) { const t = (th || 87.5) * R; return { b: [[Math.cos(t), Math.sin(t), 0], [Math.cos(t), -Math.sin(t), 0], [1, 0, 0]], l: [[-.5, 0, .87], [-.5, 0, -.87]] }; }
      return { b: [up, dn], l: eq }; }
    const sq = ring(4, 0, Math.PI / 4);
    if (!lp) return { b: [up, dn, ...sq], l: [] };
    if (lp === 1) { const t = (th || 85) * R; return { b: [up, ...ring(4, 0, Math.PI / 4).map(v => [v[0] * Math.sin(t), Math.cos(t), v[2] * Math.sin(t)])], l: [dn] }; }
    return { b: sq, l: [up, dn] };
  }
  const rotTo = (a, b) => { // rotation taking unit a to unit b
    a = V.unit(a); b = V.unit(b); const c = V.dot(a, b); let k = V.cross(a, b);
    if (V.len(k) < 1e-6) { if (c > 0) return v => v; const p = Math.abs(a[0]) < .9 ? [1, 0, 0] : [0, 1, 0]; k = V.unit(V.cross(a, p)); return v => V.sub(V.mul(k, 2 * V.dot(k, v)), v); }
    const s = V.len(k); return spin(V.unit(k), Math.atan2(s, c)); };
  const spin = (k, t) => v => V.add(V.add(V.mul(v, Math.cos(t)), V.mul(V.cross(k, v), Math.sin(t))), V.mul(k, V.dot(k, v) * (1 - Math.cos(t))));
  function model(m, f = m.forms[0]) {
    const n = f.atoms.length, pos = new Array(n).fill(null), lobes = [], frame = {};
    let rootI = 0, best = -1; f.atoms.forEach((_, i) => { const w = nb(f, i).length * 10 + f.atoms[i].lp; if (w > best && f.atoms[i].el !== 'H') { best = w; rootI = i; } });
    const D = i => { const s = site(f, i); return dirs(s.sn, s.lp, m.opt.ang && m.opt.ang[i]); };
    pos[rootI] = [0, 0, 0];
    const put = (i, parent, rot) => { const d = D(i), N = nb(f, i).filter(x => x.i !== parent);
      const bd = d.b.map(rot), ld = d.l.map(rot); ld.forEach(v => lobes.push({ i, v }));
      const free = parent < 0 ? bd : bd.slice(1); frame[i] = rot([0, 0, 1]);
      N.forEach((x, k) => { pos[x.i] = V.add(pos[i], V.mul(free[k], blen(f.atoms[i].el, f.atoms[x.i].el))); x.v = free[k]; });
      N.forEach(x => grow(x.i, i, x.v)); };
    const grow = (i, parent, v) => { const d = D(i), base = rotTo(d.b[0], V.mul(v, -1)), sp = site(f, parent), si = site(f, i);
      const kids = d.b.length - 1; let bestT = 0, bs = -1e9;
      for (let t = 0; t < 360; t += 15) { const r = spin(V.unit(v), t * R), rot = x => r(base(x));
        let sc = 0; if (sp.sn === 3 && kids && (si.sn === 3 || kids === 1)) { const nrm = rot([0, 0, 1]); sc -= 50 * (1 - Math.abs(V.dot(nrm, frame[parent]))); }
        d.b.slice(1).forEach(b => { const p = V.add(pos[i], rot(b)); pos.forEach((q, j) => { if (q && j !== i) sc -= 1 / Math.pow(V.len(V.sub(p, q)) + .05, 2); }); });
        if (sc > bs + 1e-9) { bs = sc; bestT = t; } }
      const r = spin(V.unit(v), bestT * R); put(i, parent, x => r(base(x))); };
    put(rootI, -1, x => x);
    const mid = V.mul(pos.reduce(V.add), 1 / n); const P = pos.map(p => V.sub(p, mid));
    return { pos: P, lobes, bonds: f.bonds, atoms: f.atoms, size: Math.max(.8, ...P.map(V.len)) };
  }
  const blen = (a, b) => (a === 'H' || b === 'H') ? .82 : 1.08;
  function dipole(m) { // sum of bond pulls over the 3D model
    const M = model(m); let s = [0, 0, 0];
    M.bonds.forEach(b => { const d = ELEMENTS[M.atoms[b.b].el].en - ELEMENTS[M.atoms[b.a].el].en; s = V.add(s, V.mul(V.unit(V.sub(M.pos[b.b], M.pos[b.a])), d)); });
    return V.len(s);
  }
  const polar = m => m.opt.pol !== undefined ? !!m.opt.pol : dipole(m) > .12;

  /* A tidy flat drawing of a form, for showing the answer. Units are bond lengths. */
  function flat(f) {
    const n = f.atoms.length, pos = new Array(n).fill(null); let r0 = 0, best = -1;
    f.atoms.forEach((_, i) => { const w = nb(f, i).length; if (w > best) { best = w; r0 = i; } });
    pos[r0] = [0, 0];
    const go = (i, parent, inc) => { const N = nb(f, i).filter(x => x.i !== parent), deg = N.length + (parent < 0 ? 0 : 1), s = site(f, i);
      let step = 360 / deg; if (deg === 2 && s.sn > 2 && s.sn < 5) step = nb(f, i).every(x => nb(f, x.i).length > 1) ? 150 : s.sn === 3 ? 120 : 110;
      const start = parent < 0 ? (deg === 1 ? 0 : deg === 2 && step < 180 ? 270 - step / 2 : deg === 3 ? 90 : 0) : inc + 180;
      const cand = [1, -1].map(sg => N.map((x, k) => start + sg * step * (parent < 0 ? k : k + 1)));
      const cost = L => L.reduce((c, a) => c + pos.reduce((t, q, j) => q && j !== i ? t + 1 / (.05 + Math.hypot(pos[i][0] + Math.cos(a * R) - q[0], pos[i][1] + Math.sin(a * R) - q[1])) : t, 0), 0);
      const A = cost(cand[0]) <= cost(cand[1]) + 1e-9 ? cand[0] : cand[1];
      N.forEach((x, k) => pos[x.i] = [pos[i][0] + Math.cos(A[k] * R), pos[i][1] + Math.sin(A[k] * R)]);
      N.map((x, k) => ({ x, k })).sort((p, q) => nb(f, q.x.i).length - nb(f, p.x.i).length).forEach(({ x, k }) => { if (nb(f, x.i).length > 1) go(x.i, i, A[k]); }); };
    go(r0, -1, 0);
    const cx = (Math.min(...pos.map(p => p[0])) + Math.max(...pos.map(p => p[0]))) / 2, cy = (Math.min(...pos.map(p => p[1])) + Math.max(...pos.map(p => p[1]))) / 2;
    return pos.map(p => [p[0] - cx, p[1] - cy]);
  }

  root.CHEM = { get, nb, sumO, around, fc, placed, check, parts, maps, site, angles, gradeAngle, model, polar, dipole, flat, dirs, sign, V, ang3, EPG, SHAPE, HYB };
})(globalThis);
