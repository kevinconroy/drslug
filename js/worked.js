/* Works a Lewis structure through, the way the textbook does (OpenStax 4.4): count, join, fill the outside, put the rest in the middle, then share more pairs
   if an atom is short. Every step says what to do and why. The words are plain technical English: short sentences, one idea each, the same word for the same thing.
   No drawing here, only what to show at each step and what to say, so tests can check all of them.
     WORKED.steps(molecule, lone)   [{ atoms: [{ lp, rad }], bonds: [order], hot: [atoms to point at], say }]   lone: false in levels without lone pairs
     WORKED.count(molecule)         how to add up the valence electrons
     WORKED.odd(molecule)           for an odd number of electrons: { i: the atom that gets the single one, say: why }, or null
     WORKED.why(element, n)         why this atom stops at n electrons */
(function (root) {
  const EL = root.DATA.ELEMENTS, C = root.CHEM, s_ = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, cap = s => s[0].toUpperCase() + s.slice(1), nm = el => EL[el].name.toLowerCase(), and = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
  const EN = { H: 2.2, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98, Al: 1.61, Si: 1.9, P: 2.19, S: 2.58, Cl: 3.16, Ge: 2.01, As: 2.18, Se: 2.55, Br: 2.96, Kr: 3, I: 2.66, Xe: 2.6 }; // Pauling electronegativity: how hard an atom pulls on shared electrons
  const full = el => el === 'H' ? 2 : 8, ORDER = ['', 'single', 'double', 'triple'], dots = (p, one) => p ? one ? `${s_(p, 'pair')} and 1 single electron` : s_(p, 'pair') : '1 single electron';
  const why = (el, n) => n === full(el) ? `${cap(nm(el))} is full with ${n}.` : n > 8 ? `${cap(nm(el))} is in row ${EL[el].p}. Atoms from row 3 down are larger, so they can hold more than 8.` : el === 'B' || el === 'Be' || el === 'Al' ? `${cap(nm(el))} has only ${EL[el].v} electrons to share. So it makes ${EL[el].v} bonds and stops at ${n}.` : '';
  function count(m) {
    const e = Object.entries(m.count), q = m.q || 0, nums = [...e.map(([k, n]) => n * EL[k].v), ...(q < 0 ? [-q] : [])];
    return `${e.map(([k, n]) => n > 1 ? `Each ${nm(k)} has ${EL[k].v}, and ${n} × ${EL[k].v} = ${n * EL[k].v}.` : `${cap(nm(k))} has ${EL[k].v}.`).join(' ')}${q ? q < 0 ? ` The charge is ${-q > 1 ? -q : ''}−, so add ${s_(-q, 'electron')}.` : ` The charge is ${q > 1 ? q : ''}+, so take away ${s_(q, 'electron')}.` : ''}${nums.length > 1 || q > 0 ? ` ${nums.join(' + ')}${q > 0 ? ` − ${q}` : ''} = ${m.total}.` : ''}`;
  }
  function odd(m) {
    if (m.total % 2 === 0) return null; const f = m.forms[0], i = f.atoms.findIndex(a => a.rad), el = f.atoms[i].el, o = [...new Set(C.nb(f, i).map(n => f.atoms[n.i].el))].filter(x => EN[x] > EN[el])[0], many = o && f.atoms.filter(a => a.el === o).length > 1;
    return { i, el, say: `${m.total} is an odd number, so 1 electron has no partner. ${o ? `${cap(nm(o))} pulls electrons harder than ${nm(el)}, so ${many ? `each ${nm(o)}` : nm(o)} fills first. ` : ''}The single electron goes on ${nm(el)}.` };
  }
  function steps(m, lone) {
    const f = m.forms[0], n = f.atoms.length, all = f.atoms.map((_, i) => i), el = i => f.atoms[i].el, nb = i => C.nb(f, i), mids = all.filter(i => nb(i).length > 1), ends = all.filter(i => nb(i).length < 2 && el(i) !== 'H').sort((a, b) => EN[el(b)] - EN[el(a)]), S = all.map(() => ({ lp: 0, rad: 0 })), O = f.bonds.map(() => 0), out = [], H = all.some(i => el(i) === 'H');
    const used = () => 2 * O.reduce((a, b) => a + b, 0) + S.reduce((a, x) => a + 2 * x.lp + x.rad, 0), left = () => m.total - used(), has = i => 2 * f.bonds.reduce((s, b, k) => s + (b.a === i || b.b === i ? O[k] : 0), 0) + 2 * S[i].lp + S[i].rad, show = (hot, say) => out.push({ atoms: S.map(x => ({ ...x })), bonds: O.slice(), hot, say: say.replace(/\s+/g, ' ').trim() }), one = l => new Set(l.map(el)).size === 1;
    const group = l => { const G = {}; l.forEach(i => { const k = `${el(i)}|${S[i].lp}|${S[i].rad}|${has(i)}`; (G[k] = G[k] || []).push(i); }); return Object.values(G); };
    // What to call an atom: its element, plus which one when there are several.
    const solo = new Set(), same = i => all.filter(j => el(j) === el(i)), kin = i => same(i).filter(j => nb(j).length > 1 === nb(i).length > 1), call = l => { const i = l[0], x = nm(el(i)), a = same(i), k = kin(i), where = k.length < a.length ? nb(i).length > 1 ? `middle ${x}` : `outside ${x}` : x; if (a.length === 1) return x; if (l.length === k.length) return `${l.length > 1 ? 'each' : 'the'} ${where}`; if (l.length > 1) return `${l.length} of the ${x}s`; return `${k.length === 2 && k.some(j => j !== i && solo.has(j)) ? 'the other' : 'one'} ${where}`; }, said = l => { const t = call(l); if (l.length === 1) solo.add(l[0]); return t; };
    const chain = l => { const c = {}; l.forEach(i => { c[nm(el(i))] = (c[nm(el(i))] || 0) + 1; }); const e = Object.entries(c); return e.length === 1 && e[0][1] > 1 ? `the ${e[0][1]} ${e[0][0]}s` : and(e.map(([x, k]) => e.some(q => q[1] > 1) ? `${k} ${x}${k > 1 ? 's' : ''}` : x)); };
    const hyd = 'Hydrogen can hold only 2 electrons. So it makes 1 bond and goes on the outside.', middle = () => { // why this atom goes in the middle
      const c = mids[0], x = nm(el(c)), o = [...new Set(ends.map(el))]; if (!o.length) return `${hyd} That puts ${x} in the middle.`; const big = full(el(c)) - EL[el(c)].v, low = o.every(k => EN[k] > EN[el(c)] + .02), most = o.every(k => full(k) - EL[k].v < big);
      return `${H ? hyd + ' ' : ''}${low ? `Put ${x} in the middle. It pulls electrons less than ${and(o.map(nm))}, so it shares more of them.` : most ? `Put ${x} in the middle. It can make ${s_(big, 'bond')}, and ${and(o.map(nm))} can make 1.` : same(c).length > 1 ? `Put one ${x} in the middle.` : `Put ${x} in the middle. The formula shows the order.`}`; };
    const multi = f.bonds.filter(b => b.o > 1);
    if (!lone) { // before lone pairs: how many bonds each atom makes, and why
      show(all, [...new Set(all.map(el))].map(k => `${cap(nm(k))} has ${s_(EL[k].v, 'valence electron')} and can hold ${full(k)}. So it makes ${s_(full(k) - EL[k].v, 'bond')}.`).join(' ')); f.bonds.forEach((b, k) => { O[k] = b.o; });
      show(all, `${mids.length > 1 ? `${H ? hyd : ''} ${cap(chain(mids))} make the chain.` : mids.length ? middle() : ''} A bond is 2 shared electrons, 1 from each atom.${multi.length ? ` A ${ORDER[multi[0].o]} bond is ${multi[0].o} shared pairs.` : ''}`); return out;
    }
    show(all, `Count the valence electrons first. They are the outer electrons, and only they make bonds. ${count(m)}`);
    f.bonds.forEach((_, k) => { O[k] = 1; }); const nB = f.bonds.length, rest = () => left() ? `${left()} ${left() === 1 ? 'is' : 'are'} left.` : 'None are left.';
    show(mids.length ? mids : all, `${!mids.length ? 'Join the two atoms with 1 pair.' : mids.length > 1 ? `${H ? hyd : ''} ${cap(chain(mids))} make the chain.` : middle()} ${mids.length ? 'Join the atoms with 1 pair each.' : ''} A bond is 2 shared electrons, so ${s_(nB, 'bond')} ${nB > 1 ? 'use' : 'uses'} ${2 * nB}. ${rest()}`);
    if (ends.length && left() > 0) { // outside first
      ends.forEach(i => { while (has(i) + 2 <= 8 && left() > 1) S[i].lp++; if (has(i) < 8 && left() === 1) S[i].rad = 1; }); const got = ends.filter(i => S[i].lp || S[i].rad), gs = group(got), harder = mids.length ? ends.every(i => mids.every(j => EN[el(i)] > EN[el(j)] + .02)) : !one(ends);
      const lead = mids.length ? harder ? 'Now fill the outside atoms. They pull electrons the hardest.' : 'Now fill the outside atoms. Each atom is stable with 8 electrons.' : harder ? `${cap(nm(el(ends[0])))} pulls electrons harder than ${nm(el(ends[1]))}, so fill ${nm(el(ends[0]))} first.` : 'Now give the electrons to the atoms. Each atom is stable with 8.';
      show(got, `${lead} ${gs.map(g => { const h = has(g[0]); return `${cap(said(g))} gets ${dots(S[g[0]].lp, S[g[0]].rad)} and now has ${h}.`; }).join(' ')} ${rest()}`);
    }
    if (left() > 0) { // the rest go in the middle
      const was = left(), hot = new Set(); mids.forEach(i => { while (S[i].lp < f.atoms[i].lp && left() > 1) { S[i].lp++; hot.add(i); } }); if (left() === 1) { const i = mids.find(i => f.atoms[i].rad) ?? mids[0]; S[i].rad = 1; hot.add(i); }
      mids.slice().sort((a, b) => EN[el(b)] - EN[el(a)]).forEach(i => { while (left() > 1 && has(i) < 8) { S[i].lp++; hot.add(i); } }); const h = [...hot], big = h.find(i => has(i) > 8);
      show(h, `${ends.length ? 'The outside atoms are full' : 'The hydrogens are full'}, so the last ${was === 1 ? 'electron goes' : `${was} go`} ${mids.length > 1 ? 'on the chain' : `on ${call([h[0]])}`}. ${group(h).map(g => `${mids.length > 1 ? `${cap(said(g))} gets ${dots(S[g[0]].lp, S[g[0]].rad)} and` : 'It'} now has ${has(g[0])}.`).join(' ')} ${big !== undefined ? why(el(big), has(big)) : ''}`);
    }
    if (f.bonds.some((b, k) => b.o !== O[k])) { // an atom is short, so share more pairs
      const before = all.map(has), up = f.bonds.map((b, k) => b.o - O[k]), give = all.filter(i => S[i].lp > f.atoms[i].lp), need = all.filter(i => el(i) !== 'H' && before[i] < 8 && up.some((u, k) => u > 0 && (f.bonds[k].a === i || f.bonds[k].b === i)));
      f.bonds.forEach((b, k) => { O[k] = b.o; }); f.atoms.forEach((a, i) => { S[i].lp = a.lp; S[i].rad = a.rad; }); const bs = up.map((u, k) => u > 0 ? k : -1).filter(k => k >= 0), kinds = [...new Set(bs.map(k => ORDER[O[k]]))], extra = up.reduce((s, u) => s + Math.max(0, u), 0), each = give.length > 1 && bs.length > 1, i = need[0], pal = need.length === 1 && give.length === 1 && el(need[0]) === el(give[0]) && kin(give[0]).length === 2;
      const donor = !give.length ? 'a neighbor' : pal ? 'its neighbor' : one(give) ? call(give) : each ? 'each neighbor' : call([give[0]]), result = `That makes ${bs.length > 1 ? `${bs.length} ${kinds[0]} bonds` : `a ${kinds[0]} bond`}.`;
      show([...new Set([...need, ...give])], need.length ? `${cap(one(need) ? call(need) : chain(need))} has only ${before[i]}, and no electrons are left to add. So ${donor} shares ${extra === 1 || each ? '1 of its own pairs' : `${extra} of its own pairs`}. A shared pair counts for both atoms. Now ${call([i])} has ${has(i)}, and ${pal ? 'its neighbor' : one(give) || !each ? donor.replace(/^one /, 'that ') : 'each neighbor'} still has 8. ${result}${m.total % 2 && need.length === 1 ? ` Another pair would give ${call([i])} 9, and row 2 atoms can hold only 8.` : ''}` : `Every atom has 8, but ${donor} can share ${s_(extra, 'more pair')} to make the formal charges smaller. ${result}`);
    }
    const off = all.filter(i => has(i) !== full(el(i))), names = [...new Set(off.map(el))], ok = all.filter(i => has(i) === 8), o = odd(m), swap = m.res > 1 ? ` ${m.res} drawings are correct here, because the extra bond can go in ${m.res} places. That is resonance.` : '';
    show([], `Check. All ${m.total} electrons are used. ${o ? `${cap(nm(o.el))} has 7. ${o.say}` : names.map(k => { const i = off.find(j => el(j) === k); return `${cap(nm(k))} has ${has(i)}. ${why(k, has(i))}`; }).join(' ')} ${ok.length ? `${H ? `Each hydrogen has 2, and every ${off.length ? 'other ' : ''}other atom has 8`.replace('other other', 'other') : off.length ? 'Every other atom has 8' : 'Every atom has 8'}, so ${off.length ? 'those' : 'all the outer'} shells are full.` : H ? `${cap(H && !mids.length && n === 2 ? 'each hydrogen' : 'hydrogen')} has 2, so it is full.` : ''}${swap}`); return out;
  }
  root.WORKED = { steps, count, odd, why, EN };
})(globalThis);
