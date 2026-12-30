/* The periodic table: the elements, how the table looks, and what it shows. Nothing else in the game draws it.
   It matches the common printed study sheet: the same family colors, names, atomic masses, and solid, liquid and gas marks.

     const T = TABLE.mount(box, inside)   draws it in a box. "inside" is HTML for the gap between columns 2 and 13.
     T.set({ ... })                       changes what it shows. Leave an option out to keep it as it is:

       rows      3 (to argon), 4 (to krypton) or 5 (to xenon)
       info      an extra number in the corner of each box on a wide screen:
                 'val' valence electrons · 'ion' usual ion charge · 'en' electronegativity · 'blk' subshell being filled
                 'mass' no extra, just the mass · 'size' the same, with a tip about size · 'none' symbols only
       tint      true colors each family (see FAMILY), false makes every box the same gray
       focus     elements to point out: ['C', 'O']. The rest fade back.
       left      a badge on a pointed-out box, how many are left: { C: 1, H: 2 }. A box at 0 turns gray.
       columns   column headers to light up: [14, 16]
       still     true stops pointed-out boxes from wiggling
       samples   elements to explain with big labeled tiles in the gap: ['Ca', 'Cl']. It shows as many as fit.
                 With none, a wide screen shows what the colors mean instead.

     T.look('O')                          explains just one element instead, until T.look() is called
     T.fit()                              call after the window changes size
     TABLE.get('O') · TABLE.mode(key, step) · TABLE.tip(info) · TABLE.inItem(key, item)
     TABLE.useful(key)                    is the table any help with this problem? */
