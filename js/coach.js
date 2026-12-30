/* The coach picks what comes next. No drawing and no page here, only rules, so tests can play thousands of rounds.

   Idea    What a problem teaches. Every level is split into ideas (IDEAS below), and its tube holds one pill per idea, plus a few extras.
   Rung    How well you know an idea: 0 new, 1 right once in Guided, 2 right twice, 3 right in Exam. A miss takes you down one.
           New ideas start with an easy problem and the step-by-step tutor. Higher rungs get harder problems, and the tutor waits to be asked.
   Cover   Every round has every idea in the level once, however well you know it, and ends on the level's last problem. The first time you meet an idea,
           you get one of its core problems (the ones in IDEAS). After that, anything in the catalog.
   Drill   In Guided, an idea you haven't got right twice comes up twice in the round: an easy one first, then a harder one after the other ideas have had a turn.
   Facts   Guided also slips in quick questions from the book sections a level covers, the ones you know least first. Every section belongs to one level,
           so playing the levels in Guided covers the whole book.
   Extra   Miss a problem and a different, easier one on the same idea drops into the tube, two pills later. That gap is on purpose:
           pulling an idea back out of memory after a short break is what makes it stick.
   Due     Ideas come back for a quick review after 1, 3 and 7 days, then further apart. Missed ones come back sooner. */
