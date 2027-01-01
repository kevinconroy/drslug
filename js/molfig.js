/* Structures drawn for paper: black lines on white, so they print. The board on screen has its own drawing.
     MOLFIG.card(d, o)      a molecule from CARDS.draw. o: { lp: show lone pairs, ring: Set of atoms to circle, tag: { atom: 'a' }, tint: { atom: 'p' or 'n' }, ends: write CH₃ on line ends }
     MOLFIG.lewis(m, i)     a Lewis structure from CHEM.get, with every lone pair. i: which resonance form
     o.fc: the formal charge on each atom, written beside it
     MOLFIG.paper(f)        where each atom goes, and MOLFIG.pairs(angles, n) where its lone pairs go: the way OpenStax writes them
     MOLFIG.forms(m)        every resonance form, with ↔ between them */
(function (root) {
  const C = root.CHEM, INK = '#111', f1 = x => x.toFixed(1), TAU = 2 * Math.PI, gap = (p, q) => Math.abs(((p - q + 3 * Math.PI) % TAU + TAU) % TAU - Math.PI), dn = n => n > 1 ? '₀₁₂₃₄₅₆₇₈₉'[n] : '';
  /* ---------- the way OpenStax writes them (4.4 and 4.5) ----------
     A Lewis structure shows bonds and pairs, not the shape. So chains run straight, bonds meet at right angles, and lone pairs sit on the sides of the letter.
     Water is H–O–H with a pair above and a pair below. Ammonia is H–N–H with the pair on top and an H underneath. Only flat centers with three equal arms (CO₃²⁻, BF₃) and C=C use 120°. */
  const near = (f, i) => f.bonds.filter(b => b.a === i || b.b === i).map(b => ({ i: b.a === i ? b.b : b.a, o: b.o }));
  function paper(f) { // positions in bond lengths, y up. It goes by which atoms are joined, not by where the double bond is, so every resonance form lines up
    const A = f.atoms, N = A.map((_, i) => near(f, i)), deg = i => N[i].length, open = i => (A[i].lp || 0) + (A[i].rad ? 1 : 0) > 0, center = i => deg(i) > 1, H = i => A[i].el === 'H', P = new Array(A.length).fill(null); let r0 = 0; A.forEach((_, i) => { if (deg(i) > deg(r0)) r0 = i; });
    const size = (i, from) => N[i].filter(x => x.i !== from).reduce((s, x) => s + size(x.i, i), 1);
    /* Which way each neighbor goes. back: the direction we came from, for atoms after the first. */
    const slots = (i, from) => { const all = N[i].filter(x => x.i !== from).map(x => x.i), mid = all.filter(center).sort((a, b) => size(b, i) - size(a, i)), end = all.filter(x => !center(x)).sort((a, b) => H(a) - H(b)), d = deg(i), first = from < 0, out = {};
      const give = (L, S) => L.forEach((x, k) => { out[x] = S[k]; }), heavy = end.filter(x => !H(x)), hs = end.filter(H);
      if (d === 1) give(all, [0]);
      else if (d === 2) { if (first) { const L = mid.length ? [...end, ...mid.slice().reverse()] : hs.length === 1 ? [...hs, ...heavy] : all; give(L, mid.length === 2 ? [180, 0] : [180, 0]); } else give(all, [0]); }
      else if (d === 3 && open(i)) { if (first) give([...mid, ...(mid.length ? hs.concat(heavy) : end)], [0, 180, 270]); else give([...mid, ...end], [0, 270]); }
      else if (d === 3) { const pi = x => (N[i].find(y => y.i === x) || {}).o > 1, far = mid.find(pi) !== undefined || !first && pi(from), tee = !far && heavy.length && (mid.length || !first || hs.length === 1);
        if (far) give([...mid, ...end], first ? [0, 120, 240] : [60, 300]); else if (tee) { const up = heavy[0], rest = all.filter(x => x !== up); out[up] = 90; give([...mid, ...rest.filter(x => !mid.includes(x)).sort((a, b) => H(a) - H(b))], first ? [0, 180] : [0]); } else if (first) give(mid.length ? [...mid, ...end] : all, mid.length ? [0, 120, 240] : [90, 210, 330]); else give([...mid, ...end], [0, 270]); }
      else if (d === 4) { if (first && !mid.length) give(end, [90, 0, 270, 180]); else if (first) give([...mid, ...end], mid.length > 1 ? [0, 180, 90, 270] : [0, 180, 90, 270]); else give([...mid, ...end], [0, 90, 270]); }
      else if (d === 5) give(all, open(i) ? [30, 330, 270, 210, 150] : [90, 270, 0, 150, 210]); else give(all, all.map((_, k) => 90 - k * 360 / d)); return out; };
    P[r0] = [0, 0]; const up = new Set(), go = (i, from) => { const s = slots(i, from), l = deg(i) > 4 ? 1.16 : 1, left = from >= 0 && P[i][0] < P[from][0] - .1, tee = Object.values(s).includes(90) && deg(i) === 3, down = tee && up.has(from); if (tee && !down) up.add(i); Object.entries(s).forEach(([x, a]) => { const t = (left ? 180 - a : 1 * a) * (down ? -1 : 1) * Math.PI / 180; P[x] = [P[i][0] + l * Math.cos(t), P[i][1] + l * Math.sin(t)]; }); Object.keys(s).map(Number).filter(center).forEach(x => go(x, i)); };
    go(r0, -1); return P;
  }
  /* Where n lone pairs go around a letter, given the directions of its bonds (screen angles, y down). On an end atom: straight across from the bond, and on both sides of it.
     In the middle: shared out between the gaps so that nothing is crowded, then evenly left and right, then on top. */
  const SPREAD = {};
  function pairs(used, n) {
    if (!n) return []; const U = used.map(a => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b), id = U.map(a => a.toFixed(3)) + '/' + n; if (SPREAD[id]) return SPREAD[id].slice(); const UP = -Math.PI / 2;
    if (!U.length) return [UP, 0, -UP, Math.PI].slice(0, n); if (U.length === 1) { const a = U[0], s = Math.sin(a + Math.PI / 2) <= 1e-9 ? 1 : -1, top = a + s * Math.PI / 2, low = a - s * Math.PI / 2; return (n === 1 ? [a + Math.PI] : n === 2 ? [top, low] : [top, a + Math.PI, low]).slice(0, n); }
    const G = U.map((a, k) => [a, k + 1 < U.length ? U[k + 1] - a : U[0] + TAU - a]); let best = null;
    const see = C => { const L = C.flatMap((c, k) => Array.from({ length: c }, (_, j) => G[k][0] + G[k][1] * (j + 1) / (c + 1))), tight = Math.min(...C.map((c, k) => c ? G[k][1] / (c + 1) : 9)), apart = L.reduce((s, a, x) => s + L.slice(x + 1).reduce((t, b) => t + gap(a, b), 0), 0), lean = Math.abs(L.reduce((s, a) => s + Math.cos(a), 0)), up = -L.reduce((s, a) => s + Math.sin(a), 0), score = [tight, apart, -lean, up].map(v => Math.round(v * 100)); if (!best || (k => k >= 0 && score[k] > best.score[k])(score.findIndex((v, k) => v !== best.score[k]))) best = { L, score }; };
    const fill = (k, left, C) => { if (k === G.length - 1) return see([...C, left]); for (let c = 0; c <= left; c++) fill(k + 1, left - c, [...C, c]); }; fill(0, n, []);
    return (SPREAD[id] = best.L.sort((a, b) => Math.sin(a) - Math.sin(b))).slice();
  }
  function draw(A, B, o = {}) { // A: [{ el, x, y, nh, lp, rad }]   B: [{ a, b, o }]
    const u = o.u || 46, pad = o.brk ? o.fc ? 60 : 46 : o.fc ? 38 : 30, padY = o.brk ? o.fc ? 44 : 36 : pad, xs = A.map(a => a.x), ys = A.map(a => a.y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = (Math.max(...xs) - x0) * u + 2 * pad, h = (Math.max(...ys) - y0) * u + 2 * padY, wide = w + (o.brk && o.brk.length > 1 ? 10 : 0), X = i => (A[i].x - x0) * u + pad, Y = i => (A[i].y - y0) * u + padY, nb = i => B.filter(b => b.a === i || b.b === i).map(b => b.a === i ? b.b : b.a);
    const text = i => { const a = A[i]; if (!o.line || a.el !== 'C') return a.el; return o.ends && nb(i).length < 2 && a.nh ? `CH${dn(a.nh)}` : ''; }, L = A.map((_, i) => text(i)), mid = o.ring3 && o.ring3.length ? [o.ring3.reduce((s, i) => s + X(i), 0) / o.ring3.length, o.ring3.reduce((s, i) => s + Y(i), 0) / o.ring3.length] : null; let back = '', out = '';
    if (o.tint) Object.entries(o.tint).forEach(([i, k]) => { back += k === 'p' ? `<circle cx="${f1(X(i))}" cy="${f1(Y(i))}" r="17" fill="#fbe08a"/>` : `<rect x="${f1(X(i) - 14)}" y="${f1(Y(i) - 14)}" width="28" height="28" fill="#c9dcea"/>`; });
    B.forEach(b => { const ax = X(b.a), ay = Y(b.a), bx = X(b.b), by = Y(b.b), d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d, nx = -uy, ny = ux, cut_ = t => !t ? 0 : t.length > 2 ? 19 : t.length > 1 ? 15 : 11, ca = cut_(L[b.a]), cb = cut_(L[b.b]);
      const line = (s, cut = 0) => { out += `<path d="M${f1(ax + ux * (ca + cut) + nx * s)} ${f1(ay + uy * (ca + cut) + ny * s)}L${f1(bx - ux * (cb + cut) + nx * s)} ${f1(by - uy * (cb + cut) + ny * s)}"/>`; };
      if (b.o === 2 && o.line && (!L[b.a] || !L[b.b]) && nb(b.a).length + nb(b.b).length > 3) { const near = [...nb(b.a), ...nb(b.b)].filter(i => i !== b.a && i !== b.b), tx = near.reduce((s, i) => s + X(i), 0) / near.length, ty = near.reduce((s, i) => s + Y(i), 0) / near.length, both = o.ringSet && o.ringSet.has(b.a) && o.ringSet.has(b.b) && mid, cx = (ax + bx) / 2, cy = (ay + by) / 2, side = ((both ? mid[0] : tx) - cx) * nx + ((both ? mid[1] : ty) - cy) * ny >= 0 ? 1 : -1; line(0); line(side * 6, L[b.a] || L[b.b] ? 2 : 5); }
      else for (let i = 0; i < b.o; i++) line((i - (b.o - 1) / 2) * 5.4); });
    const ink = A.map((_, i) => [X(i), Y(i), L[i] ? 9 : 0]); let dots = '', words = '', rings = '', tags = ''; const S = t => `<text x="0" y="0">${t}</text>`;
    A.forEach((a, i) => { const x = X(i), y = Y(i), rr = L[i].length > 1 ? 18 : 15, used = nb(i).map(j => Math.atan2(Y(j) - y, X(j) - x)), far = (from = 0) => { let best = 0, d = -1; for (let t = 0; t < 24; t++) { const an = from + t / 24 * TAU, g = Math.min(...used.map(q => gap(q, an)), 9); if (g > d + 1e-6) { d = g; best = an; } } used.push(best); return best; };
      if (L[i]) words += `<text x="${f1(x + (L[i].length > 2 ? 6 : 0))}" y="${f1(y + 6)}">${L[i]}</text>`;
      if (o.lp) pairs(used, (a.lp || 0) + (a.rad ? 1 : 0)).forEach((an, n) => { used.push(an); const cx = x + rr * Math.cos(an), cy = y + 15 * Math.sin(an), dot = (px, py) => { ink.push([px, py, 3]); dots += `<circle cx="${f1(px)}" cy="${f1(py)}" r="1.9"/>`; }; if (n < (a.lp || 0)) for (const s of [-3, 3]) dot(cx - s * Math.sin(an), cy + s * Math.cos(an)); else dot(cx, cy); });
      if (o.ring && o.ring.has(i)) rings += `<circle cx="${f1(x)}" cy="${f1(y)}" r="13"/>`;
      if (o.tag && o.tag[i]) { const an = far(), cx = x + 20 * Math.cos(an), cy = y + 20 * Math.sin(an); tags += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="8.5" fill="#003c6c"/><text x="${f1(cx)}" y="${f1(cy + 4)}" font-size="12" fill="#fff">${o.tag[i]}</text>`; } });
    /* Formal charges last, like a small raised number: beside their own atom, clear of bonds, dots, other letters and the brackets. */
    if (o.fc) o.fc.forEach((n, i) => { if (!n) return; const x = X(i), y = Y(i), edge = o.brk ? 15 : 0; let best = null;
      for (const r of [20, 23, 26]) for (let t = 0; t < 24; t++) { const an = -Math.PI / 4 + t / 24 * TAU, cx = x + r * Math.cos(an) + 2 * Math.cos(an), cy = y + r * Math.sin(an); let room = Math.min(...ink.map(([px, py, pr], j) => Math.hypot(Math.max(0, Math.abs(px - cx) - 6), Math.max(0, Math.abs(py - cy) - 4)) - (j === i ? 7 : pr))); room = Math.min(room, cx - 10 - edge, w - (o.brk ? 27 : 0) - cx - 10, cy - 7, h - 7 - cy);
        B.forEach(b => { const ax = X(b.a), ay = Y(b.a), bx = X(b.b) - ax, by = Y(b.b) - ay, s = Math.max(0, Math.min(1, ((cx - ax) * bx + (cy - ay) * by) / (bx * bx + by * by))), dx = Math.max(0, Math.abs(cx - ax - s * bx) - 6), dy = Math.max(0, Math.abs(cy - ay - s * by) - 4); room = Math.min(room, Math.hypot(dx, dy) - 1 - (b.o - 1) * 2.7); });
        const own = Math.min(...A.map((_, j) => j === i ? 99 : Math.hypot(X(j) - cx, Y(j) - cy))) - Math.hypot(x - cx, y - cy), v = Math.min(room, 4) * 10 + Math.min(own, 32) * .6 - (r - 20) * .8 - gap(an, -Math.PI / 4) * 1.5; if (!best || v > best.v) best = { v, cx, cy, room }; }
      ink.push([best.cx, best.cy, 7]); tags += `<text class="fc" x="${f1(best.cx)}" y="${f1(best.cy + 4.5)}" font-size="13" fill="#003c6c">${n > 0 ? '+' : '−'}${Math.abs(n)}</text>`; });
    const br = o.brk ? `<path d="M14 6H6V${f1(h - 6)}H14M${f1(w - 26)} 6H${f1(w - 18)}V${f1(h - 6)}H${f1(w - 26)}"/><text x="${f1(w - 14)}" y="16" font-size="17" font-weight="800" font-family="Nunito,Arial,sans-serif" stroke="none" fill="${INK}">${o.brk}</text>` : '';
    return `<svg class="mf" viewBox="0 0 ${f1(wide)} ${f1(h)}" width="${Math.round(wide)}" height="${Math.round(h)}" role="img" aria-label="${o.label || 'Structure'}">${back}<g fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round">${out}${br}</g><g fill="none" stroke="#c0392b" stroke-width="2">${rings}</g><g fill="${INK}">${dots}</g><g font-family="Nunito,Arial,sans-serif" font-weight="800" font-size="17" text-anchor="middle" fill="${INK}">${words}${tags}</g></svg>`;
  }
  const card = (d, o = {}) => { const R = [...(d.ring || [])]; const Q = d.cm && d.atoms.length === d.cm.forms[0].atoms.length ? paper(d.cm.forms[0]) : null; return draw(d.atoms.map((a, i) => ({ el: a.el, x: Q ? Q[i][0] : a.u, y: Q ? -Q[i][1] : -a.v, nh: a.nh, lp: a.tlp, rad: a.rad })), d.bonds, { line: d.line, ringSet: d.ring, ring3: R, u: d.line ? 38 : 46, label: `Structure of ${(d.name || 'the molecule').toLowerCase()}`, ...o }); };
  function lewis(m, i = 0, o = {}) { const f = m.forms[i] || m.forms[0], P = paper(f), q = m.q || 0; return draw(f.atoms.map((a, j) => ({ el: a.el, x: P[j][0], y: -P[j][1], nh: 0, lp: a.lp, rad: a.rad })), f.bonds, { lp: true, u: 44, brk: q ? `${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}` : '', label: `Lewis structure of ${m.name}`, ...o }); }
  function every(m) { // the extra bond takes a turn on each end atom of the same element. CHEM keeps only the ones that differ in kind
    const f = m.forms[0], nb = i => f.bonds.filter(b => b.a === i || b.b === i), L = [f]; f.bonds.forEach((b, k) => { if (b.o < 2) return; const [c, e] = nb(b.a).length > 1 ? [b.a, b.b] : [b.b, b.a]; if (nb(e).length > 1) return;
      f.bonds.forEach((q, j) => { const p = q.a === c ? q.b : q.b === c ? q.a : -1; if (p < 0 || j === k || q.o !== 1 || nb(p).length > 1 || f.atoms[p].el !== f.atoms[e].el) return; const at = f.atoms.slice(); [at[p], at[e]] = [at[e], at[p]]; L.push({ ...f, atoms: at, bonds: f.bonds.map((x, i) => i === k ? { ...x, o: 1 } : i === j ? { ...x, o: b.o } : x) }); }); });
    return L.length < m.res ? [...L, ...m.forms.slice(1)].slice(0, m.res) : L; }
  const forms = m => `<span class="mfs">${every(m).map(f => lewis({ ...m, forms: [f] })).join('<b>↔</b>')}</span>`;
  root.MOLFIG = { draw, card, lewis, forms, every, paper, pairs };
})(globalThis);