(function (root) {
  const D = (root.DATA || require('./data.js')).ELEMENTS;
  // symbol, name, atomic mass, electronegativity (0 = none listed). A mass in (parentheses) is the longest-lived isotope.
  const RAW = `H Hydrogen 1.008 2.2|He Helium 4.0026 0|Li Lithium 6.94 .98|Be Beryllium 9.0122 1.57|B Boron 10.81 2.04|C Carbon 12.011 2.55|N Nitrogen 14.007 3.04|O Oxygen 15.999 3.44|F Fluorine 18.998 3.98|Ne Neon 20.180 0|Na Sodium 22.990 .93|Mg Magnesium 24.305 1.31|Al Aluminum 26.982 1.61|Si Silicon 28.085 1.9|P Phosphorus 30.974 2.19|S Sulfur 32.06 2.58|Cl Chlorine 35.45 3.16|Ar Argon 39.95 0|K Potassium 39.098 .82|Ca Calcium 40.078 1|Sc Scandium 44.956 1.36|Ti Titanium 47.867 1.54|V Vanadium 50.942 1.63|Cr Chromium 51.996 1.66|Mn Manganese 54.938 1.55|Fe Iron 55.845 1.83|Co Cobalt 58.933 1.88|Ni Nickel 58.693 1.91|Cu Copper 63.546 1.9|Zn Zinc 65.38 1.65|Ga Gallium 69.723 1.81|Ge Germanium 72.630 2.01|As Arsenic 74.922 2.18|Se Selenium 78.971 2.55|Br Bromine 79.904 2.96|Kr Krypton 83.798 3|Rb Rubidium 85.468 .82|Sr Strontium 87.62 .95|Y Yttrium 88.906 1.22|Zr Zirconium 91.224 1.33|Nb Niobium 92.906 1.6|Mo Molybdenum 95.95 2.16|Tc Technetium (98) 1.9|Ru Ruthenium 101.07 2.2|Rh Rhodium 102.91 2.28|Pd Palladium 106.42 2.2|Ag Silver 107.87 1.93|Cd Cadmium 112.41 1.69|In Indium 114.82 1.78|Sn Tin 118.71 1.96|Sb Antimony 121.76 2.05|Te Tellurium 127.60 2.1|I Iodine 126.90 2.66|Xe Xenon 131.29 2.6`;
  const NOBLE = [0, 2, 10, 18, 36, 54], METALLOID = 'B Si Ge As Sb Te'.split(' '), GAS = 'H He N O F Ne Cl Ar Kr Xe'.split(' ');
  // the color code: [what it's called, box color, letter color]
  const FAMILY = {
    hydro: ['Nonmetal', '#2d57a4', '#fff'], alkali: ['Alkali metal', '#a2c02c', '#0b2136'], earth: ['Alkaline earth metal', '#e52a67', '#fff'], trans: ['Transition metal', '#00847b', '#fff'], other: ['Metal', '#ed7193', '#0b2136'],
    semi: ['Metalloid', '#f7ac02', '#0b2136'], non: ['Nonmetal', '#0daae5', '#0b2136'], halo: ['Halogen (nonmetal)', '#d8202a', '#fff'], noble: ['Noble gas', '#00914a', '#fff'],
  };
  const familyOf = (s, g) => s === 'H' ? 'hydro' : g === 1 ? 'alkali' : g === 2 ? 'earth' : g < 13 ? 'trans' : METALLOID.includes(s) ? 'semi' : g === 18 ? 'noble' : g === 17 ? 'halo' : ['C', 'N', 'O', 'P', 'S', 'Se'].includes(s) ? 'non' : 'other';
  // charges an intro course expects you to know. A blank box means it varies or it rarely forms an ion.
  const ION = {}; [['1+', 'H Li Na K Rb Ag'], ['2+', 'Be Mg Ca Sr Zn Cd'], ['3+', 'Al'], ['3−', 'N P'], ['2−', 'O S Se Te'], ['1−', 'F Cl Br I'], ['2+ 3+', 'Cr Fe Co'], ['1+ 2+', 'Cu'], ['2+ 4+', 'Sn']].forEach(([q, l]) => l.split(' ').forEach(s => ION[s] = q));
  const ALL = RAW.split('|').map((r, i) => {
    const [s, name, m, en] = r.split(' '), z = i + 1, p = NOBLE.findIndex(n => z <= n), n = z - NOBLE[p - 1], g = n <= 2 && z !== 2 ? n : 18 - (NOBLE[p] - z), d = D[s] || {};
    return { s, name, z, p, g, m, en: d.en === undefined ? +en : d.en, v: s === 'He' ? 2 : g < 3 ? g : g > 12 ? g - 10 : null, blk: s === 'He' || g < 3 ? 's' : g > 12 ? 'p' : 'd', fam: familyOf(s, g), state: s === 'Br' ? 'liquid' : GAS.includes(s) ? 'gas' : 'solid' };
  });
  const BY = Object.fromEntries(ALL.map(e => [e.s, e])), get = s => BY[s];
  const INFO = {
    mass: { what: 'atomic mass', tip: 'Atomic mass (or weight) is also the grams in one mole.' },
    val: { what: 'valence electrons', tip: 'Columns 13 to 18: the last digit is the valence electrons.' },
    ion: { what: 'usual ion charge', tip: 'Metals lose electrons. Nonmetals gain them.' },
    en: { what: 'electronegativity', tip: 'The pull gets stronger going up and to the right.' },
    blk: { what: 'subshell being filled', tip: 'Read across from hydrogen for the filling order.' },
    size: { what: 'atomic mass', tip: 'Bigger going down and left. Tighter grip going up and right.' },
    none: { what: '', tip: 'Point at a box to see more.' },
  };
  const BY_STEP = { link: 'val', count: 'val', build: 'val', lone: 'val', charge: 'val', flip: 'val', shape: 'val', hybrid: 'val', angle: 'val', line: 'val', orbit: 'val', ion: 'ion', name: 'ion', pull: 'en', polar: 'en', force: 'en', hbond: 'en', paint: 'en', config: 'blk', mo: 'blk', trend: 'size' };
  const BY_SECTION = [[/^3\.4/, 'blk'], [/^3\.5/, 'size'], [/^3\.7|^4\.[13]|^2\.5/, 'ion'], [/^4\.2|^10\.1|^11\./, 'en'], [/^4\.|^5\.[123]/, 'val'], [/^5\.4/, 'blk']];
  // which number helps with this step
  const mode = (key, step) => { const q = /^q:([\d.]+)/.exec(key || ''); if (q) { const r = BY_SECTION.find(([re]) => re.test(q[1])); return r ? r[1] : 'mass'; } return BY_STEP[step && step.k] || 'mass'; };
  const value = (e, info) => info === 'none' ? '' : info === 'val' ? (e.v ? e.v + ' e⁻' : '') : info === 'ion' ? ION[e.s] || '' : info === 'en' ? (e.en ? e.en.toFixed(2) : '') : info === 'blk' ? (e.blk === 'd' ? e.p - 1 : e.p) + e.blk : e.m;
  const symbols = text => [...new Set(text.match(/[A-Z][a-z]?/g) || [])].filter(get);
  // Is the table any help here? Not for sig figs, units, light, energy levels, or how gases and liquids behave.
  function useful(key) { const P = root.PACK, q = /^q:(\d+)\.(\d+)/.exec(key), kind = key.split(':')[0]; if (P && q && +q[1] > 11 && +q[1] < 21) return P.sectionTable.has(`${q[1]}.${q[2]}`); if (P && P.kinds && P.kinds.has(kind)) return P.table.has(kind); { const a = /^ask:([^/]+)\//.exec(key); if (P && a && P.ideas[a[1]]) return P.table.has('ask:' + a[1]); } if (q) { const [c, s] = [+q[1], +q[2]]; return [2, 4, 5, 6, 7, 21].includes(c) || c === 3 && s > 3 || c === 10 && s === 1; } return key === 'kmt:race' || !/^(dig|conv|kmt|ph|jump|ask:(measure|light|jump|motion)\/.*):?/.test(key); }
  // The elements a problem is about: a compound's own atoms, or whatever the card draws, balances or names. ("count" on a card mostly just colors its pill.)
  const known = new Map();
  function inItem(key, it) {
    if (known.has(key)) return known.get(key); const [kind, rest] = key.split(':'); let s;
    if (root.PACK && root.PACK.kinds.has(kind)) s = it.on || []; else if (rest === undefined) s = Object.keys(it.count || {}); else if (/^(q|qn|conv|dig|kmt|ph|ask)$/.test(kind)) s = []; else if (kind === 'jump') s = ['H']; else if (/^(emp|sol)$/.test(kind)) s = Object.keys(it.count || {});
    else { const z = it.make(); s = z.atoms && z.atoms.length ? [...new Set([...z.atoms.map(a => a.el), ...(z.atoms.some(a => a.nh) ? ['H'] : [])])] : z.eq ? z.eq.els : symbols(kind === 'type' ? (z.html || '').replace(/<[^>]*>/g, '') : rest); }
    s = s.filter(get); known.set(key, s); return s;
  }
  // the labels beside a big tile: [chip color, chip, words]. Same order as the numbers in the box, then what it means.
  function facts(e, info) {
    const L = [['fam', e.fam, FAMILY[e.fam][0]], ['pr', e.z, e.z > 1 ? 'protons' : 'proton']], q = ION[e.s] || '', n = parseInt(q, 10), ve = e.v && ['ve', e.v, e.v > 1 ? 'valence electrons' : 'valence electron'];
    if (info === 'val' && ve) { L.push(ve); const full = e.p === 1 ? 2 : 8; if (e.v === full) L.push(['', '', `already has ${full}`]); else if (e.v > 3 || e.s === 'H') L.push(['', full - e.v, `more makes ${full}`]); }
    else if (info === 'ion' && q) { if (ve) L.push(ve); L.push(q.includes(' ') ? ['', q.replace(' ', ' or '), 'charge'] : ['', q, q.endsWith('+') ? `after losing ${n}` : `after gaining ${n}`]); }
    else if (info === 'en' && e.en) L.push(['', e.en.toFixed(2), 'electronegativity']); else if (info === 'blk') L.push(['', value(e, 'blk'), 'being filled']); else if (info === 'mass' || info === 'size') L.push(['', e.m, 'atomic mass']);
    return L;
  }
  const tip = info => INFO[info].tip;
  // what the colors and marks mean
  const FAMS = '<div class="fams">' + ['alkali', 'earth', 'trans', 'other', 'semi', 'non', 'halo', 'noble'].map(k => `<span><i style="--f:${FAMILY[k][1]}"></i>${{ other: 'Other metal', halo: 'Halogen' }[k] || FAMILY[k][0]}</span>`).join('') + ['solid', 'liquid', 'gas'].map(s => `<span class="${s}s"><em class="st ${s}"></em>${s[0].toUpperCase() + s.slice(1)}</span>`).join('') + '</div>';

  /* ---------- how it looks: a phone first, then a wide screen ---------- */
  const CSS = `
.pt{--pf:"Barlow Semi Condensed",Nunito,sans-serif;--dim:.48;display:grid;height:100%;gap:2px;padding:6px 6px 7px 3px;border-radius:12px;background:#fff;color:#0b2136;box-shadow:0 0 0 3px #ffffff30,0 3px 0 3px #00000040;grid-template-columns:12px repeat(18,minmax(0,1fr));grid-template-rows:17px repeat(var(--rows,4),minmax(0,1fr))}
.pt .hd{display:grid;place-items:center;font-weight:900;font-size:13px;line-height:1;color:#33485a;letter-spacing:-.6px;border-radius:5px}.pt .hd.lit{background:var(--slug);color:var(--ink)}
.pt .hd em,.pt .dh,.pt .skip,.pt .no,.pt .st,.pt .ex,.pt .nm,.pt .wt{display:none}.pt .hd em{font-style:normal}
.pt .skip{grid-area:1/4/2/14;align-items:center;gap:7px;font-weight:800;font-size:11.5px;line-height:1;color:#33485a;white-space:nowrap;margin:0 5px}
.pt .skip::before,.pt .skip::after{content:"";flex:1;height:7px;border:solid #0b213659;border-width:2px 0 0 2px;border-radius:3px 0 0}.pt .skip::after{border-width:2px 2px 0 0;border-radius:0 3px 0 0}
.pt[data-rows="3"] .skip{display:flex}
.pt .gap{grid-column:4/14;grid-row:1/5;margin:0 6px 2px;display:flex;flex-direction:column;justify-content:center;gap:7px;text-align:center}.pt[data-rows="3"] .gap{grid-row:2/5}
.pt .el{position:relative;background:var(--f);color:var(--l);border-radius:3px;display:grid;place-items:center;touch-action:none;line-height:1;overflow:visible}.pt .sy{font:700 clamp(12.5px,3.4vw,19px)/1 var(--pf);letter-spacing:-.5px}
.pt[data-tint=""] .el,.pt[data-tint=""] .tile{--f:#55645e;--l:#fff}
.pt .d{padding-top:9px}.pt .d::before{content:attr(data-g);position:absolute;top:3px;left:0;right:0;text-align:center;font:700 10px/1 var(--pf)}
.pt[data-focus] .el:not(.on){opacity:var(--dim)}
.pt .on{z-index:2;outline:3px solid #0b2136;transform:scale(1.12);animation:wig 1.5s ease-in-out infinite;box-shadow:0 5px 0 #0003}.pt .on .sy{font:700 clamp(15px,4vw,24px)/1 var(--pf)}
.pt .bd{position:absolute;top:-9px;right:-7px;min-width:19px;height:19px;border-radius:10px;background:var(--slug);color:var(--ink);font:700 13px/19px var(--pf);text-align:center;padding:0 3px;box-shadow:0 0 0 2px #fff}
.pt .used{animation:none;transform:none;box-shadow:none}.pt .used .bd{display:none}
.pt.still .facts{display:none}
.pt.still .on{transform:none;animation:none;outline-offset:-2px;box-shadow:none}
.pt .facts{display:flex;justify-content:center;gap:12px}.pt .facts:empty,.fams{display:none}.fact{display:grid;justify-items:center;gap:5px;align-items:center}
.fact .tile{position:relative;width:46px;height:46px;border-radius:5px;background:var(--f);color:var(--l);display:grid;place-items:center;touch-action:none;cursor:grab}.fact .tile .sy{font:700 21px/1 var(--pf)}
.fact .tile .no,.fact .tile .ex{display:block;position:absolute;font:700 10px/1 var(--pf)}.fact .tile .no{top:3px;left:4px}.fact .tile .ex{bottom:2px;right:2px;padding:1px 3px;border-radius:4px;background:#fff;color:#0b2136}.pt[data-info=val] .ex{background:var(--slug)!important}
.fact .lab{display:grid;justify-items:center;font-weight:800;font-size:11.5px;line-height:1.2}.fact .lab b,.fact .lab .x{display:none}.fact .lab i{font-style:normal;display:inline-block;padding:0 4px;border-radius:7px;background:#dfe9f1;color:#0b2136}.fact .lab .ve{background:var(--slug);border-radius:6px;padding-right:5px}
@keyframes wig{0%,100%{transform:scale(1.1) rotate(-3deg)}50%{transform:scale(1.16) rotate(3deg)}}@keyframes wig2{0%,100%{transform:rotate(-2deg) scale(1.05)}50%{transform:rotate(2deg) scale(1.1)}}
@media(orientation:landscape) and (max-height:520px){.pt .sy{font-size:12px}.pt .on .sy{font-size:15px}}
@media(min-width:1000px) and (min-height:521px){
.pt{gap:3px;padding:7px 12px 10px 4px;border-radius:16px;box-shadow:0 0 0 5px #ffffff2b,0 4px 0 5px #00000040;grid-template-columns:20px repeat(18,minmax(0,1fr));grid-template-rows:20px repeat(var(--rows,5),minmax(0,1fr))}
.pt .hd{font-size:14px}.pt:not([data-rows="3"]) .dh{display:grid;align-self:end;height:16px;font-size:13px;z-index:1}.pt .skip{display:flex;font-size:14px;margin:0 14px}
.pt .gap,.pt[data-rows="3"] .gap{grid-row:2/5;display:grid;grid-template:minmax(0,1fr) auto/minmax(0,1fr) auto;align-items:center;gap:4px 18px;margin:0 14px 20px;text-align:left}.pt[data-rows="3"] .gap{margin-bottom:0}
.pt .d{padding-top:0}.pt .d::before{content:none}
.pt .hd,.pt .skip,.fact .lab,.fams{font-family:var(--pf);font-weight:700}
.pt .no,.pt .ex,.pt .wt,.pt.named .el .nm{display:block;white-space:nowrap;letter-spacing:-.2px;font:500 var(--sm,10px)/1.1 var(--pf)}
.pt .ex{padding:0 .3em;border-radius:.4em;background:#fff;color:#0b2136;font-weight:900}.pt .ex:empty{display:none}
.pt .st{display:block;width:.6em;height:.6em;font-size:var(--sm,10px);background:currentColor}.st.gas{border-radius:50%}.st.liquid{border-radius:0 60% 55% 60%;transform:rotate(45deg)}
/* a box, laid out like the printed sheet: a big letter, small numbers. fit() measures the box and sets --sy (letter) and --sm (numbers). */
.pt .el{grid-template:minmax(0,1fr) auto auto/minmax(0,1fr);padding:2px 1px 3px}.pt .el .sy{grid-area:1/1;font:700 var(--sy,22px)/.86 var(--pf);letter-spacing:-.03em}.pt .el .nm{grid-area:2/1;font-size:min(var(--sm),calc((var(--cw) - 4px)/var(--n)/.45))!important;font-weight:600!important}.pt .el .wt{grid-area:3/1}
.pt .el .no,.pt .el .st,.pt .el .ex{position:absolute;grid-area:1/1/-1/-1}.pt .el .no{top:2px;left:4px;font-weight:700}.pt .el .st{top:4px;right:4px}.pt .el .ex{top:2px;right:2px}.pt .el:has(.ex:not(:empty)) .st{display:none}
/* no room for a corner mark: the letter moves right of the number, and any extra number takes the mass's place */
.pt.tall .el .sy{align-self:end}.pt.snug .el .sy{padding-left:calc(var(--sm)*1.25)}.pt.snug .el .st{display:none}.pt:is(.snug,[data-info=ion],[data-info=en],[data-info=blk]) .el .ex:not(:empty){position:static;grid-area:3/1}.pt:is(.snug,[data-info=ion],[data-info=en],[data-info=blk]) .el:has(.ex:not(:empty)) .wt{display:none}
.pt:not(.snug):is([data-info=ion],[data-info=en],[data-info=blk]) .el .st{display:block!important}
.pt[data-info=none] .el>:not(.sy):not(.bd){display:none!important}
.pt .el.on{outline:3px solid #0b2136;outline-offset:0;transform:none;animation:wig2 1.6s ease-in-out infinite;box-shadow:0 5px 0 #0003}.pt.still .el.on,.pt .el.used{animation:none}
.pt .bd{top:-11px;right:-9px;min-width:23px;height:23px;font-size:15px;line-height:23px;border-radius:12px}
.pt .facts,.pt.still .facts{display:flex;gap:0 22px;justify-content:flex-start;align-items:center}.fact{grid-template-columns:auto auto;justify-items:start;gap:0 13px;text-align:left}
.fact .tile{width:var(--tile,86px);height:var(--tile,86px);border-radius:5px;grid-template:minmax(0,1fr) auto auto/1fr;padding:4px 2px 6px}.fact .tile .sy{align-self:end;font:700 calc(var(--tile,86px)*.5)/.86 var(--pf);letter-spacing:-.03em}.fact .tile .nm{display:block;font:500 max(9px,calc(var(--tile,86px)*.125))/1.15 var(--pf)}.fact .tile .wt{font-size:max(10px,calc(var(--tile,86px)*.125))}
.fact .tile .no,.fact .tile .ex{font-size:max(10px,calc(var(--tile,86px)*.15))}.fact .tile .no{top:5px;left:6px}.fact .tile .ex{bottom:auto;top:4px;right:4px;padding:1px 4px}.fact .tile .st{position:absolute;top:7px;right:7px;font-size:calc(var(--tile,86px)*.15)}.fact .tile:has(.ex:not(:empty)) .st{display:none}
.small .tile{padding:0}.small .tile .sy{align-self:center;padding-top:6px}.small .tile .nm,.small .tile .wt{display:none}.small .fact .lab b{display:block;font:700 16px/1.05 var(--pf)}.small .lab .fam{display:none!important}
.fact .lab{gap:3px;font-size:14px;line-height:1.2;justify-items:start}.fact .lab span{display:block;white-space:nowrap}.fact .lab i{padding:1px 6px}.tight .lab .pr{display:none}
.fams{display:grid;grid-template-columns:repeat(4,auto);gap:5px 20px;justify-content:start;font-weight:800;font-size:14px;line-height:1.2}.fams span{display:flex;gap:7px;align-items:center;white-space:nowrap}.fams i{width:18px;height:18px;border-radius:3px;background:var(--f)}.fams .solids{grid-column:1}.fams .st{font-size:22px;margin:0 2px;color:#0b2136}
}
@media(min-width:1000px) and (max-width:1239px) and (min-height:521px){.fams{grid-template-columns:repeat(3,auto);font-size:12.5px;gap:3px 14px}}
@media(min-width:1200px) and (min-height:521px){.pt .hd em{display:inline}.pt .hd[data-c]{display:block;text-align:center;line-height:20px;white-space:nowrap;font-size:clamp(12px,1vw,15px)}}
@media(min-width:1600px) and (min-height:900px){.pt .facts{gap:28px}.fact .lab,.fams{font-size:17px}.fams{gap:8px 30px}}
@media(hover:hover){.pt .on{cursor:grab}.pt .on:not(.used):hover{filter:brightness(1.07)}}
`;
  const paint = e => `--f:${FAMILY[e.fam][1]};--l:${FAMILY[e.fam][2]}`, span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const inner = (e, x = '') => `<span class="no">${e.z}</span><span class="st ${e.state}"></span><span class="sy">${e.s}</span><span class="nm">${e.name}</span><span class="wt">${e.m}</span><span class="ex">${x}</span>`;
  const extra = (e, info) => info === 'mass' || info === 'size' ? '' : value(e, info).replace(' e⁻', '');

  function mount(box, inside = '') {
    const doc = box.ownerDocument; if (!doc.getElementById('ptCss')) { const s = doc.createElement('style'); s.id = 'ptCss'; s.textContent = CSS; doc.head.append(s); }
    box.classList.add('pt'); box.innerHTML =
      ALL.map(e => `<button class="el" data-el="${e.s}" data-g="${e.g}" style="grid-area:${e.p + 1}/${e.g + 1};--n:${e.name.length};${paint(e)}" aria-label="${e.name}, number ${e.z}, column ${e.g}, row ${e.p}">${inner(e)}</button>`).join('') +
      [1, 2, ...span(13, 18)].map(c => `<span class="hd" data-c="${c}" style="grid-area:1/${c + 1}"><em>Column </em>${c}</span>`).join('') + '<span class="skip"><span>Columns 3–12 start in row 4</span></span>' +
      span(3, 12).map(c => `<span class="hd dh" style="grid-area:4/${c + 1}">${c}</span>`).join('') + span(1, 5).map(r => `<span class="hd rw" data-r="${r}" style="grid-area:${r + 1}/1">${r}</span>`).join('') +
      `<div class="gap"><div class="facts"></div>${inside}</div>`;
    const cells = [...box.querySelectorAll('.el')], heads = [...box.querySelectorAll('.hd[data-c]')], sides = [...box.querySelectorAll('.rw')], gap = box.querySelector('.gap'), facts_ = box.querySelector('.facts');
    let o = { rows: 5, info: 'mass', tint: true, focus: [], left: {}, columns: [], still: false, samples: [] }, one = '', seen = '';
    const wide = root.matchMedia ? root.matchMedia('(min-width:1000px) and (min-height:521px)') : { matches: true }, huge = root.matchMedia ? root.matchMedia('(min-width:1600px) and (min-height:900px)') : { matches: false };
    const card = e => `<div class="fact"><div class="tile" data-el="${e.s}" style="${paint(e)}">${inner(e, extra(e, o.info))}</div><div class="lab"><b>${e.name}</b>${facts(e, o.info).map(([c, n, w], i) => c === 'fam' ? `<span class="fam${wide.matches ? '' : ' x'}">${w}</span>` : `<span class="${c}${wide.matches || i === 2 ? '' : ' x'}">${n === '' ? '' : `<i class="${c}">${n}</i> `}${wide.matches ? w : w.split(' ')[0]}</span>`).join('')}</div></div>`;
    // The letter gets as big as the box allows, the numbers stay small.
    function sizeBoxes(w, h) {
      const sm = Math.max(8, Math.min(15, h * .2, w * .19)), named = h >= 44 && w >= 44, top = h - 5 - sm * 1.1 * (named ? 2 : 1), under = Math.min((w - 4) / 1.5, (top - sm - 1) / .8), beside = Math.min((w - 6 - sm * 1.1) / 1.48, top / .86), sy = Math.max(12, Math.min(54, under > beside * .92 ? under : beside));
      const roomy = under > beside * .92 || w >= sy * 1.45 + 2 * (sm * 1.3 + 4); Object.entries({ sy, sm, cw: w }).forEach(([k, v]) => box.style.setProperty('--' + k, v.toFixed(1) + 'px')); box.classList.toggle('named', named); box.classList.toggle('snug', !roomy); box.classList.toggle('tall', under > beside * .92);
    }
    function fit() { // as many tiles as there's room for, after the buttons and the tip
const big = wide.matches, W = gap.clientWidth, H = gap.clientHeight, side = big ? [...gap.children].filter(c => c.dataset.side).reduce((s, c) => s + (c.offsetWidth ? c.offsetWidth + 18 : 0), 0) : 0, text = huge.matches ? 226 : 192, free = W - side + 22, room = Math.max(1, Math.floor(free / (big ? 56 + text : 62))), shown = Math.min(room, one ? 1 : o.samples.length || 1);
      if (big && H) { const s = Math.max(46, Math.min(huge.matches ? 118 : 88, H - Math.max(26, ...[...gap.querySelectorAll('.chips')].map(c => c.offsetHeight + 6)) - 4, free / shown - text)); box.style.setProperty('--tile', s + 'px'); box.classList.toggle('tight', H < 112 || s < 62); box.classList.toggle('small', s < 72); }
      if (big && cells[0].offsetHeight) sizeBoxes(cells[0].offsetWidth, cells[0].offsetHeight);
      const list = one ? [one] : o.samples.slice(0, room), k = list.join() + o.info + wide.matches; if (k === seen) return; seen = k; facts_.innerHTML = list.length ? list.map(s => card(get(s))).join('') : big ? FAMS : '';
    }
    function look(s) { s = get(s) ? s : ''; if (s === one) return; one = s; fit(); }
    function set(n) {
      o = { ...o, ...n }; box.dataset.rows = o.rows; box.style.setProperty('--rows', o.rows); box.dataset.info = o.info; box.dataset.tint = o.tint ? 'family' : ''; if (o.focus.length) box.dataset.focus = 1; else delete box.dataset.focus; box.classList.toggle('still', !!o.still);
      cells.forEach(b => {
        const e = get(b.dataset.el), on = o.focus.includes(e.s), n = o.left[e.s], x = b.querySelector('.ex'), v = extra(e, o.info); let i = b.querySelector('.bd'); b.hidden = e.p > o.rows; if (x.textContent !== v) x.textContent = v;
        b.className = `el${e.p === 4 && e.blk === 'd' ? ' d' : ''}${on ? ' on' : ''}${on && n === 0 ? ' used' : ''}`;
        if (on && n > 0) { if (!i) { i = doc.createElement('i'); i.className = 'bd'; i.style.fontStyle = 'normal'; b.append(i); } i.textContent = n; } else if (i) i.remove();
      });
      heads.forEach(h => h.classList.toggle('lit', o.columns.includes(+h.dataset.c))); sides.forEach(h => { h.hidden = +h.dataset.r > o.rows; }); fit();
    }
    box.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const c = e.target.closest('.el'); look(c && c.dataset.el); }); box.addEventListener('pointerleave', () => look());
    set({}); return { set, look, fit, cells, get options() { return o; } };
  }
  root.TABLE = { ALL, INFO, FAMILY, get, mode, value, tip, useful, inItem, mount };
  if (typeof module !== 'undefined') module.exports = root.TABLE;
})(globalThis);