(function (root) {
  // The first few problems for each idea. catalog.js adds many more.
  const IDEAS = {
    atom: { 'Isotopes': 'atom:H-2 atom:C-13 atom:C-14 atom:Cl-37', 'Positive ions': 'atom:Na-23+ atom:Mg-24_2+', 'Negative ions': 'atom:F-19- atom:Cl-35-', 'Average mass': 'iso:B iso:Li iso:Cl' },
    measure: { 'Significant figures': 'dig:0.00450 dig:20.05 dig:100.0 dig:0.7030', 'Metric units': 'conv:nm conv:mg conv:prefix', 'Temperature': 'conv:temp', 'Scientific notation': 'conv:sci', 'Density': 'conv:density' },
    light: { 'Wavelength and energy': 'ph:violet ph:red', 'Frequency': 'ph:freq ph:long', 'Working backward': 'ph:back' },
    jump: { 'Giving off light': 'jump:red jump:teal jump:uv jump:ir', 'Taking in light': 'jump:up' },
    fill: { 'Filling order': 'orb:C orb:N orb:O orb:Na orb:P orb:Cl orb:Ca', 'Filling ions': 'orb:Na+ orb:Cl- orb:Fe2+', 'Rule breakers': 'orb:Cr', 'Quantum numbers': 'qn:1s qn:2s qn:2p qn:3p qn:3d' },
    trend: { 'Size across a row': 'size:Na|Al|Cl size:Mg|S|O', 'Size down a column': 'size:F|Cl|Br size:Li|Na|K', 'Size of ions': 'size:Na|Na+ size:Cl|Cl- size:O2-|F-|Na+|Mg2+', 'Ionization energy': 'ie:Na|Si|Ar ie:K|Na|Li ie:C|N|O' },
    ionic: { 'Charges that match': 'ion:Na|Cl ion:Mg|O', 'Ones and twos': 'ion:Ca|Cl ion:K|O ion:Na|S', 'Threes': 'ion:Al|F ion:Li|N ion:Mg|N ion:Al|O' },
    tug: { 'Bonds to hydrogen': 'tug:HCl tug:H2O tug:NH3 tug:HF', 'Two of the same atom': 'tug:Cl2', 'Other bonds': 'tug:CO2 tug:NF3 tug:OF2' },
    names: { 'Metals with one charge': 'name:CaF2 name:Al2O3', 'Metals with several charges': 'name:FeCl3 name:Fe2O3', 'Polyatomic ions': 'name:Na2CO3 name:NH4NO3 name:FeSO4', 'Two nonmetals': 'name:CO2 name:N2O4 name:PCl5 name:SF6', 'Acids': 'name:HCl name:H2SO4 name:HNO2' },
    first: { 'Two atoms': 'H2 HCl HF Cl2', 'Oxygen and sulfur': 'H2O H2S', 'Nitrogen': 'NH3', 'Carbon': 'CH4 CH3Cl' },
    lone: { 'Halogens': 'HF Cl2 F2 HBr', 'Oxygen and sulfur': 'H2O H2S OF2', 'Nitrogen and phosphorus': 'NH3 PCl3 NF3', 'Carbon and silicon': 'CH4 SiH4 CH3Cl CHCl3' },
    multi: { 'Two atoms': 'O2 N2', 'Carbon in the middle': 'CO2 HCN H2CO CS2 COCl2', 'Two carbons': 'C2H2 C2H4' },
    chains: { 'O–H on the end': 'HOCl H2O2 CH3OH CH3CH2OH', 'Chains with nitrogen': 'N2H4 CH3NH2', 'Carbon chains': 'C2H6 CH3OCH3', 'COOH groups': 'HCOOH CH3COOH' },
    rules: { 'Beryllium and boron': 'BeH2 BF3 BCl3', 'Nitrogen oxides': 'NO NO2', 'Phosphorus and sulfur': 'PCl5 PF5 SF6 SF4', 'Krypton and chlorine': 'KrF2 ClF3' },
    charge: { 'Small ions': 'OH- NH4+ H3O+ CN-', 'Neutral molecules': 'CO O3 SO2 N2O HNO3', 'Bigger ions': 'NO2- NO3- CO32- SCN- HCO3- PO43- SO42-' },
    resonance: { 'Drawing it another way': 'res:O3 res:NO2- res:SO2 res:NO3- res:CO32- res:HCO3- res:SCN- res:benzene', 'Picking the best drawing': 'best:N2O best:OCN- best:SCN- best:CO2 best:CS2' },
    angle: { 'Two regions': 'CO2 HCN', 'Three regions': 'BF3 H2CO SO2 O3', 'Four regions': 'CH4 CCl4', 'Four regions, some lone pairs': 'NH3 H2O PCl3 NF3 OF2 H2S PH3 CH3OH' },
    shape: { 'Two or three regions': 'CO2 BF3 SO2', 'Four regions': 'CH4 NH3 H2O', 'Five regions': 'PCl5 SF4 ClF3 KrF2 Br3-', 'Six regions': 'SF6 BrF5 BrF4-' },
    polar: { 'Matching outer atoms': 'CO2 CS2 BF3 CCl4 PCl5 SF6', 'Mixed outer atoms': 'OCS CHCl3 CH2Cl2 H2CO', 'Lone pairs in the middle': 'H2O NH3 SO2 SF4 KrF2 BrF5 BrF3' },
    hybrid: { 'Two regions': 'CO2 HCN C2H2', 'Three regions': 'BF3 H2CO C2H4', 'Four regions': 'CH4 NH3 H2O CH3OH', 'Five and six regions': 'PCl5 SF6', 'A bigger molecule': 'NH2CH2COOH' },
    sigma: { 'Double bonds': 'sig:C2H4 sig:H2CO sig:CO2', 'Triple bonds': 'sig:N2 sig:C2H2 sig:HCN', 'Bigger molecules': 'sig:propene sig:acetone sig:acetonitrile sig:formamide' },
    mo: { 'Hydrogen and helium': 'mo:H2 mo:He2', 'Second-row molecules': 'mo:N2 mo:F2 mo:B2 mo:O2', 'Molecular ions': 'mo:O2+ mo:O2-' },
    line: { 'Carbon chains': 'line:butane line:isobutane', 'Double and triple bonds': 'line:butene line:propyne line:isoprene', 'Chains with oxygen': 'line:propanol line:butanone', 'Rings': 'line:cyclohexane line:benzene line:toluene line:vanillin' },
    forces: { 'Naming the forces': 'imf:H2O|H2O imf:CH4|CH4 imf:HCl|HCl imf:NH3|H2O imf:H2CO|H2O imf:CH3OCH3|CH3OCH3 imf:CO2|CH4 imf:Na+|H2O', 'Boiling points': 'bp:H2O|H2S bp:F2|Cl2 bp:HF|HCl bp:C2H6|CH3NH2 bp:CH4|CCl4 bp:CHCl3|CCl4 bp:HCl|HBr bp:CH3CH2OH|CH3OCH3', 'Ranking three': 'boil:CH4|H2S|H2O boil:C2H6|CH3OCH3|CH3CH2OH boil:F2|Cl2|CCl4 boil:HCl|HBr|HF', 'Polar parts': 'grease:octanol grease:lauric grease:ibuprofen grease:ascorbic grease:lactic', 'What dissolves': 'dis:NH3|CH4 dis:CH3CH2OH|CCl4 dis:urea|butane dis:CH3OH|C2H6' },
    motion: { 'Temperature and speed': 'kmt:energy kmt:speed kmt:race', 'Gas pressure': 'kmt:squeeze', 'Changing state': 'kmt:melt kmt:cool kmt:boil' },
    mole: { 'Moles of molecules': 'mol:H2O mol:CO2 mol:CH4 mol:NH3 mol:C6H12O6', 'Moles of ionic solids': 'mol:NaCl mol:CaCO3' },
    crack: { 'Simplest formulas': 'emp:rust emp:ethanol', 'Full formulas': 'emp:peroxide emp:benzene emp:glucose emp:butane emp:phos emp:caffeine' },
    molar: { 'Molarity': 'sol:0.50 sol:0.25 sol:2.0 sol:1.5 sol:0.75' },
    types: { 'Balancing': 'bal:H2O bal:NH3 bal:CO2 bal:Al2O3', 'Mixing solutions': 'type:agcl type:pbi type:baso type:neut type:salt', 'Oxidation numbers': 'type:burn type:zinc' },
    grams: { 'Two elements join': 'gg:H2O gg:NH3 gg:NaCl', 'Metals and oxygen': 'gg:MgO gg:Al2O3 gg:Fe2O3', 'Burning fuel': 'gg:C2H6 gg:CO2' },
    recipe: { 'Two elements join': 'rx:H2O rx:NaCl rx:NH3 rx:AlCl3', 'Metals and oxygen': 'rx:MgO rx:K2O rx:Al2O3 rx:Fe2O3', 'Burning fuel': 'rx:CO2 rx:C2H6' },
    energy: { 'Small molecules': 'en:HCl en:HF en:H2O en:NH3', 'Carbon compounds': 'en:CH3Cl en:C2H6 en:CH3OH', 'Running it backward': 'en:split en:unwater' },
    final: { 'Resonance': 'res:NO2- res:NO3- res:CO32-', 'Shapes and best drawings': 'vs:BCl3|NCl3 best:N2O best:OCN- best:SCN-', 'Bond energy': 'en:H2O en:NH3 en:C2H6 en:CH3Cl en:unwater', 'Bigger molecules': 'big:uracil big:thymine big:adenine big:alanine big:urea', 'Limiting reactants': 'rx:K2O rx:Al2O3 rx:Fe2O3 rx:MgO', 'Light': 'ph:violet ph:red ph:freq ph:long ph:back', 'Molecules from life': 'big:cytosine big:dopamine big:serotonin big:acetaminophen big:aspirin big:caffeine big:capsaicin' }
  };
  if (root.PACK) Object.assign(IDEAS, root.PACK.ideas); // chapters 12 and up
  const DAY = 864e5, GAP = 2, SIZE = 4, DRILL = 10, slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-'), rnd = n => Math.floor(Math.random() * n);
  const ALL = {}, BYKEY = {}, OF = {}; // idea by id, ideas by problem, ideas by level
  const add = (lv, o) => { OF[lv] = Object.entries(o).map(([name, ks]) => { const I = ALL[`${lv}/${slug(name)}`] = { id: `${lv}/${slug(name)}`, lv, name, core: ks.split(' '), keys: [...new Set([...ks.split(' '), ...((root.IDEA_MORE || {})[`${lv}/${slug(name)}`] || [])])] }; I.keys.forEach(k => (BYKEY[k] = BYKEY[k] || []).push(I)); return I; }); }; Object.entries(IDEAS).forEach(([lv, o]) => add(lv, o)); // chain.js adds its own

  /* Which idea does this problem teach? The same molecule can teach different things in different levels, so say which level. */
  function idea(key, lv) {
    const L = BYKEY[key]; if (L) return L.find(i => i.lv === lv) || L.find(i => i.lv !== 'final') || L[0];
    const q = /^q:([\d.]+)\//.exec(key), s = q && root.READ && root.READ.SECTIONS.find(x => x.n === q[1]); if (s) return ALL['§' + s.n] = ALL['§' + s.n] || { id: '§' + s.n, lv: '', name: s.t, keys: s.keys.filter(k => k.startsWith('q:')) };
    return { id: key, lv: '', name: '', keys: [key] };
  }
  const of = lv => OF[lv] || [], rung = (know, id) => (know[id] || { r: 0 }).r;

  /* One problem on this idea. New ideas start with the easiest, well-known ones get the hardest. diff(key) says how hard it is. */
  function example(I, know, diff, used = [], easier = false) {
    const last = (know[I.id] || {}).k, ks = [...(know[I.id] || easier || !I.core || I.core.every(k => used.includes(k)) ? I.keys : I.core)].sort((a, b) => diff(a) - diff(b)), at = easier ? 0 : [0, .55, 1, 1][rung(know, I.id)], score = k => Math.abs(ks.indexOf(k) / Math.max(1, ks.length - 1) - at) + Math.random() * .45 + (k === last ? .5 : 0);
    const free = ks.filter(k => !used.includes(k)); return free.map(k => [score(k), k]).sort((a, b) => a[0] - b[0]).map(x => x[1])[0];
  }
  const mix = ks => { const L = ks.slice(), out = []; while (L.length) { const i = L.findIndex(x => !out.length || x[1] !== out[out.length - 1][1]); out.push(...L.splice(Math.max(0, i), 1)); } return out; }; // no idea twice in a row, if that can be helped

  /* The pills for one round of a level: every idea once, more on the shakiest ones, easy to hard, ending on the level's last problem. */
  function plan(level, know, diff, now = Date.now()) {
    const L = of(level.id), out = [], used = [level.boss], due = i => (know[i.id] || { due: 0 }).due - now, need = L.slice().sort((a, b) => rung(know, a.id) - rung(know, b.id) || due(a) - due(b)), add = i => { const k = example(i, know, diff, used); if (!k) return false; used.push(k); out.push([k, i.id]); return true; };
    if (level.most) need.length = Math.min(need.length, level.most); need.forEach(add); for (let r = 0; out.length < SIZE && r < 6; r++) need.forEach(i => { if (out.length < SIZE) add(i); });
    return [...mix(out.sort((a, b) => diff(a[0]) - diff(b[0]))).map(x => x[0]), level.boss];
  }

  /* The same for Guided: ideas you're still learning come up twice, spaced apart, with a harder problem the second time. */
  function drill(level, know, diff, now = Date.now()) {
    const L = of(level.id), used = [level.boss], due = i => (know[i.id] || { due: 0 }).due - now, need = L.slice().sort((a, b) => rung(know, a.id) - rung(know, b.id) || due(a) - due(b)); if (level.most) need.length = Math.min(need.length, level.most);
    const pass = (ideas, step) => ideas.map(i => { const at = Math.min(3, rung(know, i.id) + step), k = example(i, at && step ? { ...know, [i.id]: { ...(know[i.id] || {}), r: at } } : know, diff, used); if (k) used.push(k); return k && [k, i.id]; }).filter(Boolean).sort((a, b) => diff(a[0]) - diff(b[0]));
    const first = pass(need, 0), end = idea(level.boss, level.id).id, shaky = need.filter(i => rung(know, i.id) < 2 && i.id !== end), out = [...first]; let more = pass(shaky.slice(0, Math.max(0, DRILL - first.length)), 1); for (let r = 0; out.length + more.length < SIZE && r < 6; r++) more = more.concat(pass(need.slice(0, SIZE - out.length - more.length), 1));
    while (more.length) { const last = out[out.length - 1], i = more.findIndex(x => !last || x[1] !== last[1]); out.push(...more.splice(Math.max(0, i), 1)); } // not right after the same idea, if that can be helped
    const F = facts(level, know, now); F.forEach((k, n) => out.splice(Math.min(out.length, first.length + n * 3), 0, [k, '§'])); return [...out.map(x => x[0]), level.boss];
  }
  /* Which sections' quick questions go with a level, and which of them to ask this time: one, or two when a level covers more than four sections. */
  const FACTS = {}; const num = n => { const [a, b] = n.split('.'); return +a * 100 + +b; };
  function facts(level, know, now = Date.now()) {
    const S = (FACTS[level.id] || []).filter(n => rung(know, '§' + n) < 2 || know['§' + n].due <= now).sort((a, b) => rung(know, '§' + a) - rung(know, '§' + b) || (know['§' + a] || { due: 0 }).due - (know['§' + b] || { due: 0 }).due);
    return S.slice(0, (FACTS[level.id] || []).length > 4 ? 2 : 1).map(n => { const ks = ALL['§' + n].keys, last = (know['§' + n] || {}).k; return ks.find(k => k !== last) || ks[0]; });
  }

  /* You finished a problem. clean: right the first time. exam: in Exam mode. hold: right, but you asked for another like it, so it stays where it is and comes back tomorrow. */
  function mark(know, id, { clean, exam, key, hold, now = Date.now() }) {
    const o = know[id] || { r: 0, n: 0, m: 0 }, r = clean && hold ? o.r : clean ? exam ? 3 : Math.max(o.r, Math.min(2, o.r + 1)) : Math.max(0, o.r - 1), again = clean && o.r === 3 && o.gap ? Math.min(30, o.gap * 2) : 0, gap = clean ? hold ? 1 : again || [1, 1, 3, 7][r] : .5;
    return know[id] = { r, n: (o.n || 0) + 1, m: (o.m || 0) + (clean ? 0 : 1), k: key, gap, due: now + gap * DAY };
  }

  /* You missed one. Returns the extra pill, where it goes, and a breather to put in front of it if nothing else is waiting. */
  function extra(I, key, know, diff, queue, lv) {
    const same = example(I, know, diff, [key, ...queue], true) || key, others = of(lv).filter(i => i.id !== I.id); let breather = null;
    if (!queue.length && others.length) breather = example(others[rnd(others.length)], know, diff, [key, same]);
    return { key: same, at: Math.min(GAP, queue.length), breather };
  }

  /* On a roll or struggling? Trade the next pill for a harder or easier one on the same idea. */
  function tune(key, lv, know, diff, dir, used) {
    const I = idea(key, lv), ks = I.keys.filter(k => k !== key && !used.includes(k) && (dir > 0 ? diff(k) > diff(key) : diff(k) < diff(key))).sort((a, b) => (diff(a) - diff(b)) * dir); return ks[0] || null;
  }
  const due = (know, now = Date.now()) => Object.keys(know).filter(id => ALL[id] && know[id].due <= now).sort((a, b) => know[a].due - know[b].due);
  const review = (know, diff, n = 6, now) => { const used = []; return due(know, now).slice(0, n).map(id => { const k = example(ALL[id], know, diff, used); if (k) used.push(k); return k; }).filter(Boolean); };

  if (root.READ) root.READ.SECTIONS.forEach(s => { const k = s.keys.find(x => x.startsWith('q:')); if (k) idea(k); });
  if (root.READ) root.READ.SECTIONS.filter(s => ALL['§' + s.n]).forEach(s => { const V = root.DATA.LEVELS.filter(l => l.sec), C = V.filter(l => l.sec.split('.')[0] === s.n.split('.')[0]), l = C.find(x => x.id === { '8.1': 'gaslaw', '10.5': 'solids' }[s.n]) || C.find(x => x.sec === s.n) || C.filter(x => num(x.sec) <= num(s.n)).pop() || C[0]; if (l) (FACTS[l.id] = FACTS[l.id] || []).push(s.n); });
  root.COACH = { IDEAS, ALL, FACTS, add, of, idea, rung, example, plan, drill, facts, mark, extra, tune, due, review };
})(globalThis);
