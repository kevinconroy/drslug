/* Questions to work out on paper, worded the way a midterm or a final words them. Each one is made from a problem that's already in the game, so the player writes it
   out first and then uses the hands-on steps to check every part.
     PAPER.of(key, { phases, card, skills })   { q, parts: [html], per: [points for each part], marks: [[points, html]], pts, min }, or null when there's nothing worth writing down
     PAPER.add({ kind: maker })                wording for more kinds of card
   A maker gets { c: the card, P: its steps, a(i): what step i asks, s(i): its extra line, y(i): its worked answer, E: the equation or formula } and returns { q, parts }.
   A part is [what to write, which steps answer it, points]. Text in place of a step number is its own model answer. Nothing here draws. */
(function (root) {
  const C = root.CHEM, EL = root.DATA.ELEMENTS, W = root.WORKED, cap = s => s[0].toUpperCase() + s.slice(1), low = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s, bare = s => String(s || '').replace(/<[^>]+>/g, ''), name = el => EL[el].name.toLowerCase(), s_ = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const sub = s => String(s).replace(/([A-Za-z)\]])(\d+)/g, '$1<sub>$2</sub>'), why = ' Say why.', first = s => s.split(/(?<=[.?]) (?=[A-Z])/)[0], rest = s => s.split(/(?<=[.?]) (?=[A-Z])/).slice(1).join(' ');
  const side = l => l.map(x => `${x.n > 1 ? x.n + ' ' : ''}${sub(x.f)}`).join(' + '), eqn = e => `${side(e.A)} → ${side(e.Z)}`, table = (rx, col) => [...rx.L, ...rx.R].map(x => { const v = root.THERMO.TH[x.f]; return v && `${root.PACK.kit.fh(x.f)} ${v[col] ? v[col].toFixed(1).replace('-', '−') : 0}`; }).filter(Boolean).join(', ');
  const order = (words, i = 0) => ({ c, P }) => ({ parts: [[`Put these in order ${P[i].ask.replace(/^.*?(from .*)$/, '$1').replace(/\.$/, '')}: ${c.html}. Say how you know.`, i, 3], ...P.slice(i + 1).map((_, k) => [null, i + 1 + k, 2])] }), two = ({ c, P }) => ({ q: c.html, parts: P.map((_, i) => [null, i, 2]) });
  const START = c => c.ice.filter(x => x.I).map(x => `${x.I.toPrecision(3)} M ${x.t}`).join(' and ');

  const K = {
    // atoms
    iso: ({ c, a, s }) => ({ q: `${cap(name(c.el))} has two natural isotopes.<br>${s(1)}`, parts: [['Calculate the average atomic mass. Show every term.', 1, 3], ['Does any one atom weigh exactly that much? Explain.', 2, 1]] }),
    atom: ({ c, a }) => ({ q: `This question is about ${c.html}.`, parts: [['How many protons, neutrons and electrons does it have? Show how you get each number.', 0, 3], [a(1), 1, 2]] }),
    conv: ({ P, a }) => ({ parts: /^So .*…$/.test(a(1)) ? [[`${first(a(0))} ${rest(a(0)).replace(/Which one turns (?:it|that) into (\w+)\?/, 'Turn it into $1. Write the conversion as a fraction, and cancel the units.')}`, [0, 1], 4]] : P.map((_, i) => [null, i, 2]) }),
    ph: ({ P, a, s }) => ({ q: s(P.findIndex(p => p.quiz)), parts: P.map((p, i) => p.quiz && [a(i) + (i === 1 ? ' Start with the equation.' : ''), i, 2]) }),
    jump: ({ c, P, a, s }) => ({ q: c.to > c.from ? `An electron in a hydrogen atom sits in level ${c.from}. ${first(a(0))} Use Eₙ = −2.18 × 10⁻¹⁸ J ÷ n².` : `An electron in a hydrogen atom falls from level ${c.from} to level ${c.to}. Use ${s(1)}.`, parts: c.to > c.from ? [['Which level does it reach? Show the energy math.', 0, 3], [null, 1, 1], P[2] && [null, 2, 1]] : [['Sketch the energy levels and draw the jump.', 0, 1], ['How much energy is in the photon?', 1, 3], [null, 2, 1]] }),
    orb: ({ c, P, a }) => ({ q: `This question is about ${c.html}.`, parts: [['Draw the orbital boxes, and fill them in with arrows.', `${P[1].right}, with one electron in every box of a set before any pair up. ${P[0].why}`, 3], ['Write the electron configuration.', 1, 2], P[2] && [a(2), 2, 1]] }),
    size: order(), ie: order(), boil: order(), so: order(), rka: order(),
    // bonds and names
    ion: ({ c }) => ({ q: `${cap(name(c.m))} reacts with ${name(c.x)}.`, parts: [['Use dots to show which electrons move, and where. Write the charge on each ion.', 0, 3], [null, 1, 2], [null, 2, 1]] }),
    tug: ({ c, P, a, s }) => ({ parts: [[`Draw ${c.html}. Mark any partial charges with δ+ and δ−.`, 0, 2], [`${a(1)} ${s(1) ? `(${s(1).toLowerCase()})` : ''}`, 1, 2], [`Put these bonds in order, from most polar to least polar: ${c.items.map(x => x.k).sort((p, q) => (p + 'x').length - (q + 'x').length || (p < q ? 1 : -1)).join(', ')}. Electronegativity: ${[...new Set(c.items.flatMap(x => x.bond))].map(e => `${e} ${root.CARDS.kit.en(e).toFixed(2)}`).join(', ')}.`, 2, 2]] }),
    name: ({ c, a }) => ({ parts: [[`Is ${c.html} ionic, molecular or an acid? Say how you know.`, 0, 1], [`Name ${c.html}.`, 1, 2], [a(2).replace('Now go backward. ', ''), 2, 2]] }),
    res: ({ c, P, a }) => ({ parts: [[`Draw every resonance form of ${c.html}. Show all the lone pairs, and put ↔ between the forms.`, `Every form has the same atoms in the same places. Only bonds and lone pairs move.`, 3], ...P.slice(1).map((_, i) => [a(i + 1).replace('So what does the real one look like?', 'What does the real one look like?').replace('between your two drawings', 'between the forms'), i + 1, 2])] }),
    best: ({ c, P, a }) => ({ parts: [[`${c.html} can be drawn in more than one way with 8 electrons on every atom. Draw two of them.`, 'Both drawings have 8 electrons on every atom, and the same total.', 2], ['Find the formal charges in both.', `In one drawing, the ${a(0).match(/circled (\w+)/)[1]} at the end has ${P[0].why.replace(/\.$/, '')}. In the other, the ${a(1).match(/circled (\w+)/)[1]} there has ${P[1].why}`, 2], ['Which one is better? Explain with the formal charges.', `The one where ${P[2].right.replace(/^.*?: /, '')}. ${P[2].why}`, 2]] }),
    sig: ({ c, P, a }) => ({ q: `Draw the Lewis structure of ${low(c.name)}, ${c.html}. Then answer these.`, parts: P.map((_, i) => [a(i).replace(' glowing', ''), i, i === P.length - 1 ? 2 : 1]) }),
    mo: ({ c }) => ({ parts: [[`Draw the molecular orbital diagram for ${c.html}, and fill it in.`, `${c.need} electrons. Fill the lowest level first, spread out, then pair.`, 3], ['What’s the bond order? Show the equation.', 1, 2], [`Would a magnet pull on ${c.html}?${why}`, 2, 1]] }),
    en: ({ c, P, a }) => ({ q: `${c.html}<br>${first(a(1))} ${first(a(2))}`, parts: [['Use the bond energies to find ΔH. Show what breaks and what forms.', [1, 2, 3], 5], ['Draw the energy diagram. Label the reactants, the products and ΔH.', 4, 2]] }),
    // forces
    bp: ({ c, P }) => ({ parts: [P.length > 1 && [`Draw ${c.html.replace(' or ', ' and ')}. Circle every hydrogen that can hydrogen-bond.`, 0, 2], [`Which one boils at the higher temperature, ${c.html}? Name the forces in each.`, P.length - 1, 3]] }),
    imf: ({ P, a }) => ({ parts: [['Draw both. Circle every hydrogen that can hydrogen-bond.', 0, 2], [a(1).replace(/ Pick all.*$/, ' List them all.'), 1, 3], P[2] && [a(2).replace('Of the forces that act here, which', 'Which') + why, 2, 1]] }),
    dis: ({ c, a }) => ({ parts: [[`${a(0).replace(/^Which one/, `Which one, ${c.html},`)} Explain with the forces between the molecules.`, [0, 1], 4]] }),
    kmt: ({ P, a, s }) => P[1].num || /\d/.test(bare(P[1].right)) ? { q: s(1), parts: [[a(1) + ' Show your work.', 1, 3], P[2] && [null, 2, 1]] } : null,
    // moles and reactions
    mol: ({ P, a, s }) => ({ q: s(0), parts: [[a(0) + ' Show the sum.', 0, 2], [a(1).replace(/^Weigh out (.*?)\.?$/, 'How many grams is $1?'), 1, 2], [null, 2, 2], P[3] && [null, 3, 2]] }),
    emp: ({ c, P, a }) => ({ q: `A compound is ${c.els.map((e, i) => `${c.pct[i].toFixed(1)}% ${e}`).join(', ')} by mass.${P[2] ? ' ' + first(a(2)) : ''} (${c.els.map(e => `${e} ${(+root.CARDS.kit.MM[e]).toFixed(e === 'H' ? 3 : 2)}`).join(', ')})`, parts: [['Find the empirical formula. Show the moles of every element.', [0, 1], 4], P[2] && ['Find the molecular formula.', 2, 2]] }),
    sol: ({ c, P, a, s }) => ({ q: `A bottle holds ${c.want.toFixed(3)} M ${c.name.split(', ')[1] || c.name}.`, parts: P.map((_, i) => i ? [a(i) + (i === 3 && s(3) ? ` Use ${s(3)}.` : ''), i, 2] : ['What does that number mean? Use moles and liters.', 0, 1]) }),
    type: ({ c, P, a }) => ({ q: c.html, parts: P.map((_, i) => [a(i).replace(' Pick all of them.', '').replace('What’s the net ionic', 'Write the net ionic').replace(/^So /, '').replace(/^which/, 'Which').replace(/^what’s the net ionic equation\?/, 'Write the net ionic equation.').replace('net ionic equation?', 'net ionic equation.'), i, 1 + (i === P.length - 1)]) }),
    bal: ({ c, a }) => ({ q: first(a(0)), parts: [['Write the balanced equation.', eqn(c.eq), 3], ['Prove it. Count every element on both sides.', c.eq.els.map(e => `${e}: ${count(c.eq.A, e)} and ${count(c.eq.Z, e)}`).join(', '), 1]] }),
    gg: ({ c, a, s }) => { const x = (a(1).match(/moles of (.*?) does/) || [])[1]; return { q: `${c.html}<br>${cap(s(0))}, and ${s(2)}. There’s plenty of everything else.`, parts: [[`${first(a(0)).replace(/^Start/, 'You start').replace(/\.?$/, '.')} How many grams of ${x} can you make? Show every step, with units.`, [0, 1, 2], 5]] }; },
    rx: ({ c, P, a, s }) => ({ q: `${first(a(0))}`, parts: [['Write the balanced equation.', eqn(c.eq), 2], ...P.slice(2).map((_, i) => [`${a(i + 2)}${s(i + 2) ? ` (${s(i + 2)})` : ''}`, i + 2, 2])] }),
    vs: ({ c, P, a }) => ({ parts: [['Draw BCl<sub>3</sub> and NCl<sub>3</sub>. Show every lone pair.', 0, 2], ['Give the hybridization of B and of N.', [2, 3], 2], ['Give the bond angles in each.', 4, 2], [a(5) + ' Use the word “regions”.', P[5].model, 2]] }),
    // thermodynamics
    micro: ({ c, P, a, s }) => ({ q: `${c.N} gas atoms move freely between two boxes of the same size.`, parts: [[a(1).replace('Each atom can be left or right. ', '') + ' Show how you count them.', 1, 2], [null, 2, 1], ['Which arrangement is the most likely?' + why, 0, 1], P[3] && [`${a(3)} ${s(3)}`, 3, 3]] }),
    ds: ({ c, P }) => ({ q: c.html, parts: [['Is ΔS positive or negative? Decide without a table, and explain.', P.map((_, i) => i), 3]] }),
    uni: ({ c, P, a }) => ({ q: `${c.html}<br>ΔH = +${c.H} kJ and ΔS = +${c.S.toFixed(1)} J/K.`, parts: [['At what temperature is this in balance? Show the equation.', `T = ΔH ÷ ΔS = ${Math.round(c.H * 1000)} J ÷ ${c.S.toFixed(1)} J/K = ${Math.round(c.T0)} K.`, 2], [null, 1, 2], [`${rest(a(2)).replace(/\?$/, '')}? Use ΔS of the universe.`, 2, 2]] }),
    qt: ({ c, P, a, s }) => ({ q: `${c.html}<br>${s(0)}`, parts: P.map((_, i) => [null, i, i ? 1 : 3]) }),
    srx: ({ c }) => ({ q: `${c.html}<br>S° in J/(mol·K): ${table(c.rx, 2)}`, parts: [['Calculate ΔS° for the reaction.', [0, 1, 2], 4], ['Does the sign make sense? Look at the moles of gas.', `${s_(c.rx.gl, 'mole')} of gas on the left and ${c.rx.gr} on the right. ${c.rx.gl === c.rx.gr ? 'It’s the same amount, so ΔS° is small and you can’t tell its sign this way.' : 'More gas means more entropy.'}`, 1]] }),
    gf: ({ c }) => ({ q: `${c.html}<br>ΔG°<sub>f</sub> in kJ/mol: ${table(c.rx, 1)}`, parts: [['Calculate ΔG° for the reaction.', [0, 1, 2], 4], ['Is it spontaneous under standard conditions?' + why, `ΔG° is ${c.rx.G < 0 ? 'negative, so yes.' : 'positive, so no. The reverse is.'}`, 1]] }),
    cross: ({ c, a, s }) => ({ q: `${c.html}<br>${s(1)}`, parts: [['At what temperature is ΔG° zero? Show the units.', 1, 3], [a(2) + ' Explain with ΔG = ΔH − TΔS.', 2, 2]] }),
    four: ({ c, a }) => ({ q: `${c.html}<br>${first(a(0))}`, parts: [['Is it spontaneous always, never, or only at some temperatures? Explain with ΔG = ΔH − TΔS.', 1, 3]] }),
    gib: ({ c, a }) => ({ q: `${c.html}<br>${first(a(1)).replace(/\.$/, '')} and ${first(a(0))}`, parts: [['Calculate ΔG° at 298 K. Watch the units.', [0, 1], 3], ['Is it spontaneous under standard conditions? Does that tell you how fast it is?', 2, 2]] }),
    couple: ({ P, s }) => ({ q: s(0), parts: P.map((_, i) => [null, i, i ? 1 : 2]) }),
    // equilibrium
    kx: ({ c, s }) => ({ q: c.html, parts: [['Write the expression for K.', 1, 2], [`At equilibrium, ${s(2)}. Calculate K.`, 2, 2]] }),
    qk: ({ c, a, s }) => ({ q: `${c.html}<br>${s(0)}`, parts: [['Calculate Q. Write the expression first.', 0, 3], [a(1) + why, 1, 2]] }),
    kk: two,
    lea: ({ c, a }) => ({ q: c.html, parts: [[a(0) + why, 0, 2], [null, 1, 1], [null, 2, 1]] }),
    let: ({ c, a }) => ({ q: `${c.html}<br>${first(a(0))}`, parts: [[a(1) + ' Treat heat as a reactant or a product.', [0, 1], 3], [a(2) + why, 2, 2]] }),
    lep: ({ c, a }) => ({ q: c.html, parts: [['How many moles of gas are on each side?', 0, 1], [a(1) + why, 1, 2], [a(2) + why, 2, 2]] }),
    icek: ({ c, a }) => ({ q: `${c.html}<br>You start with ${START(c)}. ${first(a(0))}`, parts: [['Make a table with three rows: start, change and equilibrium. Fill it in.', [0, 1], 3], ['Calculate K.', 2, 3]] }),
    icex: ({ c, a }) => ({ q: `${c.html}<br>You start with ${START(c)}. ${first(a(1)).replace(/\.?$/, '.')}`, parts: [['Make a table with three rows: start, change and equilibrium. Use x.', 0, 2], ['Write the equation you’d solve for x. Solve it by hand if you can. If not, the slider will solve it for you.', 1, 2], [a(2) + ' Then check it in K.', 2, 2]] }),
    // acids and bases
    prot: ({ c, P }) => ({ q: c.html, parts: [['Label each one as an acid or a base. Join each conjugate pair with a line.', `Acids: ${c.tags.filter(t => t.want === 'acid').map(t => t.t).join(' and ')}. Bases: ${c.tags.filter(t => t.want === 'base').map(t => t.t).join(' and ')}. ${P[0].why}`, 3], [null, 1, 1]] }),
    pw: ({ P, a, s }) => ({ q: s(P.findIndex(p => p.quiz)), parts: P.map((p, i) => p.quiz && [null, i, 2]) }),
    sw: ({ a }) => ({ parts: [[a(1) + ' Show how you get [H₃O⁺] or [OH⁻] first.', 1, 2], [a(2).replace('mean here', 'mean when you talk about acids and bases'), 2, 1]] }),
    wa: ({ a, s }) => ({ q: s(0), parts: [[a(0) + ' Show the equation you solve.', 0, 3], [a(1).replace('So what', 'What'), 1, 1], [a(2) + ' Was the shortcut fair?', 2, 2]] }),
    salt: ({ c, a, y }) => ({ q: `You dissolve ${c.html} in water.`, parts: [['Which ions does it split into? Which one reacts with water, if any?', `${first(a(0))} ${y(0)}`, 2], ['Is the solution acidic, basic or neutral?' + why, 1, 2]] }),
    tit: ({ P, a, s }) => ({ q: `You titrate ${first(a(0)).replace(/\.$/, '').replace(/,? and /, ' with ')}.${s(2) ? ` ${s(2)}` : ''}`, parts: [['How many mL of base does it take to reach the equivalence point?', 0, 2], ['Is the pH there above, below or at 7?' + why, 1, 2], [null, 2, 2]] }),
    buf: ({ c, P, a }) => ({ q: `A buffer is made of ${c.ha} and ${c.a}. ${first(a(0))}`, parts: [['What’s pKa?', 0, 1], [a(2), 2, 3], ['You add a little strong acid. Write the reaction that uses it up.', `${c.a} + H₃O⁺ → ${c.ha} + H₂O. The base part of the buffer uses up the H₃O⁺, so the pH hardly moves.`, 2]] }),
    ksp: ({ c, a }) => ({ q: c.html, parts: [['Write the expression for K<sub>sp</sub>.', 0, 1], [a(1) + ' Call it s, and show the algebra.', 1, 3]] }),
    qsp: ({ c, a, s }) => ({ q: `${c.html}<br>${s(0)}`, parts: [['Calculate Q. Write the expression first.', 0, 2], [a(1) + why, 1, 2]] }),
    com: ({ c, a, s }) => ({ q: `${c.html}<br>${s(1)}`, parts: [[a(0) + why, 0, 2], [a(1), 1, 3]] }),
    lew: ({ c, P, y }) => { const who = k => c.tags.find(t => t.want === k).t; return { q: c.html, parts: [['Draw the Lewis structures. Draw an arrow from the lone pair to where it goes.', `The arrow goes from ${who('Lewis base')} to ${who('Lewis acid')}. They make ${y(1)}`, 3], ['Which one is the Lewis acid, and which is the Lewis base? Say why.', `Acid: ${who('Lewis acid')}. Base: ${who('Lewis base')}. ${P[0].why}`, 2]] }; },
  };
  Object.assign(K, root.PACK.paper);
  function count(l, e) { return l.reduce((s, x) => s + x.n * [...x.f.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((t, m) => t + (m[1] === e ? +(m[2] || 1) : 0), 0), 0); }

  /* Draw a molecule, then whatever this level asks about its shape. Nobody tells you to count the electrons on an exam, so that's a point in the marking and not a part. */
  const LINE = ['', '–', '=', '≡'], kinds = (l, word) => { const n = {}; l.forEach(x => { n[x] = (n[x] || 0) + 1; }); return Object.entries(n).map(([k, v]) => word(k, v)); };
  function drawing(m, lone) { // what a correct drawing shows, in words
    const f = m.forms[0], bonds = kinds(f.bonds.map(b => [f.atoms[b.a].el, f.atoms[b.b].el].sort((x, y) => (W.EN[x] || 2) - (W.EN[y] || 2) || (x < y ? -1 : 1)).join(LINE[b.o])), (k, v) => v > 1 ? `${v} ${k} bonds` : `1 ${k} bond`), els = [...new Set(f.atoms.map(a => a.el))].filter(e => e !== 'H');
    const pairs = els.flatMap(e => { const l = f.atoms.filter(a => a.el === e), g = kinds(l.map(a => a.lp), (n, v) => +n ? `${s_(+n, 'lone pair')} on ${v === l.length ? l.length > 1 ? `each ${name(e)}` : name(e) : v > 1 ? `${v} of the ${name(e)}s` : `one ${name(e)}`}` : ''); return g.filter(Boolean); }), rad = f.atoms.find(a => a.rad);
    return `${bonds.join(', ')}.${lone ? ` ${pairs.length ? cap(pairs.join(', ')) : 'No lone pairs'}${rad ? `, and 1 single electron on ${name(rad.el)}` : ''}. That uses all ${m.total} electrons.` : ''}`;
  }
  function structure(key, P, skills) {
    const m = C.get(key), f = m.forms[0], lone = skills.includes('lone'), parts = [], ix = k => P.map((p, i) => p.k === k ? i : -1).filter(i => i >= 0);
    const what = `${low(m.name)}, ${m.html}`; parts.push([lone ? `Draw the Lewis structure of ${what}. Show every lone pair${m.total % 2 ? ' and the single electron' : ''}.` : `Draw ${what}, with a line for every bond.`, lone ? [W.count(m), drawing(m, lone)] : drawing(m, lone), 3]); if (m.res > 1 && lone) parts.push(['Draw the other resonance forms.', `There are ${m.res} in all. The extra bond moves, and the atoms stay where they are.`, 2]);
    if (ix('charge').length) { const q = f.atoms.map((a, i) => [a.el, C.fc(f, i)]).filter(x => x[1]); parts.push(['Write the formal charge on every atom.', `${q.length ? kinds(q.map(([e, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} on ${name(e)}`), (k, v) => v > 1 ? k.replace(' on ', ' on each of ' + v + ' ') + 's' : k).join(', ') + '. The rest are 0' : 'Every one is 0'}. They add up to ${m.q ? `${Math.abs(m.q)}${m.q > 0 ? '+' : '−'}, the charge of the ion` : '0'}.`, 2]); }
    const sh = ix('shape'), hy = ix('hybrid'), an = P.filter(p => p.k === 'angle'), po = ix('polar'), many = m.centers.length > 1;
    if (sh.length) parts.push([`Give the electron-pair geometry and the molecular structure${many ? ' around each middle atom' : ''}.`, sh, 2]); if (hy.length) parts.push([`Give the hybridization${many ? ' of each middle atom' : ''}.`, hy, 1]);
    if (an.length) parts.push([`Predict the bond angle${an.length > 1 ? 's' : ''}.`, [...new Set(an.map(p => `${p.q.real === p.q.ideal ? '' : 'About '}${+p.q.real.toFixed(1)}° around ${name(f.atoms[p.q.c].el)}`))].join(', ') + '.', 1]); if (po.length) parts.push(['Is it polar or nonpolar? Explain it with the bond dipoles and the shape.', po, 2]);
    return { parts };
  }

  const STEPWORD = /\b(tap|drag|slide\b|swipe|glow|scrambled|paint|pick all|circled)/i;
  function of(key, { phases, card, skills } = {}) {
    const P = phases || (key.includes(':') ? (card = card || root.CARDS.get(key).make()).phases : null); if (!P) return null; let r;
    const a = i => P[i].ask, s = i => String(P[i].sub || '').replace(/<br\s*\/?>\s*/g, ', ').replace(/, ,/g, ','), y = i => { const p = P[i], R = Array.isArray(p.right) ? p.right.join(', ') : p.right; return p.model ? p.model : !R || bare(p.why).includes(bare(R)) ? p.why : `<b>${String(R).replace(/\.$/, '')}</b>. ${p.why || ''}`; };
    if (!key.includes(':')) r = structure(key, P, skills || ['count', 'lone']); else { const f = K[key.split(':')[0]]; if (!f) return null; r = f({ c: { ...card, html: String(card.html || '').replace(/<\/?span[^>]*>/g, '') }, P, a, s, y, key }); }
    if (!r) return null; const L = r.parts.filter(Boolean), marks = [];
    const per = [], parts = L.map(([t, m, n]) => { const ms = Array.isArray(m) ? m : [m], each = Math.max(1, Math.floor(n / ms.length)); const had = marks.length; ms.forEach((x, i) => marks.push([i === ms.length - 1 ? Math.max(1, n - each * (ms.length - 1)) : each, typeof x === 'number' ? y(x) : x])); per.push(marks.slice(had).reduce((s, x) => s + x[0], 0)); return t || a(m); });
    const pts = marks.reduce((t, x) => t + x[0], 0); return { q: r.q || '', parts, per, marks, pts, min: Math.max(2, Math.round(pts * .8)) };
  }
  const tried = {}, fits = k => { if (!(k in tried)) { const c = root.CARDS.get(k).make(); tried[k] = !!of(k, { phases: c.phases, card: c, skills: [] }); } return tried[k]; }; // some of these have nothing worth writing down
  root.PAPER = { of, add: o => Object.assign(K, o), can: (key, skills) => key.includes(':') ? !!K[key.split(':')[0]] && (!key.startsWith('kmt:') || fits(key)) : (skills || []).includes('lone'), STEPWORD };
})(globalThis);
