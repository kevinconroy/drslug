/* Dr. Slug’s Chemistry: screens, board, drawing and scoring. Chemistry is in chem.js, content in data.js and atoms.js, saving in save.js. */
{
  const { ELEMENTS: EL, LEVELS, PARTS, SKILLS, TIERS, BOOK, COMPOUNDS } = DATA, { SECTIONS } = READ, C = CHEM, $ = id => document.getElementById(id);
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = d => { d = (d + Math.PI) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI; return d - Math.PI; };

  const item = k => k.includes(':') ? CARDS.get(k) : C.get(k), how = p => p.t || (p.quiz ? 'quiz' : p.k); // what a key stands for, and how a step plays

  /* ---------- saved progress ---------- */
  const S = SAVE.load(), save = () => SAVE.write(S);
  const calm = () => S.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- small drawings ---------- */
  const STAR = '<svg viewBox="0 0 24 24" class="CLS"><path d="M12 2.2l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.400l-6.100 3.400 1.400-6.800L2.200 9.300l6.900-.8z"/></svg>';
  const stars = n => [0, 1, 2].map(i => STAR.replace('CLS', i < n ? 'on' : '')).join('');
  const SND = on => `<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/>${on ? '<path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>' : '<path d="M17 10l4 4M21 10l-4 4"/>'}</svg>`;
  BOARD.mount($('slate'));
  CAMPUS.paint($('view')); SLUG.mount({ hero: $('slugHero'), track: $('slugTrack') }); POSE.calm = calm; IDLE.streak = () => G ? G.chain : 0; IDLE.music = () => S.music; TUTOR.mount($('play'));
  const diff = k => item(k).d, mode2 = t => t === 2 ? 2 : 0; // Guided is 0, Exam is 2. Older saves may hold other numbers.
  const paintSound = () => { const on = S.sound || S.music; ['mapSound', 'playSound'].forEach(i => { $(i).innerHTML = SND(on); $(i).setAttribute('aria-pressed', on); }); $('oSound').checked = S.sound; $('oMusic').checked = S.music; SFX.set(S.sound); SFX.music(S.music); }; let heard = null;
  ['mapSound', 'playSound'].forEach(i => $(i).onclick = () => { if (S.sound || S.music) { heard = [S.sound, S.music]; S.sound = S.music = false; } else [S.sound, S.music] = heard || [true, true]; save(); paintSound(); SFX.play('tap'); groove(); });
  const groove = () => { if (S.music && G) POSE.act('headphones', { ms: 2900, loops: 2 }); }; // he hears it too
  addEventListener('pointerdown', () => SFX.wake(), true);
  addEventListener('keydown', () => SFX.wake(), true);

  /* ---------- map ---------- */
  const bestOf = id => { const s = S.stars[id] || []; let t = -1; s.forEach((v, i) => { if (v) t = i; }); return { t, n: t < 0 ? 0 : s[t] }; };
  /* Suggest from the furthest level finished: repeat it if it was shaky, else move on. Skipped levels come back at the end. */
  const KEEP = ['did', 'seed', 'write', 'wrote', 'sig', 'part', 'rev', 'mode', 'name', 'skills', 'pool', 'n', 'keys', 'of', 'score', 'chain', 'got', 'max', 'by', 'missed', 'solved', 'angN', 'rules', 'off', 'sec', 'again', 'brk', 'debt', 'log', 'ids', 'left0', 'cleared', 'first', 'kind'];
  function park() { // save the round so closing the page doesn't lose it
    if (!G || G.won || G.guest) return; const s = G.pi >= 0 && G.phs && G.at0 ? leaving() : null; S.run = { ...Object.fromEntries(KEEP.map(k => [k, G[k]])), ...(s ? { ...s.tot, part: { ...G.part, [G.key]: s.part } } : {}) }; S.run.lv = G.lv && G.lv.id; S.run.tier = G.tierN; S.run.left = [G.key, ...G.queue]; save();
  }
  const real = k => typeof k === 'string' && !!(k.includes(':') ? CARDS.has(k) : COMPOUNDS[k]), runOK = r => !!r && Array.isArray(r.left) && r.left.length > 0 && r.left.every(real) && Array.isArray(r.keys) && r.keys.every(real) && r.mode !== 'rush' && (r.lv ? r.lv === 'chain' || LEVELS.some(l => l.id === r.lv) : typeof r.name === 'string'); // a save from an older version may name things that are gone
  const mend = r => { if (!r) return null; ['left', 'keys', 'missed', 'pool'].forEach(k => { if (Array.isArray(r[k])) r[k] = r[k].filter(real); }); if (r.did) r.did = Array.isArray(r.did) ? r.did.filter(x => x && real(x.key)) : []; return runOK(r) ? r : null; }; S.run = mend(S.run);
  const titleOf = lv => lv.n ? `${lv.n}. ${lv.name}` : lv.name;
  function resume() { const r = S.run, lv = r.lv === 'chain' ? CHAIN.LEVEL : LEVELS.find(l => l.id === r.lv); start({ mode: r.mode, name: lv ? titleOf(lv) : r.name, skills: r.skills, pool: r.pool, n: r.n, keys: r.keys, tier: mode2(r.tier), lv }, r); }
  const NAME = { read: 'Reading', paper: 'On paper', link: 'Chain mode', count: 'Electron count', build: 'Structure', ...Object.fromEntries(SKILLS.map(s => [s.k, s.name])), flip: 'Resonance', energy: 'Bond energy', orbit: 'Sigma and pi', line: 'Line drawings', paint: 'Polar parts', hbond: 'Hydrogen bonds', force: 'Forces', react: 'Reactions', light: 'Light', atom: 'Atoms', level: 'Energy levels', config: 'Orbitals', trend: 'Trends', ion: 'Ions', pull: 'Bond polarity', name: 'Names', mo: 'Molecular orbitals', heat: 'Motion', unit: 'Measuring', mole: 'Moles', formula: 'Formulas', conc: 'Solutions', type: 'Reaction types', ...(globalThis.PACK ? PACK.skills : {}) };
  function record(box, dark) {
    const ks = Object.keys(NAME).filter(k => k !== 'paper' && S.stats[k] && S.stats[k][1]); // older versions had you grade your own paper
    if (!ks.length) return box.innerHTML = '<p>Play a level and your score for each skill shows up here.</p>';
    const tr = Object.keys(S.tricky).filter(k => k.includes(':') ? CARDS.has(k) : COMPOUNDS[k]);
    box.innerHTML = `<div class="rec">${ks.map(k => { const [a, b] = S.stats[k]; return `<div><span>${NAME[k]}</span><i style="--w:${Math.round(100 * a / b)}%"></i><span>${a} of ${b}</span></div>`; }).join('')}</div>` +
      (tr.length ? `<p style="margin:14px 0 10px">Missed so far: ${tr.map(k => item(k).html).join(', ')}</p><button class="big" id="redo">${tr.length > 12 ? 'Practice 12 of these' : `Practice these ${tr.length}`}</button>` : '<p style="margin-top:12px">No misses left to fix.</p>');
    if ($('redo')) $('redo').onclick = () => start({ mode: 'review', name: 'Missed ones', keys: tr.slice(0, 12), skills: skillsFromTricky(tr), tier: 0 });
  }
  const skillsFromTricky = tr => { const s = new Set(['lone']); tr.forEach(k => (S.tricky[k] || []).forEach(x => SKILLS.some(q => q.k === x) && s.add(x))); return [...s]; };
  function paintMap() {
    const V = NEXT.level(S), nx = V.lv, D = NEXT.due(S), fresh = NEXT.form(S).fresh, go = (id, t, why = '') => { $(id).innerHTML = `<span>${t}</span>${why ? `<small>${why}</small>` : ''}`; };
    const r = runOK(S.run) ? S.run : null, rl = r && r.lv && LEVELS.find(l => l.id === r.lv);
    const names = D.names.slice(0, 2).join(', ') + (D.names.length > 2 ? ' and more' : ''), rev = () => $('goDue').click(), first_ = !r && NEXT.home(S) === 'due'; // after a break, a quick review comes before anything new
    if (r) go('goPlay', `Continue ${rl ? `level ${rl.n}: ${rl.name}` : r.name === 'Lewis structures' ? r.name : r.name.toLowerCase()}`, `${r.left.length} left in the tube`); else if (first_) go('goPlay', `Quick review: ${Math.min(6, D.ids.length)} ideas`, `Warm up with ${names}`); else go('goPlay', `Play level ${nx.n}: ${nx.name}`, fresh ? '' : V.why); $('goPlay').onclick = r ? resume : first_ ? rev : () => sheet(nx);
    $('goNext').hidden = !(first_ || r && r.lv !== nx.id); go('goNext', `Level ${nx.n}: ${nx.name}`, V.why); $('goNext').onclick = () => sheet(nx);
    const row = l => { const b = bestOf(l.id);
      return `<li><button data-l="${l.id}" class="${l === nx ? 'next' : ''}"><span class="n">${l.n}</span><span><b>${l.name}</b><small>${l.teach}</small></span><span><span class="stars" role="img" aria-label="${b.n} of 3 stars">${stars(b.n)}</span>${b.t > 1 ? '<em>Exam</em>' : ''}</span></button></li>`; };
    const open = new Set([...$('trail').querySelectorAll('details[open]')].map(d => d.dataset.p)), first = !$('trail').children.length;
    $('trail').innerHTML = PARTS.map(p => { const ls = p.ids.map(i => LEVELS.find(l => l.id === i)), got = ls.reduce((s, l) => s + bestOf(l.id).n, 0);
      return ls.length < 2 ? `<ol class="trail solo">${ls.map(row).join('')}</ol>` : `<details data-p="${p.name}" ${(first ? DESK.matches || ls.includes(nx) : open.has(p.name) || ls.includes(nx)) ? 'open' : ''}><summary><span><b>${p.name}</b><small>${p.what}</small></span><span class="tally">${STAR.replace('CLS', 'on')}${got} of ${3 * ls.length}</span></summary><ol class="trail">${ls.map(row).join('')}</ol></details>`; }).join('');
    const top = LEVELS.filter(l => bestOf(l.id).n).pop(), skipped = top ? LEVELS.slice(0, top.n).filter(l => !bestOf(l.id).n) : []; $('goBack').hidden = !skipped.length || skipped[0] === nx; if (skipped.length) { $('goBack').textContent = `You skipped ${skipped.length === 1 ? 'one' : skipped.length}. Try level ${skipped[0].n}: ${skipped[0].name}`; $('goBack').onclick = () => sheet(skipped[0]); }
    $('trail').querySelectorAll('button').forEach(b => b.onclick = () => sheet(LEVELS.find(l => l.id === b.dataset.l)));
    $('goChain').hidden = !S.chainOn; { const E = NEXT.exam(S), Rd = NEXT.read(S), tip = (id, t) => { $(id).querySelector('small').textContent = t; }; $('goExS').textContent = S.exam || Object.values(S.mocks || {}).some(m => m.n && !m.done) ? 'Go back to your exam' : 'Midterms and the final';
      tip('goLewis', fresh ? 'Just build them' : `Next: ${NEXT.SAY[NEXT.lewis(S).kind]}${NEXT.lewis(S).tier ? ', in Exam' : ''}`); tip('goRead', fresh ? 'Quiz a section or chapter' : `Next: ${Rd.sec}, ${Rd.name}`); tip('goMatch', fresh ? 'Key words and facts' : `Next: ${NEXT.match(S).name}`); }
    { const n = D.ids.length; $('goDue').hidden = !n || first_; go('goDue', `Quick review: ${n === 1 ? 'one idea' : `${Math.min(6, n)} ideas`} to refresh`, names); }
    record($('record'));
$('book').innerHTML = BOOK.map(c => { const l = secs(c.n), got = l.filter(s => bestOf(secId(s)).n).length; return `<li class="${l.length ? 'live' : 'no'}">${l.length ? `<button data-c="${c.n}">` : '<div>'}<span class="num">${c.n}</span><span><b>${c.name}</b><small>${l.length ? `${l.length} section${l.length > 1 ? 's' : ''}${got ? `, ${got} quizzed` : ''}` : 'Not in the game yet'}</small></span>${l.length ? '</button>' : '</div>'}</li>`; }).join('');
    $('book').querySelectorAll('button').forEach(b => b.onclick = () => { S.readCh = +b.dataset.c; readList(); });
  }

  /* ---------- start card: pick content, skills, help ---------- */
  const seg = (name, opts, val) => opts.map((o, i) => `<label><input type="radio" name="${name}" id="${name}${i}" value="${i}" ${i === val ? 'checked' : ''}><span>${o.name}<small>${o.what || ''}</small></span></label>`).join('');
  const tierSeg = (val, what) => [0, 2].map(v => `<label><input type="radio" name="tier" id="tier${v}" value="${v}" ${v === val ? 'checked' : ''}><span>${TIERS[v].name}<small>${what && what[v] || TIERS[v].what}</small></span></label>`).join('');
  const rungs = r => `<i class="rg" role="img" aria-label="${['New', 'Right once in Guided', 'Right twice in Guided', 'Right in Exam'][r]}">${[0, 1, 2].map(i => `<b class="${i < r ? 'on' : ''}"></b>`).join('')}</i>`;
  const factRow = lv => { const F = COACH.FACTS[lv.id]; if (!F) return ''; const r = Math.min(...F.map(n => COACH.rung(S.know, '§' + n))), some = F.length > 4 ? `${F[0]} to ${F[F.length - 1]}` : F.join(', ').replace(/, ([^,]*)$/, ' and $1'); return `<li>${rungs(r)}<span>Key facts from ${some}</span></li>`; };
  const album = () => { const all = Object.keys(CHAIN.MOLS), n = all.filter(k => S.found[k]).length; return `<details class="grp"><summary>Molecules you’ve made: ${n} of ${all.length}</summary><div class="lst album">${all.map(k => S.found[k] ? `<span title="${CHAIN.MOLS[k][1]}">${CHAIN.sub(k, 1)} <small>${CHAIN.MOLS[k][1]}</small></span>` : '').join('')}${n < all.length ? `<span class="more">${all.length - n} still to find</span>` : ''}</div></details>`; };
  const dress = n => { const h = $('shT'), d = document.createElement('div'); d.className = 'shTop'; h.before(d); d.innerHTML = '<svg class="shSlug" viewBox="0 0 200 180" aria-hidden="true"></svg>'; d.append(h); POSE.hero(d.firstChild, n, { loops: 2 }); }; // Dr. Slug, dressed for the topic
  function sheet(lv, mode) { // mode: from a link that asks for one
    LINKS.show(lv ? lv.id === 'chain' ? { page: 'chain' } : { page: 'level', lv: lv.id, mode } : { page: 'test' }, lv ? lv.n ? `Level ${lv.n}, ${lv.name}` : lv.name : 'Build a test');
    const T = S.test || { levels: (NEXT.test(S) || { levels: ['lone', 'multi', 'angle'] }).levels, skills: ['count', 'lone', 'angle'], tier: 2, n: 1 }, NS = [5, 10, 15, 20];
    const pk = lv && S.pick[lv.id], on = lv ? (pk ? pk.skills : lv.skills) : T.skills, top = lv && bestOf(lv.id), nt = lv && lv.n ? NEXT.tier(S, lv) : { why: '' }, tier = mode ? mode === 'exam' ? 2 : 0 : lv ? nt.why ? nt.tier : mode2(pk && pk.tier) : mode2(T.tier), weak = !lv && NEXT.test(S);
    $('sheetIn').innerHTML = `<h2 id="shT">${lv ? titleOf(lv) : 'Build a test'}</h2>` +
      (lv ? `<p>${lv.teach}</p>${forYou(nt.why)}${lv.bonus ? `<p><b>${lv.bonus}</b></p>` : ''}<div><h3>Clear the tube by getting each idea right</h3><ul class="ideas">${COACH.of(lv.id).map(i => `<li>${rungs(COACH.rung(S.know, i.id))}<span>${i.name}</span></li>`).join('')}${factRow(lv)}</ul></div>${lv.id === 'chain' ? album() : ''}<p class="lkR"><a href="${lv.url}">${lv.sec ? 'Read section ' + lv.sec : 'Open the book'}</a><button class="lkB" id="shLink">${LINKS.phone() ? 'Share this level' : 'Copy a link to this level'}</button></p>${MATCH.forLevel(lv.id).length ? `<div><h3>Warm up with Match up</h3><div class="warms">${MATCH.forLevel(lv.id).slice(0, 2).map(d => `<button class="warm" data-d="${d.id}">${d.name}</button>`).join('')}</div></div>` : ''}`
        : `<p>Pick your topics.</p>${weak ? `<p class="nxW"><b>Next for you</b>${weak.why} <button class="lkB" id="shWeak">Pick these</button></p>` : ''}<div><h3>Topics</h3><div id="pT">${PARTS.map(p => `<details class="grp" ${p.ids.some(i => T.levels.includes(i)) ? 'open' : ''}><summary>${p.name}</summary><div class="pick">${p.ids.map(i => LEVELS.find(l => l.id === i)).map(l => `<label><input type="checkbox" id="t_${l.id}" value="${l.id}" ${T.levels.includes(l.id) ? 'checked' : ''}><span>${l.n}. ${l.name}<small>${l.sec ? 'OpenStax ' + l.sec : 'A mix of everything'}</small></span></label>`).join('')}</div></details>`).join('')}</div></div>`) +
      (lv && lv.kind ? '' : `<div><h3>Skills to practice</h3>${lv ? '' : '<p style="margin:-4px 0 8px;font-size:15px">For Lewis structures and shapes.</p>'}<div class="pick" id="pS">${SKILLS.map(s => `<label><input type="checkbox" id="s_${s.k}" value="${s.k}" ${on.includes(s.k) ? 'checked' : ''}><span>${s.name}</span></label>`).join('')}</div></div>`) +
      `<div><h3>Mode</h3><div class="pick">${tierSeg(tier, lv && lv.modes)}</div></div>` +
      (lv ? '' : `<div><h3>How many compounds</h3><div class="pick four">${seg('num', NS.map(n => ({ name: n })), T.n)}</div></div>`) +
      `<p id="shErr" role="alert" hidden style="color:#9c2b17;font-weight:800">Pick at least one topic first.</p><div class="row"><button class="big" id="shGo">${lv ? 'Play' : 'Start test'}</button></div>`;
    dress(lv ? POSE.OUTFIT[lv.id] || 'beaker' : 'clipboard');
    const read = () => { const skills = $('pS') ? [...$('pS').querySelectorAll(':checked')].map(i => i.value) : [], t = +$('sheetIn').querySelector('[name=tier]:checked').value;
      if (lv) { S.pick[lv.id] = { skills, tier: t }; save(); } if (lv) return { lv, skills, tier: t, pool: [...lv.pool, lv.boss], name: titleOf(lv) };
      const levels = [...$('pT').querySelectorAll(':checked')].map(i => i.value), nn = $('sheetIn').querySelector('[name=num]:checked');
      if (!levels.length) { $('shErr').hidden = false; $('shErr').scrollIntoView({ block: 'nearest' }); return null; }
      S.test = { levels, skills, tier: t, n: nn ? +nn.value : T.n }; save();
      return { skills, tier: t, n: NS[S.test.n], pool: [...new Set(LEVELS.filter(l => levels.includes(l.id)).flatMap(l => [...l.pool, l.boss]))], name: 'Your test' }; };
    if (weak) $('shWeak').onclick = () => { $('pT').querySelectorAll('input').forEach(i => { i.checked = weak.levels.includes(i.value); if (i.checked) i.closest('details').open = true; }); SFX.play('tap'); };
    $('sheetIn').querySelectorAll('.warm').forEach(b => { b.onclick = () => { $('sheet').close(); $('match').classList.toggle('still', calm()); MATCH.open({ deck: b.dataset.d, level: lv }); }; });
    $('shGo').onclick = () => { const r = read(); if (!r) return; $('sheet').close();
      let keys;
      if (lv) keys = (r.tier === 0 && lv.id !== 'chain' ? COACH.drill : COACH.plan)(lv, S.know, diff);
      else { let p = shuffle(r.pool); while (p.length < r.n) p = p.concat(shuffle(r.pool)); keys = p.slice(0, r.n).sort((a, b) => item(a).d - item(b).d); }
      start({ ...r, mode: lv ? 'level' : 'test', keys }); };
    if ($('shLink')) $('shLink').onclick = e => { const x = $('sheetIn').querySelector('[name=tier]:checked'); LINKS.send(e.currentTarget, lv.id === 'chain' ? { page: 'chain' } : { page: 'level', lv: lv.id, mode: x && x.value === '2' ? 'exam' : '' }, titleOf(lv)); };
    if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0;
  }
  /* ---------- just Lewis structures ---------- */
  const { KINDS, ofKind } = NEXT; // js/next.js: the kinds of structure, and what to suggest
  const forYou = why => why ? `<p class="nxW"><b>Next for you</b>${why}</p>` : '', SGT = '<em class="sgT">Suggested</em>';
  function lewis(again) { // again: the same settings as last time
    LINKS.show({ page: 'lewis' }, 'Lewis structures');
    const N = NEXT.lewis(S), L = again && S.lewis && KINDS.some(k => k[0] === S.lewis.kind) ? { ...S.lewis, tier: mode2(S.lewis.tier) } : N, NS = [5, 10, 20], built = Object.keys(COMPOUNDS).filter(k => S.built[k]);
    $('sheetIn').innerHTML = `<h2 id="shT">Lewis structures</h2><p>Just building. Count the electrons, join the atoms, place every pair.</p>${forYou(N.why)}
      <div><h3>Which ones?</h3><div class="pick" id="lwK">${KINDS.map(([k, n, w], i) => `<label><input type="radio" name="lwk" value="${k}" ${k === L.kind ? 'checked' : ''}><span>${n}<small>${w}</small>${k === N.kind ? SGT : ''}</span></label>`).join('')}</div></div>
      <div><h3>Mode</h3><div class="pick">${tierSeg(L.tier)}</div></div>
      <div><h3>How many</h3><div class="pick one">${seg('num', NS.map(n => ({ name: n })), L.n)}</div></div>
      <div class="pick"><label><input type="checkbox" id="lwCount" ${L.count ? 'checked' : ''}><span>Count electrons first</span></label><label><input type="checkbox" id="lwCharge" ${L.charge ? 'checked' : ''}><span>Add formal charges</span></label></div>
      <details class="grp" id="lwOne"><summary>Or pick one to build</summary><p style="margin:8px 0">${built.length ? `${built.length} of ${Object.keys(COMPOUNDS).length} drawn right so far.` : 'Tap one and build it.'}</p><div class="chipset">${Object.keys(COMPOUNDS).sort((a, b) => C.get(a).d - C.get(b).d).map(k => `<button data-k="${k}" class="${S.built[k] ? 'got' : ''}" aria-label="${C.get(k).name}${S.built[k] ? ', drawn right' : ''}">${C.get(k).html}</button>`).join('')}</div></details>
      <div class="row"><button class="big" id="shGo">Start building</button></div>`;
    dress('molecule2');
    const read = () => { const v = n => $('sheetIn').querySelector(`[name=${n}]:checked`).value; S.lewis = { kind: v('lwk'), tier: +v('tier'), n: +v('num'), count: $('lwCount').checked, charge: $('lwCharge').checked }; save(); return S.lewis; };
    const go = (keys, l) => { $('sheet').close(); start({ mode: 'lewis', name: 'Lewis structures', kind: l.kind, keys, skills: [...(l.count ? ['count'] : []), 'lone', ...(l.charge ? ['charge'] : [])], tier: l.tier }); };
    $('shGo').onclick = () => { const l = read(), n = NS[l.n]; let p = shuffle(ofKind(l.kind)); p.sort((a, b) => !!S.built[a] - !!S.built[b]); while (p.length < n) p = p.concat(shuffle(ofKind(l.kind))); go(p.slice(0, n).sort((a, b) => C.get(a).d - C.get(b).d), l); };
    $('sheetIn').querySelectorAll('.chipset button').forEach(b => b.onclick = () => go([b.dataset.k], read()));
    if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0;
  }

  /* ---------- I just read... : a quiz for any section or chapter ---------- */
  const secs = ch => SECTIONS.filter(s => s.ch === ch), secId = s => '§' + (s.n || s);
  function find(q) { // "4.4", "chapter 4", "i just read about resonance"
    q = q.toLowerCase(); const num = q.match(/\b(\d{1,2}\.\d)\b/); if (num) return SECTIONS.filter(s => s.n === num[1]); const ch = q.match(/\bch(?:apter|\.)?\s*(\d{1,2})\b/) || q.match(/^\s*(\d{1,2})\s*$/); if (ch) return secs(+ch[1]);
    const skip = /^(i|just|read|the|a|an|on|about|of|and|section|sections|chapter|we|did|finished|quiz|me|for|to|in|my)$/, w = q.split(/[^a-z0-9₀-₉-]+/).filter(x => x && !skip.test(x)).map(x => x.length > 4 ? x.replace(/(ing|ies|es|s)$/, '') : x); if (!w.length) return null; const all = SECTIONS.filter(s => w.every(x => s.words.includes(x))); return all.length ? all : SECTIONS.filter(s => w.some(x => x.length > 3 && s.words.includes(x)));
  }
  function readList(q = '') {
    LINKS.show({ page: 'read' }, 'I just read');
    $('sheetIn').innerHTML = `<h2 id="shT">What did you just read?</h2><p>Pick a section or a whole chapter of Atoms First, and play a level built from it.</p>${NEXT.form(S).fresh ? '' : (R => `<p class="nxW"><b>Next for you</b>${R.why} <button class="lkB" id="rdNx">Open ${R.sec}, ${R.name}</button></p>`)(NEXT.read(S))}<input type="search" id="rdQ" placeholder="Try 4.4, chapter 3 or resonance" aria-label="Search sections" autocomplete="off" value=""><div id="rdL"></div>`;
    dress('reading'); if ($('rdNx')) $('rdNx').onclick = () => readSheet(SECTIONS.find(s => s.n === NEXT.read(S).sec));
    const btn = s => { const b = bestOf(secId(s)); return `<button class="secb" data-n="${s.n}"><b>${s.n}</b><span>${s.t}</span><span class="stars" role="img" aria-label="${b.n} of 3 stars">${stars(b.n)}</span></button>`; };
    const paint = q => { const hit = q.trim() ? find(q) : null; $('rdL').innerHTML = hit ? hit.length ? hit.map(btn).join('') : '<p>Nothing matches. Try a section number, like 4.4.</p>' : BOOK.map(c => { const l = secs(c.n); if (!l.length) return ''; const b = bestOf(secId(c.n)); return `<details class="grp" ${S.readCh === c.n ? 'open' : ''}><summary>${c.n}. ${c.name}</summary>${l.length > 1 ? `<button class="secb all" data-ch="${c.n}"><b>All</b><span>The whole chapter</span><span class="stars" role="img" aria-label="${b.n} of 3 stars">${stars(b.n)}</span></button>` : ''}${l.map(btn).join('')}</details>`; }).join('') + (gone => gone.length ? `<p style="font-size:14px">Chapters ${gone[0]} to ${gone[gone.length - 1]} aren’t in the game yet.</p>` : '')(BOOK.filter(c => !secs(c.n).length).map(c => c.n));
      $('rdL').querySelectorAll('button').forEach(b => b.onclick = () => readSheet(b.dataset.ch ? +b.dataset.ch : SECTIONS.find(s => s.n === b.dataset.n))); };
    $('rdQ').value = q; paint(q); $('rdQ').oninput = e => paint(e.target.value); if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0; const here = !q && $('rdL').querySelector('details[open]'); if (here) here.scrollIntoView({ block: 'start' });
  }
  const label = k => k.startsWith('q:') ? 'Quick questions' : k.includes(':') ? '' : 'Structures to draw';
  function readSheet(s, mode) {
    LINKS.show({ page: 'read', sec: typeof s === 'number' ? String(s) : s.n, mode }, typeof s === 'number' ? `Chapter ${s}` : `${s.n}, ${s.t}`);
    const whole = typeof s === 'number', L = whole ? secs(s) : [s], title = whole ? `Chapter ${s}` : s.n, name = whole ? BOOK.find(c => c.n === s).name : s.t, id = secId(whole ? s : s.n), pk = S.pick[id], nr = NEXT.read(S), tier = mode ? mode === 'exam' ? 2 : 0 : nr.sec === s.n && nr.tier ? nr.tier : mode2(pk && pk.tier), keysN = new Set(L.flatMap(x => x.keys)).size, NS = [5, 10].filter((n, i) => !i || keysN > 5); S.readCh = whole ? s : s.ch;
    const kinds = [...new Set(L.flatMap(x => x.keys).map(label).filter(Boolean))], hands = L.flatMap(x => x.keys).some(k => k.includes(':') && !k.startsWith('q:'));
    $('sheetIn').innerHTML = `<button class="backb" id="rdBack">All sections</button><h2 id="shT">${title}<small class="sub2">${name}</small></h2><p>${[...(hands ? ['Hands-on steps'] : []), ...kinds].join(', ').toLowerCase().replace(/^./, c => c.toUpperCase())}.${whole ? ' A mix from every section.' : ` <a href="${s.url}" target="_blank" rel="noopener">Read ${s.n} again</a>`}</p>
      <div><h3>Mode</h3><div class="pick">${tierSeg(tier)}</div></div>${NS.length > 1 ? `<div><h3>How long</h3><div class="pick">${seg('num', [{ name: 'Quick check', what: '5 rounds' }, { name: 'Full drill', what: '10 rounds' }], 0)}</div></div>` : ''}
      <p class="lkR"><button class="lkB" id="shLink">${LINKS.phone() ? 'Share this quiz' : 'Copy a link to this quiz'}</button></p><div class="row"><button class="big" id="shGo">Quiz me</button></div>`;
    dress('reading');
    $('shLink').onclick = e => LINKS.send(e.currentTarget, { page: 'read', sec: whole ? String(s) : s.n }, `${title} ${name}`);
    $('rdBack').onclick = () => readList(); $('shGo').onclick = () => { const t = +$('sheetIn').querySelector('[name=tier]:checked').value, nn = $('sheetIn').querySelector('[name=num]:checked'), n = nn ? NS[+nn.value] : 5; S.pick[id] = { skills: [], tier: t }; save();
      const bags = shuffle(L.map(x => { const q = shuffle(x.keys.filter(k => k.startsWith('q:'))), r = shuffle(x.keys.filter(k => !k.startsWith('q:'))), o = []; while (q.length || r.length) { if (r.length) o.push(r.pop()); if (r.length) o.push(r.pop()); if (q.length) o.push(q.pop()); } return whole ? shuffle(o) : o; })), keys = []; // take turns, so every section gets its share
      for (let i = 0; keys.length < n && bags.some(b => b.length); i++) { const b = bags[i % bags.length]; if (b.length) { const k = b.shift(); if (!keys.includes(k)) keys.push(k); } }
      $('sheet').close(); start({ mode: 'book', name: title + (whole ? '' : ' ' + name), sec: whole ? String(s) : s.n, keys: keys.sort((a, b) => item(a).d - item(b).d), skills: [...new Set(L.flatMap(x => x.skills))], tier: t }); };
    if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0;
  }
  $('goLewis').onclick = lewis; $('goChain').onclick = () => sheet(CHAIN.LEVEL); $('goRead').onclick = () => readList();
  $('goTest').onclick = () => sheet(null); $('goShape').onclick = () => { LINKS.show({ page: 'vsepr' }, 'Molecule shapes'); VSEPR.open(); }; $('goMatch').onclick = () => { LINKS.show({ page: 'match' }, 'Match up'); $('match').classList.toggle('still', calm()); MATCH.open(); }; $('goExam').onclick = () => { LINKS.show({ page: 'exam' }, 'Practice exam'); EXAM.open(); };
  const gone = () => { if (!G && !document.querySelector('dialog[open]') && !$('map').hidden) LINKS.show(null); }; $('sheet').addEventListener('close', gone); // closed a card without starting anything
  VSEPR.init({ S, save, calm, sfx: (n, v) => SFX.play(n, v), closed: () => { if (!G) paintMap(); gone(); }, at: (o, n) => LINKS.show(o, n), play: id => sheet(LEVELS.find(l => l.id === id)), paint: (...a) => paint3(...a) });
  MATCH.init({ closed: gone, S, save, nudge: SAVE.nudge, calm, sfx: (n, v) => SFX.play(n, v), play: lv => sheet(lv) });
  EXAM.init({ side: SAVE.side, app: SAVE.APP, S, save, nudge: SAVE.nudge, diff, sfx: (n, v) => SFX.play(n, v), closed: () => { if (!G) paintMap(); gone(); }, share: (b, o, n) => LINKS.send(b, o, n), phone: LINKS.phone, seeded: (n, fn) => seeded(n, fn), quest: (key, seed, skills) => { // a problem as it reads on paper, with the numbers its seed gives
    if (!real(key)) return null; const it = item(key), was = G; return seeded(seed, () => { const z = it.card ? it.make() : null; let phs = z && z.phases; if (!z) { G = { skills, tierN: 2, tier: TIERS[2], mode: 'exam' }; try { phs = phases(it); } finally { G = was; } } return PAPER.of(key, { phases: phs, card: z, skills }); }); },
    calm, at: (o, n) => LINKS.show(o, n), play: lv => sheet(LEVELS.find(l => l.id === lv)), match: deck => { $('match').classList.toggle('still', calm()); MATCH.open({ deck }); }, more: SAVE.more, ask: SAVE.askMore,
    fix: ids => { const used = [], own = {}, keys = [0, 1].flatMap(n => ids.map(id => { const k = COACH.example(COACH.ALL[id], S.know, diff, used, !n); if (k) { used.push(k); own[k] = id; } return k; })).filter(Boolean); start({ mode: 'review', name: 'What you missed', keys, ids: own, skills: ['lone', 'charge', 'shape'], tier: 0 }); } });
  $('goDue').onclick = () => { const r = COACH.review(S.know, diff); if (!r.length) return; const ids = {}; r.forEach(k => { ids[k] = COACH.due(S.know).find(id => COACH.ALL[id].keys.includes(k) && !Object.values(ids).includes(id)); }); start({ mode: 'review', name: 'Quick review', keys: r, skills: ['lone'], ids, tier: 0 }); };
  document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => b.closest('dialog').close());
  ['sheet', 'opts'].forEach(i => $(i).addEventListener('click', e => { if (e.target === $(i)) $(i).close(); }));
  { const I = globalThis.SLUG_INFO || { news: [] }, link = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(I.repo) ? I.repo : ''; $('aboutIn').innerHTML = I.news.map(([v, d, l]) => `<p style="margin-top:10px"><b>Version ${v}</b>, ${d}</p><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`).join('') + (link ? `<p style="margin-top:12px"><a href="${link}/issues/new/choose" target="_blank" rel="noopener">Report a mistake or share an idea</a></p>` : ''); $('about').querySelector('summary').textContent = `Version ${I.version}: what’s new`; }
  $('mapOpts').onclick = () => { $('oSlug').checked = S.race; $('oCalm').checked = S.calm; $('oRev').value = S.rev || 'all'; $('oPaper').value = S.paper || ''; $('oChain').checked = S.chainOn; $('tbRows').value = S.table.rows; $('tbInfo').value = S.table.info; $('tbTint').checked = S.table.tint; $('wipe').textContent = 'Erase my stars and record'; $('opts').showModal(); };
  $('oSound').onchange = e => { S.sound = e.target.checked; save(); paintSound(); SFX.play('good', 0); }; $('oMusic').onchange = e => { S.music = e.target.checked; save(); paintSound(); groove(); };
  $('tbRows').onchange = e => { S.table.rows = +e.target.value; save(); relay(); }; $('tbInfo').onchange = e => { S.table.info = e.target.value; save(); relay(); }; $('tbTint').onchange = e => { S.table.tint = e.target.checked; save(); relay(); };
  $('oSlug').onchange = e => { S.race = e.target.checked; save(); }; $('oCalm').onchange = e => { S.calm = e.target.checked; save(); }; $('oRev').onchange = e => { S.rev = e.target.value === 'all' ? undefined : e.target.value; save(); };
  $('oPaper').onchange = e => { S.paper = e.target.value || undefined; save(); }; $('oChain').onchange = e => { S.chainOn = e.target.checked; save(); paintMap(); };
  $('wipe').onclick = e => { if (e.target.textContent !== 'Tap again to erase') return e.target.textContent = 'Tap again to erase';
    SAVE.keep('erase', S); Object.assign(S, { stars: {}, best: {}, rush: 0, stats: {}, tricky: {}, pick: {}, built: {}, know: {}, past: [], match: {}, exams: [], run: null, wiped: Date.now() }); save(); paintMap(); e.target.textContent = 'Erased'; SAVE.tell('Erased. Changed your mind? It’s under Earlier saves.'); };

  /* ---------- game state ---------- */
  let G = null;                       // the run
  let B = { atoms: [], bonds: [] };   // the board
  let hist = [], nid = 1, D = null, fx = [], pops = [], arcs = null, A = null, M3 = null, ring = null, busy = false, sayT = 0;
  const cv = $('cv'); let g = cv.getContext('2d'), W = 0, H = 0, Z = { x: 0, y: 0, w: 0, h: 0 }, L = 80, PR = 1, K = 1; // K: how much the board is enlarged. Positions on the board are in unenlarged pixels.
  const DESK = matchMedia('(min-width:1000px) and (min-height:521px)');

  function start(o, r) {
    setTimeout(() => ['thumbsup', 'scratch', 'cheer', 'soot', 'pointer', 'magnifier'].forEach(POSE.load), 300); // the ones you'll see beside the board
    G = { ...o, tierN: mode2(o.tier), tier: TIERS[mode2(o.tier)], again: {}, brk: {}, part: {}, debt: {}, log: {}, ids: o.ids || null, left0: o.keys.length, cleared: 0, hot: 0, score: 0, chain: 0, got: 0, max: 0, by: {}, missed: [], solved: 0, time: 0, angN: 0, rules: {}, big: o.keys.some(k => { if (k.includes(':')) return false; const m = C.get(k); return m.centers.some(i => C.site(m.forms[0], i).sn > 4); }) };
    G.queue = o.keys.slice(); G.of = o.keys.length;
    if (r) { KEEP.forEach(k => { if (r[k] !== undefined && k !== 'name') G[k] = r[k]; }); G.queue = r.left.slice(); }
    if (!G.write) G.write = written();
    BOARD.show('black'); $('map').hidden = true; $('play').hidden = false; G.rows = rows(); $('play').dataset.rows = G.rows; hud(); size(); next();
  }
  const hud = () => { $('score').textContent = G.score.toLocaleString(); const m = mult(); $('chain').hidden = m <= 1; $('chain').textContent = '×' + m.toFixed(1); };
  const mult = () => 1 + Math.min(10, G.chain) * .1;
  const has = k => G.skills.includes(k);

  const counted = () => G.tierN < 2 || ['test', 'lewis'].includes(G.mode); // an exam says "draw it", and counting the electrons is up to you. If you asked for the count yourself, it stays.
  function phases(m) {
    const f = m.forms[0], P = [...(has('count') && counted() ? [{ k: 'count', base: 50 }] : []), { k: 'build', base: 100 }], Q = (k, i, o) => P.push({ k, quiz: 1, base: 50, c: i, ...o });
    if (has('charge')) P.push({ k: 'charge', base: 50 });
    if (has('angle')) C.angles(m).forEach(q => P.push({ k: 'angle', q, base: 80 }));
    const nm = i => { const e = f.atoms[i].el; return m.centers.length > 1 && f.atoms.filter(a => a.el === e).length > 1 ? `the circled ${EL[e].name.toLowerCase()}` : EL[e].name.toLowerCase(); };
    const cnt = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    m.centers.forEach(i => { const s = C.site(f, i), odd = f.atoms[i].rad, regs = `${cnt(s.n, 'bonded atom')}${s.lp ? ' + ' + (odd ? 'a lone electron' : cnt(s.lp, 'lone pair')) : ''} = ${s.sn} regions`;
      const pick = (right, pool, extra) => { const o = [right]; if (extra && extra !== right) o.push(extra); shuffle(pool).forEach(x => { if (o.length < 4 && !o.includes(x)) o.push(x); }); return shuffle(o); };
      if (has('shape')) {
        const near = sn => Object.entries(C.EPG).filter(([k]) => Math.abs(k - sn) < 3).map(e => e[1]);
        if (s.lp) Q('shape', i, { ask: `What’s the electron-pair geometry around ${nm(i)}?`, right: s.epg, opts: pick(s.epg, near(s.sn)), why: `${regs}, so the electron-pair geometry is ${low(s.epg)}.`, clue: regs + '.' });
        Q('shape', i, { ask: s.lp ? `Now ignore the lone ${odd ? 'electron' : s.lp > 1 ? 'pairs' : 'pair'}. What’s the molecular structure?` : `What’s the molecular structure around ${nm(i)}?`, right: s.shape,
          opts: pick(s.shape, Object.entries(C.SHAPE).filter(([k]) => Math.abs(+k[0] - s.sn) < 2).map(e => e[1]), s.epg), why: s.lp ? `${s.sn} regions spread out as ${/^[aeio]/i.test(s.epg) ? 'an' : 'a'} ${low(s.epg)} shape. ${odd ? 'The lone electron takes' : s.lp > 1 ? `Lone pairs take ${s.lp}` : 'A lone pair takes'} ${s.lp > 1 && !odd ? 'of them' : '1 of them'}, so the ${s.n} atom${s.n > 1 ? 's' : ''} left make ${s.shape === 'Linear' ? 'a straight line' : `a ${low(s.shape)} shape`}.` : `${regs} and no lone pairs: ${low(s.shape)}.`, clue: s.lp ? `Cover up the lone pair${s.lp > 1 ? 's' : ''}. What do the atoms alone look like?` : regs + '.' });
      }
      if (has('hybrid')) Q('hybrid', i, { ask: `What’s the hybridization of ${nm(i)}?`, right: s.hyb, opts: Object.values(C.HYB), five: 1, why: `${regs}, so ${s.sn} orbitals mix: ${s.hyb}.`, clue: `${regs}. You need one hybrid orbital for each.` });
    });
    if (has('polar') && !m.q) Q('polar', m.centers[0], { ask: `Is ${m.html} polar or nonpolar?`, right: C.polar(m) ? 'Polar' : 'Nonpolar', opts: ['Polar', 'Nonpolar'], why: polarWhy(m) });
    return P;
  }
  const low = s => s.toLowerCase().replace('t-shaped', 'T-shaped');
  function polarWhy(m) {
    const f = m.forms[0], p = C.polar(m), mids = f.atoms.filter((_, i) => C.nb(f, i).length > 1).length;
    if (!m.centers.length) { const [a, b] = f.atoms.map(x => EL[x.el]); return a.s === b.s ? 'Both atoms pull equally hard.' : m.key === 'CO' ? 'Polar, but only barely. Oxygen pulls harder, but the extra lone pair on carbon almost cancels it out.' : m.key === 'NO' ? 'Polar, but only barely. The pull toward oxygen is almost canceled out.' : `${a.en > b.en ? a.name : b.name} pulls harder on the shared electrons.`; }
    if (m.key === 'O3') return 'The middle oxygen carries a + charge and the ends share a −. In a bent shape, those don’t cancel.';
    if (m.key === 'PH3' || m.key === 'AsH3') return `${m.key === 'PH3' ? 'P' : 'As'} and H pull almost equally, but the lone pair sits on one side, so the electrons aren’t spread evenly.`;
    const s = C.site(f, m.centers[0]), out = new Set(C.nb(f, m.centers[0]).map(n => f.atoms[n.i].el));
    if (!p) return f.atoms.every(a => a.el === 'C' || a.el === 'H') ? 'The shape is even and the C–H bonds barely pull.' : mids > 1 ? 'The two halves face opposite ways, so their pulls cancel.' : s.lp ? 'The lone pairs are spread evenly, so the shape is balanced and the pulls cancel.' : 'The pulls are equal and evenly spread, so they cancel.';
    if (mids > 1) return 'The pulls around its atoms don’t line up to cancel, so one side ends up more negative.';
    if (out.size > 1 && !s.lp) return 'The outer atoms don’t all pull equally, so one side wins.';
    return s.lp ? `The ${low(s.shape).replace('T-shaped', 'T')} shape is lopsided, so the pulls add up instead of canceling.` : 'The pulls don’t cancel.';
  }

  function next() {
    if (!G) return;
    if (!G.queue.length) return finish();
    load(G.queue.shift());
  }
  // Seconds a careful player needs for one step. Dr. Slug takes the total, stretched or squeezed by the difficulty (slug in TIERS; 0 means no race).
  function stepTime(p, m) {
    const f = m.forms[0], words = t => String(t || '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
    if (p.k === 'count' && !p.quiz) return 10 + 5 * Object.keys(m.count).length; if (p.k === 'build') return 14 + 6 * f.atoms.length + (has('lone') ? 10 : 0); if (p.k === 'charge' && !p.quiz) return 8 + 4 * f.atoms.length;
    if (p.t === 'explain') return 75; if (typed(p)) return 60; if (p.quiz) return (p.multi ? 18 : 10) + (words(p.ask) + words(p.sub) + (p.opts || []).reduce((s, o) => s + words(o), 0)) / 2.5; return p.t ? 25 : 15;
  }
  const chaining = () => !!(G && G.card && G.card.scene === 'chain'), racing = () => !!(S.race && G.tier.slug && !chaining() && !G.paper && !unread()), speed = () => Math.round(50 * Math.max(0, 1 - G.clock / G.capT));
  /* Guided: a short review before each question. New ideas get the key points, then an example that opens one step at a time. After that it's one screen.
     S.rev: undefined for every question, 'new' for new ideas only, 'off' for never. */
  function review(key, ask) { // ask: the player pressed Review
    const I = G && G.idea, R = I && G.tier.hints && REVIEW.of(I.id, key); if (!R || document.querySelector('dialog[open]')) return; const seen = G.rev = G.rev || {}, ever = S.revSeen = S.revSeen || {}, fresh = !ever[I.id] || !seen[I.id] && COACH.rung(S.know, I.id) < 1, again = G.sideA;
    if (!ask && (S.rev === 'off' || (S.rev === 'new' || chaining()) && ever[I.id])) return; const full = fresh || ask || again, lv = LEVELS.find(l => l.id === I.lv), pic = REVIEW.fig(R.fig, key); let at = again && !fresh && !ask ? 1 : 0, n = 0; seen[I.id] = ever[I.id] = 1; save();
    const el = $('revIn'), go = () => $('rev').close(), paint = () => {
      el.innerHTML = `<div class="rvTop"><svg id="rvSlug" viewBox="0 0 200 180" aria-hidden="true"></svg><div><small>${at ? 'A worked example' : again ? 'Let’s look at that again' : full ? 'Let’s review the key points' : 'Quick reminder'}${lv ? `: ${lv.name}` : ''}</small><h2 id="rvT">${I.name}</h2></div>${full ? `<span class="rvDots" role="img" aria-label="Screen ${at + 1} of 2"><i class="${at ? '' : 'on'}"></i><i class="${at ? 'on' : ''}"></i></span>` : ''}</div>`
        + (at ? `<p class="rvQ">${R.ex[0]}</p><ol class="rvS" aria-live="polite">${R.ex.slice(1).map((t, i) => `<li class="${i < n ? i === R.ex.length - 2 ? 'ans' : '' : 'hid'}">${i < n ? t : '&nbsp;'}</li>`).join('')}</ol>` : `${pic ? `<figure>${pic}</figure>` : ''}<ul class="rvP">${R.points.map(t => `<li>${t}</li>`).join('')}</ul>${/^(angle|shape)\//.test(I.id) ? '<button class="rv3" id="rv3">See why in 3D: the VSEPR tutorial</button>' : ''}`)
        + `<div class="row">${at ? '<button class="big alt" id="rvBack">Back</button>' : full ? '<button class="big alt" id="rvSkip">Skip</button>' : '<button class="big alt" id="rvEx">See an example</button>'}<button class="big" id="rvGo">${at ? n < R.ex.length - 1 ? n ? 'Next step' : 'Show the first step' : ask ? 'Back to the question' : 'Now you try' : full ? 'See an example' : 'Start'}</button></div>`; POSE.hero($('rvSlug'), 'pointer', { loops: el.dataset.for === key ? 0 : 1 }); el.dataset.for = key;
      $('rvGo').onclick = () => { if (at && n < R.ex.length - 1) { n++; SFX.play(n < R.ex.length - 1 ? 'order' : 'good', 1); paint(); } else if (!at && full) { at = 1; SFX.play('tap'); paint(); } else go(); };
      if ($('rvBack')) $('rvBack').onclick = () => { at = 0; paint(); }; if ($('rv3')) $('rv3').onclick = () => { SFX.play('tap'); VSEPR.open({ over: 'Back to the review', step: VSEPR.stepFor(I.id) }); }; if ($('rvSkip')) $('rvSkip').onclick = go; if ($('rvEx')) $('rvEx').onclick = () => { at = 1; paint(); }; $('rvGo').focus({ preventScroll: true });
    }; $('rev').onclose = () => { if (G && G.toPaper) { G.toPaper = 0; return paper(key); } if (G && G.key === key && G.phs[G.pi] && G.phs[G.pi].k === 'count' && !G.phs[G.pi].quiz && teaching() && !busy) showCount(.4); }; paint(); $('rev').showModal(); $('rev').scrollTop = 0; $('rvGo').focus({ preventScroll: true });
  }
  $('steps').addEventListener('pointerdown', e => e.target.closest('button') && e.stopPropagation());
  $('steps').onclick = e => { if (e.target.id === 'revB' && !busy) review(G.key, 1); if (e.target.id === 'papB') paper(G.key, 1); const b = e.target.closest('#lnkB'); if (b) LINKS.send(b, spot(G.key), nameOf(G.key)); };
  const teaching = () => !!(G && G.tier.counts && (G.slipped || G.hinted || !G.paper && !unread() && COACH.rung(S.know, G.idea.id) < 1)); // the step-by-step tutor: for new ideas, after a slip, or when you ask
  const mark_ = q => { let h = 7; for (const c of [q.q, ...q.parts].join(' ').split(/\s+/).sort().join(' ')) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; }; // a fingerprint of a written question, whatever order a list comes in. If an update changes its numbers, she's asked to write the new one
  const lowName = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
  const ideaOf = key => G.ids && COACH.ALL[G.ids[key]] || COACH.idea(key, G.lv && G.lv.id);
  const spot = key => ({ ...(G.from ? { page: 'level', lv: G.from.id } : G.lv && G.lv.id !== 'chain' ? { page: 'level', lv: G.lv.id } : G.mode === 'book' ? { page: 'read', sec: G.sec } : G.lv ? { page: 'chain' } : { page: 'question' }), ...(G.lv && G.lv.id === 'chain' ? {} : { q: key, n: (G.seed || {})[key], mode: G.tierN === 2 ? 'exam' : '' }) }), nameOf = key => (G.lv && G.lv.n ? `Level ${G.lv.n}, ` : '') + item(key).name;
  function load(key) {
    const I = G.idea = ideaOf(key); G.slipped = G.popped = false; G.asked = 0; G.sideA = !!G.again[key]; G.sideB = !!G.brk[key]; G.two = {}; askBond(null); TUTOR.clear();
    if (G.ids && !key.includes(':')) { const l = LEVELS.find(x => x.id === I.lv); G.skills = l ? l.skills : ['lone']; }
    $('where').textContent = G.name + (I.name && G.tier.hints && !G.name.includes(I.name) ? `: ${lowName(I.name)}` : '');
    const it = item(key), z = G.card = it.card ? seeded((G.seed = G.seed || {})[key] = G.seed[key] || 1 + rnd(2e9), it.make) : null, from = pillAt(key); let m = it; G.form = undefined;
    if (z) { const f = { atoms: z.atoms.map(a => ({ el: a.el, lp: a.tlp, rad: a.rad })), bonds: z.bonds.map(b => ({ a: b.a, b: b.b, o: b.o })) }; m = { key, name: z.name, html: z.html, text: it.text, fact: z.fact, q: 0, res: 1, centers: [], count: it.count, opt: {}, forms: [f], total: C.placed(f), d: it.d }; G.form = f; }
    walkOff(true); const part = (G.part || {})[key], kept = part && !part.redo ? part : null; G.at0 = { got: G.got, max: G.max, score: G.score, by: JSON.stringify(G.by), kept }; G.key = key; G.m = m; G.won = false; G.orb = null; G.glued = false; G.co = null; G.phs = z ? z.phases : phases(m); G.pq = G.write && G.write[key] ? seeded((G.seed || {})[key] || 1, () => PAPER.of(key, { phases: G.phs, card: z, skills: G.skills })) : null; if (G.pq) { const s = mark_(G.pq), g_ = G.sig = G.sig || {}; if (g_[key] && g_[key] !== s && G.wrote) delete G.wrote[key]; g_[key] = s; } G.paper = !!(G.pq && G.wrote && G.wrote[key]); if (G.paper) grading(); G.pi = -1; G.firstMiss = false; G.pts = 0; if (kept && G.phs[0].k === 'count' && G.phs[1]) { G.pi = 0; G.phs[0].f = kept.f; G.phs[0].helped = kept.helped; G.pts = kept.pts || 0; } G.real = z ? [] : C.angles(m).map(q => q.real);
    B = { atoms: [], bonds: [] }; hist = []; G.tell = ''; D = null; arcs = null; A = null; M3 = null; ring = null; busy = false; say('');
    LINKS.show(G.link && G.link.page === 'round' ? G.link : spot(key), nameOf(key)); $('formula').innerHTML = m.html; $('formula').className = z ? 'small' : ''; $('cname').innerHTML = m.name; $('zone').classList.remove('done');
    G.arm = null; G.capT = Math.max(20, G.phs.reduce((s, p) => s + stepTime(p, m), 0) * G.tier.slug); G.clock = 0;
    { const n = rows(); if (n !== G.rows) { G.rows = n; $('play').dataset.rows = n; size(); } } place(onTable(G.phs[Math.max(0, G.pi)])); park(); SLUG.mood(''); if (POSE.staying) POSE.rest(); tube(); if (z) lay(); else scale(); advance(); G.caps = part && part.caps || {}; G.told = part && part.told || 0; G.back = !!(part && part.slipped); if (part) G.slipped = part.slipped; if (!chaining()) fly(key, from);
    if (G.solved === 0 && G.tierN === 0 && G.mode === 'level' && !z) say(G.phs[0].k === 'count' && G.lv.id !== 'lone' ? 'First, add up the valence electrons.' : G.lv.id === 'first' ? 'Drag up a glowing element. Bring the next one close to join them.' : G.lv.id === 'lone' ? 'First, add up the valence electrons. The column numbers below tell you how many each atom has.' : G.lv.id === 'multi' ? 'Two atoms can share 2, 4 or 6 electrons.' : '');
    if (G.again[key]) say(`Here’s another one on ${lowName(I.name)}.`); else if (G.brk[key]) say(`A quick change of topic, then back to ${lowName(ideaOf(G.queue[0] || key).name)}.`);
    if (!part || unread()) { const me = G; setTimeout(() => G === me && G.key === key && !G.won && !G.pi && !G.walk && (unread() ? paper(key) : review(key)), calm() ? 30 : 420); }
  }

  const giveUp = () => chaining() && G.tierN && !G.queue.length, SKIP = $('skip').innerHTML; // Exam has no hints, so the last goal needs a way out
  function skipper() { const b = $('skip'), off = !G.queue.length && !giveUp(); b.classList.toggle('dim', off); b.setAttribute('aria-disabled', off); b.innerHTML = giveUp() ? 'Give up' : SKIP; }
  function advance() {
    TUTOR.clear(); askBond(null); G.pi++; G.tries = 0; G.hinted = G.shown = false; busy = false; steps();
    const p = G.phs[G.pi]; if (!p) return solved(); if (G.pi) park(); if (POSE.staying) POSE.rest(); if (p.grade) POSE.act('magnifier', { stay: true, loops: 2 });
    G.orb = null; place(onTable(p)); $('con').className = ''; showKey(); $('acts').classList.remove('off');
    $('undo').hidden = p.k !== 'build' && p.t !== 'flip' && p.t !== 'chain'; $('clear').hidden = p.k !== 'build' && p.t !== 'chain'; $('hint').hidden = !G.tier.hints || p.t === 'smash' || p.grade; $('skip').hidden = !!p.grade; if (!p.grade) skipper(); $('lock').hidden = !!p.quiz && !p.multi && !typed(p) || p.t === 'smash' || p.t === 'chain' || !!p.grade;
    offActs(); if (p.k === 'build') $('ask').innerHTML = G.tierN > 1 ? `${G.pi ? `<small>Step ${G.pi + 1} of ${G.phs.length}</small>` : ''}<b>Draw the Lewis structure of ${G.m.html}</b><span>${has('lone') ? `Show every lone pair${G.m.total % 2 ? ' and the single electron' : ''}.` : 'Show every bond.'}</span>` : `${G.pi ? `<small>Step ${G.pi + 1} of ${G.phs.length}</small>` : ''}<b>${G.pi ? 'Now draw' : 'Draw'} ${G.m.html}</b><span>${DESK.matches ? 'Drag atoms up from the periodic table and join them.' : 'Drag atoms up and join them.'}</span>`; // the count is only the first step, so say what's next
    ring = null; arcs = null; say(''); info();
    if (A && how(p) !== 'angle') goHome();
    if (p.k === 'count') { G.num = ''; table(); if (!p.quiz && teaching()) showCount(.9); }
    if (p.k === 'build') { if (G.phs[0].k === 'count') { SFX.play('drop'); scale(); } table(); if (banked() && !G.solved && S.seen.drag) { const me = G, k_ = G.key; setTimeout(() => G === me && G.key === k_ && !G.walk && !B.atoms.length && tell2(`These dots are your ${G.m.total} valence electrons. You’ll use every one.`), 80); } }
    bank();
    if (p.k === 'charge' && !p.quiz) { B.atoms.forEach(a => a.fc = 0); conCharge(); }
    if (how(p) === 'angle') { angleIn(p.q); }
    if (p.grade) conGrade(p); if (p.t) task(p); if (p.lam) G.card.wave = p.lam;
    if (p.quiz) { if (p.c !== undefined && p.k !== 'polar') ring = p.c; if (typed(p)) conNum(p); else conQuiz(p); }
  }
  const CHECK = '<svg viewBox="0 0 14 12" aria-hidden="true"><path d="M2 6.500 5.500 10 12 2"/></svg>', steps = () => { const n = G.phs.length; const one = new Set(G.phs.map(p => p.k)).size < 2; $('steps').innerHTML = G.phs.map((p, i) => i === G.pi || n < 3 && !one ? `<span class="${i < G.pi ? (p.f >= .85 ? 'ok' : p.helped ? 'help' : 'miss') : i === G.pi ? 'now' : ''}">${i < G.pi && p.f >= .85 ? CHECK : ''}${NAME[p.k]}</span>` : `<i class="${i < G.pi ? (p.f >= .85 ? 'ok' : p.helped ? 'help' : 'miss') : ''}" title="${NAME[p.k]}"></i>`).join('') + (G.paper && G.pi < n ? '<button id="papB" aria-label="See the exam question again">Question</button>' : G.tier.hints && G.idea && REVIEW.of(G.idea.id) && G.pi < n ? '<button id="revB" aria-label="Review the key points">Review</button>' : '') + (chaining() ? '' : `<button id="lnkB" aria-label="${LINKS.phone() ? 'Share this question' : 'Copy a link to this question'}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8.500 11.500a3.600 3.600 0 0 0 5.100 0l2.900-2.900a3.600 3.600 0 0 0-5.100-5.100l-1 1M11.500 8.500a3.600 3.600 0 0 0-5.100 0l-2.900 2.900a3.600 3.600 0 0 0 5.100 5.100l1-1"/></svg></button>`); };

  /* ---------- scoring ---------- */
  function score(f, x, y, word) {
    const p = G.phs[G.pi]; if (G.caps && G.caps[G.pi] !== undefined) f = Math.min(f, G.caps[G.pi]); p.f = f;
    const st = S.stats[p.k] = S.stats[p.k] || [0, 0], by = G.by[p.k] = G.by[p.k] || [0, 0]; by[1]++; if (f >= .85) by[0]++; if (G.pi >= (G.told || 0)) { st[1]++; if (f >= .85) st[0]++; }
    if (f >= .85) { G.chain++; $('chain').classList.remove('pop'); void $('chain').offsetWidth; $('chain').classList.add('pop'); }
    else { G.chain = 0; if (p.t !== 'smash') { (S.tricky[G.key] = S.tricky[G.key] || []).includes(p.k) || S.tricky[G.key].push(p.k); } G.firstMiss = true; G.missed.includes(G.key) || G.missed.push(G.key); }
    const side = G.sideA || G.sideB, pts = Math.round(p.base * f * mult() * (side ? .5 : 1));
    if (f < .85 && p.t !== 'smash') slip(); if (!side) { G.got += p.base * f; G.max += p.base; } G.score += pts; G.pts += pts; hud(); park();
    if (word) pops.push({ x, y: y - 24, t: 0, s: word, big: 1 }); if (pts) pops.push({ x, y: y + 14, t: -.12, s: '+' + pts });
  }
  // The first slip on a problem drops an extra pill on the same idea into the tube, a couple of pills later. Three slips on one idea and it waits for another day.
  function slip() {
    if (G.slipped) return; G.slipped = true; if (G.sideB) return park(); const I = G.idea, L = G.log[I.id] = G.log[I.id] || { name: I.name, miss: 0 }; L.miss++; if (G.mode === 'test' || !I.name) return park(); if (G.paper) return slipPaper(I, L); if (L.miss > 3) { L.rest = 1; return park(); }
    const e = COACH.extra(I, G.key, S.know, diff, G.queue, I.lv); G.queue.splice(e.at, 0, e.key); G.again[e.key] = (G.again[e.key] || 0) + 1; if (G.ids) G.ids[e.key] = I.id; if (e.breather) { G.queue.unshift(e.breather); G.brk[e.breather] = 1; if (G.ids) G.ids[e.breather] = ideaOf(e.breather).id; }
    tube(); const t = tubeAt(); pops.push({ x: t.x, y: t.y0 + 60 / K, t: -.1, s: '+1', big: 1 }); SFX.play('drop'); skipper(); park();
  }
  /* Missed something on a paper question: two hands-on problems on the same idea, then a new one to write. After two rounds of that, the idea can rest. */
  function slipPaper(I, L) {
    L.wr = (L.wr || 0) + 1; if (L.wr > 2) { L.rest = 1; return park(); } const used = [G.key, ...G.queue], level = G.lv ? [...new Set([...G.lv.pool, G.lv.boss])] : G.keys, d0 = diff(G.key), take = k => { if (k) used.push(k); return k; }, close = (ks, ok) => shuffle(ks.filter(k => !used.includes(k) && ok(k))).sort((a, b) => Math.abs(diff(a) - d0) - Math.abs(diff(b) - d0))[0], can = k => PAPER.can(k, G.skills);
    const w = take(close(I.keys, can) || close(level, can)) || G.key, hands = [0, 1].map(() => take(COACH.example(I, S.know, diff, used, true) || close(level, k => !/^(q|ask):/.test(k)))).filter(Boolean), add = [...hands, w]; G.queue.splice(Math.min(2, G.queue.length), 0, ...add); G.more = hands.length;
    add.forEach(k => { G.again[k] = (G.again[k] || 0) + 1; if (G.ids) G.ids[k] = I.id; }); G.write[w] = (G.write[w] || 0) + 1; tube(); const t = tubeAt(); pops.push({ x: t.x, y: t.y0 + 60 / K, t: -.1, s: `+${add.length}`, big: 1 }); SFX.play('drop'); skipper(); park();
  }
  const PRAISE2 = ['Nailed it!', 'That’s it!', 'Yes!', 'Spot on!'];
  const PRAISE = ['Perfect octet!', 'That’s it!', 'Nailed it!', 'Stable!', 'Bonded!'];

  /* ---------- board helpers ---------- */
  const idx = () => ({ atoms: B.atoms.map(a => ({ el: a.el, lp: a.lp, rad: a.rad })), bonds: B.bonds.map(b => ({ a: B.atoms.findIndex(x => x.id === b.a), b: B.atoms.findIndex(x => x.id === b.b), o: b.o })) });
  const by = id => B.atoms.find(a => a.id === id), nbs = id => B.bonds.filter(b => b.a === id || b.b === id).map(b => ({ id: b.a === id ? b.b : b.a, b }));
  const ord = id => nbs(id).reduce((s, n) => s + n.b.o, 0);
  const frag = id => { const s = new Set([id]), q = [id]; while (q.length) nbs(q.pop()).forEach(n => { if (!s.has(n.id)) { s.add(n.id); q.push(n.id); } }); return s; };
  const rad = el => G && G.card && G.card.line ? el === 'C' ? L * .16 : el === 'H' ? Math.max(8.5, L * .3) : Math.max(10.5, L * .38) : el === 'H' ? Math.max(15, L * .3) : Math.max(18, L * .375);
  const push = () => { hist.push(JSON.stringify({ a: B.atoms.filter(a => !a.held).map(({ id, el, tx, ty, lp, rad }) => ({ id, el, tx, ty, lp, rad })), b: B.bonds.map(({ a, b, o }) => ({ a, b, o })) })); if (hist.length > 60) hist.shift(); };
  function undo() { if (chaining()) { const p = G.phs[G.pi]; if (p && !busy) SCENES.task.chain.undo(live(p)); return; } asking = null; $('bondAsk').hidden = true; if (!hist.length || !['build', 'flip'].includes(how(G.phs[G.pi] || {})) || busy) return; if (D) return; const h = JSON.parse(hist.pop()), old = B.atoms;
    B.atoms = h.a.map(a => { const o = old.find(x => x.id === a.id); return o ? Object.assign(o, a) : mk(a.el, a.tx, a.ty, a); }); B.bonds = h.b.map(b => ({ ...b, pl: 1 })); SFX.play('unpair'); say(''); askBond(unsaid()); table(); }
  const mk = (el, x, y, o) => ({ id: nid++, el, x, y, tx: x, ty: y, vx: 0, vy: 0, lp: 0, rad: 0, fc: 0, s: .3, sv: 0, ph: Math.random() * 7, sh: 0, al: 1, ...o });
  const tubeW = () => DESK.matches ? ($('panel').hidden ? 84 : 14) / K : 74; // room kept clear on the right: the pills on a phone, the undo buttons on a computer
  const zoneC = () => { const b = bankH(), tw = tubeW(); if (G && G.walk && DESK.matches) { const cw = ($('lesson').offsetWidth + 44) / K; return { x: Z.x + cw + (Z.w - 70 / K - cw) / 2, y: Z.y + 14 + (Z.h - 14 - b) / 2, w: Z.w - 100 / K - cw, h: Z.h - 18 - b }; } // the worked answer sits on the left
    if (DESK.matches && $('panel').hidden) { const side = Math.min(Z.w * .24, 400 / K); return { x: Z.x + (Z.w - tw) / 2, y: Z.y + 14 + (Z.h - 14 - b) / 2, w: Z.w - tw - 2 * side, h: Z.h - 18 - b }; } const top = DESK.matches ? 120 / K : 88; return { x: Z.x + (Z.w - tw) / 2 + 4, y: Z.y + top + (Z.h - top - b) / 2 - 4, w: Z.w - tw, h: Z.h - top - b }; };
  /* Where the atoms go when the game draws the answer: the way you'd write it, or nearer the real shape on levels about shape. */
  const answerAt = f => ['angle', 'shape', 'polar', 'hybrid'].some(has) ? C.flat(f) : MOLFIG.paper(f);
  function scale() { if (!G || !G.m) return; if (G.card) return L; const P = answerAt(G.m.forms[0]), e = Math.max(...P.map(p => Math.abs(p[0])), ...P.map(p => Math.abs(p[1]))) * 2, c = zoneC();
    const old = L; L = clamp(Math.min(c.w, c.h * 1.15) / (e + 1.3), 36, 96); return old; }

  /* ---------- periodic table ---------- */
  const PT = TABLE.mount($('ptable'), `<div id="mid"><div id="tip"></div><div id="pad"><output id="num"></output>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(k => `<button data-k="${k}">${k}</button>`).join('')}<button data-k="x" aria-label="Delete">⌫</button></div><div class="chips" id="chips"><button id="chipPair" aria-label="Lone pair. Drag onto an atom."><span></span>Pair</button><button id="chipOne" aria-label="Single electron. Drag onto an atom."><span></span>Single</button></div></div><div id="side" data-side="1"></div>`), cells = PT.cells;
  $('pad').onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
  const whereIs = k => { const e = TABLE.get(k); SFX.play('tap'); (G.said = G.said || {})[k] = 1; say(`${e.name} is in column ${e.g}, row ${e.p}.${G.tier.counts && e.v ? ` That’s ${e.v} valence electron${e.v > 1 ? 's' : ''}.` : G.tier.hints && e.g > 12 ? ' Use the last digit.' : ''}`); };
  const elsIn = k => TABLE.inItem(k, item(k)), onTable = p => !!p && (p.k === 'build' || p.k === 'count');
  // Rows: early levels stop at argon unless an atom is heavier. Later levels go to xenon on a computer and krypton on a phone. Settings can ask for more or fewer, but never fewer than the level needs.
  function rows() {
    const need = Math.max(3, ...[...new Set([...(G.keys || []), ...(G.queue || []), ...(G.key ? [G.key] : [])])].flatMap(k => elsIn(k).map(s => TABLE.get(s).p))), early = chaining() || G.lv && G.lv.id === 'chain' ? true : G.lv ? PARTS.slice(0, 3).some(p => p.ids.includes(G.lv.id)) : ['lewis', 'test'].includes(G.mode);
    return Math.max(need, (DESK.matches ? S.table.rows : Math.min(4, S.table.rows)) || (early ? 3 : DESK.matches ? 5 : 4));
  }
  // The number in each box: Guided picks what helps with this step, Exam always shows atomic mass. Settings can fix it on Guided.
  function info() {
    const p = G.phs[G.pi], easy = G.tier.light, aid = easy, i = easy && S.table.info ? S.table.info : aid ? TABLE.mode(G.key, p) : 'mass', els = elsIn(G.key);
    PT.set({ rows: G.rows, info: i, tint: S.table.tint, samples: aid || !/^(name:|chain:\?)/.test(G.key) ? [...els].sort((a, b) => (a === 'H') - (b === 'H')) : [] }); if (onTable(p) && !G.won) return;
    PT.set({ focus: aid ? els : [], left: {}, columns: [], still: true }); $('pad').hidden = $('chips').hidden = true; $('tip').innerHTML = `<span>${TABLE.tip(i)}</span>`;
  }
  // Where things sit. Phone: the question takes the table's place. Computer: the question gets its own sign beside the board, and the table stays put.
  const put = (box, ...els) => els.forEach(e => { if (e.parentNode !== box) box.append(e); });
  const offActs = () => $('acts').classList.toggle('off', (DESK.matches ? $('undo').hidden : G.won)); // nothing to show in that row
  function place(onT) {
    const d = DESK.matches, p = G.phs && G.phs[Math.max(0, G.pi)], cnt = onT && !!p && p.k === 'count', free = d && onT && !cnt, ch = !!p && p.t === 'chain', deck_ = $(ch ? 'deck' : 'ctl'), bare = d && !onT && !TABLE.useful(G.key), was = $('play').className, btn = ['undo', 'clear', 'hint', 'skip', 'lock'].map($);
    $('play').className = (d && !free ? 'asks' : '') + (bare ? ' bare' : '') + (bare && G.keys.some(TABLE.useful) ? ' mixed' : '') + (!d && p && p.t === 'nuc' && G.tier.counts && !G.won ? ' roomy' : '') + (ch ? ' chainy' : '') + (p && p.grade ? ' looking' : ''); $('panel').hidden = !d || free; $('ptable').hidden = d ? bare : !onT; $('con').hidden = onT; $('padQ').hidden = !(d && cnt);
    put(d ? $('play') : $('zone'), $('tube')); if (d) { put($('panel'), $('con')); if (cnt) { put($('panel'), $('pad')); } $('panel').append($('acts')); } else { put($('deck'), $('con')); if ($('pad').parentNode !== $('mid')) $('mid').insertBefore($('pad'), $('chips')); if ($('acts').parentNode !== deck_) deck_[ch ? 'append' : 'prepend']($('acts')); }
    if (d) { put($(free ? 'tools' : 'acts'), btn[0], btn[1]); put($('sub'), btn[2], btn[3], btn[4]); } else if (btn.some(b => b.parentNode !== $('acts'))) $('acts').append(...btn); // on a computer, Hint, Skip and Submit always sit under the tube
    if (G.walk) { $('play').classList.add('walking'); put(d ? $('zone') : $('deck'), $('lesson')); } if (!G.won) offActs(); // on a computer, Submit always sits under the tube
    if (was !== $('play').className) size(1);
  }
  const relay = () => { if (!G || !G.phs) return; G.rows = rows(); $('play').dataset.rows = G.rows; place(!G.won && onTable(G.phs[G.pi])); info(); if (!G.won && onTable(G.phs[G.pi])) table(); size(); };
  const left = el => (G.m.count[el] || 0) - B.atoms.filter(a => a.el === el && !a.held).length;
  /* The first time you build a molecule, a hand shows each move: drag an atom up, bring the next one close, add a pair of electrons. Each shows until you've done it once. */
  function demo() {
    const p = G && G.phs[G.pi], s = { ...S.seen, pair: G && (G.dealt || G.solved > 0) }, mine = /^demo/.test(TUTOR.key || ''), off = () => { if (mine) TUTOR.clear(); }; if (!p || p.k !== 'build' || G.card || G.won || busy || G.tierN || s.drag && s.near && s.pair) return off();
    const did = k => { s[k] = 1; if (k === 'pair') { G.dealt = 1; tell2(`Use every dot. ${G.m.count.H ? 'Most atoms are stable with 8 electrons. Hydrogen is full with 2.' : 'Most atoms are stable with 8 electrons.'}`); } else { S.seen[k] = 1; save(); } }, f = G.m.forms[0], sees = e => e && e.getBoundingClientRect().width ? e : null, box_ = el => () => sees($('ptable').querySelector(`.el[data-el="${el}"]`)), hub = f.atoms.map((a, i) => [C.nb(f, i).length, a.el]).sort((a, b) => b[0] - a[0])[0][1], more = Object.keys(G.m.count).filter(el => left(el) > 0), show = (k, from, to, chip, words) => { if (TUTOR.key !== 'demo' + k) { say(words); TUTOR.point({ key: 'demo' + k, delay: k === 'drag' ? .9 : .4, hand: 1, from, to, chip }); } else TUTOR.point({ key: 'demo' + k, from, to }); };
    if (!s.drag) { if (B.atoms.length) did('drag'); else return show('drag', box_(hub), () => { const c = zoneC(); return { x: c.x * K - 26, y: c.y * K - 26, w: 52, h: 52 }; }, hub, `Drag ${EL[hub].name.toLowerCase()} from the periodic table onto the board.`); }
    if (!s.near) { if (B.bonds.length) did('near'); else if (more.length && B.atoms.length) { const el = more[0]; return show('near', box_(el), () => { const a = B.atoms[0]; return a && { x: (a.x + L * .95) * K - 20, y: a.y * K - 20, w: 40, h: 40 }; }, el, `Now drag ${EL[el].name.toLowerCase()} right next to it. They’ll join.`); } }
    if (!s.pair && !more.length && B.atoms.length > 1) { const A0 = B.atoms.slice().sort((p, q) => room(q) - room(p))[0], in_ = frag(A0.id), lone = B.atoms.find(a => !in_.has(a.id)); if (lone) return show('join', () => { const a = by(lone.id); return a && { x: a.x * K - 20, y: a.y * K - 20, w: 40, h: 40 }; }, () => { const a = by(A0.id); return a && { x: (a.x + (lone.x < a.x ? -.95 : .95) * L) * K - 20, y: a.y * K - 20, w: 40, h: 40 }; }, lone.el, `Join the atoms first. Drag ${EL[lone.el].name.toLowerCase()} right next to ${lone.el === A0.el ? 'the other one' : EL[A0.el].name.toLowerCase()}.`); }
    if (!s.pair && has('lone')) { if (B.atoms.some(a => a.lp)) did('pair'); else if (s.near && !more.length && !unsaid() && B.atoms.some(a => a.el !== 'H')) return show('pair', () => sees($('bank')) && sees($('bank').querySelector('i:not(.used)')) || sees($('chipPair')), () => { const a = B.atoms.find(x => x.el !== 'H'); return a && { x: (a.x - rad(a.el)) * K, y: (a.y - rad(a.el)) * K, w: 2 * rad(a.el) * K, h: 2 * rad(a.el) * K }; }, '• •', `These are your valence electrons. Drag a pair onto an atom, or tap the atom.`); }
    off();
  }
  function table() {
    setTimeout(demo, 0); if (G && G.m && banked() && G.m.total % 2 && G.oddFor !== G.key && !G.walk && B.atoms.length && G.phs[G.pi] && G.phs[G.pi].k === 'build' && G.m.total - C.placed(idx()) === 1) { G.oddFor = G.key; setTimeout(() => G && G.m && G.m.total % 2 && !G.walk && !busy && tell2(WORKED.odd(G.m).say), 30); } // one left, with no partner: say where it goes, and why
    if (G.phs[G.pi] && G.phs[G.pi].t === 'flip') { flipGauge(); $('undo').disabled = !hist.length; return; }
    const cnt = G.phs[G.pi] && G.phs[G.pi].k === 'count', lone = has('lone'); $('chips').hidden = cnt || !lone || banked(); $('pad').hidden = !cnt; $('num').textContent = G.num || '?';
    { const els = Object.keys(G.m.count), lit = G.tier.light ? els : []; PT.set({ focus: lit, left: Object.fromEntries(els.map(e => [e, cnt ? -1 : left(e) < 1 ? 0 : G.tier.counts ? left(e) : -1])), still: cnt, columns: cnt && (G.tier.light || G.hinted) ? els.map(k => EL[k].g) : [] }); }
    if (!cnt && G.tell && B.atoms.length) $('tip').innerHTML = `<span>${G.tell}</span>`; else if (cnt && DESK.matches) $('tip').innerHTML = `<span>${TABLE.tip(PT.options.info)}</span>`; else $('tip').textContent = cnt ? 'How many valence electrons in all?' : banked() ? 'Drag atoms up, then add the electrons.' : lone ? 'Tap or drag to add electrons' : 'Drag atoms up. Bring them close to bond.'; bank();
    $('undo').disabled = !hist.length; $('clear').disabled = !B.atoms.length;
  }

  /* ---------- how many electrons an atom has around it ---------- */
  const around = a => 2 * a.lp + a.rad + 2 * (ord(a.id) + (a.nh || 0));
  function goalsFor(a) { // the counts that are right for this kind of atom in this molecule
    if (G.goalKey !== G.key + G.solved) { G.goalKey = G.key + G.solved; G.goals = {}; const add = (k, n) => (G.goals[k] = G.goals[k] || new Set()).add(n); (G.card ? [G.form] : G.m.forms).forEach(f => f.atoms.forEach((x, i) => { const n = C.around(f, i) + 2 * (G.card ? G.card.atoms[i].nh || 0 : 0); add(x.el + C.nb(f, i).length, n); add(x.el, n); if (G.card) add('#' + i, n); })); }
    return G.card && a.fi !== undefined && G.goals['#' + a.fi] || G.goals[a.el + nbs(a.id).length] || G.goals[a.el] || new Set([8]); }
  const fullness = (a, n) => { const s = goalsFor(a); return s.has(n) ? 'full' : n > Math.max(...s) ? 'over' : 'room'; };
  const numbered = ph => !!ph && !A && (ph.k === 'build' ? ph.f !== undefined || G.tier.gauge && has('lone') : (ph.t === 'pairs' || ph.t === 'flip') && (ph.f !== undefined || G.tier.gauge));
  function tell(a) { // the same count in words
    if (!G.tier.gauge || nbs(a.id).some(x => !x.b.o)) return say(''); const n = around(a), d = 2 * a.lp + a.rad, k = fullness(a, n), left_ = Math.max(...goalsFor(a)) - n; note(`${EL[a.el].name}: ${d} in dots + ${n - d} shared = <b>${n}</b>${k === 'room' ? `<span class="nl"></span>Room for ${left_} more` : k === 'over' ? `<span class="nl"></span>${G.m.total % 2 && n === 8 ? `${EL[a.el].name} stops at ${Math.max(...goalsFor(a))}. ${WORKED.odd(G.m).say}` : 'That’s too many'}` : ''}`); }
  const note = h => { if ($('con').hidden) { G.tell = h; say(''); } else say(h.replace(/<br>/g, '. ').replace(/<[^>]+>/g, '') + '.'); };
  function freeSide(a, list) { // the clearest spot next to an atom for its number, held steady so it doesn't jump around
    const gap = t => Math.min(Math.PI, ...list.map(u => Math.abs(norm(u - t)))); let best = Math.PI / 4, bs = -1; for (let i = 0; i < 12; i++) { const t = Math.PI / 4 + i * Math.PI / 6, s = gap(t) + (i === 0 ? .06 : 0); if (s > bs) { bs = s; best = t; } } if (a.ta === undefined || gap(a.ta) < bs - .3) a.ta = best; return a.ta; }

  /* ---------- the tube ---------- */
  const split2 = t => { if (t.length < 9) return t; const m = t.length / 2, sp = [...t].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0).sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0]; return sp ? t.slice(0, sp) + '<br>' + t.slice(sp + 1) : t.length < 11 ? t : t.slice(0, Math.ceil(m)) + '-<br>' + t.slice(Math.ceil(m)); };
  /* A test tube of problems to clear. The one you're on glows at the bottom. Right: it pops and the rest fall. Wrong: an extra one drops in from the top. */
  function tube() {
    const T = $('glass'), desk = DESK.matches, zh = T.clientHeight || 300, row = desk ? 48 : 35, foot = desk ? 9 : 7, nowH = desk ? 68 : 50, on = !G.popped && G.key, max = Math.max(3, Math.floor((zh - foot - nowH - 6) / row)), q = G.queue.slice(0, max), more = G.queue.length - q.length, left = G.queue.length + (on ? 1 : 0);
    $('tubeN').textContent = left ? desk ? `${left} to clear` : `${left} left` : 'Clear!';
    const old = Object.fromEntries([...T.querySelectorAll('button')].map(b => [b.dataset.u, b])); T.querySelectorAll('p').forEach(p => p.remove()); const seen = {}, keep = new Set();
    [...(on ? [G.key] : []), ...q].forEach((k, i) => { const u = k + '_' + (seen[k] = (seen[k] || 0) + 1); keep.add(u); let b = old[u]; const cur = on && !i, n = on ? i - 1 : i, m = item(k), tx = m.text;
      if (!b) { b = document.createElement('button'); b.dataset.u = u; const els = Object.keys(m.count); b.style.setProperty('--c1', EL[els[0]].col); b.style.setProperty('--c2', EL[els[1] || els[0]].col); b.innerHTML = '<span></span>'; b.style.bottom = zh + 40 + 'px'; T.append(b); void b.offsetWidth; }
      const s = b.firstChild; if (k.includes(':')) { s.innerHTML = split2(tx); s.className = 'two wee'; } else if (tx.length > 6) { s.innerHTML = (tx.match(/CH₃O?|NH₂CH₂|COOH|CH₂OH/g) || [tx]).join('<br>'); s.className = 'two'; } else { s.textContent = tx; s.className = ''; }
      b.className = (cur ? 'now' : G.again[k] ? 'extra' : '') + ((G.write || {})[k] ? ' pen' : ''); b.style.bottom = (cur ? foot + 3 : foot + (on ? nowH + n * row : i * row)) + 'px'; b.setAttribute('aria-label', cur ? `${m.name}, the one you’re on` : `Switch to ${m.name}${G.again[k] ? ', an extra one' : ''}${(G.write || {})[k] ? ', on paper' : ''}`); b.onclick = cur ? null : () => swap(G.queue.indexOf(k)); });
    Object.keys(old).forEach(u => { if (!keep.has(u) && !old[u].dataset.gone) old[u].remove(); });
    if (more > 0) T.insertAdjacentHTML('beforeend', `<p>+${more}</p>`);
  }
  const tubeAt = () => { const o = $('play').getBoundingClientRect(), t = $('glass').getBoundingClientRect(), n = $('glass').querySelector('.now'), r = n ? n.getBoundingClientRect() : t; return { x: (t.left + t.width / 2 - o.left) / K, y0: (t.top - o.top) / K, y: ((n ? r.top + r.height / 2 : t.bottom - 30) - o.top) / K }; };
  function popPill(clean) { // the pill you just finished
    const b = $('glass').querySelector('.now'), at = tubeAt(), me = G; G.popped = true; if (clean) G.cleared++; if (!b) return tube(); b.dataset.u = 'gone'; b.dataset.gone = 1; b.classList.remove('now'); b.classList.add('popped');
    const still = calm() || !b.animate, ms = clean ? 420 : 300; if (clean) { SFX.play('pop', G.chain); burst(at.x, at.y, 34); if (!still) { const r = b.getBoundingClientRect(), o = $('play').getBoundingClientRect(); for (let i = 0; i < 2; i++) { const w = document.createElement('i'); w.className = 'wave'; w.style.cssText = `left:${r.left + r.width / 2 - o.left}px;top:${r.top + r.height / 2 - o.top}px`; $('play').append(w); w.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(-50%,-50%) scale(${3.4 - i})`, opacity: 0 }], { duration: 620, delay: i * 90, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).onfinish = () => w.remove(); } } }
    if (still) b.remove(); else b.animate(clean ? [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.18,.9)', offset: .25 }, { transform: 'scale(1.32)', filter: 'brightness(1.9)', opacity: 1, offset: .5 }, { transform: 'scale(1.7)', filter: 'brightness(2.4)', opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: 'scale(.6)', opacity: 0, filter: 'grayscale(1)' }], { duration: ms, fill: 'both' }).onfinish = () => b.remove();
    setTimeout(() => { if (G === me && G.popped) tube(); }, still ? 0 : ms * .6); if (!clean) return; const n = G.chain, last = !G.queue.length;
    if (last) { const z = zoneC(); [0, 160, 340, 520].forEach((d, i) => setTimeout(() => { if (G === me) { burst(at.x - (i % 2 ? 30 : 0), at.y - i * 60 / K, 26); burst(z.x + (i - 1.5) * 90, z.y - 40, 16); } }, d)); }
    pops.push({ x: Math.min(at.x, W - (DESK.matches ? 84 : 58)), y: at.y - 44 / K, t: 0, s: last ? 'Clear!' : ['Pop!', 'Sweet!', 'Zing!', 'Fizz!'][G.cleared % 4], big: 1 });
  }
  const pillAt = key => { const b = [...$('glass').querySelectorAll('button')].find(x => x.dataset.u === key + '_1'), t = $('glass').getBoundingClientRect(), r = b && b.getBoundingClientRect(); return r && r.top > t.top - 4 && r.top < t.bottom ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: t.left + t.width / 2, y: t.bottom - 34 }; };
  function fly(key, from) {
    document.querySelectorAll('.fly').forEach(e => e.remove()); if (calm() || !cv.animate) return; const it = item(key), els = Object.keys(it.count), o = $('play').getBoundingClientRect(), c = zoneC(), x0 = from.x - o.left, y0 = from.y - o.top, x1 = c.x * K, y1 = c.y * K, s = DESK.matches ? 2.3 : 1.9, me = G, ms = 760;
    const p = document.createElement('div'); p.className = 'fly'; p.setAttribute('aria-hidden', 'true'); p.style.cssText = `--c1:${EL[els[0]].col};--c2:${EL[els[1] || els[0]].col}`; p.innerHTML = `<i></i><i></i><span>${it.text}</span>`; $('play').append(p);
    const at = (x, y, k, r) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${k}) rotate(${r}deg)`, lift = Math.min(y0, y1) - 46;
    p.animate([{ transform: at(x0, y0, 1, 0), easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: at((x0 + x1) / 2, lift, 1.5, -14), offset: .32, easing: 'cubic-bezier(.3,.2,.5,1)' }, { transform: at(x1, y1, s, 0), offset: .58, easing: 'ease-out' }, { transform: at(x1, y1, s * 1.08, 0), offset: .68 }, { transform: at(x1, y1, s * 1.08, 0) }], { duration: ms, fill: 'both' }).onfinish = () => p.remove();
    [...p.querySelectorAll('i')].forEach((h, i) => h.animate([{ transform: 'none', opacity: 1, offset: 0 }, { transform: 'none', opacity: 1, offset: .68, easing: 'ease-out' }, { transform: `translateX(${i ? 46 : -46}px) rotate(${i ? 24 : -24}deg)`, opacity: 0 }], { duration: ms, fill: 'both' })); p.lastChild.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: .66 }, { opacity: 0, offset: .8 }, { opacity: 0 }], { duration: ms, fill: 'both' });
    cv.animate([{ opacity: 0 }, { opacity: 0, offset: .66 }, { opacity: 1 }], { duration: ms }); setTimeout(() => { if (G === me && G.key === key && !G.won) burst(c.x, c.y, 10); }, ms * .68);
  }
  function swap(i) { const p = G.phs[G.pi]; if (busy || i < 0 || !p || (p.k !== 'build' && G.pi) || G.tries) return say('Finish this one first.'); const k = G.queue[i]; setAside(); G.queue[i] = G.key; const c = G.clock; load(k); G.clock = Math.min(c, G.capT * .9); SFX.play('drop'); }

  /* ---------- the slug ---------- */
  const rich = t => String(t || '').replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/&lt;(\/?(?:sub|sup|b|i))>/g, '<$1>'); // formulas keep their small numbers, everything else is plain text
  function say(t, bad) { sayT = t ? 9 : 0; $('zone').classList.toggle('told', !!t && innerHeight < 720); $('say').className = bad ? 'bad' : ''; $('say').innerHTML = ''; const n = !$('con').hidden && $('note'); if (n) { n.innerHTML = rich(t); n.className = t ? bad ? 'bad' : 'good' : ''; if (t) n.scrollIntoView({ block: 'nearest' }); sayT = 0; return; } if (t) { const p = document.createElement('p'); p.innerHTML = rich(t); $('say').append(p); } }

  /* ---------- submit ---------- */
  $('lock').onclick = () => { if (busy || !G) return; const p = G.phs[G.pi], k = p && how(p); if (!p) return; k === 'count' ? lockCount() : k === 'build' ? lockBuild() : k === 'charge' ? lockCharge() : k === 'angle' ? lockAngle() : typed(p) ? lockNum(p) : p.multi ? lockMulti(p) : p.t && lockTask(p); };
  const F = () => ([1, .6, .3][G.tries] || 0) * (G.shown ? .6 : 1);
  function shake(ids) { B.atoms.forEach((a, i) => { if (!ids.length || ids.includes(i)) { a.sh = 1; a.bad = ids.length ? 2.5 : 0; } }); }
  function miss(msg, ids) { G.tries++; SFX.play('no'); IDLE.miss(G.tries); if (ids) shake(ids); G.chain = 0; hud(); slip(); say(msg, true); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} return G.tries >= G.tier.tries; }
  let pend = null;
  const after = (ms, fn, skip) => { busy = true; const key = G.key, run = G, go = () => { clearTimeout(t); pend = null; if (G === run && G.key === key) fn(); }, t = setTimeout(go, ms); pend = { go, skip, at: performance.now() }; if (skip) $('con').classList.add('ans'); if (skip && $('note')) $('note').insertAdjacentHTML('beforeend', '<small>Tap to go on</small>'); };
  const readTime = t => clamp(1100 + t.length * 45, 1500, 5200);
  $('play').addEventListener('click', () => { if (pend && pend.skip && performance.now() - pend.at > 350) pend.go(); });
  /* counting valence electrons: the column number on the table tells you */
  const colV = el => `column ${EL[el].g}, so ${EL[el].v}`;
  const ionQ = q => (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
  const countWhy = () => WORKED.count(G.m);
  function lockCount() {
    const m = G.m, n = +G.num, q = m.q || 0, e = Object.entries(m.count), c = zoneC(); if (!G.num) { SFX.play('tap'); return say('Type a number first.'); }
    const done = f => { G.num = String(m.total); table(); score(f, c.x, c.y, f ? (G.tries ? 'Got it' : 'Counted!') : ''); say(countWhy()); after(readTime(countWhy()), advance, 1); };
    if (n === m.total) { SFX.play('good', G.chain); IDLE.dance(0, calm()); burst(c.x, c.y, 18); return done(F()); }
    const all = e.reduce((s, [k, x]) => s + x * EL[k].z, 0) - q, once = e.reduce((s, [k]) => s + EL[k].v, 0) - q, multi = e.filter(x => x[1] > 1).map(([k, x]) => `${x} ${k}`).join(' and ');
    const msg = q && n === m.total + q ? `That’s right without the charge. ${q < 0 ? `A ${ionQ(q)} charge means ${-q} extra.` : `A ${ionQ(q)} charge means ${q} fewer.`}` : q && n === m.total + 2 * q ? `Other way. A − charge adds electrons, a + takes them away.` : n === all ? 'That is every electron. Count only the outer ones, because only they make bonds. The column number tells you how many.' : multi && (n === once || n === once + q) ? `Count every atom. There ${e.find(x => x[1] > 1)[1] > 1 ? 'are' : 'is'} ${multi}.` : `Not ${n}. ${G.tier.hints ? 'Find each element’s column. From 13 up, use the last digit.' : ''}`;
    if (miss(msg)) after(1500, () => done(0)); else { G.num = ''; table(); }
  }
  const press = k => { if (busy || !G || !G.phs[G.pi] || G.phs[G.pi].k !== 'count') return; G.num = k === 'x' ? G.num.slice(0, -1) : (G.num + k).replace(/^0/, '').slice(0, 2); SFX.play('tap'); say(''); table(); };
  const colWhy = k => { const e = EL[k], first = !Object.keys(G.said || {}).length; return `${first && DESK.matches ? 'Valence electrons are the outer ones, the ones that make bonds. ' : ''}${e.name} is in column ${e.g}${e.g > 12 ? `. From column 13 on, the last digit is its valence electrons: ${e.v}.` : `, so it has ${e.v} valence electron${e.v > 1 ? 's' : ''}.`}`; }, addUp = () => { const q = G.m.q || 0, e = Object.entries(G.m.count); return `Now multiply by how many atoms there are, and add: ${e.map(([k, x]) => x > 1 ? `${x} × ${EL[k].v}` : EL[k].v).join(' + ')}${q ? q < 0 ? ` + ${-q}, because a − charge adds electrons` : ` − ${q}, because a + charge takes them away` : ''}.`; };
  function showCount(delay = .15, quiet) {
    const p = G && G.phs[G.pi]; if (!p || p.k !== 'count' || p.f !== undefined || G.won) return TUTOR.clear(); const k = Object.keys(G.m.count).find(e => !(G.said && G.said[e])); if (!k) { if (!quiet && G.said) tell2(addUp()); return TUTOR.clear(); } if (!quiet && !document.querySelector('dialog[open]')) tell2(colWhy(k)); const me = G, key = G.key, sees = e => e && e.getBoundingClientRect().width ? e : null;
    TUTOR.point({ key: 'count' + k, delay, chip: EL[k].v, from: () => sees($('ptable').querySelector(`.hd[data-c="${EL[k].g}"]`)) || sees($('ptable').querySelector(`[data-el="${k}"]`)), to: () => { const a = G.cntAt && G.cntAt[k]; return a && { x: (a.x - a.r) * K, y: (a.y - a.r) * K, w: 2 * a.r * K, h: 2 * a.r * K }; }, once: () => { if (G !== me || G.key !== key) return; (G.said = G.said || {})[k] = 1; SFX.play('order', 1); showCount(quiet ? .35 : 1.6, quiet); } });
  }
  function drawCount() { // the atoms in the formula, lined up to be counted
    const c = zoneC(), e = Object.entries(G.m.count), q = G.m.q || 0, n = e.length + (q ? 1 : 0), w = Math.min(92, (c.w + 6) / n), y = c.y - 6; g.textAlign = 'center'; g.textBaseline = 'middle';
    e.forEach(([k, x], i) => { const X = c.x + (i - (n - 1) / 2) * w, r = Math.min(30, w * .34); (G.cntAt = G.cntAt || {})[k] = { x: X, y, r }; ball(X, y + (calm() ? 0 : Math.sin(T * 1.6 + i) * 3), r, k); g.font = '400 20px "Paytone One",Nunito,sans-serif'; g.fillStyle = '#eef4f8'; g.textAlign = 'center'; { const P = G.phs[G.pi], done = P && P.f !== undefined; g.fillText('× ' + x, X, y + r + 20); if (done || G.tier.counts && G.said && G.said[k]) tag(X, y + r + 42, done ? `${x} × ${EL[k].v} = ${x * EL[k].v}` : `${EL[k].v} each`, done ? 'full' : 'room', 13); } if (G.hinted || G.said && G.said[k]) { g.font = '900 14px Nunito,sans-serif'; g.fillStyle = '#fdc700'; g.fillText(`column ${EL[k].g}`, X, y - r - 16); } });
    if (q) { const X = c.x + (n - 1) / 2 * w; pill(X, y, ionQ(q), '#fdc700', '#0b2136', 24); g.font = '900 14px Nunito,sans-serif'; g.fillStyle = '#eef4f8'; g.fillText('charge', X, y + 34); }
  }
  /* the electron bank: one : per pair, grayed out as it gets used */
  const banked = () => G && !G.card && has('lone') && G.tier.gauge, bankH = () => { const p = G && G.phs && G.phs[G.pi]; return banked() && (!p || p.k === 'build' || p.k === 'count') ? (DESK.matches ? 74 : 54) / K : 0; };
  function bank() {
    const p = G.phs[G.pi], on = banked() && p && p.k === 'build', K = $('bank'); K.hidden = !on; $('zone').classList.toggle('banked', !!on); if (!on) return;
    const t = G.m.total, u = C.placed(idx()), odd = t % 2, rads = B.atoms.reduce((s, a) => s + a.rad, 0), one = odd && (rads > 0 || u >= t) ? 1 : 0, pu = Math.ceil((u - one) / 2), pairs = (t - odd) / 2, over = u - t;
    if (K.dataset.t !== String(t)) { K.dataset.t = t; K.innerHTML = `<em>Valence electrons</em><div>${'<i><b></b><b></b></i>'.repeat(pairs)}${odd ? '<i class="one"><b></b></i>' : ''}</div><span></span>`; }
    K.querySelectorAll('i').forEach((e, i) => e.classList.toggle('used', e.className.includes('one') ? !!one : i < pu)); K.className = over > 0 ? 'over' : over ? '' : 'full'; K.lastChild.innerHTML = `${u} of ${t}<small>${over > 0 ? `${over} too many` : over ? `${-over} left` : 'all used'}</small>`; K.classList.toggle('arm', !!G.arm);
  }
  $('bank').addEventListener('pointerdown', e => {
    if (busy || !G || e.button) return; e.preventDefault(); e.stopPropagation(); const p = pt(e), lift = e.pointerType === 'mouse' ? 0 : 44, free = [...$('bank').querySelectorAll('i:not(.used)')]; if (!free.length) { SFX.play('tap'); return say('They’re all in use. Tap an atom to take some back.'); }
    const hit = free.map(i => { const r = i.getBoundingClientRect(); return { i, d: Math.abs(r.left + r.width / 2 - e.clientX) }; }).sort((a, b) => a.d - b.d)[0].i; D = { t: hit.classList.contains('one') ? 'one' : 'pair', bank: 1, x: p.x, y: p.y - lift, sx: p.x, sy: p.y, lift, id: e.pointerId }; SFX.play('pick', 6);
  });
  function lockBuild() {
    if (unsaid()) { SFX.play('tap'); askBond(unsaid()); return say('First, say how many electrons are in each bond.'); }
    const r = C.check(idx(), G.m, has('lone'));
    if (r.ok) { B.atoms.forEach((a, i) => { a.fi = r.map[i]; const t = r.form.atoms[a.fi]; a.lp = t.lp; a.rad = t.rad; }); G.form = r.form; const c = mid(); score(F(), c.x, c.y, G.tries ? 'Got it' : PRAISE[rnd(PRAISE.length)]); SFX.play('good', G.chain); IDLE.dance(0, calm()); say(''); burst(c.x, c.y, 26); B.bonds.forEach(b => b.pl = 1); return after(950, advance); }
    if (r.stage === 'atoms' || r.stage === 'float') { SFX.play('tap'); if (r.bad.length) shake(r.bad); return say(G.tier.hints ? r.msg : r.stage === 'atoms' ? 'Not every atom is on the board yet.' : 'Something isn’t joined yet.'); }
    if (r.stage === 'count' && r.short && G.tier.gauge) { SFX.play('tap'); return say(r.msg); }
    if (miss(r.msg, r.bad)) { after(1700, () => { answer(); say(`Here’s ${G.m.text} drawn correctly.`); const c = mid(); score(0, c.x, c.y); after(2300, advance); }); }
  }
  function answer() { // morph the board into the right drawing
    const f = G.m.forms[0], P = answerAt(f), c = zoneC(), pool = B.atoms.slice(); G.form = f;
    B.atoms = f.atoms.map((a, i) => { const x = c.x + P[i][0] * L, y = c.y - 20 - P[i][1] * L, k = pool.findIndex(o => o.el === a.el); const o = k >= 0 ? pool.splice(k, 1)[0] : mk(a.el, x, y); return Object.assign(o, { tx: x, ty: y, lp: a.lp, rad: a.rad, fi: i, bad: 0 }); });
    B.bonds = f.bonds.map(b => ({ a: B.atoms[b.a].id, b: B.atoms[b.b].id, o: b.o, pl: 1 })); SFX.play('unpair');
  }
  const mid = () => { const n = B.atoms.length || 1, c = zoneC(); return B.atoms.length ? { x: B.atoms.reduce((s, a) => s + a.x, 0) / n, y: B.atoms.reduce((s, a) => s + a.y, 0) / n } : c; };

  /* charges */
  const need = a => C.fc(G.form, a.fi);
  function conCharge() { const sum = B.atoms.reduce((s, a) => s + a.fc, 0); $('con').innerHTML = `<h3>Tap each atom to set its formal charge</h3><p>valence electrons − lone electrons − bonds</p><p>${G.tier.gauge ? `Your charges add up to <b>${C.sign(sum)}</b>. They need to reach <b>${C.sign(G.m.q)}</b>.` : 'Leave an atom at 0 if it has no charge.'}</p><p id="note" role="status"></p>`; }
  function lockCharge() {
    const bad = B.atoms.map((a, i) => a.fc !== need(a) ? i : -1).filter(i => i >= 0), c = mid();
    if (!bad.length) { score(F(), c.x, c.y, 'Charged up!'); SFX.play('good', G.chain); IDLE.dance(0, calm()); burst(c.x, c.y, 18); const t = G.m.res > 1 ? 'Right. This one also has resonance: the real bonds are an average of its forms.' : ''; say(t); return t ? after(readTime(t), advance, 1) : after(950, advance); }
    if (miss(chargeClue(B.atoms[bad[0]]), bad)) after(1900, () => { B.atoms.forEach(a => a.fc = need(a)); conCharge(); score(0, c.x, c.y); after(2000, advance); });
  }
  const chargeClue = a => { const t = G.form.atoms[a.fi]; return `${EL[a.el].name}: ${EL[a.el].v} valence − ${2 * t.lp + t.rad} lone − ${C.sumO(G.form, a.fi)} bond${C.sumO(G.form, a.fi) > 1 ? 's' : ''} = ?`; };

  /* magnets: strong early in a round, then light, then off */
  const stage = n => n < G.tier.mag[0] ? 2 : n < G.tier.mag[1] ? 1 : 0;
  const ripples = [], click = (x, y) => { SFX.play('mag'); ripples.push({ x, y, t: 0 }); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} };
  const bonded = s => `${s.n} bonded atom${s.n > 1 ? 's' : ''}`;
  const regs = (m, i) => { const f = m.forms[0], s = C.site(f, i); return `${bonded(s)}${s.lp ? f.atoms[i].rad ? ' + a lone electron' : ` + ${s.lp} lone pair${s.lp > 1 ? 's' : ''}` : ''} = ${s.sn} regions`; };
  /* The rules, shown as a strip under the slider, small angles on the left like the slider. Tap one to try it, and watch the pushes there. */
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const RULES = [[6, '90°', 90], [4, '109.5°', 109.5], [3, '120°', 120], [2, '180°', 180], [5, '90, 120, 180°']];
  const ticks = n => n ? `<i>${'✓'.repeat(Math.min(3, n))}</i>` : '';
  const strip = (q, lit) => { // no question: the rules you've used, on the last screen of a round
    const big = q && q.site.sn > 4, rule = (n, name, t, to, on) => { const a = `${name}<b>${t}</b>${ticks(G.rules[n])}`, c = lit && on ? ' class="me"' : ''; return q ? `<button data-n="${n}" ${n === 'lp' ? '' : to ? `data-t="${to}"` : 'disabled'}${c}>${a}</button>` : `<span>${a}</span>`; };
    return `${q ? '<svg class="lead" aria-hidden="true"></svg>' : ''}<div class="rules">${rule('lp', 'Lone pair', 'tighter', 0, q && q.site.lp && q.real < q.ideal - .6)}${RULES.filter(r => q ? r[0] > 4 === big : r[0] < 5 || G.big).map(([n, t, to]) => rule(n, `${n} regions`, t, to, q && q.site.sn === n)).join('')}</div>`;
  };
  function lead() { // a line from each rule up to its place on the slider
    const v = $('rl') && $('rl').querySelector('.lead'); if (!v) return; const R = v.getBoundingClientRect(), W_ = R.width, k = W_ / (v.clientWidth || W_ || 1), w = W_ / k; if (!w) return; v.setAttribute('viewBox', `0 0 ${w} 14`);
    v.innerHTML = [...$('rl').querySelectorAll('[data-t]')].map(b => { const r = b.getBoundingClientRect(), x = (r.left + r.width / 2 - R.left) / k, t = 15 + (+b.dataset.t - LOW) / (180 - LOW) * (w - 30); return `<path d="M${t.toFixed(1)} 0V3L${x.toFixed(1)} 11V14"${b.classList.contains('me') ? ' class="me"' : ''}/>`; }).join('');
  }
  function help(st) { // how much help this angle gets: 2 says which rule, 1 shows the rules and the pushes, 0 is Exam
    const q = A.q, el = EL[G.form.atoms[q.c].el].name.toLowerCase(); A.st = clamp(st, 0, 2); $('con').classList.remove('mv'); $('rl').innerHTML = A.st ? strip(q, A.st > 1) : ''; $('fm').hidden = !A.st; lead();
    $('rl').querySelectorAll('button').forEach(b => b.onclick = () => { if (busy) return; SFX.play('tap'); moved(); A.go = b.dataset.t ? +b.dataset.t : clamp(Math.round((th() - 2.5) * 2) / 2, LOW, 180); });
    const go = A.odd ? `One lone electron pushes less than a pair, so go wider than ${deg(q.ideal)}.` : q.real < q.ideal - .6 && q.site.lp ? `Lone pairs push harder, so go ${q.ideal - q.real > 12 ? 'well' : 'a bit'} under ${deg(q.ideal)}.` : LAYOUT[q.site.sn + ',' + q.site.lp] ? cap(LAYOUT[q.site.sn + ',' + q.site.lp]) + '.' : `They spread to ${deg(q.ideal)}.${bend(q)}`;
    $('cnt').textContent = A.st > 1 ? `${regs(G.m, q.c)}. ${go}` : A.st ? `Count the regions around ${el}. Then find where the two pushes are equal.` : ''; tellF();
  }

  /* angles: a ball-and-stick model you can turn. js/push.js works out how hard the electrons push. */
  function angleIn(q) {
    const at = i => B.atoms.find(a => a.fi === i), c = at(q.c), a = at(q.a), b = at(q.b);
    if (!A) B.atoms.forEach(x => { x.hx = x.tx; x.hy = x.ty; });
    const was = Math.abs(norm(Math.atan2(a.hy - c.hy, a.hx - c.hx) - Math.atan2(b.hy - c.hy, b.hx - c.hx))) / RAD; let t = clamp(Math.round(was * 2) / 2, 75, 165); if (Math.abs(t - q.real) < 14) t = q.real > 150 ? 130 : q.real + 28; // never start on the answer
    const M = PUSH.model(q, { t, mir: a.hx > b.hx ? 1 : -1 }), P = M.P; A = { q, c, a, b, M, P, oth: P.nb.map(i => at(q.nbs[i])), odd: G.form.atoms[q.c].rad, age: 0 };
    if (calm()) A.age = 9; const show = new Set([c, a, b, ...A.oth]); B.atoms.forEach(x => x.hide = !show.has(x));
    const el = i => G.form.atoms[i].el, lp = A.odd ? 'Lone electron' : P.lone > 1 ? 'Lone pairs' : 'Lone pair', bonds = P.more > 1 ? 'other bonds' : 'other bond';
    A.who = !P.lone ? cap(bonds) : P.more ? `${lp} and ${bonds}` : lp; const few = P.lone && P.more ? `${lp} + bond${P.more > 1 ? 's' : ''}` : A.who; A.many = P.lone + P.more > 1;
    $('con').innerHTML = `<div class="angrow"><h3>Set the <span>${el(q.a)}–${el(q.c)}–${el(q.b)}</span> angle${q.note ? ` <small>${q.note}</small>` : ''}</h3><div class="deg" id="deg"></div></div><input type="range" id="sl" min="${LOW}" max="180" step="0.5" aria-label="Bond angle in degrees"><div id="rl"></div><div id="fm"><div class="fl"><span class="${P.lone ? 'g' : ''}">${P.lone + P.more ? `${few} push${A.many ? '' : 'es'} in` : 'Nothing pushes in'}</span><span>These two push apart</span></div><div class="fb2"><u><i id="fi" class="${P.lone ? 'g' : ''}"></i></u><u><i id="fo"></i></u></div><p id="fs"></p></div><p id="cnt"></p><p id="note" role="status"></p>`;
    help(!G.tier.hints ? 0 : stage(G.angN++) > 1 ? 2 : 1); $('view3').hidden = false; view3(false);
    $('sl').oninput = e => { if (busy) return; A.go = undefined; setTh(+e.target.value); moved(); tickA(); }; A.shown = null; layA(0); lastTick = Math.round(th());
  }
  const th = () => A.M.t, LOW = PUSH.LOW, moved = () => $('con').classList.add('mv'); // on a small screen, the pushes take the place of the first hint
  function setTh(t) { A.M.set(t); }
  let lastTick = 0; const tickA = () => { const t = Math.round(th() / 3); if (t !== lastTick) { lastTick = t; SFX.play('tick', th()); } };
  function view3(flat) { if (A) { A.M.face(flat); tabs3(); } }
  const tabs3 = () => $('view3').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'flat') === A.M.flat)));
  $('view3').onclick = e => { const b = e.target.closest('button'); if (b && A) { SFX.play('tap'); view3(b.dataset.v === 'flat'); } };
  function layA(dt) { // the model, its atoms on the board, and the number
    const z = zoneC(), lo = z.y + z.h / 2, hi = Math.max(z.y - z.h / 2, A.hi || 0), R = Math.min(z.w * .375, (lo - hi) * .375), m = A.M.lay(dt, { x: z.x, y: (lo + hi) / 2 + 2, R }, T, calm()), put = (a, p) => { a.tx = p.x; a.ty = p.y; a.z3 = p.z; };
    put(A.c, m.to([0, 0, 0])); [A.a, A.b, ...A.oth].forEach((a, i) => put(a, m.at[i])); const k = z.x + z.y + z.h + K;
    if (A.at !== k) { A.at = k; const s = $('steps').firstElementChild; A.hi = s ? (s.getBoundingClientRect().bottom - $('cv').getBoundingClientRect().top) / K + 3 : 0; // under the first row of buttons
      const v = $('view3').style; v.left = (DESK.matches ? (z.x + z.w / 2 - Z.x) * K - 124 : Math.max(8, (z.x - z.w / 2 - Z.x) * K)) + 'px'; // Dr. Slug sits on the left of a wide board
       v.top = (z.y + z.h / 2 - Z.y) * K - 40 + 'px'; lead(); }
    B.atoms.forEach(x => { if (x.hide) { x.tx = A.c.tx; x.ty = A.c.ty; } else if (A.age > .7) { x.x = x.tx; x.y = x.ty; x.vx = x.vy = 0; } });
    if (A.shown === m.t || !$('deg')) return; A.shown = m.t; const s = $('sl'); $('deg').textContent = fmt(m.t) + '°'; if (+s.value !== Math.round(m.t * 2) / 2) s.value = m.t; s.style.setProperty('--p', (m.t - LOW) / (180 - LOW)); s.setAttribute('aria-valuetext', fmt(m.t) + ' degrees'); tellF();
  }
  function tellF() { // the two pushes as bars, and which one wins
    if (!$('fm') || $('fm').hidden || !A.P) return; const F = A.P.at(Math.round(th() * 10) / 10), q = A.q, off = Math.abs(th() - q.real), w = f => Math.min(100, f / .6 * 100) + '%', say1 = (h, l) => h / Math.max(l, .001) > 2 ? ' much harder' : h / Math.max(l, .001) > 1.12 ? ' harder' : ' a little harder';
    $('fi').style.width = w(F.in); $('fo').style.width = w(F.out); $('fm').classList.toggle('even', off <= .8);
    $('fs').textContent = off <= .8 ? q.real > 179 ? 'As far apart as they can get. It’s stable here.' : 'The pushes are equal. It’s stable here.' : A.st < 2 && !busy ? '' : F.out > F.in ? q.real > 179 && !F.in ? 'They still push each other away. The angle opens.' : `These two push${say1(F.out, F.in)}. The angle opens.` : `${A.who} push${A.many ? '' : 'es'}${say1(F.in, F.out)}. The angle closes.`;
  }
  function tickAng(dt) { // once a frame
    A.age += dt; if (A.go !== undefined && !busy) { const d = A.go - th(); setTh(Math.abs(d) < .25 || calm() ? A.go : th() + d * Math.min(1, dt * 7)); if (th() === A.go) A.go = undefined; tickA(); } layA(dt);
  }
  const fmt = t => { t = Math.round(t * 2) / 2; return t % 1 ? t.toFixed(1) : t.toFixed(0); }, deg = t => (t % 1 ? t.toFixed(1) : t) + '°';
  function goHome() { B.atoms.forEach(a => { if (a.hx !== undefined) { a.tx = a.hx; a.ty = a.hy; } a.hide = false; }); A = null; $('view3').hidden = true; }
  function angleSay(q, r) { // what the player reads after locking an angle
    const real = deg(q.real), about = q.real === q.ideal ? '' : 'about ';
    const say1 = `${deg(q.ideal)} is the ideal.`; return r === 'miss' ? `It’s ${about}${real}. ${regions(q)}`
      : r === 'bull' ? (q.site.lp && q.real < q.ideal - .5 && !oddAt(q) ? `The lone ${q.site.lp > 1 ? 'pairs squeeze' : 'pair squeezes'} the ideal ${deg(q.ideal)} down to ${about}${real}.${onPaper(q)}` : oddAt(q) ? `${say1} One lone electron pushes less than a pair, so it opens to ${about}${real}.` : q.site.lp && q.real > q.ideal + .5 ? `${say1} Two bulky groups open it to ${about}${real}.` : q.real < q.ideal - .5 && !q.site.lp ? `${say1} The double bond crowds the others in, to ${about}${real}.` : `${regions(q)} Right on.`)
      : r === 'great' ? `Right idea: below ${deg(q.ideal)}. It measures ${about}${real}.${onPaper(q)}` : r === 'ideal' ? `${deg(q.ideal)} is the angle between electron pairs. The lone ${q.site.lp > 1 ? 'pairs push' : 'pair pushes'} the bonds closer, to ${about}${real}.` : `Close. ${regions(q)} Here it’s ${about}${real}.`;
  }
  function lockAngle() {
    const q = A.q, t = Math.round(th() * 2) / 2, r = C.gradeAngle(t, q, G.tier.tol), sq = q.site.lp && q.real < q.ideal - 1, c = A.c;
    if (r.r === 'miss') { const msg = `Not ${deg(t)}. ${G.tier.hints ? regions(q) : ''}`; if (!miss(msg, [A.a, A.b].map(a => B.atoms.indexOf(a)))) return help(A.st + 1); r.f = 0; }
    const m = angleSay(q, r.r);
    const f = r.f * (r.f ? F() : 0); score(f, c.x, c.y - 30, r.r === 'bull' ? 'Bullseye!' : r.r === 'great' ? 'So close!' : r.f ? 'Close' : '');
    if (r.r === 'bull') { SFX.play('bull'); burst(c.x, c.y, 34); IDLE.dance(0, calm()); } else if (r.f) SFX.play('good', 0); say(m, !r.f);
    if (f >= .85) { G.rules[q.site.sn] = (G.rules[q.site.sn] || 0) + 1; if (sq) G.rules.lp = (G.rules.lp || 0) + 1; } $('rl').innerHTML = strip(q, true); $('fm').hidden = false; $('con').classList.add('done'); A.st = 2; A.shown = null;
    A.go = undefined; A.from = th(); A.to = q.real; A.tt = 0; after(readTime(m), advance, 1);
  }
  const LAYOUT = { '5,0': 'three around the middle, 120° apart, and two poles at 90° to them', '5,1': 'the lone pair takes a spot around the middle, where spots start 120° apart', '5,2': 'two lone pairs sit around the middle, so the atoms make a T that starts at 90°', '5,3': 'three lone pairs fill the middle, so the atoms sit at opposite poles, 180° apart', '6,0': 'all 90° apart', '6,1': 'all 90° apart, with the lone pair in one spot', '6,2': 'all 90° apart, with the two lone pairs opposite each other' };
  const oddAt = q => !!G.m.forms[0].atoms[q.c].rad, bend = q => oddAt(q) ? ' One lone electron pushes less than a pair, so it opens wider.' : q.site.lp && q.real < q.ideal - .5 ? ' Lone pairs push harder than bonds, so it squeezes in.' : q.site.lp && q.real > q.ideal + .5 ? ' Two bulky groups push back here, so it opens a little.' : !q.site.lp && q.real < q.ideal - .5 ? ' The double bond takes extra room, so the others sit closer.' : '';
  const regions = q => (LAYOUT[q.site.sn + ',' + q.site.lp] ? `${q.site.sn} regions: ${LAYOUT[q.site.sn + ',' + q.site.lp]}.` : `${q.site.sn} regions spread to ${deg(q.ideal)}.`) + bend(q);
  const onPaper = q => q.site.sn === 4 && q.site.lp && q.ideal - q.real > 12 ? ` That’s lower than the simple rule suggests. On paper, “less than ${deg(q.ideal)}” is the usual answer.` : '';

  /* quizzes */
  function conQuiz(p) {
    $('con').innerHTML = `<h3 class="q">${p.ask}</h3>${p.sub ? `<p>${p.sub}</p>` : ''}<div class="opts ${p.five ? 'five' : p.wide ? 'wide' : ''}">${p.opts.map(o => `<button>${o}</button>`).join('')}</div><p id="note" role="status"></p>`; const t0 = p.opts.length < 3 ? 1 : Math.min(G.tier.tries, 2);
    const bs = [...$('con').querySelectorAll('.opts button')], good = p.multi ? null : bs[p.opts.indexOf(p.right)];
    if (p.multi) return bs.forEach(b => { b.setAttribute('aria-pressed', 'false'); b.onclick = () => { if (busy) return; b.setAttribute('aria-pressed', b.classList.toggle('on')); SFX.play('tap'); }; });
    bs.forEach(b => b.onclick = () => { if (busy || b.classList.contains('x')) return; const c = mid();
      if (b === good || (p.also && b.textContent === p.also)) { b.classList.add('y'); G.orb = p.orb ? { t: p.orb, b: p.bond } : null; score(F(), c.x, c.y, G.tries ? 'Got it' : 'Yes!'); SFX.play('good', G.chain); IDLE.dance(0, calm()); burst(c.x, c.y, 16); say(p.why); return after(readTime(p.why) + (p.orb ? 900 : 0), advance, 1); }
      b.classList.add('x'); miss(G.tries + 1 >= t0 ? p.why : p.clue || 'Not that one.'); if (G.tries >= t0) { good.classList.add('y'); G.orb = p.orb ? { t: p.orb, b: p.bond } : null; score(0, c.x, c.y); after(readTime(p.why) + 600, advance, 1); } });
  }
  /* ---------- typing a number: Exam asks for it, Guided lets you pick ---------- */
  const EXPO = '⁰¹²³⁴⁵⁶⁷⁸⁹', UNITS = /^(J|Hz|nm|m|g|K|°C|mol|g\/mol|g\/mL|M|%|kJ|m\/s|amu|L|atm|mmHg|torr|pm|g\/cm³|kPa|ppm|J\/\(g·°C\)|J\/K|kJ\/mol|V|C|A|s|min|h|days|years|M\/s|MeV|s⁻¹|min⁻¹|h⁻¹|minutes|hours|billion years)?$/, nums = {};
  function readNum(s) { // "−3.06 × 10⁻¹⁹ J" to a value and a unit, or null if the answer isn't a number with a unit
    if (typeof s !== 'string') return null; if (s in nums) return nums[s]; const m = s.match(/^([+−]?)([\d,]*\.?\d+)(?: × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?: ?(\D.*))?$/);
    return nums[s] = !m || !UNITS.test(m[4] || '') ? null : { v: +((m[1] === '−' ? '-' : '') + m[2].replace(/,/g, '') + 'e' + (m[3] ? [...m[3]].map(c => c === '⁻' ? '-' : EXPO.indexOf(c)).join('') : 0)), unit: m[4] || '', signed: !!m[1], sci: !!m[3] };
  }
  const typed = p => !!(p && p.quiz && !p.multi && (G.tierN > 0 || G.paper) && !/^Which\b/.test(p.ask) && (n => n && (n.unit || n.sci || p.num))(readNum(p.right))); // "Which of these" needs its choices
  const showNum = s => { const [m, e] = s.split('e'); return (m.replace('-', '−') || (e === undefined ? '' : '1')) + (e === undefined ? '' : ` × 10${[...e].map(c => c === '-' ? '⁻' : EXPO[c]).join('') || '<i>□</i>'}`); };
  function conNum(p) {
    const n = readNum(p.right), K = [1, 2, 3, 4, 5, 'x', 6, 7, 8, 9, 0, '.', ...(n.sci || n.signed ? ['-'] : []), ...(n.sci ? ['e'] : [])], T = { x: '⌫', '-': '+/−', e: '×10<sup>x</sup>' }, A1 = { x: 'Delete', '-': 'Change the sign', e: 'Times ten to the power', '.': 'Decimal point' };
    G.num = ''; $('con').innerHTML = `<h3 class="q">${p.ask}</h3>${p.sub ? `<p>${p.sub}</p>` : ''}<output id="typed" aria-live="polite"></output><div class="keys">${K.map(k => `<button data-k="${k}" class="${'-e'.includes(k) ? 'w' + (n.sci ? '' : ' all') : ''}"${A1[k] ? ` aria-label="${A1[k]}"` : ''}>${T[k] || k}</button>`).join('')}</div><p id="note" role="status"></p>`;
    $('con').querySelector('.keys').onclick = e => { const b = e.target.closest('button'); if (b) pressNum(b.dataset.k); }; paintNum(p);
  }
  const paintNum = (p, done) => { const n = readNum(p.right), o = $('typed'); if (!o) return; o.className = done ? 'y' : ''; o.innerHTML = done ? p.right : `${showNum(G.num) || '<i>?</i>'} ${n.unit}`; };
  function pressNum(k) {
    const p = G && G.phs[G.pi]; if (busy || !typed(p)) return; const n = readNum(p.right); let [m, e] = G.num.split('e');
    if (k === 'x') { if (e !== undefined) e = e ? e.slice(0, -1) : undefined; else m = m.slice(0, -1); }
    else if (k === 'e') { if (!n.sci) return; if (e === undefined && /\d/.test(m)) e = ''; }
    else if (k === '-') { if (!n.sci && !n.signed) return; const f = s => s[0] === '-' ? s.slice(1) : '-' + s; if (e !== undefined) e = f(e); else if (n.signed) m = f(m); else return say('Type the number, then ×10ˣ, then the sign.'); }
    else if (e !== undefined) { if (k !== '.' && e.replace('-', '').length < 2) e += k; } else if (m.length < 9 && !(k === '.' && m.includes('.'))) m += k;
    G.num = m + (e === undefined ? '' : 'e' + e); SFX.play('tap'); say(''); paintNum(p);
  }
  function lockNum(p) {
    const n = readNum(p.right), v = G.num.endsWith('e') || /[e]-$/.test(G.num) ? NaN : parseFloat(G.num), c = mid(); if (!/\d/.test(G.num) || isNaN(v)) { SFX.play('tap'); return say('Type a number first.'); }
    const deg = /°C/.test(p.ask) && /^(K|°C)$/.test(n.unit) && n.v % 1 === 0, tol = n.unit === 'amu' ? .0016 : /^(K|°C|kJ|%|mmHg)$/.test(n.unit) ? .004 : .011, near = (a, b) => Math.abs(a - b) <= (p.abs || (deg ? .2 : (p.tol || tol) * Math.abs(b))) + 1e-300, show = f => { paintNum(p, 1); score(f, c.x, c.y, f ? G.tries ? 'Got it' : 'Yes!' : ''); say(p.why); after(readTime(p.why) + (f ? 0 : 600), advance, 1); };
    if (near(v, n.v) && /^Write\b/.test(p.ask) && n.sci && !(G.num.includes('e') && Math.abs(parseFloat(G.num.split('e')[0])) >= 1 && Math.abs(parseFloat(G.num.split('e')[0])) < 10)) { SFX.play('tap'); return say('That’s the same number, but not in scientific notation. Use a number from 1 to 10, times a power of ten.'); }
    if (near(v, n.v)) { SFX.play('good', G.chain); IDLE.dance(0, calm()); burst(c.x, c.y, 16); return show(F()); }
    const off = v ? Math.log10(Math.abs(v / n.v)) : 0, ten = Math.abs(off) > .5 && Math.abs(off - Math.round(off)) < .005, tip = near(-v, n.v) ? 'Right size, wrong sign.' : ten ? n.sci ? 'Right digits. Check the power of ten.' : 'Right digits, but the decimal point is off. Check your units.' : `Not ${showNum(G.num)}.`;
    if (miss(`${tip} ${G.tier.hints && !ten ? p.clue || '' : ''}`)) show(0); else { G.num = ''; paintNum(p); }
  }
  /* ---------- explain it in your own words, then grade it against a model answer ---------- */
  function conSay(p) {
    $('con').innerHTML = `<h3 class="q">${p.ask}</h3><textarea id="words" rows="3" maxlength="400" aria-label="Your answer" placeholder="Explain it in a sentence or two"></textarea><p id="note" role="status"></p>`;
  }
  function lockSay(p) {
    const w = $('words'), c = mid();
    if (w) { const t = w.value.trim(); if (t.split(/\s+/).length < 4) { SFX.play('tap'); return say('Write a full sentence first.'); } w.blur(); $('con').innerHTML = `<p class="mine"></p><p class="ckP">Compare yours with this answer:</p><p class="model">${p.model}</p><p class="ckP">Check that you made ${p.marks.length > 1 ? `these ${p.marks.length > 2 ? p.marks.length : 'two'} points` : 'this point'}, in any words:</p><ul class="ckL">${p.marks.map(m => `<li><span>${m}</span></li>`).join('')}</ul>${ASKED}`; $('con').querySelector('.mine').textContent = `You: ${t}`; $('con').scrollTop = 0; SFX.play('order', 2); $('lock').hidden = $('hint').hidden = $('skip').hidden = true;
      return asked(() => score(G.shown ? .6 : 1, c.x, c.y, '')); }
  }
  /* The end of a written question or an explanation. The steps on screen have done the checking, so there's nothing to grade: look yours over, then either go on or ask for another. */
  const ASKED = '<div class="ckB"><button class="big" id="ckYes">I understand it</button><button class="big alt" id="ckMore">Add another practice problem</button></div><p id="note" role="status"></p>';
  function asked(done) { const go = more => { if (busy) return; busy = true; $('ckYes').disabled = $('ckMore').disabled = true; done(); if (more) oneMore(); else { const c = mid(); SFX.play('good', G.chain); IDLE.dance(0, calm()); burst(c.x, c.y, 18); } after(more ? 1100 : 700, advance); }; $('ckYes').onclick = () => go(0); $('ckMore').onclick = () => go(1); }
  function oneMore() { // another like this, a couple of pills later: a different one on the same idea if there is one, or the same kind with new numbers
    const I = G.idea, used = [G.key, ...G.queue], d0 = diff(G.key), level = G.lv ? [...new Set([...G.lv.pool, G.lv.boss])] : G.keys, ok = k => !used.includes(k) && (G.paper ? PAPER.can(k, G.skills) : !/^(q|ask):/.test(k)), near = ks => shuffle(ks.filter(ok)).sort((a, b) => Math.abs(diff(a) - d0) - Math.abs(diff(b) - d0))[0], k = near(I.keys) || near(level) || G.key;
    G.queue.splice(Math.min(2, G.queue.length), 0, k); G.again[k] = (G.again[k] || 0) + 1; if (G.ids) G.ids[k] = I.id; if (G.paper) G.write[k] = (G.write[k] || 0) + 1; G.asked = 1; tube(); const t = tubeAt(); pops.push({ x: t.x, y: t.y0 + 60 / K, t: -.1, s: '+1', big: 1 }); SFX.play('drop'); say(`${item(k).name} is in your tube${G.paper ? ', to write out' : ''}.`); park();
  }
  /* ---------- on paper: an exam question to write out, then the steps on screen check it, then you look over your own page ---------- */
  const seeded = (n, fn) => { // the same numbers every time you come back to a problem
    const real_ = Math.random; let a = n >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { return fn(); } finally { Math.random = real_; } };
  function written() { // which problems of this round go on paper: the last one that suits it, or all of them, or none
    if (S.paper === 'off' || G.lv && G.lv.id === 'chain') return {}; const ok = G.keys.filter(k => PAPER.can(k, G.skills)); return Object.fromEntries((S.paper === 'all' ? ok : ok.slice(-1)).map(k => [k, 1])); }
  const unread = () => !!(G && G.pq && !(G.wrote && G.wrote[G.key] !== undefined)), grading = () => { G.phs = [...G.phs, { k: 'paper', grade: 1, base: 0, ask: 'Check your paper', marks: G.pq.marks, checks: G.pq.checks, kfig: G.pq.kfig }]; };
  function paper(key, again) {
    const q = G && G.key === key && G.pq, d = $('paper'); if (!q || document.querySelector('dialog[open]')) return; let done = 0; const s_ = n => `${n} point${n > 1 ? 's' : ''}`, rv = !again && G.tier.hints && REVIEW.of(G.idea.id, key);
    $('paperIn').innerHTML = `<div class="ppTop"><svg id="ppSlug" viewBox="0 0 200 180" aria-hidden="true"></svg><div><small>${again ? 'Your question' : G.sideA ? 'Try a new one on paper' : 'Get a pencil and paper'}</small><h2 id="ppT">Exam question</h2></div><p><b>${s_(q.pts)}</b>about ${q.min} min</p></div>${q.q ? `<p class="ppQ">${q.q}</p>` : ''}${q.fig ? `<div class="exF">${q.fig}</div>` : ''}<ol class="ppL">${q.parts.map((t, i) => `<li${q.parts.length < 2 ? ' class="one"' : ''}><b>(${'abcdefgh'[i]})</b><span>${t}</span><small>${s_(q.per[i])}</small></li>`).join('')}</ol>
      ${again ? '' : `<p class="ppH">Write it out the way you would on a midterm or a final: every step, with units. Then check it here, one part at a time.</p>`}<div class="row">${again ? '<button class="big" id="ppGo">Back</button>' : '<button class="big alt" id="ppNo">Skip paper</button><button class="big" id="ppGo">I’ve written it</button>'}</div>${rv ? '<button class="ppR" id="ppRv">Review the key points first</button>' : ''}`; POSE.hero($('ppSlug'), 'clipboard', { loops: 1 });
    const shut = v => { if (done) return; done = 1; if (d.open) d.close(); if (again || !G || G.key !== key) return; (G.wrote = G.wrote || {})[key] = v; if (!v) { park(); return review(key); } G.paper = true; grading(); G.pi--; advance(); if (DESK.matches) say('Now check it. Use the numbers on your paper.'); park(); SFX.play('order', 1); };
    d.onclose = () => shut(0); $('ppGo').onclick = () => shut(1); if ($('ppNo')) $('ppNo').onclick = () => shut(0); if (rv) $('ppRv').onclick = () => { done = 1; d.close(); G.toPaper = 1; review(key, 1); }; d.showModal(); d.scrollTop = 0; $('ppGo').focus({ preventScroll: true });
  }
  function conGrade(p) { // look over your paper. Anything you missed on screen is marked, because that's what's most likely wrong on the page too
    const n = G.pq.parts.length, bad = p.checks.map(c => c.at.some(i => G.phs[i] && G.phs[i].f !== undefined && G.phs[i].f < .85)), miss = bad.filter(Boolean).length, ord = [...bad.keys()].sort((a, b) => bad[b] - bad[a]); // the lines to fix come first
    showKey(p.kfig, 'Correct drawing'); const small = p.kfig && $('keyD').clientHeight < 100; if (small) showKey(); // a short screen has no room for it on the board, so it starts the list
    $('con').innerHTML = `<h3 class="q">Check your paper</h3><p class="ckP">${miss ? `You missed ${miss === 1 ? 'one thing' : `${miss} things`} on screen. Fix ${miss === 1 ? 'the marked line' : 'the marked lines'} on your paper, then compare the rest.` : 'You got every step right on screen. Compare your paper with these:'}</p>${small ? `<div class="exF">${p.kfig}</div>` : ''}<ul class="ckL">${ord.map(i => [p.checks[i], i]).map(([c, i]) => `<li class="${bad[i] ? 'fix' : ''}">${n > 1 ? `<b class="ltr">(${'abcdefgh'[c.part]})</b>` : ''}<span>${bad[i] ? '<em>Fix this one</em>' : ''}<b>${c.what}</b>${p.marks[i][1]}</span></li>`).join('')}</ul>${ASKED}`; $('con').scrollTop = 0; asked(() => { p.f = 1; G.score += 40; G.pts += 40; hud(); const c = mid(); pops.push({ x: c.x, y: c.y, t: 0, s: '+40 on paper' }); park(); });
  }
  function lockMulti(p) {
    const bs = [...$('con').querySelectorAll('.opts button')], on = bs.filter(b => b.classList.contains('on')).map(b => b.textContent), extra = on.some(o => !p.right.includes(o) && !(p.okay || []).includes(o)), full = p.right.every(o => on.includes(o) || (p.skip || []).includes(o)), label = on.some(o => /olar$/.test(o)), c = mid(); if (!on.length) return say('Pick at least one.');
    const show = () => { bs.forEach(b => { b.classList.remove('on'); if (p.right.includes(b.textContent)) b.classList.add('y'); }); stick(); };
    if (!extra && full) { show(); score(F(), c.x, c.y, G.tries ? 'Got it' : 'Stuck fast!'); SFX.play('good', G.chain); IDLE.dance(0, calm()); burst(c.x, c.y, 24); say(p.why); return after(readTime(p.why) + 500, advance, 1); }
    if (miss(label ? '“Polar” and “nonpolar” describe a molecule. Name the forces.' : `${extra ? 'One of those doesn’t apply.' : 'There’s at least one more.'} ${G.tier.hints ? p.clue || '' : ''}`)) after(1500, () => { show(); say(p.why); score(0, c.x, c.y); after(readTime(p.why) + 500, advance, 1); });
  }
  function stick() { // the two molecules slide together along the bond they just made
    const z = G.card; if (!z || !z.two || G.glued) return; G.glued = 1; const a = B.atoms[z.glue ? z.glue[0] : 0], b = B.atoms[z.glue ? z.glue[1] : z.grp[1]], up = a.g ? b : a, dn = a.g ? a : b, d = Math.hypot(a.tx - b.tx, a.ty - b.ty), gap = Math.min(...B.atoms.flatMap(q => q.g ? [] : B.atoms.filter(w => w.g).map(w => Math.hypot(q.tx - w.tx, q.ty - w.ty)))), k = clamp((gap - 1.2 * L) / d, 0, .6), dx = (dn.tx - up.tx) * k / 2, dy = (dn.ty - up.ty) * k / 2;
    B.atoms.forEach(q => { const m = q.g ? -1 : 1; q.tx += dx * m; q.ty += dy * m; }); SFX.play('mag');
  }

  /* ---------- the steps that play differently ---------- */
  function lay() { // put a card's drawing on the board
    const z = G.card; B.atoms = z.atoms.map((a, i) => mk(a.el, 0, 0, { fi: i, u: a.u, v: a.v, lp: a.lp || 0, rad: a.rad, nh: a.nh, hc: 0, tlp: a.tlp, q: a.q, g: a.g, fc: a.fc || 0 })); B.bonds = z.bonds.map(b => ({ a: B.atoms[b.a].id, b: B.atoms[b.b].id, o: b.o, src: b, pl: .6 })); fit(true);
  }
  function fit(now) { // turn and size it so it fills the board
    const z = G.card, c = zoneC(), w = c.w - 10, h = c.h - 12; if (!B.atoms.length) return; let best = null; const sets = [B.atoms, ...(z.to ? [z.to.atoms] : [])];
    for (let r = 0; r < (z.two || z.to || G.key.startsWith('res') ? 1 : 180); r += 5) { const cs = Math.cos(r * RAD), sn = Math.sin(r * RAD); let l = 999, m = null; sets.forEach(A => { const x = A.map(a => a.u * cs - a.v * sn), y = A.map(a => a.u * sn + a.v * cs), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y); l = Math.min(l, w / (x1 - x0 + 1.05), h / (y1 - y0 + 1.05)); m = m || [(x0 + x1) / 2, (y0 + y1) / 2]; }); if (!best || l > best.l + .5) best = { l, cs, sn, m }; }
    L = clamp(best.l, 16, z.line ? 62 : 88); B.atoms.forEach(a => { a.tx = c.x + (a.u * best.cs - a.v * best.sn - best.m[0]) * L; a.ty = c.y - (a.u * best.sn + a.v * best.cs - best.m[1]) * L; if (now) { a.x = a.tx; a.y = a.ty; } }); if (G.glued) { G.glued = false; stick(); }
  }
  const nearA = (p, max, ok) => { let b = null; B.atoms.forEach(a => { if (ok && !ok(a)) return; const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < max && (!b || d < b.d)) b = { a, d }; }); return b && b.a; };
  const api = (dt, p, still) => ({ g, T, dt: dt || 0, p, pi: G.pi, first: G.phs[0], still, busy, st: G.card.st, card: G.card, tier: G.tier, teach: teaching(), con: $('con'), $, zone: zoneC, ball, pill, tag, line, hue, rods: (x1, y1, x2, y2, o, w) => rods(x1, y1, x2, y2, o, w, 0), say, play: SFX.play,
    run: G, phone: !DESK.matches, box: boardBox, dots: (x, y, a, r, n, col, size) => { const l = L; L = size; dots(x, y, a, r, n, col); L = l; }, spread: pairSpots, burst, pop: (x, y, s) => pops.push({ x, y, t: -.25, s, sm: 1 }), slip: () => { G.tries++; slip(); }, seen: k => { if (!S.seen[k]) { S.seen[k] = 1; save(); } if (/^demolink/.test(TUTOR.key || '')) TUTOR.clear(); },
    next: () => goalAt(0), soon: () => [1, 2].map(goalAt).filter(Boolean), found: k => { if (S.found[k]) return false; S.found[k] = 1; (G.fresh = G.fresh || []).push(k); save(); return true; }, bonus: (n, x, y, s) => { G.score += n; hud(); pops.push({ x, y: y - 24, t: 0, s }, { x, y: y + 14, t: -.12, s: '+' + n }); }, win: chained });
  const goalAt = i => { const k = G && G.queue[i]; return k && k.startsWith('chain:') ? CHAIN.goal(k.slice(6)) : null; };
  const boardBox = () => { const d = DESK.matches, top = d ? 4 : 78, e = d ? 10 : 5; return { x: Z.x + e, y: Z.y + top, w: Z.w - tubeW() - 2 * e, h: Z.h - top - (d ? 8 : 5) }; }; // where chain mode's atoms go
  const live = p => { const a = api(0, p, calm()); Object.defineProperties(a, { busy: { get: () => busy }, T: { get: () => T } }); return a; }; // for buttons, which outlive one frame
  function task(p) {
    if (G.card.late) B.atoms.forEach(a => { a.hide = p.t === 'rank'; });
    if (SCENES.task[p.t]) { if (p.t === 'chain') setTimeout(linkDemo, 1100); return SCENES.task[p.t].deck(p, live(p)); }
    const say0 = { pick: '', hyd: 'Every corner and line end is a carbon.', pairs: 'Each tap adds a pair.', flip: 'Tap bonds and atoms to change them.', smash: 'Breaking bonds costs energy.' }[p.t];
   
    if (p.t === 'balance') return conEq(); if (p.t === 'tune') return conTune(p); if (p.t === 'explain') return conSay(p);
    $('con').innerHTML = `<h3 class="q">${p.t === 'smash' ? 'Smash every bond' : p.ask}</h3>${p.t === 'smash' ? `<div class="deg" id="deg">${B.bonds.length} to go</div>` : ''}<p id="cnt">${say0}</p><p id="gg"></p><p id="note" role="status"></p>`;
    B.atoms.forEach(a => a.sel = false); if (p.t === 'pick') pickLabel(p); if (p.t === 'flip') { hist = []; flipGauge(); $('undo').disabled = true; } if (p.t === 'smash') G.en = 0;
  }
  const pickLabel = p => { const n = B.atoms.filter(a => a.sel).length; if ($('cnt')) $('cnt').textContent = n ? `${n} marked` : p.none ? `If ${low(p.none)}, submit without marking any.` : ''; };
  const flipGauge = () => { if (!G.tier.gauge) return; const n = C.placed(idx()), t = G.m.total; if ($('gg')) $('gg').innerHTML = `<b>${n}</b> of <b>${t}</b> electrons in use${n > t ? '. Too many.' : ''}`; };
  function lockTask(p) {
    if (p.t === 'explain') return lockSay(p);
    const c = mid(), win = (word, n = 26) => { score(F(), c.x, c.y, G.tries ? 'Got it' : word); SFX.play('good', G.chain); IDLE.dance(0, calm()); burst(c.x, c.y, n); say(p.why || ''); after(p.why ? readTime(p.why) : 1100, advance, 1); };
    const lose = (msg, bad, fix) => { if (miss(msg, bad)) after(1600, () => { fix(); say(p.why || ''); score(0, c.x, c.y); after(readTime(p.why || '') + 600, advance, 1); }); }, hint = G.tier.hints ? p.clue || '' : '';
    const scn = SCENES.task[p.t]; if (scn) { const r = scn.check(p, live(p)); if (r.ok) return win(PRAISE2[rnd(PRAISE2.length)]); if (r.soft) { SFX.play('tap'); return say(r.msg); } return lose(r.msg + (r.hint && hint ? ' ' + hint : ''), null, () => scn.fix(live(p))); }
    if (p.t === 'pick') { const extra = [], lack = []; B.atoms.forEach((a, i) => { if (a.sel && !p.req.has(i) && !p.opt.has(i)) extra.push(i); if (!a.sel && p.req.has(i)) lack.push(i); }); if (!extra.length && !lack.length) return win('Spotted!'); return lose(`${extra.length ? 'Something there doesn’t belong.' : 'There’s more to find.'} ${hint}`, extra, () => B.atoms.forEach((a, i) => a.sel = p.req.has(i))); }
    if (p.t === 'hyd') { const bad = B.atoms.map((a, i) => a.el === 'C' && a.hc !== a.nh ? i : -1).filter(i => i >= 0); if (!bad.length) return win('All found!'); const b = ord(B.atoms[bad[0]].id); return lose(`The shaking carbon shows ${b} bond${b > 1 ? 's' : ''}. ${G.tier.hints ? 'It always needs 4, counting each line of a double bond.' : ''}`, [bad[0]], () => B.atoms.forEach(a => a.hc = a.nh)); }
    if (p.t === 'pairs') { const bad = B.atoms.map((a, i) => a.lp !== a.tlp ? i : -1).filter(i => i >= 0); if (!bad.length) return win('Every electron!'); const a = B.atoms[bad[0]], n = ord(a.id); return lose(`${EL[a.el].name} shows ${n} bond${n > 1 ? 's' : ''}, so ${2 * n} electrons. ${a.tlp ? `It wants 8${a.lp > a.tlp ? ', and you’ve gone past that' : ''}.` : 'It has no lone pairs here.'}`, [bad[0]], () => B.atoms.forEach(a => a.lp = a.tlp)); }
    if (p.t === 'flip') { const f = G.form, h = idx(), nh = i => B.atoms[i].nh || 0, n = C.placed(h), fcs = (g) => g.atoms.reduce((s, a, i) => s + Math.abs(EL[a.el].v - 2 * a.lp - a.rad - C.sumO(g, i) - nh(i)), 0), same = h.bonds.every((b, i) => b.o === f.bonds[i].o) && h.atoms.every((a, i) => a.lp === f.atoms[i].lp);
      if (same) { SFX.play('tap'); return say('That’s the one you started with. Move some electrons first.'); } const bad = h.atoms.map((a, i) => a.el !== 'H' && (EL[a.el].p > 2 ? C.around(h, i) < 8 : C.around(h, i) + 2 * nh(i) !== 8) ? i : -1).filter(i => i >= 0);
      if (n === G.m.total && !bad.length && fcs(h) <= fcs(f)) return win('New form!', 34);
      const m = n !== G.m.total ? `That uses ${n} electrons, and it has to be ${G.m.total}.` : bad.length ? `${EL[h.atoms[bad[0]].el].name} has ${C.around(h, bad[0]) + 2 * nh(bad[0])} electrons around it and needs 8.` : 'Everyone has 8, but the charges got bigger. Try another arrangement.';
      return lose(m, bad.slice(0, 1), () => { const alt = other(f, nh, fcs); if (alt) { B.bonds.forEach((b, i) => { b.o = alt.bonds[i].o; b.pl = 1; }); B.atoms.forEach((a, i) => a.lp = alt.atoms[i].lp); } }); }
    if (p.t === 'tune') { const w = G.card.wave; if (w >= p.lo && w <= p.hi) return win('Tuned!'); return lose(`${w} nm isn’t it. ${hint}`, null, () => { G.card.wave = Math.round((p.lo + p.hi) / 2); }); }
    if (p.t === 'balance') { const e = G.card.eq, co = G.co, sides = tally(), off = sides.find(x => x.l !== x.r), gcd = co.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; });
      const fix = () => { G.co = [...e.A, ...e.Z].map(x => x.n); conEq(); titleEq(); }; if (off) { p.why = 'Here it is, balanced.'; return lose(`${EL[off.el].name}: ${off.l} on the left, ${off.r} on the right.`, null, fix); }
      if (gcd > 1) { SFX.play('tap'); return say(`Balanced! Now shrink it: every number divides by ${gcd}.`); } p.why = 'Level. Same atoms in as out.'; titleEq(); return win('Balanced!', 34); }
  }
  function other(f, nh, fcs) { // find another valid form, for when she runs out of tries
    const n = f.bonds.length, o = f.bonds.map(b => b.o); let out = null; const heavy = f.bonds.map(b => f.atoms[b.a].el !== 'H' && f.atoms[b.b].el !== 'H');
    (function go(i) { if (out) return; if (i === n) { const g = { atoms: f.atoms.map((a, k) => ({ ...a, lp: a.el === 'H' ? 0 : 4 - nh(k) - f.bonds.reduce((s, b, j) => s + (b.a === k || b.b === k ? o[j] : 0), 0) })), bonds: f.bonds.map((b, j) => ({ ...b, o: o[j] })) }; if (g.atoms.every(a => a.lp >= 0) && C.placed(g) === C.placed(f) && fcs(g) <= fcs(f) && o.some((x, j) => x !== f.bonds[j].o)) out = g; return; } for (const x of heavy[i] ? [1, 2, 3] : [1]) { o[i] = x; go(i + 1); } })(0); return out;
  }
  function crack(b) { // smash one bond, then rebuild when none are left
    const x = by(b.a), y = by(b.b), z = G.card, e = z.price(b.src), mx = (x.x + y.x) / 2, my = (x.y + y.y) / 2, an = Math.atan2(y.y - x.y, y.x - x.x); B.bonds.splice(B.bonds.indexOf(b), 1); G.en += e; $('deg').textContent = B.bonds.length + ' to go'; if (G.tier.counts) $('cnt').textContent = `${G.en} kJ in so far.`; SFX.play('snap'); burst(mx, my, 14); pops.push({ x: mx, y: my, t: 0, s: `${z.label(b.src)}  +${e}`, sm: 1 });
    [[x, -1], [y, 1]].forEach(([a, d]) => { a.vx += Math.cos(an) * d * 420; a.vy += Math.sin(an) * d * 420; a.tx += Math.cos(an) * d * L * .16; a.ty += Math.sin(an) * d * L * .16; }); if (B.bonds.length) return;
    after(900, () => { const to = z.to, pool = B.atoms.slice(); B.atoms = to.atoms.map((t, i) => { const a = pool.splice(pool.findIndex(q => q.el === t.el), 1)[0]; return Object.assign(a, { u: t.u, v: t.v, g: t.g, fi: i, lp: 0, tlp: t.tlp }); }); fit(); $('con').querySelector('h3').textContent = 'New bonds form'; $('cnt').textContent = 'Making bonds gives it back.'; $('deg').textContent = ''; const key = G.key, run = G;
      to.bonds.forEach((q, i) => setTimeout(() => { if (G !== run || G.key !== key) return; B.bonds.push({ a: B.atoms[q.a].id, b: B.atoms[q.b].id, o: q.o, pl: 1 }); SFX.play('bond'); const m = B.atoms[q.a]; burst(m.x, m.y, 5); if (i === to.bonds.length - 1) { B.atoms.forEach(a => a.lp = a.tlp); $('deg').textContent = 'Done'; const c = mid(); score(1, c.x, c.y, 'Rebuilt!'); after(1300, advance); } }, 650 + i * 170)); busy = true; });
  }
  /* balancing */
  const tally = () => { const e = G.card.eq, all = [...e.A, ...e.Z]; return e.els.map(el => { let l = 0, r = 0; all.forEach((x, i) => { const n = (CARDS.count(x.f)[el] || 0) * G.co[i]; if (i < e.A.length) l += n; else r += n; }); return { el, l, r }; }); };
  const fsub = f => f.replace(/\d+/g, d => `<sub>${d}</sub>`), titleEq = raw => { const e = G.card.eq, t = l => l.map(x => (x.n > 1 && !raw ? x.n + ' ' : '') + fsub(x.f)).join(' + '); $('formula').innerHTML = `<span style="font-size:.62em">${t(e.A)} → ${t(e.Z)}</span>`; };
  function conEq() {
    const e = G.card.eq, all = [...e.A, ...e.Z]; if (!G.co) { G.co = all.map(() => 1); titleEq(true); }
    $('con').innerHTML = `<h3 class="q">${G.tier.gauge ? 'Level every seesaw' : 'Balance the equation'}</h3><div class="eqn">${all.map((x, i) => `${i === e.A.length ? '<i>→</i>' : i ? '<i>+</i>' : ''}<div><button data-i="${i}" data-d="1" aria-label="More ${x.f}">+</button><b>${G.co[i]}</b><span>${fsub(x.f)}</span><button data-i="${i}" data-d="-1" aria-label="Less ${x.f}">−</button></div>`).join('')}</div><p id="note" role="status"></p>`;
    $('con').querySelectorAll('.eqn button').forEach(b => b.onclick = () => { if (busy) return; const i = +b.dataset.i, v = clamp(G.co[i] + +b.dataset.d, 1, 9); if (v === G.co[i]) return; G.co[i] = v; b.parentNode.querySelector('b').textContent = v; const lv = G.tier.gauge && tally().every(x => x.l === x.r); SFX.play(lv ? 'mag' : 'order', 2); say(''); });
  }
  function conTune(p) { $('con').innerHTML = `<div class="angrow"><h3>${p.ask}</h3><div class="deg" id="deg"></div></div><input type="range" id="sl" min="380" max="750" step="2" value="${G.card.wave}" aria-label="Wavelength in nanometers"><p id="note" role="status"></p>`; const f = () => { $('deg').textContent = G.card.wave + ' nm'; }; f(); $('sl').oninput = e => { if (busy) return; G.card.wave = +e.target.value; f(); SFX.play('tick', 180 - (G.card.wave - 380) / 3); }; }
  const hue = l => { const [r, q, b] = l < 440 ? [(440 - l) / 60 * .75 + .25, 0, 1] : l < 490 ? [0, (l - 440) / 50, 1] : l < 510 ? [0, 1, (510 - l) / 20] : l < 580 ? [(l - 510) / 70, 1, 0] : l < 645 ? [1, (645 - l) / 65, 0] : [1, 0, 0]; return `rgb(${[r, q, b].map(v => Math.round(60 + 195 * v)).join()})`; };
  function drawWave(still) { const z = G.card, c = zoneC(), x0 = Z.x + 6, x1 = Z.x + Z.w - tubeW() - 8, w = 26 + (z.wave - 380) / 370 * 84, A = Math.min(58, Z.h * .16), v = still ? 0 : T * 90, col = hue(z.wave); z.seen = (z.seen || w) + (w - (z.seen || w)) * .2; [[26, .16], [14, .3], [6, 1]].forEach(([lw, al]) => { g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let x = x0; x <= x1; x += 3) { const y = c.y + A * Math.sin((x - v) / z.seen * 2 * Math.PI); x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }); g.globalAlpha = 1;
    const m = (x0 + x1) / 2, y = c.y + A + 34; g.strokeStyle = '#eef4f8'; g.lineWidth = 3; line(m - z.seen / 2, y, m + z.seen / 2, y); line(m - z.seen / 2, y - 7, m - z.seen / 2, y + 7); line(m + z.seen / 2, y - 7, m + z.seen / 2, y + 7); pill(m, y + 24, 'one wavelength', '#14191dc7', '#cde6f6', 14); }
  const tip = {}, ION5 = m => [['O', -1.7, .4], [m, -.85, -.25], ['O', 0, .4], [m, .85, -.25], ['O', 1.7, .4]], UNIT = { H2O: [['O', 0, -.2], ['H', -.8, .4], ['H', .8, .4]], CO2: [['O', -1.05, 0], ['C', 0, 0], ['O', 1.05, 0]], NH3: [['N', 0, 0], ['H', -.85, .5], ['H', .85, .5], ['H', 0, -.95]], CH4: [['C', 0, 0], ['H', -.8, -.6], ['H', .8, -.6], ['H', -.8, .6], ['H', .8, .6]], C2H6: [['C', -.55, 0], ['C', .55, 0], ['H', -1.45, 0], ['H', 1.45, 0], ['H', -.8, -.85], ['H', -.8, .85], ['H', .8, -.85], ['H', .8, .85]], K2O: [['K', -1.05, 0], ['O', 0, 0], ['K', 1.05, 0]], AlCl3: [['Al', 0, 0], ['Cl', 0, -1.05], ['Cl', -.92, .55], ['Cl', .92, .55]], Al2O3: ION5('Al'), Fe2O3: ION5('Fe') };
  function drawMix(still) { // before the equation: what goes in, the way it really comes. Metals are packed atoms, and these gases travel in pairs. What comes out waits for the answer
    const c = zoneC(), e = G.card.eq, w = Math.min(c.w - 16, 380), done = busy || !G.phs[G.pi] || G.pi > 0, show = G.tier.gauge || done, r = clamp(Math.min(w / 15, Z.h / 15), 12, 24), top = Z.y + 104, y1 = top + (Z.h - 110) * .3, y2 = top + (Z.h - 110) * .84, wob = i => still ? 0 : Math.sin(T * 1.5 + i * 2.1) * 2.5, NM = { CH4: 'methane', C2H6: 'ethane' };
    const unit = (f, x, y, k = 1) => { const els = Object.entries(CARDS.count(f)), L = UNIT[f] || (els.length > 1 ? [[els[0][0], -.52, 0], [els[1][0], .52, 0]] : els[0][1] > 1 ? [[els[0][0], -.5, 0], [els[0][0], .5, 0]] : null); if (L) return L.forEach(([el, a, b]) => ball(x + a * r * 1.75 * k, y + b * r * 1.75 * k, (el === 'H' ? .74 : 1) * r * k, el)); [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]].forEach(([a, b]) => ball(x + a * r * 1.75, y + b * r * 1.75, r * .9, f)); };
    const word = (t, x, y, col = '#cde6f6') => { g.font = '900 15px Nunito,sans-serif'; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); }, ask = (x, y) => { g.fillStyle = '#14191d'; g.strokeStyle = '#cde6f6'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 26, y - 26, 52, 52, 13); g.fill(); g.stroke(); g.font = '400 26px "Paytone One",Nunito,sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + 1); };
    e.A.forEach((x, i) => { const X = c.x + (i - (e.A.length - 1) / 2) * w * .56, pack = /^[A-Z][a-z]?$/.test(x.f), many = !pack && !NM[x.f]; if (!show) ask(X, y1); else if (many) [[-.95, -.75], [.95, -.35], [-.3, .85]].forEach(([a, b], k) => unit(x.f, X + a * r * 1.7, y1 + b * r * 1.7 + wob(k + i * 3), .8)); else unit(x.f, X, y1 + wob(i)); const n = NM[x.f] || EL[x.f.match(/[A-Z][a-z]?/)[0]].name.toLowerCase(); word(pack ? n + ' metal' : n + ' gas', X, y1 + r * 4 + 6); });
    word('+', c.x, y1, '#fdc700'); g.strokeStyle = '#fdc700'; g.fillStyle = '#fdc700'; g.lineWidth = 5; g.lineCap = 'round'; const ya = y1 + r * 4 + (e.Z.length > 1 ? -8 : 0), yb = y2 - (e.Z.length > 1 ? r : Math.max(r * 2.9, 34)); if (yb - ya > 18) { line(c.x, ya, c.x, yb - 9); g.beginPath(); g.moveTo(c.x, yb); g.lineTo(c.x - 8, yb - 12); g.lineTo(c.x + 8, yb - 12); g.fill(); } e.Z.forEach((x, i) => { const X = c.x + (i - (e.Z.length - 1) / 2) * w * .5; done ? unit(x.f, X, y2 + wob(i + 7)) : ask(X, y2); });
  }
  function drawEq(dt, still) { // seesaws while balancing, then a bar for each reactant
    const c = zoneC(), e = G.card.eq, p = G.phs[G.pi], w = Math.min(c.w - 20, 420), top = Z.y + 104; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!G.co) return drawMix(still); if (p ? p.t === 'balance' || p.grams : !e.amt) { const T0 = tally(), rh = (Z.h - 116) / T0.length; T0.forEach((x, i) => { const y = top + rh * (i + .5), shut = !G.tier.gauge && !busy && !!p && p.t === 'balance', goal = shut ? 0 : clamp((x.r - x.l) / Math.max(x.l, x.r) * .42, -.3, .3); tip[x.el] = (tip[x.el] || 0) + (goal - (tip[x.el] || 0)) * Math.min(1, dt * 7); const t = tip[x.el] + (still ? 0 : Math.sin(T * 1.6 + i) * .012), ok = !shut && x.l === x.r, h = w * .36, r = Math.min(24, rh * .24);
        g.fillStyle = '#11161a'; g.beginPath(); g.moveTo(c.x, y); g.lineTo(c.x - 15, y + r * 1.5); g.lineTo(c.x + 15, y + r * 1.5); g.fill(); g.strokeStyle = ok ? '#7be08c' : '#eef4f8'; g.lineWidth = 7; g.lineCap = 'round'; const dx = Math.cos(t) * h, dy = Math.sin(t) * h; line(c.x - dx, y - dy, c.x + dx, y + dy);
        [[-1, x.l], [1, x.r]].forEach(([d, n]) => { const X = c.x + d * dx, Y = y + d * dy - r - 5; ball(X - 13, Y, r, x.el); g.font = '400 24px "Paytone One",Nunito,sans-serif'; g.fillStyle = ok ? '#7be08c' : '#fff'; g.textAlign = 'left'; g.fillText(shut ? '×?' : '×' + n, X + r - 8, Y); g.textAlign = 'center'; }); }); return; }
    const know = G.phs.some(x => x.lim && x.f !== undefined), mx = Math.max(...e.amt), bw = w * .92, rh = Math.min(92, (Z.h - 120) / 2); e.A.forEach((x, i) => { const y = top + 24 + i * rh, q = know ? e.q[i] / Math.max(...e.q) : e.amt[i] / mx, lim = know && i === e.lim, x0 = c.x - bw / 2; g.textAlign = 'left'; g.font = '900 16px Nunito,sans-serif'; g.fillStyle = '#eef4f8'; g.fillText(`${x.f.replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d])}: ${e.amt[i].toFixed(1)} mol${know ? ` ÷ ${x.n} = ${+(e.q[i]).toFixed(2)}` : ''}`, x0, y); g.fillStyle = '#14191d'; g.beginPath(); g.roundRect(x0, y + 14, bw, 26, 13); g.fill(); tip['b' + i] = (tip['b' + i] || .1) + (q - (tip['b' + i] || .1)) * Math.min(1, dt * 5); g.fillStyle = lim ? '#ff6b57' : EL[Object.keys(CARDS.count(x.f))[0]].col; g.beginPath(); g.roundRect(x0, y + 14, Math.max(26, bw * tip['b' + i]), 26, 13); g.fill(); if (lim) { g.fillStyle = '#fff'; g.fillText('runs out first', x0 + 12, y + 28); } g.textAlign = 'center'; });
  }
  function orbitals(P) { // sigma: head-on along the bond. pi: side by side, above and below
    const o = G.orb; if (!o) return; const a = P[B.atoms[o.b[0]].id], b = P[B.atoms[o.b[1]].id], an = Math.atan2(b.y - a.y, b.x - a.x), d = Math.hypot(b.x - a.x, b.y - a.y), k = calm() ? 1 : 1 + .06 * Math.sin(T * 6), lobe = (x, y, t, l, w, c) => { g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .4, -w, l, -w, l, 0); g.bezierCurveTo(l, w, l * .4, w, 0, 0); g.fill(); g.restore(); };
    if (o.t === 'sigma') { lobe(a.x, a.y, an, d * .66 * k, d * .34, '#7fb2ffb0'); lobe(b.x, b.y, an + Math.PI, d * .66 * k, d * .34, '#ff9c8cb0'); }
    else for (const s of [1, -1]) { const q = an + s * Math.PI / 2, c = s > 0 ? '#7fb2ffb0' : '#ff9c8cb0'; lobe(a.x, a.y, q, d * .95 * k, d * .4, c); lobe(b.x, b.y, q, d * .95 * k, d * .4, c); }
    pill((a.x + b.x) / 2 + Math.cos(an + Math.PI / 2) * d * 1.2, (a.y + b.y) / 2 + Math.sin(an + Math.PI / 2) * d * 1.2, o.t === 'sigma' ? 'sigma: head-on' : 'pi: side by side', '#14191de6', '#ffe9a0', 14);
  }

  // Tell the coach how it went, and say what happens to this idea next.
  function learned(clean) {
    if (!G.sideA && !G.sideB) { const f = G.first = G.first || [0, 0]; f[1]++; if (clean) f[0]++; } // how many were right the first time, for js/next.js
    const I = G.idea, key = G.key, L = G.sideB ? {} : G.log[I.id] = G.log[I.id] || { name: I.name, miss: 0 }, was = COACH.rung(S.know, I.id), even = !clean && G.back && L.done, // missed, set aside, and the extra pill has already been cleared: that miss is paid for
      o = even ? { r: was } : I.name ? COACH.mark(S.know, I.id, { clean, exam: G.tierN === 2, key, hold: G.asked }) : { r: 0 }, lost = G.phs.reduce((s, p) => s + p.base * (1 - (p.f || 0)), 0);
    if (clean) { L.done = 1; L.rest = 0; L.r = o.r; if (G.sideA) { G.got += .5 * (G.debt[I.id] || 0); delete G.debt[I.id]; I.keys.forEach(k => delete S.tricky[k]); } } else if (even) G.got += .5 * lost; else { L.done = 0; L.r = o.r; if (!G.sideA && !G.sideB) G.debt[I.id] = (G.debt[I.id] || 0) + lost; }
    G.hot = clean ? G.hot + 1 : 0; const nx = G.queue[0]; if (G.lv && nx && nx !== G.lv.boss && !(G.write || {})[nx] && !G.again[nx] && !G.brk[nx] && !(G.part || {})[nx] && (G.hot > 1 || !clean)) { const k = COACH.tune(nx, G.lv.id, S.know, diff, clean ? 1 : -1, [key, ...G.queue]); if (k) G.queue[0] = k; }
    const brk = G.sideB; if (G.sideA && !--G.again[key]) delete G.again[key]; if (brk) delete G.brk[key]; if (!I.name || G.mode === 'test' || brk) return ''; const n = I.name;
    if (clean && G.asked) return `<p class="idea">${rungs(o.r)}<b>Good call.</b> Another one like this is in your tube.</p>`;
    return clean ? `<p class="idea ok">${rungs(o.r)}<b>${n}: cleared.</b>${o.r > was ? ['', ' The next one will be a little harder.', ' You’re ready to try this one in Exam.', ' That was with no help at all.'][o.r] : ''}</p>` : L.rest ? `<p class="idea">${rungs(o.r)}<b>${n}</b> can rest for today. It comes back in your next review.</p>` : G.paper && G.more ? `<p class="idea">${rungs(o.r)}<b>Next:</b> ${['', 'a hands-on problem', 'two hands-on problems'][G.more]} like this one, then a new one to write.</p>` : ''; // the extra pill has already dropped in, and that says it
  }

  // Chain mode clears a goal and carries on: the board stays, so there's no page between problems.
  function chained(f, x, y, word) {
    if (G.part) delete G.part[G.key]; score(f, x, y, word); G.solved++; const clean = !G.slipped; learned(clean); popPill(clean); if (clean) delete S.tricky[G.key]; if (S.run) S.run = { ...S.run, ...Object.fromEntries(KEEP.map(k => [k, G[k]])), left: G.queue.slice() }; if (!G.queue.length) award(G); save(); SFX.play('good', G.chain); IDLE.dance(0, calm()); TUTOR.clear();
    busy = true; const me = G, key = G.key; setTimeout(() => { if (G === me && G.key === key) { busy = false; next(); } }, G.queue.length ? 1350 : 2000);
  }
  // The first swipe, and the first double bond: a hand shows how.
  function linkDemo() {
    if (!chaining() || G.tierN || busy || D || S.seen.link && S.seen.twice) return; const p = G.phs[G.pi], t = SCENES.task.chain, s = p && t.lesson(live(p)); if (!s) return; const two = S.seen.link && s.m.bonds.find(b => b.o > 1); if (S.seen.link && !(two && t.board.bonds.length)) return;
    const [a, b] = two ? [t.board.bonds[0].a, t.board.bonds[0].b] : [s.a, s.b], at = x => () => { const w = t.where(x); return { x: (w.x - w.r) * K, y: (w.y - w.r) * K, w: 2 * w.r * K, h: 2 * w.r * K }; }; if (two && (t.board.bonds[0].o > 1 || a.el === 'H' || b.el === 'H')) return;
    say(two ? `Swipe the same two again to share a second pair.` : `Swipe from ${EL[a.el].name.toLowerCase()} to ${a.el === b.el ? 'the one beside it' : EL[b.el].name.toLowerCase()}. One swipe shares one pair.`); TUTOR.point({ key: 'demolink' + (two ? 2 : 1), hand: 1, delay: .3, chip: '', from: at(a), to: at(b) });
  }

  /* solved */
  function solved() {
    if (A) goHome();
    if (racing() && speed() && G.phs.every(p => p.f)) { const n = speed(), z = zoneC(); G.score += n; G.pts += n; hud(); pops.push({ x: z.x, y: z.y + z.h * .3, t: -.5, s: `+${n} beat the slug`, sm: 1 }); }
    const m = G.m, f = G.form, c0 = m.centers[0]; G.solved++; if (G.part) delete G.part[G.key]; steps(); TUTOR.clear(); const clean = !G.slipped; if (!G.sideA && !G.sideB) (G.did = G.did || []).push({ key: G.key, seed: (G.seed || {})[G.key] || 0 }); const note_ = learned(clean); if (G.seed) delete G.seed[G.key]; if (G.wrote) delete G.wrote[G.key]; if (G.sig) delete G.sig[G.key]; if (G.write && G.write[G.key] && !--G.write[G.key]) delete G.write[G.key]; G.more = 0; popPill(clean); if (clean) delete S.tricky[G.key]; if (!G.card && has('lone') && G.phs.every(p => p.k !== 'build' || p.f >= .85)) S.built[G.key] = 1; if (S.run && !G.guest) { S.run = { ...S.run, ...Object.fromEntries(KEEP.map(k => [k, G[k]])), left: G.queue.slice() }; } if (!G.queue.length) award(G); save();
    G.won = true; busy = true; const src = G.card ? G.card.m3 : C.model(m, f); M3 = src ? { ...src, rx: -.35, ry: .5, t: 0 } : null; const flat = src && asWritten(src); ring = null; G.orb = null; const z = zoneC(); burst(z.x, z.y, 40); SFX.play('solve'); IDLE.dance(1, calm()); say('');
    $('acts').classList.add('off'); $('lock').hidden = $('hint').hidden = $('skip').hidden = true; place(false); info(); bank(); if (flat) showKey(flat, 'On paper', 1); else showKey();
    const s = c0 !== undefined && C.site(m.forms[0], c0), bits = [];
    if (m.centers.length > 1) m.centers.forEach(i => bits.push(`${m.forms[0].atoms[i].el}: ${low(C.site(m.forms[0], i).shape)}`)); else if (s) bits.push(`3D shape: ${low(s.shape)}`); // the written one shows bonds and pairs, not the shape
    const q = C.angles(m)[0], lay6 = q && LAYOUT[q.site.sn + ',' + q.site.lp], why = !q ? '' : lay6 ? `${EL[m.forms[0].atoms[q.c].el].name}: ${regs(m, q.c)}. ${cap(lay6)}.` : `${EL[m.forms[0].atoms[q.c].el].name}: ${regs(m, q.c)}, so ${q.real === q.ideal ? '' : 'about '}${deg(q.real)}.${q.site.sn === 4 && !q.site.lp ? ' A flat drawing can’t show that, so watch it turn.' : oddAt(q) ? bend(q) : ''}`;
    if (!G.card && !m.q && (has('polar') || has('shape'))) bits.push(C.polar(m) ? 'Polar' : 'Nonpolar'); if (m.res > 1) bits.push('Has resonance');
    const last = !G.queue.length;
    $('con').innerHTML = `<h3>${item(G.key).name}, +${G.pts}</h3>${bits.length ? `<div class="res">${bits.map(b => `<span>${b}</span>`).join('')}</div>` : ''}${why ? `<p class="why">${why}</p>` : ''}${note_}<p>${m.fact}</p><button class="big" id="nx">${last ? 'See results' : 'Next one'}</button>`; { const w = document.createElement('div'); w.className = 'wt'; w.append(...[...$('con').children].slice(0, -1)); $('con').prepend(w); }
    const go = () => { if (G && G.won) { SFX.play('drop'); next(); } }; $('nx').onclick = go; $('nx').focus({ preventScroll: true });
  }
  function asWritten(src) { // the finished molecule the way you'd write it on an exam, to sit beside the model
    if (!G.card) { const f = G.form || G.m.forms[0], q = has('charge') ? f.atoms.map((_, i) => C.fc(f, i)) : null; return MOLFIG.lewis({ ...G.m, forms: [f] }, 0, { lp: has('lone'), fc: q && q.some(Boolean) ? q : null }); }
    return !src.id ? '' : DATA.COMPOUNDS[src.id] ? MOLFIG.lewis(C.get(src.id)) : MOLFIG.card(CARDS.draw(src.id), { lp: true });
  }
  function award(run) { // stars and best score, saved when the last problem is solved, even if you never open the results
    if (run.won3) return run.won3; const acc = run.max ? Math.min(1, run.got / run.max) : 0, n = acc >= .9 ? 3 : acc >= .7 ? 2 : 1, id = run.mode === 'level' ? run.lv.id : run.mode === 'book' ? '§' + run.sec : ''; let best = false;
    if (id) { const a = S.stars[id] = S.stars[id] || [0, 0, 0]; a[run.tierN] = Math.max(a[run.tierN], n); best = run.score > (S.best[id] || 0); if (best) S.best[id] = run.score; } if (!run.guest) { S.run = null; if (id !== 'chain' && run.first) NEXT.log(S, { mode: run.mode, id: run.mode === 'level' ? id : run.mode === 'book' ? run.sec : '', kind: run.kind, tier: run.tierN, ok: run.first[0], of: run.first[1] }); } save(); return run.won3 = { best };
  }
  function finish() {
    TUTOR.clear(); const run = G; LINKS.show(run.guest ? null : run.mode === 'level' && run.lv.n ? { page: 'level', lv: run.lv.id } : run.mode === 'book' ? { page: 'read', sec: run.sec } : null); const acc = run.max ? Math.min(1, run.got / run.max) : 0, n = acc >= .9 ? 3 : acc >= .7 ? 2 : 1, test = run.mode === 'test', L = Object.values(run.log).filter(l => l.name), back = L.filter(l => l.miss && l.done).length, rest = L.filter(l => !l.done).length; M3 = null; const { best } = award(run);
    const tier = run.tierN, id = run.mode === 'level' ? run.lv.id : run.mode === 'book' ? '§' + run.sec : '';
    save(); const miss = test ? run.missed : [], V = NEXT.level(S), B_ = NEXT.read(S), W = NEXT.lewis(S), inLv = run.lv && run.lv.n; // the main button is whatever js/next.js suggests, now that this round counts
    const nx = run.from || miss.length || run.lv && !inLv ? null : run.mode === 'lewis' ? { t: `Next: ${NEXT.SAY[W.kind]}${W.tier ? ', in Exam' : ''}`, why: W.why, go: () => lewis() } : run.mode === 'book' ? B_.sec === run.sec ? { why: B_.why } : { t: `Next: ${B_.sec} ${B_.name.split(/[:,(]/)[0]}`, why: B_.why, go: () => readSheet(SECTIONS.find(s => s.n === B_.sec)) } : V.lv === run.lv ? { why: V.why } : { t: `Level ${V.lv.n}: ${V.lv.name}`, why: V.why, go: () => sheet(V.lv) }, small = w => w ? `<small>${w}</small>` : '';
    const head = test ? ['Keep at it', 'Nice work', 'Three stars!'][n - 1] : rest || run.quit ? 'Good stopping point' : 'Tube cleared!', line = test ? n === 3 ? 'That’s ready for the real one.' : 'Now you know what to practice.' : run.quit ? 'You got through everything but the last one.' : rest ? 'You worked hard on that. Sleep helps it stick.' : back ? `You came back and got ${back === 1 ? 'the one' : `all ${back}`} you missed.` : acc > .999 ? 'Every one right the first time!' : 'You cleared them all.';
    const how = l => !l.done ? 'Back in your next review' : l.miss ? `Got it after ${l.miss === 1 ? 'one miss' : `${l.miss} misses`}` : 'First try';
    $('doneIn').innerHTML = `<div class="cheer"><svg class="sky" viewBox="0 0 800 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg><div class="starsBig" role="img" aria-label="${n} of 3 stars">${stars(0)}</div><div class="slugEnd"><svg id="endSlug" viewBox="0 0 200 180" aria-hidden="true"></svg><p>${line}</p></div></div>
      <h2 id="dnT">${head}</h2><div class="tot"><span id="endPts">0</span><small>points</small>${best ? '<em id="endBest">New best!</em>' : ''}</div>
      <div class="meter" role="img" aria-label="${Math.round(acc * 100)}% of the points"><i id="endBar"></i><b style="left:70%"></b><b style="left:90%"></b></div><p class="mcap"><span id="endPct">0%</span> of the points. Two stars at 70%, three at 90%.</p>
      ${!test && L.length ? `<ul class="ideas end">${L.map(l => `<li class="${l.done ? l.miss ? 'back' : 'ok' : 'rest'}">${rungs(l.r || 0)}<span>${l.name}<small>${how(l)}</small></span></li>`).join('')}</ul>` : ''}
      ${run.fresh ? `<div><h3>New in your collection</h3><div class="lst">${run.fresh.map(k => `<span>${CHAIN.sub(k, 1)} <small>${CHAIN.MOLS[k][1]}</small></span>`).join('')}</div></div>` : ''}
      <details class="grp"><summary>Score for each skill</summary><div class="rec" style="margin-top:10px">${Object.keys(NAME).filter(k => run.by[k]).map(k => `<div><span>${NAME[k]}</span><i style="--w:${100 * run.by[k][0] / run.by[k][1]}%"></i><span>${run.by[k][0]} of ${run.by[k][1]}</span></div>`).join('')}</div>${Object.keys(run.rules).length ? `<div style="margin-top:12px"><h3>Angle rules you got right</h3>${strip(null, false)}</div>` : ''}</details>
      ${miss.length ? `<div><h3>Worth another look</h3><div class="lst">${miss.map(k => `<span>${item(k).html}</span>`).join('')}</div></div>` : ''}
      ${(run.did || []).length && !(run.lv && run.lv.id === 'chain') ? `<p class="lkR mid"><button class="lkB" id="dLink">${LINKS.phone() ? 'Share these questions' : 'Copy a link to these questions'}</button></p>` : ''}<div class="row">${run.from ? `<button class="big" id="dFrom">Play level ${run.from.n}: ${run.from.name}</button>` : miss.length ? '<button class="big" id="dMiss">Practice the missed ones</button>' : nx && nx.t ? `<button class="big" id="dNext"><span>${nx.t}</span>${small(nx.why)}</button>` : ''}<button class="big${nx && !nx.t ? '' : ' alt'}" id="dAgain"><span>Play again</span>${nx && !nx.t ? small(nx.why) : ''}</button><button class="big alt" id="dMap">All levels</button></div>`;
    CAMPUS.night($('doneIn').querySelector('.sky')); SAVE.nudge(); const shut = () => { $('done').close(); };
    $('dMap').onclick = () => { shut(); home(); }; $('dAgain').onclick = () => { shut(); if (run.mode === 'level') { home(); sheet(run.lv); } else if (run.mode === 'book') { home(); readSheet(run.sec.includes('.') ? SECTIONS.find(s => s.n === run.sec) : +run.sec); } else if (run.mode === 'lewis') { home(); lewis(1); } else { const { mode, name, keys, skills, tierN, ids, guest, link, from } = run; start({ mode, name, keys, skills, ids, guest, link, from, tier: tierN, ...(guest && keys.length < 2 ? { write: {} } : {}) }); } };
    if ($('dLink')) $('dLink').onclick = e => LINKS.send(e.currentTarget, { page: 'round', lv: (run.lv || run.from || {}).id, list: run.did.slice(0, LINKS.MOST), mode: run.tierN === 2 ? 'exam' : '' }, run.name); if ($('dFrom')) $('dFrom').onclick = () => { shut(); home(); sheet(run.from); };
    if ($('dMiss')) $('dMiss').onclick = () => { shut(); start({ mode: 'review', name: 'Missed ones', keys: miss, skills: run.skills, tier: 0 }); }; if ($('dNext')) $('dNext').onclick = () => { shut(); home(); nx.go(); };
    G = null; $('done').showModal(); $('done').scrollTop = 0; payout(run.score, acc, n, tier === 2);
  }
  /* The points count up, the bar fills, and each star lands as the bar passes its mark. Then Dr. Slug celebrates. */
  function payout(score, acc, n, exam) {
    const box = $('doneIn'), S3 = [...box.querySelectorAll('.starsBig svg')], pts = $('endPts'), bar = $('endBar'), pct = $('endPct'), slug = $('endSlug'), marks = [.001, .7, .9], LEN = 700 + 1500 * acc; let t0 = 0, got = 0, beat = 0; const pose = n < 2 ? 'thumbsup' : n < 3 ? 'cheer' : exam ? 'gradcap' : 'partyhat'; POSE.load(pose); SLUG.hero(slug); // the puppet waits while the points add up. The outfit is the surprise at the end
    const land = i => { S3[i].classList.add('on'); SFX.play('star', i); confetti(S3[i], 16 + i * 8); }, done = () => { pts.textContent = score.toLocaleString(); pct.textContent = Math.round(acc * 100) + '%'; bar.style.width = acc * 100 + '%'; while (got < n) land(got++); box.classList.add('told'); POSE.hero(slug, pose, { loops: [0, 1, 2, 4][n] }); if (n === 3) { SFX.play('solve'); confetti($('dnT'), 70); } };
    box.classList.remove('told'); if (calm() || !box.animate) return done();
    const step = t => { if (!pts.isConnected || !$('done').open) return; t0 = t0 || t; const k = clamp((t - t0 - 350) / LEN, 0, 1), e = k * (2 - k); pts.textContent = Math.round(score * e).toLocaleString(); pct.textContent = Math.round(acc * e * 100) + '%'; bar.style.width = acc * e * 100 + '%'; if (k > 0 && k < 1 && t - beat > 60) { beat = t; SFX.play('tick', 20 + 90 * e); } while (got < n && acc * e >= marks[got] && k > 0) land(got++); k < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step);
  }
  function confetti(from, n) {
    if (calm() || !from.animate) return; const o = $('doneIn').getBoundingClientRect(), r = from.getBoundingClientRect(); for (let i = 0; i < n; i++) { const c = document.createElement('i'), a = -Math.PI * Math.random(), v = 70 + Math.random() * 230, x = Math.cos(a) * v * 1.3, y = Math.sin(a) * v; c.className = 'conf'; c.style.cssText = `left:${r.left + r.width / 2 - o.left}px;top:${r.top + r.height / 2 - o.top}px;background:${['#fdc700', '#1d9dde', '#53dd6c', '#ff7f66', '#c9a7ff'][i % 5]}`; $('doneIn').append(c);
      c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${x * .8}px,${y}px) rotate(${rnd(360)}deg)`, opacity: 1, offset: .4, easing: 'ease-in' }, { transform: `translate(${x * 1.2}px,${y + 260}px) rotate(${rnd(900)}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 900, easing: 'ease-out' }).onfinish = () => c.remove(); }
  }
  $('done').addEventListener('cancel', e => { e.preventDefault(); $('done').close(); home(); });
  let going = false; // a link is being opened, so the address already says where
  function home() { if (!going) LINKS.show(null); if (G && !G.won && !busy) park(); walkOff(true); POSE.rest(); TUTOR.clear(); askBond(null); G = null; B = { atoms: [], bonds: [] }; D = null; A = null; M3 = null; fx = []; pops = []; $('play').hidden = true; $('map').hidden = false; BOARD.show('white'); paintMap(); if (!going) SAVE.hello(); }
  $('quit').onclick = home; $('undo').onclick = () => { undo(); if (chaining()) $('undo').blur(); }; // so Enter picks atoms again
  $('clear').onclick = () => { if (chaining()) { const p = G.phs[G.pi]; if (p && !busy) SCENES.task.chain.wipe(live(p)); return; } if (busy || !B.atoms.length) return; push(); B = { atoms: [], bonds: [] }; askBond(null); SFX.play('snap'); say(''); table(); };
  /* Hint, in Guided: the right answer, and why. On a Lewis structure it's worked through on the board, then you build it yourself.
     It costs some points and drops an extra pill on the same idea into the tube. */
  $('hint').onclick = () => {
    if (busy || !G || !G.tier.hints || G.won) return; const p = G.phs[G.pi], k = p && how(p); if (!p) return; G.hinted = true; SFX.play('slug'); info(); TUTOR.clear(); if (!G.shown) { G.shown = true; p.helped = 1; if (k !== 'chain') slip(); }
    if (k === 'chain') return SCENES.task.chain.hint(live(p)); if (k === 'build') return walkOn();
    if (k === 'count') { G.said = {}; table(); showCount(.15, 1); tell2(`${WORKED.count(G.m)} Type ${G.m.total}.`); return; }
    if (k === 'charge') { const L = B.atoms.filter((a, i) => need(a) && B.atoms.findIndex(b => b.el === a.el && need(b) === need(a) && ord(b.id) === ord(a.id)) === i), one = a => { const t = G.form.atoms[a.fi], n = C.sumO(G.form, a.fi), d = 2 * t.lp + t.rad; return `${EL[a.el].name}: ${EL[a.el].v} valence − ${d} in dots − ${n} bond${n > 1 ? 's' : ''} = ${C.sign(need(a))}.`; }; return tell2(`${(L.length ? L : B.atoms.slice(0, 1)).map(one).join(' ')} ${L.length ? L.length < B.atoms.length ? 'Any others are 0.' : '' : 'Every atom here works out to 0.'}`); }
    if (k === 'angle') { help(2); return tell2(`Set it to ${deg(p.q.real)}. ${cap(regs(G.m, p.q.c))}. ${angleSay(p.q, 'bull')}`); }
    if (typed(p)) return tell2(p.why); if (p.quiz) { const right = p.multi ? p.right : [p.right]; $('con').querySelectorAll('.opts button').forEach((b, i) => b.classList.toggle('tip', right.includes(p.opts[i]))); return tell2(`${p.multi && right.length > 1 ? 'They’re the gold ones' : 'It’s the gold one'}. ${p.why}`); }
    showTask(p); tell2(`${p.why || ''}`);
  };
  const tell2 = t => { say(t.trim()); sayT = sayT && 45; };
  function showTask(p) { // put the right answer on the board, ready to submit
    const s = SCENES.task[p.t]; if (s) return (s.show || s.fix).call(s, live(p));
    if (p.t === 'pick') { B.atoms.forEach((a, i) => a.sel = p.req.has(i)); pickLabel(p); } if (p.t === 'hyd') B.atoms.forEach(a => a.hc = a.nh); if (p.t === 'pairs') B.atoms.forEach(a => a.lp = a.tlp);
    if (p.t === 'tune') { G.card.wave = Math.round((p.lo + p.hi) / 2); conTune(p); }
    if (p.t === 'balance') { const e = G.card.eq; G.co = [...e.A, ...e.Z].map(x => x.n); conEq(); titleEq(); p.why = `Every element matches now. ${tally().map(x => `${x.el}: ${x.l} and ${x.r}.`).join(' ')}`; }
    if (p.t === 'flip') { const nh = i => B.atoms[i].nh || 0, fcs = q => q.atoms.reduce((s, a, i) => s + Math.abs(EL[a.el].v - 2 * a.lp - a.rad - C.sumO(q, i) - nh(i)), 0), alt = other(G.form, nh, fcs); if (alt) { B.bonds.forEach((b, i) => { b.o = alt.bonds[i].o; b.pl = 1; }); B.atoms.forEach((a, i) => a.lp = alt.atoms[i].lp); flipGauge(); } }
  }
  function walkOn() {
    askBond(null); G.arm = null; arcs = null; say(''); G.walk = { steps: WORKED.steps(G.m, has('lone')), keep: B, i: 0, hot: [] }; busy = true; $('play').classList.add('walking'); put(DESK.matches ? $('zone') : $('deck'), $('lesson')); $('lesson').hidden = false; size(); scale(); G.walk.L = L; const f = G.m.forms[0], P = answerAt(f), c = zoneC(), up_ = DESK.matches ? 0 : 20; B = { atoms: f.atoms.map((a, i) => mk(a.el, c.x + P[i][0] * L, c.y - up_ - P[i][1] * L)), bonds: [] };
    POSE.act('pointer', { stay: true, loops: 2 }); walkTo(0); $('lsF').focus({ preventScroll: true });
  }
  function walkTo(i) {
    const w = G.walk, s = w.steps[i], f = G.m.forms[0], last = i === w.steps.length - 1; w.i = i; w.hot = s.hot.map(k => B.atoms[k].id); B.atoms.forEach((a, k) => { a.lp = s.atoms[k].lp; a.rad = s.atoms[k].rad; if (s.hot.includes(k)) a.sv += 5; }); B.bonds = f.bonds.map((b, k) => s.bonds[k] && { a: B.atoms[b.a].id, b: B.atoms[b.b].id, o: s.bonds[k], pl: 1 }).filter(Boolean);
    $('lsN').textContent = `Step ${i + 1} of ${w.steps.length}`; $('lsT').textContent = s.say; $('lsB').hidden = !i; $('lsF').textContent = last ? 'Now you build it' : 'Next'; SFX.play(i ? 'order' : 'tap', Math.min(3, i)); bank();
  }
  function walkOff(quiet) { // back to what was on the board before
    const w = G && G.walk; $('lesson').hidden = true; $('play').classList.remove('walking'); if (!w) return; G.walk = null; POSE.rest(); if (quiet) return; B = w.keep; L = w.L; busy = false; size(1); keepIn(); askBond(unsaid()); table(); say(B.atoms.length ? 'Your turn. Finish it yourself.' : 'Your turn. Build it yourself.');
  }
  $('lsF').onclick = () => { const w = G && G.walk; if (w) w.i < w.steps.length - 1 ? walkTo(w.i + 1) : walkOff(); }; $('lsB').onclick = () => { const w = G && G.walk; if (w && w.i) walkTo(w.i - 1); }; $('lsX').onclick = () => walkOff();

  /* Leaving a problem and coming back: Skip, the tube, the back arrow or a reload. A finished count stays finished. Anything after it starts over and its points go back,
     but a miss or a hint still counts: caps holds the most each step can earn the second time. */
  function leaving() {
    const o = G.at0, one = G.phs[0], p = G.phs[G.pi], kept = !!p && one.k === 'count' && G.pi === 1 && p.k === 'build', caps = { ...G.caps }, low = (i, f) => { if (f < 1) caps[i] = Math.min(caps[i] === undefined ? 1 : caps[i], f); }; if (!p) return null;
    G.phs.forEach((q, i) => { if (i < G.pi && !(kept && !i) && q.f !== undefined) low(i, q.f); }); if (p.f !== undefined) low(G.pi, p.f); else if (G.tries || G.shown) low(G.pi, F()); if (p.t === 'chain' && G.slipped) low(G.pi, .6);
    return { part: { ...(kept || o.kept ? { f: kept ? one.f : o.kept.f, helped: kept ? one.helped : o.kept.helped, pts: kept ? G.pts : o.kept.pts } : { redo: 1 }), caps, slipped: G.slipped, told: Math.max(G.told || 0, G.pi + (p.f === undefined ? 0 : 1)) }, tot: kept ? { got: G.got, max: G.max, score: G.score, by: G.by } : { got: o.got, max: o.max, score: o.score, by: JSON.parse(o.by) } };
  }
  function setAside() { const s = leaving(); if (s) { Object.assign(G, s.tot); (G.part = G.part || {})[G.key] = s.part; } }
  $('skip').onclick = () => {
    if (busy || !G || G.won) return; const key = G.key; if (giveUp()) { const z = zoneC(), l = G.log[G.idea.id] = G.log[G.idea.id] || { name: G.idea.name, miss: 0 }; if (!G.slipped) l.miss++; G.slipped = G.quit = true; say('That one counts as a miss. You can practice it in Guided.'); return chained(0, z.x, z.y, ''); } if (!G.queue.length) return say('This is the last one in the tube, so there’s nothing to skip to.'); setAside(); G.chain = 0; hud(); G.queue.push(key); SFX.play('drop'); next();
    if (!G.toldSkip) { G.toldSkip = 1; const me = G; setTimeout(() => G === me && !busy && tell2(`${item(key).name} moved to the end. You’ll come back to it.`), 900); }
  };

  /* ---------- placing atoms ---------- */
  function canTake(o) { return !(o.el === 'H' && nbs(o.id).length); }
  const room = a => { const f = G.m.forms[0]; return Math.max(...f.atoms.map((x, i) => x.el === a.el ? C.nb(f, i).length : 0)) - nbs(a.id).length; };
  function nearest(ids, reach) { // closest atom outside the dragged set. One that still has room for a bond comes first, so the outside atoms of SF₆ don't grab each other
    let best = null; ids.forEach(i => { const m = by(i); if (!m || !canTake(m) && ids.size > 1) return; B.atoms.forEach(o => { if (ids.has(o.id) || !canTake(o)) return; const d = Math.hypot(m.tx - o.tx, m.ty - o.ty), k = d + (room(o) > 0 ? 0 : reach); if (d < reach && (!best || k < best.k)) best = { m, o, d, k }; }); }); return best;
  }
  function spots(o, skip) { // directions around o where the next bond belongs
    const st = stage(G.solved); if (!st) return null; const f = G.m.forms[0]; let i = -1, n = 1; f.atoms.forEach((a, k) => { const c = C.nb(f, k).length; if (a.el === o.el && c > n) { n = c; i = k; } }); if (i < 0) return null;
    const used = nbs(o.id).filter(x => x.id !== skip).map(x => Math.atan2(by(x.id).ty - o.ty, by(x.id).tx - o.tx)); if (!used.length) return null;
    const s = C.site(f, i), q = C.angles(G.m).find(q => q.c === i), t = (s.sn > 4 && s.n > 3 || !q ? 360 / s.n : q.real) * RAD; let c = used.flatMap(u => [u + t, u - t]).filter(a => used.every(u => Math.abs(norm(u - a)) > Math.min(t, 60 * RAD) * .95));
    if (!c.length) { const u = used.map(x => (norm(x) + 2 * Math.PI) % (2 * Math.PI)).sort((a, b) => a - b); let g0 = 0, at = 0; u.forEach((x, k) => { const w = (k + 1 < u.length ? u[k + 1] : u[0] + 2 * Math.PI) - x; if (w > g0) { g0 = w; at = x + w / 2; } }); c = [at]; }
    return { c, st, w: (st > 1 ? 46 : 22) * RAD, r: rad(D && D.a ? D.a.el : 'H') };
  }
  function snapB(o, a) {
    const M = D.mags = spots(o, a.id); if (!M) return D.on = null; const an = Math.atan2(a.ty - o.ty, a.tx - o.tx), l = Math.hypot(a.ty - o.ty, a.tx - o.tx); let b = null; M.c.forEach((c, k) => { const d = Math.abs(norm(an - c)); if (d < M.w && (!b || d < b.d)) b = { c, d, k }; }); D.at = o; if (!b) return D.on = null;
    const hold = b.d <= M.w / 2, k = hold ? 1 : 2 - 2 * b.d / M.w, na = b.c + ease(norm(an - b.c), M.w), nl = l + (L - l) * k; a.tx = o.tx + nl * Math.cos(na); a.ty = o.ty + nl * Math.sin(na); if (hold && D.on !== b.k + 1) { click(a.tx, a.ty); a.sv += 4; } D.on = hold ? b.k + 1 : null;
  }
  /* You say how many electrons each bond holds. Bonds to hydrogen or a halogen only ask once per molecule, since the rest are the same. */
  const pairOf = (a, b) => [a.el, b.el].sort().join('-'), sameBond = (a, b) => [a, b].some(x => x.el === 'H' || EL[x.el].g === 17) && (G.two || {})[pairOf(a, b)] || 0, unsaid = () => B.bonds.find(b => !b.o); let asking = null;
  function askBond(b) { asking = b || null; $('bondAsk').hidden = !b; if (!b) return; $('bondAsk').querySelectorAll('button').forEach(x => { x.setAttribute('aria-pressed', !!b.o && +x.dataset.n === 2 * b.o); x.className = ''; }); placeAsk(); }
  function placeAsk() { // beside the bond, kept on the board
    if (!asking) return; const x = by(asking.a), y = by(asking.b), E = $('bondAsk'); if (!x || !y || !B.bonds.includes(asking)) return askBond(unsaid()); const mx = (x.x + y.x) / 2 * K, my = (x.y + y.y) / 2 * K, w = E.offsetWidth, h = E.offsetHeight, r = L * .62 * K, flat = Math.abs(x.x - y.x) > Math.abs(x.y - y.y), l = Z.x * K + 6, R = (Z.x + Z.w - tubeW()) * K - w - 6, up_ = my - r - h > Z.y * K + 4;
    const X = clamp(flat ? mx - w / 2 : mx + r + w < R + w ? mx + r : mx - r - w, l, Math.max(l, R)), Y = clamp(flat ? up_ ? my - r - h : my + r : my - h / 2, Z.y * K + 4, (Z.y + Z.h) * K - h - 4); E.style.transform = `translate(${X}px,${Y}px)`;
  }
  function nameBond(n) {
    const b = asking; if (!b || busy) return; const x = by(b.a), y = by(b.b), h = x.el === 'H' || y.el === 'H';
    if (h && n > 2 && G.tier.hints) { slip(); $('bondAsk').querySelector(`[data-n="${n}"]`).className = 'x'; SFX.play('no'); IDLE.miss(1); return say('Hydrogen can hold only 2 electrons. One bond fills it.', true); }
    push(); b.o = n / 2; b.pl = 1.4; (G.two = G.two || {})[pairOf(x, y)] = b.o; SFX.play('order', b.o); askBond(unsaid()); if (G.tier.gauge) note(`${x.el} and ${y.el} share <b>${n}</b> electrons, ${n / 2} each`); else say(''); table();
  }
  $('bondAsk').addEventListener('click', e => { const b = e.target.closest('button'); if (b) nameBond(+b.dataset.n); });
  function join(t) { // t.m is dragged, t.o stays
    const ang = Math.atan2(t.m.ty - t.o.ty, t.m.tx - t.o.tx); let a = ang; const grp = frag(t.m.id), clash = x => B.atoms.some(q => !grp.has(q.id) && q !== t.o && Math.hypot(q.tx - (t.o.tx + L * Math.cos(x)), q.ty - (t.o.ty + L * Math.sin(x))) < L * .7);
    for (let k = 1; clash(a) && k < 18; k++) a = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 10 * RAD;
    const dx = t.o.tx + L * Math.cos(a) - t.m.tx, dy = t.o.ty + L * Math.sin(a) - t.m.ty; grp.forEach(i => { const q = by(i); q.tx += dx; q.ty += dy; });
    const kn = sameBond(t.o, t.m), nb_ = { a: t.o.id, b: t.m.id, o: kn, pl: 1 }; B.bonds.push(nb_); SFX.play('bond'); if (!kn) askBond(nb_); const c = { x: (t.o.tx + t.m.tx) / 2, y: (t.o.ty + t.m.ty) / 2 }; burst(c.x, c.y, 7); keepIn(); showArcs(t.o, t.m, 2.2);
  }
  function keepIn() { // slide everything back inside the board
    if (!B.atoms.length) return; const c = zoneC(), x = B.atoms.map(a => a.tx), y = B.atoms.map(a => a.ty), r = L * .5; const x0 = Math.min(...x) - r, x1 = Math.max(...x) + r, y0 = Math.min(...y) - r, y1 = Math.max(...y) + r, l = Z.x + 4, ri = Z.x + Z.w - tubeW() - 4, t = Z.y + (DESK.matches ? 10 : 70), b = Z.y + Z.h - 6 - (bankH() ? bankH() + 14 : 0);
    const dx = x1 - x0 > ri - l ? (l + ri - x0 - x1) / 2 : x0 < l ? l - x0 : x1 > ri ? ri - x1 : 0, dy = y1 - y0 > b - t ? (t + b - y0 - y1) / 2 : y0 < t ? t - y0 : y1 > b ? b - y1 : 0; B.atoms.forEach(a => { a.tx += dx; a.ty += dy; });
  }
  function showArcs(c, m, ttl) { if (!G.tier.live) return arcs = null; arcs = { c: c.id, m: m.id, t: ttl }; }
  const m2 = () => { const f = G.m.forms[0]; return f.atoms.filter((_, i) => C.nb(f, i).length > 1).length > 1; };
  function quickAdd(el) { // tap or keyboard: place it for you
    if (busy) return; if (!G.m.count[el]) return notHere(el); if (left(el) < 1) return allUp(el); push(); const c = zoneC(), f = G.m.forms[0];
    const cap = a => Math.max(...f.atoms.map((x, i) => x.el === a.el ? C.nb(f, i).length : 0)) - nbs(a.id).length, o = B.atoms.filter(a => cap(a) > 0 && canTake(a)).sort((p, q) => cap(q) - cap(p) || p.id - q.id)[0];
    if (!o || m2()) { let best = [c.x, c.y], bd = -1; if (B.atoms.length) for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const x = Z.x + L * .6 + i / 4 * (Z.w - tubeW() - 6 - L * 1.2), y = Z.y + (DESK.matches ? L * .6 : 88 + L * .5) + j / 5 * (DESK.matches ? Z.h - bankH() - L * 1.2 : Z.h - 88 - L - (bankH() ? bankH() + 14 : 0)), d = Math.min(L * 1.9, ...B.atoms.map(q => Math.hypot(q.tx - x, q.ty - y))) - Math.hypot(x - c.x, y - c.y) * .15 - (DESK.matches && x < 330 / K && y < 130 / K ? 999 : 0); if (d > bd) { bd = d; best = [x, y]; } }
      B.atoms.push(mk(el, ...best)); SFX.play('drop'); if (B.atoms.length === 2) say('Now drag it next to the atom it joins.'); return table(); }
    const used = nbs(o.id).map(n => Math.atan2(by(n.id).ty - o.ty, by(n.id).tx - o.tx)); let best = 0, bs = -1; for (let k = 0; k < 24; k++) { const t = k * 15 * RAD, s = Math.min(Math.PI, ...used.map(u => Math.abs(norm(u - t)))) + .3 * Math.min(2, ...B.atoms.filter(q => q !== o).map(q => Math.hypot(q.tx - o.tx - L * Math.cos(t), q.ty - o.ty - L * Math.sin(t)) / L)); if (s > bs + .001) { bs = s; best = t; } }
    const a = mk(el, o.tx + L * 1.4 * Math.cos(best), o.ty + L * 1.4 * Math.sin(best)); B.atoms.push(a); join({ m: a, o }); say(''); table();
  }
  const allUp = el => { const n = G.m.count[el], e = EL[el]; SFX.play('pick', e.z); B.atoms.forEach(a => { if (a.el === el) { a.sv += 6; ripples.push({ x: a.x, y: a.y, t: 0 }); } }); say(`${n > 1 ? `All ${n} ${e.name.toLowerCase()} atoms are` : `${e.name} is`} on the board. ${G.m.text} has ${n > 1 ? n : 'only 1'}.`); }; // shows where they are
  const notHere = el => { SFX.play('tap'); const e = TABLE.get(el); say(`${e.name}${e.v && G.tier.hints ? `: ${e.v} valence electron${e.v > 1 ? 's' : ''}` : ''}. There isn’t any in ${G.m.text}.`); };
  const limit = a => a.el === 'H' ? 0 : 3; // it takes too many without complaint. Knowing when to stop is the point.
  function addPair(a, wrap) { if (a.el === 'H') { a.sh = 1; SFX.play('tap'); return say('Hydrogen can hold only 2 electrons. Its bond fills it, so it has no lone pairs.'); } const l = limit(a); if (a.lp >= l) { if (!wrap && a.lp >= l) { a.sh = 1; return say('Three pairs is the most that fits. Every atom here also has a bond.'); } if (!l && !a.lp) { a.sh = 1; return say('Three pairs is the most that fits. Every atom here also has a bond.'); } push(); a.lp = 0; SFX.play('unpair'); } else { push(); a.lp++; SFX.play('pair'); } a.sv += 5; tell(a); table(); }
  // A tap on an atom adds a pair from the bank. If only one electron is left, that's what it gets. If none are left, it gives one or two back.
  function tapAtom(a) {
    const free = G.m.total - C.placed(idx()); if (!banked() || a.el === 'H' || free > 1) return addPair(a, true); if (free === 1 && !a.rad) return addOne(a); if (a.rad) return addOne(a);
    if (!a.lp) { a.sh = 1; SFX.play('tap'); return say('Every electron is in use. Tap an atom with dots to take some back.'); } push(); a.lp--; a.sv += 5; SFX.play('unpair'); tell(a); table();
  }
  function addOne(a) { if (a.el === 'H') { a.sh = 1; return; } push(); a.rad = a.rad ? 0 : 1; SFX.play(a.rad ? 'pair' : 'unpair'); a.sv += 5; tell(a); table(); }
  function thicken(b) { const x = by(b.a), y = by(b.b); if (x.el === 'H' || y.el === 'H') { SFX.play('tap'); return say('Hydrogen can hold only 2 electrons, so it makes 1 bond.'); } if (b.o > 2) { SFX.play('tap'); return say('Three is the most two atoms can share.'); } if (G.phs[G.pi].k === 'build') return askBond(b); cycle(b); }
  function cycle(b) { if (G.phs[G.pi].k === 'build') { SFX.play('tap'); return askBond(b); } const x = by(b.a), y = by(b.b); if (x.el === 'H' || y.el === 'H') { b.pl = 1; SFX.play('tap'); return say('Hydrogen can hold only 2 electrons, so it makes 1 bond.'); } push(); b.o = b.o % 3 + 1; b.pl = 1.4; SFX.play('order', b.o); [x, y].forEach(a => { if (EL[a.el].p < 3) a.lp = Math.min(a.lp, limit(a)); }); if (G.tier.gauge) note(`${x.el} and ${y.el} share <b>${2 * b.o}</b> electrons`); else say(''); table(); }

  /* ---------- pointer ---------- */
  const pt = e => { const r = $('play').getBoundingClientRect(); return { x: (e.clientX - r.left) / K, y: (e.clientY - r.top) / K }; };
  const inZone = p => p.y > Z.y - 30 && p.y < Z.y + Z.h + 6 && p.x < Z.x + Z.w + 6;
  $('ptable').addEventListener('pointerdown', e => {
    if (!G || e.button) return; if (!onTable(G.phs[G.pi]) || G.won) { const c = e.target.closest('.el'); PT.look(c && c.dataset.el); if (c) SFX.play('tap'); return; }
    if (busy) return; const chip = e.target.closest('#chipPair,#chipOne'), p = pt(e), lift = e.pointerType === 'mouse' ? 0 : 44;
    if (chip) { e.preventDefault(); D = { t: chip.id === 'chipPair' ? 'pair' : 'one', x: p.x, y: p.y - lift, sx: p.x, sy: p.y, lift, id: e.pointerId }; SFX.play('pick', 6); return; }
    let cell = e.target.closest('.el,.tile'); if (!cell && e.target.closest('.gap')) return;
    if (G.phs[G.pi].k === 'count') { if (cell) whereIs(cell.dataset.el); return; }
    if (G.tier.light && !cell?.classList.contains('tile')) { let b = null; cells.forEach(c => { if (!c.classList.contains('on')) return; const r = c.getBoundingClientRect(), d = Math.hypot((e.clientX - r.left - r.width / 2) * 1.3, e.clientY - r.top - r.height / 2); if (d < Math.max(34, r.width * .8) && (!b || d < b.d)) b = { c, d }; }); if (b) cell = b.c; }
    if (!cell) return; e.preventDefault(); const el = cell.dataset.el;
    if (!G.m.count[el]) return notHere(el); if (left(el) < 1) return allUp(el);
    const a = mk(el, p.x, p.y - lift, { held: true }); B.atoms.push(a); D = { t: 'new', a, x: p.x, y: p.y - lift, sx: p.x, sy: p.y, lift, id: e.pointerId, ids: new Set([a.id]) }; SFX.play('pick', EL[el].z); say('');
  });
  $('ptable').addEventListener('click', e => { if (e.detail) return; const c = e.target.closest('.el'); if (!onTable(G.phs[G.pi]) || G.won) { if (c) PT.look(c.dataset.el); return; } const ch = e.target.closest('#chipPair,#chipOne'); if (c && G.phs[G.pi].k === 'count') whereIs(c.dataset.el); else if (c) quickAdd(c.dataset.el); else if (ch) { const a = B.atoms.filter(x => x.el !== 'H').sort((p, q) => (limit(q) - q.lp) - (limit(p) - p.lp))[0]; if (a) ch.id === 'chipPair' ? addPair(a) : addOne(a); } });
  const hitAtom = (p, pad) => { let b = null; B.atoms.forEach(a => { if (a.hide) return; const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < rad(a.el) + pad && (!b || d < b.d)) b = { a, d }; }); return b && b.a; };
  const hitBond = (p, reach) => { let b = null; B.bonds.forEach(q => { const x = by(q.a), y = by(q.b), d = Math.hypot((x.x + y.x) / 2 - p.x, (x.y + y.y) / 2 - p.y); if (d < (reach || Math.max(20, L * .3)) && (!b || d < b.d)) b = { q, d }; }); return b && b.q; };
  $('zone').addEventListener('pointerdown', e => {
    if (!G || e.button || e.target.closest('#tube,#view3')) return; const p = pt(e);
    if (M3) { D = { t: 'spin', x: p.x, y: p.y, id: e.pointerId }; return; } if (busy) return; const ph = G.phs[G.pi], k = ph && how(ph);
    if (k === 'angle') { A.go = undefined; A.age = Math.max(A.age, .71); const i = A.M.grab(p); if (i >= 0) { (i ? A.b : A.a).sv += 3; moved(); } D = { t: 'angle', id: e.pointerId }; return tabs3(); }
    if (SCENES.task[k]) { const t = SCENES.task[k]; if (t.down) { if (t.down(p, ph, live(ph))) { D = { t: 'scene', k, id: e.pointerId }; if (/^demolink/.test(TUTOR.key || '')) TUTOR.clear(); } return; } if (t.tap) t.tap(p, ph, live(ph)); return; }
    if (k === 'pick') { const a = nearA(p, Math.max(26, L * .7)); if (a) { a.sel = !a.sel; a.sv += 4; SFX.play('tap'); pickLabel(ph); D = { t: 'paint', v: a.sel, id: e.pointerId }; } return; }
    if (k === 'hyd') { const a = nearA(p, Math.max(28, L * .7), a => a.el === 'C'); if (a) { a.hc = (a.hc + 1) % 4; SFX.play(a.hc ? 'pair' : 'unpair'); const n = ord(a.id); say(G.tier.gauge ? `${n} line${n > 1 ? 's' : ''} + ${a.hc} H = ${n + a.hc} bonds.${G.tier.counts && n + a.hc !== 4 ? ' Carbon makes 4.' : ''}` : ''); } return; }
    if (k === 'pairs') { const a = nearA(p, Math.max(28, L * .7), a => a.el !== 'H'); if (a) { const m = 4 - Math.min(4, ord(a.id) + a.nh); a.lp = m && a.lp < m ? a.lp + 1 : 0; a.sv += 5; if (!m) { a.sh = 1; say(`${EL[a.el].name} already has 8.`); } else { SFX.play(a.lp ? 'pair' : 'unpair'); tell(a); } } return; }
    if (k === 'smash') { let b = null; B.bonds.forEach(q => { const x = by(q.a), y = by(q.b), vx = y.x - x.x, vy = y.y - x.y, t = clamp(((p.x - x.x) * vx + (p.y - x.y) * vy) / (vx * vx + vy * vy || 1), 0, 1), d = Math.hypot(x.x + vx * t - p.x, x.y + vy * t - p.y); if (d < Math.max(26, L * .5) && (!b || d < b.d)) b = { q, d }; }); if (b) crack(b.q); return; }
    const tight = hitAtom(p, 2), b = tight ? null : hitBond(p), a = tight || (b ? null : hitAtom(p, 14));
    if (k === 'charge') { if (a) { const q = [0, 1, -1, 2, -2]; a.fc = q[(q.indexOf(a.fc) + 1) % 5]; a.sv += 6; SFX.play('order', 1 + Math.abs(a.fc)); conCharge(); if (G.tier.gauge) { const d = 2 * a.lp + a.rad, n = ord(a.id); say(G.tier.counts ? `${EL[a.el].name}: ${EL[a.el].v} valence − ${d} in dots − ${n} bond${n > 1 ? 's' : ''} = ${C.sign(EL[a.el].v - d - n)}.` : `${EL[a.el].name} has ${d} in dots and ${n} bond${n > 1 ? 's' : ''}.`); } } return; }
    if (k === 'flip') { if (b) cycle(b); else if (a) addPair(a, true); return; }
    if (k !== 'build') return; if (G.arm && (a || b)) { const w = G.arm; G.arm = null; if (a) w === 'one' ? addOne(a) : addPair(a); else w === 'pair' ? thicken(b) : say('A single electron goes on an atom.'); return bank(); } if (b) return cycle(b); if (!a) return;
    const deg = nbs(a.id).length; D = { t: 'atom', a, sx: p.x, sy: p.y, ox: a.tx - p.x, oy: a.ty - p.y, id: e.pointerId, ids: deg === 1 ? new Set([a.id]) : frag(a.id), leaf: deg === 1, moved: false };
  });
  addEventListener('pointermove', e => {
    if (!D || e.pointerId !== D.id) return; const p = pt(e);
    if (D.t === 'paint') { const a = nearA(p, L * .55); if (a && a.sel !== D.v) { a.sel = D.v; a.sv += 4; SFX.play('tick', 60); pickLabel(G.phs[G.pi]); } return; }
    if (D.t === 'scene') { const ph = G && G.phs[G.pi]; if (ph && how(ph) === D.k) SCENES.task[D.k].move(p, ph, live(ph)); return; }
    if (D.t === 'spin') { M3.ry += (p.x - D.x) * .01; M3.rx = clamp(M3.rx + (p.y - D.y) * .01, -1.5, 1.5); D.x = p.x; D.y = p.y; M3.hold = 1.5; return; }
    if (D.t === 'angle') { A.M.drag(p); if (A.M.held === 'swing') tickA(); else tabs3(); return; }
    if (D.t === 'pair' || D.t === 'one') { D.x = p.x; D.y = p.y - D.lift; const at = q => { const b = D.t === 'pair' ? hitBond(q, Math.max(13, L * .19)) : null; return b ? { b } : { a: hitAtom(q, 18) }; }; let h = at({ x: D.x, y: D.y }); if (!h.b && !h.a && D.lift) h = at(p); D.overB = h.b || null; D.over = h.a || null; return; } // the dots float above a finger, so either spot counts
    if (D.t === 'new') { D.x = p.x; D.y = p.y - D.lift; D.a.tx = D.x; D.a.ty = D.y; D.mags = null; D.tent = inZone(D) ? nearest(D.ids, L * 2.3) : null; if (D.tent) snapB(D.tent.o, D.a); else D.on = null; return; }
    if (!D.moved) { if (Math.hypot(p.x - D.sx, p.y - D.sy) < 7) return; D.moved = true; push(); SFX.play('pick', EL[D.a.el].z); }
    const nx = p.x + D.ox, ny = p.y + D.oy;
    if (D.leaf) { D.a.tx = nx; D.a.ty = ny; D.mags = null; const n = nbs(D.a.id)[0]; if (n) { const o = by(n.id), d = Math.hypot(nx - o.tx, ny - o.ty); D.tent = null; if (d > L * 1.55) { B.bonds.splice(B.bonds.indexOf(n.b), 1); SFX.play('snap'); burst((nx + o.tx) / 2, (ny + o.ty) / 2, 5); D.leaf = 'free'; table(); } else { D.hold = o; snapB(o, D.a); } } if (D.leaf === 'free') { D.hold = null; D.tent = nearest(D.ids, L * 1.5); if (D.tent) snapB(D.tent.o, D.a); } }
    else { const dx = nx - D.a.tx, dy = ny - D.a.ty; D.ids.forEach(i => { const q = by(i); q.tx += dx; q.ty += dy; }); D.tent = nearest(D.ids, L * 1.6); }
  });
  function up(e) {
    if (!D || (e.pointerId !== undefined && e.pointerId !== D.id)) return; const d = D, p = pt(e), cancel = e.type === 'pointercancel'; D = null;
    if (d.t === 'scene') { const ph = G && G.phs[G.pi]; if (ph && how(ph) === d.k) SCENES.task[d.k].up(p, ph, live(ph)); setTimeout(linkDemo, 700); return; }
    if (d.t === 'angle') { if (A) { A.M.drop(); tabs3(); } return; }
    if (['spin', 'paint'].includes(d.t) || !G) return;
    if (d.t === 'pair' || d.t === 'one') { const tap = Math.hypot(p.x - d.sx, p.y - d.sy) < 10; if (d.over && !tap && !cancel) d.t === 'pair' ? addPair(d.over) : addOne(d.over); else if (d.overB && !tap && !cancel) thicken(d.overB); else if (tap && d.bank) { if (!B.atoms.length) return say('Drag some atoms up first.'); G.arm = G.arm === d.t ? null : d.t; bank(); say(G.arm ? `Now tap the atom${d.t === 'pair' ? ' or bond' : ''} it goes on.` : ''); } else if (tap) say(d.t === 'pair' ? 'Drag this onto an atom, or just tap the atom.' : 'Drag this onto an atom that has an odd electron.'); return; }
    if (d.t === 'new') { const a = d.a; if (!B.atoms.includes(a)) return; B.atoms.splice(B.atoms.indexOf(a), 1); const tap = Math.hypot(p.x - d.sx, p.y - d.sy) < 10; if (cancel) return; if (tap) return quickAdd(a.el);
      if (!inZone(d) || d.y > Z.y + Z.h - 4) { return table(); } push(); a.held = false; B.atoms.push(a); if (d.tent && by(d.tent.o.id)) join(d.tent); else { SFX.play('drop'); a.sv += 4; keepIn(); } return table(); }
    if (d.t === 'atom') { if (!d.moved) { if (!cancel && has('lone')) tapAtom(d.a); else { d.a.sv += 5; SFX.play('tap'); } return; }
      if ((d.a.ty > Z.y + Z.h + 14 || d.a.tx > Z.x + Z.w + 14) && d.ids.size === 1) { B.bonds = B.bonds.filter(b => b.a !== d.a.id && b.b !== d.a.id); B.atoms.splice(B.atoms.indexOf(d.a), 1); SFX.play('unpair'); arcs = null; return table(); }
      const n = d.leaf && nbs(d.a.id)[0]; if (n) { const o = by(n.id), t = { m: d.a, o }; B.bonds.splice(B.bonds.indexOf(n.b), 1); const k = n.b.o; join(t); B.bonds[B.bonds.length - 1].o = k; } else if (d.tent && by(d.tent.o.id)) join(d.tent); else keepIn(); table(); }
  }
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  let typedEl = '', typedT = 0;
  const elKey = k => { // type an element's symbol to add it: C, then O. For Cl, type C and L.
    const now = performance.now(), els = Object.keys(G.m.count), buf = (now - typedT < 700 ? typedEl : '') + k.toLowerCase(), full = els.find(x => x.toLowerCase() === buf), more = els.some(x => x.length > buf.length && x.toLowerCase().startsWith(buf)); typedEl = buf; typedT = now;
    if (full && !more) { typedEl = ''; return quickAdd(full); } if (more) { const g0 = G; return setTimeout(() => { if (G === g0 && typedEl === buf && typedT === now) { typedEl = ''; if (full) quickAdd(full); } }, 720); }
    typedEl = ''; const any = TABLE.ALL.map(x => x.s).find(x => x.toLowerCase() === k.toLowerCase()); if (any) notHere(any); };
  addEventListener('keydown', e => { if (!G || document.querySelector('dialog[open]') || e.altKey) return; { const p = G.phs[G.pi], plain = !e.metaKey && !e.ctrlKey && !/^(TEXTAREA|INPUT)$/.test(e.target.tagName);
      if (plain && G.walk) { const b = e.key === 'ArrowLeft' ? 'lsB' : e.key === 'Escape' ? 'lsX' : e.key === 'ArrowRight' || e.key === 'Enter' && e.target.tagName !== 'BUTTON' ? 'lsF' : ''; if (b) { e.preventDefault(); $(b).click(); } return; }
      if (plain && p && !busy && chaining() && p.t === 'chain' && !(e.target.tagName === 'BUTTON' && /^(Enter| )$/.test(e.key))) { if (SCENES.task.chain.key(e.key, live(p))) return e.preventDefault(); if (e.key === 'Backspace') { e.preventDefault(); return undo(); } }
      if (plain && p && !busy) { if (e.key === '?' && !$('hint').hidden) { e.preventDefault(); return $('hint').click(); }
        if (p.quiz && !typed(p) && /^[1-9]$/.test(e.key)) { const b = $('con').querySelectorAll('.opts button')[e.key - 1]; if (b) { e.preventDefault(); return b.click(); } }
        if (p.k === 'build' && /^[a-z]$/i.test(e.key)) { e.preventDefault(); return elKey(e.key); } if (['build', 'flip'].includes(how(p)) && e.key === 'Backspace') { e.preventDefault(); return undo(); } }
      if (plain && p && !busy && e.key === 'Enter' && !typed(p) && p.k !== 'count' && !$('lock').hidden && e.target.tagName !== 'BUTTON') { e.preventDefault(); return $('lock').click(); } }
    if ((e.key === 'z' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); undo(); } const p = G.phs[G.pi], onB = e.target.tagName === 'BUTTON' && !e.target.closest('#pad,.keys') && e.target.id !== 'lock'; if (e.target.tagName === 'TEXTAREA') return; if (typed(p) && !busy) { if (/^[0-9.e-]$|^Backspace$/.test(e.key)) { e.preventDefault(); return pressNum(e.key === 'Backspace' ? 'x' : e.key); } if (e.key === 'Enter' && !onB) { e.preventDefault(); return $('lock').click(); } } if (e.key === 'Enter' && pend && pend.skip && e.target.tagName !== 'BUTTON') { e.preventDefault(); return pend.go(); } if (p && p.k === 'count' && e.key === 'Enter' && !busy && !onB) { e.preventDefault(); return $('lock').click(); } if (p && p.k === 'count' && /^[0-9]$|^Backspace$/.test(e.key)) return press(e.key === 'Backspace' ? 'x' : e.key); if (p && p.k === 'build' && !busy && /^[246]$/.test(e.key) && B.bonds.length) { if (!asking) askBond(B.bonds[B.bonds.length - 1]); nameBond(+e.key); } });

  /* ---------- drawing ---------- */
  // On a computer the question is enlarged to fill its box, then eased back until all of it fits.
  function fitCon() {
    const q = $('con'), b = $('panel'); if (!DESK.matches) { q.style.zoom = ''; return; } if (b.hidden || q.hidden) return;
    let z = clamp(Math.min((b.clientWidth - 44) / 350, q.parentNode.clientHeight / 250), .9, 2); q.style.zoom = z; const low = q.querySelector('.ckB') ? .92 : .72; while (z > low && q.scrollHeight > q.clientHeight + 1) { z *= .95; q.style.zoom = z; }
  }
  let V3 = null, SEE = '3d'; // where the 3D model goes when the written one is beside it, and which of the two you last made large
  const GROW = t => `<button class="kX" aria-label="${t}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6"/></svg></button>`;
  function showKey(fig, title, two) { // a drawing in black on white paper, on the board: the answer to compare with, or the written structure beside its 3D model
    const b = $('keyD'); b.hidden = !fig; V3 = null; if (!fig) return b.innerHTML = ''; b.className = two ? 'two' : ''; b.innerHTML = `<div class="kP"><b>${title}</b><div class="exF">${fig}</div>${two ? GROW('Make the written structure larger') : ''}</div>${two ? `<div class="k3"><b>In 3D</b>${GROW('Make the 3D model larger')}</div>` : ''}`;
    b.querySelectorAll('.kX').forEach((x, i) => x.onclick = () => { SEE = i ? '3d' : 'paper'; SFX.play('tap'); fitKey(); b.querySelectorAll('.kX')[1 - i].focus({ preventScroll: true }); }); fitKey();
  }
  function fitKey() { // both large when the board has room, side by side or one above the other. If not, one is large and the other is a thumbnail. Tap the thumbnail to swap them
    const b = $('keyD'), f = b.querySelector('.exF'), P = b.querySelector('.kP'), M = b.querySelector('.k3'); if (b.hidden || !f) return; const top = DESK.matches ? 1.9 : 1.25;
    const size = () => { let z = top; const set = () => f.style.setProperty('--z', z); set(); while (z > .12 && (f.offsetTop + f.offsetHeight > P.offsetTop + P.clientHeight + 1 || f.scrollWidth > f.clientWidth + 1 || f.scrollHeight > f.clientHeight + 1)) { z *= .94; set(); } const v = f.querySelector('svg'); return v.getBoundingClientRect().width / v.getAttribute('width'); };
    if (!M) return size(); P.className = 'kP'; M.className = 'k3'; const best = ['side', 'over'].map(c => { b.className = `two ${c}`; const s = size(), r = Math.min(M.clientWidth, M.clientHeight - 20); return { c, s, r, v: Math.min(s, 1) * r }; }).sort((x, y) => y.v - x.v)[0], both = best.s >= .7 && best.r >= 170;
    b.className = `two ${both ? best.c : 'one'}`; if (!both) (SEE === 'paper' ? M : P).classList.add('mini'); size();
    const o = $('play').getBoundingClientRect(), r = M.getBoundingClientRect(), h = M.firstChild.offsetHeight; V3 = { x: (r.left - o.left + r.width / 2) / K, y: (r.top - o.top + h + (r.height - h) / 2) / K, w: r.width / K, h: (r.height - h) / K };
  }
  new ResizeObserver(fitKey).observe($('keyD'));
  new MutationObserver(fitCon).observe($('con'), { childList: true, subtree: true, characterData: true, attributeFilter: ['class', 'hidden'] });
  let rightW = 74;
  function size(glide) {
    const was = K, oT = rightW, r = $('play').getBoundingClientRect(), z = $('zone').getBoundingClientRect(); if (!r.width) return; const o = { ...Z }; PR = Math.min(2.5, devicePixelRatio || 1); K = DESK.matches ? clamp(Math.min(z.width / 540, z.height / 330), 1, 2.4) : 1; W = r.width / K; H = r.height / K; cv.width = r.width * PR; cv.height = r.height * PR; Z = { x: (z.left - r.left) / K, y: (z.top - r.top) / K, w: z.width / K, h: z.height / K };
    fitCon();
    if (glide) B.atoms.forEach(a => { a.x *= was / K; a.y *= was / K; });
    const oL = scale() || L; if (G && G.card) { if (!G.won || !M3) fit(!glide); } else if (o.w && B.atoms.length) { const k = L / oL, cx = o.x + (o.w - oT) / 2, cy = o.y + o.h / 2, nx = Z.x + (Z.w - (rightW = tubeW())) / 2, ny = Z.y + Z.h / 2; B.atoms.forEach(a => { ['tx', 'hx'].forEach(q => { if (a[q] !== undefined) a[q] = nx + (a[q] - cx) * k; }); ['ty', 'hy'].forEach(q => { if (a[q] !== undefined) a[q] = ny + (a[q] - cy) * k; }); if (!glide) { a.x = a.tx; a.y = a.ty; } }); if (A) layA(); }
    if (G) { tube(); PT.fit(); }
  }
  DESK.addEventListener('change', () => { if (!$('map').hidden) paintMap(); relay(); });
  const rz = new ResizeObserver(() => { if ($('play').hidden) return; const r = $('play').getBoundingClientRect(), z = $('zone').getBoundingClientRect(); if (Math.abs(r.width / K - W) + Math.abs(r.height / K - H) + Math.abs(z.width / K - Z.w) + Math.abs(z.height / K - Z.h) > .5) size(); }); rz.observe($('zone')); rz.observe($('play'));
  const COLS = ['#ffe08a', '#f4f8fb', '#a9e3b4', '#ffa593', '#a6cdea']; // chalk
  function burst(x, y, n) { if (calm()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 260; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, l: .6 + Math.random() * .7, c: COLS[rnd(5)], r: 2.5 + Math.random() * 4, a: Math.random() * 7 }); } }
  const lpCache = {};
  function pairSpots(bonds, k) { // spread k dots-groups away from the bonds
    if (!k) return []; const q = bonds.map(b => Math.round(((b % (2 * Math.PI)) + 2 * Math.PI) / RAD / 10) % 36).sort((a, b) => a - b), key = q + '|' + k; if (lpCache[key]) return lpCache[key];
    const c = [...Array(36).keys()], u = (a, b) => { const d = Math.min(Math.abs(a - b), 36 - Math.abs(a - b)); return 1 / (d * d + .02); }, base = c.map(x => q.reduce((s, b) => s + u(x, b), 0)); let best = null, bs = 1e9;
    const go = (st, set, e) => { if (e >= bs) return; if (set.length === k) { bs = e; best = set.slice(); return; } for (let i = st; i < 36; i++) go(i + 1, [...set, i], e + base[i] + set.reduce((s, z) => s + u(i, z), 0)); }; go(0, [], 0);
    return lpCache[key] = best.map(i => i * 10 * RAD);
  }
  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  function rods(x1, y1, x2, y2, o, w, bend, col) { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, gap = w * 1.75; g.lineCap = 'round';
    for (const [c, ww, off] of [['#11161a', w + 5, 0], [col || '#eef4f8', w, 0]]) { g.strokeStyle = c; g.lineWidth = ww; for (let i = 0; i < o; i++) { const s = (i - (o - 1) / 2) * gap, mx = (x1 + x2) / 2 + nx * (s + bend), my = (y1 + y2) / 2 + ny * (s + bend); g.beginPath(); g.moveTo(x1 + nx * s, y1 + ny * s); g.quadraticCurveTo(mx + nx * 0, my, x2 + nx * s, y2 + ny * s); g.stroke(); } } }
  function ball(x, y, r, el, o = {}) {
    const e = EL[el]; g.save(); g.translate(x, y); if (o.sp > 60) { const a = Math.atan2(o.vy, o.vx), k = Math.min(.22, o.sp / 5200); g.rotate(a); g.scale(1 + k, 1 - k); g.rotate(-a); }
    g.beginPath(); g.arc(0, 0, r + (r < 12 ? 1.5 : 3), 0, 7); g.fillStyle = o.bad ? '#ff6b57' : '#eef4f8'; g.fill(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = e.col; g.fill(); g.save(); g.clip();
    g.fillStyle = '#0000002b'; g.beginPath(); g.arc(0, 0, r + 1, 0, 7); g.closePath(); g.moveTo(-r * .16 + r * 1.02, -r * .24); g.arc(-r * .16, -r * .24, r * 1.02, 0, 2 * Math.PI); g.closePath(); g.fill('evenodd'); g.restore();
    g.fillStyle = '#ffffff8c'; g.beginPath(); g.ellipse(-r * .42, -r * .56, r * .3, r * .15, -.6, 0, 7); g.fill();
    if (r < 7) return g.restore(); g.fillStyle = e.dark ? '#0b2136' : '#fff'; g.font = `400 ${r * (el.length > 1 ? .92 : 1.08)}px "Paytone One",Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(el, 0, r * .08); g.restore();
  }
  function dots(x, y, a, r, n, col) { const px = Math.cos(a), py = Math.sin(a), s = clamp(L * .055, 3.2, 5), k = n > 1 ? s * 1.55 : 0; for (const [c, q] of [['#11161a', s + 2], [col || '#fdc700', s]]) { g.fillStyle = c; [-k, k].slice(0, n).forEach(d => { g.beginPath(); g.arc(x + px * r - py * d, y + py * r + px * d, q, 0, 7); g.fill(); }); } }
  const TAG = { room: ['#ffb020', '#0b2136', '#fff3d6'], full: ['#74460a', '#ffe9b8', '#e9b44c'], over: ['#ff6b57', '#0b2136', '#fff'], p: ['#e0432f', '#fff', '#ffc7bd'], n: ['#c5d2dc', '#0b2136', '#fff'], num: ['#14191d', '#eef4f8', '#cde6f6'], e: ['#fdc700', '#0b2136', '#fff3d6'] };
  function tag(x, y, t, kind, f = 14, al = 'center') { const [bg, fg, line_] = TAG[kind]; t = String(t); g.font = `900 ${f}px Nunito,sans-serif`; const w = Math.max(f * 1.5, g.measureText(t).width + f * .75), h = f * 1.42; if (al === 'left') x += w / 2; if (al === 'right') x -= w / 2; g.fillStyle = bg; g.strokeStyle = line_; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - h / 2, w, h, /room|full|over/.test(kind) ? h * .2 : h / 2) : g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); return w; }
  function pill(x, y, t, bg, fgc, f = 15) { g.font = `900 ${f}px Nunito,sans-serif`; const w = g.measureText(t).width + 14; g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - f * .78, w, f * 1.56, f * .6) : g.rect(x - w / 2, y - f * .78, w, f * 1.56); g.fill(); g.fillStyle = fgc; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); }
  function arc(cx, cy, a0, a1, r, txt, hot) { const d = norm(a1 - a0); g.strokeStyle = hot ? '#fdc700' : '#ffe9a0'; g.lineWidth = 4; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, r, a0, a0 + d, d < 0); g.stroke(); if (txt) { const m = a0 + d / 2; pill(cx + Math.cos(m) * (r + 20), cy + Math.sin(m) * (r + 20), txt, '#14191de6', '#ffe9a0', 15); } }
  const dirT = (c, m) => Math.atan2(by(m).ty - by(c).ty, by(m).tx - by(c).tx);
  const nice = v => { const t = G.real.find(r => Math.abs(r - v) < .3); return (t || Math.round(v)) + '°'; };
  function sideArcs(c, a, others) { // angles to the neighbors on either side of direction a
    const ds = others.map(o => norm(o - a)).sort((x, y) => x - y); if (!ds.length) return; const pos = ds.filter(d => d >= 0), neg = ds.filter(d => d < 0), pick = []; if (pos.length) pick.push(pos[0]); if (neg.length) pick.push(neg[neg.length - 1]); if (pick.length === 1 && ds.length > 1) pick.push(pick[0] > 0 ? ds[ds.length - 1] : ds[0]);
    [...new Set(pick)].forEach((d, i) => { if (Math.abs(d) > .12) arc(c.x, c.y, a, a + d, rad(c.el) + 11 + i * 5, nice(Math.abs(d) / RAD)); });
  }

  let last = 0, T = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!G || $('play').hidden) return; if (document.hidden) return; T += dt; const still = calm(); { const p = G.phs && G.phs[G.pi], on = !!p && p.k === 'build' && !G.card && !G.won && !G.walk && !B.atoms.length && !$('zone').classList.contains('told') && !/^demo/.test(TUTOR.key || ''), e = $('ask'); if (e.hidden === on) e.hidden = !on; }
    if (sayT > 0 && !document.querySelector('dialog[open]') && (sayT -= dt) <= 0) say('');
    /* clocks */
    const p = G.phs[G.pi], open = document.querySelector('dialog[open]');
    if (!racing()) IDLE.tick(open ? 0 : dt, { calm: still, quiet: !!D || !!open || busy });
    else { // he races you for the speed bonus. The clock stops while you read an explanation.
      const on = !open && !!p && !busy && !G.won; if (on) G.clock += dt; const n = speed(), late = G.clock >= G.capT;
      if (late && !G.nap) { const z = zoneC(); SLUG.mood('nap'); SFX.play('slug'); pops.push({ x: z.x, y: Z.y + Z.h - 34, t: 0, s: 'Dr. Slug got there first', sm: 1 }); } G.nap = late; SLUG.crawl(Math.min(1, G.clock / G.capT), { go: on && !late, flag: late ? 'No bonus' : DESK.matches ? `+${n} speed bonus` : `+${n}` }); }
    placeAsk(); TUTOR.tick(document.querySelector('dialog[open]') ? 0 : dt, still);
    /* physics */
    B.atoms.forEach(a => { const n = 3, h = dt / n, held = D && D.ids && D.ids.has(a.id); for (let i = 0; i < n; i++) { const k = held ? 620 : 210, c = held ? 34 : still ? 29 : 12.5; a.vx += ((a.tx - a.x) * k - a.vx * c) * h; a.vy += ((a.ty - a.y) * k - a.vy * c) * h; a.x += a.vx * h; a.y += a.vy * h; a.sv += ((1 - a.s) * 260 - a.sv * (still ? 32 : 13)) * h; a.s += a.sv * h; } a.sh = Math.max(0, a.sh - dt * 1.8); if (a.bad > 0) a.bad -= dt; a.al += ((a.hide ? 0 : 1) - a.al) * Math.min(1, dt * 9); });
    B.bonds.forEach(b => b.pl = Math.max(0, (b.pl || 0) - dt * 1.5));
    if (A && A.to !== undefined) { A.tt = Math.min(1, A.tt + dt * 1.3); const e = 1 - Math.pow(1 - A.tt, 3); setTh(A.from + (A.to - A.from) * e); }
    if (A) tickAng(dt);
    if (arcs && (arcs.t -= dt) <= 0) arcs = null;
    /* paint */
    g.setTransform(PR * K, 0, 0, PR * K, 0, 0); g.clearRect(0, 0, W, H);
    if (M3) draw3(dt); else if (!(p && p.grade && p.kfig)) { if (G.card && G.card.eq) drawEq(dt, still); if (G.card && G.card.wave) drawWave(still); if (p && p.k === 'count') drawCount(); draw2(still); if (G.card && G.card.scene) SCENES.draw[G.card.scene](api(dt, p, still)); }
    for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt * 2.4; if (r.t >= 1) { ripples.splice(i, 1); continue; } g.globalAlpha = 1 - r.t; g.strokeStyle = '#fdc700'; g.lineWidth = 6 * (1 - r.t) + 1; g.beginPath(); g.arc(r.x, r.y, 20 + r.t * 46, 0, 7); g.stroke(); g.globalAlpha = 1; }
    fx = fx.filter(f => (f.t += dt) < f.l); fx.forEach(f => { f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = 1 - f.t / f.l; g.fillStyle = f.c; g.save(); g.translate(f.x, f.y); g.rotate(f.a + f.t * 6); g.fillRect(-f.r * .8, -f.r * .3, f.r * 1.6, f.r * .6); g.restore(); }); g.globalAlpha = 1;
    pops = pops.filter(f => (f.t += dt) < 1.5); pops.forEach(f => { if (f.t < 0) return; const k = Math.min(1, f.t * 5), sc = still ? 1 : k < 1 ? k * 1.2 : 1 + .2 * Math.max(0, 1 - (f.t - .2) * 6); g.globalAlpha = f.t > 1.1 ? (1.5 - f.t) / .4 : 1; const fs = f.big ? 32 : f.sm ? 17 : 25; g.save(); g.font = `400 ${fs}px "Paytone One",Nunito,sans-serif`; const hw = g.measureText(f.s).width / 2 + 8; g.translate(clamp(f.x, hw, W - hw), f.y - f.t * 34); g.scale(sc, sc); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#11161a'; g.strokeText(f.s, 0, 0); g.fillStyle = f.big ? '#fdc700' : '#fff'; g.fillText(f.s, 0, 0); g.restore(); }); g.globalAlpha = 1;
  }

  function draw2(still) {
    const wob = a => still ? [0, 0] : [Math.sin(T * 1.5 + a.ph) * 1.8 + (a.sh ? Math.sin(T * 60) * 7 * a.sh : 0), Math.cos(T * 1.2 + a.ph * 2) * 2], P = {}; B.atoms.forEach(a => { const w = wob(a); P[a.id] = { x: a.x + w[0], y: a.y + w[1], el: a.el }; });
    if (A) return drawA(still);
    { const ph = G.phs[G.pi], R = L * .52; if (ph && ph.t === 'pick') { g.fillStyle = '#fdc7008c'; B.atoms.forEach(a => { if (!a.sel) return; const p = P[a.id]; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.fill(); nbs(a.id).forEach(n => { const q = by(n.id); if (q.sel && q.id > a.id) { g.strokeStyle = '#fdc7008c'; g.lineWidth = R * 1.1; g.lineCap = 'butt'; line(p.x, p.y, P[q.id].x, P[q.id].y); } }); }); }
      if (ph && ph.bond && B.atoms[ph.bond[0]]) { const p = P[B.atoms[ph.bond[0]].id], q = P[B.atoms[ph.bond[1]].id]; g.strokeStyle = '#fdc700'; g.globalAlpha = still ? .6 : .5 + .25 * Math.sin(T * 5); g.lineWidth = L * .5; g.lineCap = 'round'; line(p.x, p.y, q.x, q.y); g.globalAlpha = 1; }
      if (G.card && G.card.glue && G.glued) { const p = P[B.atoms[G.card.glue[0]].id], q = P[B.atoms[G.card.glue[1]].id]; g.strokeStyle = '#fdc700'; g.lineWidth = 6; g.lineCap = 'round'; g.setLineDash([2, 12]); g.lineDashOffset = -T * 30; line(p.x, p.y, q.x, q.y); g.setLineDash([]); } }
    /* bonds */
    B.bonds.forEach(b => { const p = P[b.a], q = P[b.b], a = by(b.a), z = by(b.b); if (!p || !q) return; const al = Math.min(a.al, z.al); if (al < .03) return; g.globalAlpha = al; if (!b.o) { g.strokeStyle = '#fdc700'; g.lineWidth = 4; g.lineCap = 'round'; g.setLineDash([3, 9]); g.lineDashOffset = still ? 0 : -T * 18; line(p.x, p.y, q.x, q.y); g.setLineDash([]); tag((p.x + q.x) / 2, (p.y + q.y) / 2, '?', 'room', 15); g.globalAlpha = 1; return; } const w = G.card && G.card.line ? clamp(L * .1, 3, 5) : clamp(L * .085, 3.5, 8);
      rods(p.x, p.y, q.x, q.y, b.o, w, still ? 0 : Math.sin(T * 34) * 13 * b.pl * b.pl); g.globalAlpha = 1; });
    /* tentative bond and live angles */
    if (D && D.mags && D.mags.st > 1 && D.at) { const o = P[D.at.id]; if (o) D.mags.c.forEach(c => { const x = o.x + L * Math.cos(c), y = o.y + L * Math.sin(c); g.fillStyle = '#fdc7002e'; g.beginPath(); g.arc(x, y, D.mags.r, 0, 7); g.fill(); g.strokeStyle = '#fdc700'; g.lineWidth = 2.5; g.setLineDash([6, 6]); g.lineDashOffset = -T * 20; g.stroke(); g.setLineDash([]); }); }
    if (D && D.tent && by(D.tent.o.id)) { const m = P[D.tent.m.id], o = P[D.tent.o.id], bend = still ? 0 : Math.sin(T * 22) * 6; g.setLineDash([11, 9]); g.lineDashOffset = -T * 60; g.strokeStyle = '#fdc700'; g.lineWidth = 6; g.lineCap = 'round'; const mx = (m.x + o.x) / 2, my = (m.y + o.y) / 2, l = Math.hypot(m.x - o.x, m.y - o.y) || 1; g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo(mx - (m.y - o.y) / l * bend, my + (m.x - o.x) / l * bend, m.x, m.y); g.stroke(); g.setLineDash([]);
      if (G.tier.live) sideArcs(o, Math.atan2(D.tent.m.ty - D.tent.o.ty, D.tent.m.tx - D.tent.o.tx), nbs(D.tent.o.id).map(n => dirT(D.tent.o.id, n.id))); }
    else { const src = D && D.hold ? { c: D.hold.id, m: D.a.id } : arcs; if (src && G.tier.live && P[src.c] && P[src.m]) { const o = P[src.c], m = P[src.m]; g.globalAlpha = arcs === src ? Math.min(1, arcs.t * 2) : 1; sideArcs(o, dirT(src.c, src.m), nbs(src.c).filter(n => n.id !== src.m).map(n => dirT(src.c, n.id))); g.globalAlpha = 1; } }
    /* atoms */
    const order = B.atoms.slice().sort((a, b) => (D && D.a === a ? 1 : 0) - (D && D.a === b ? 1 : 0));
    order.forEach(a => { if (a.al < .03) return; const p = P[a.id], r = rad(a.el) * Math.max(.05, a.s); g.globalAlpha = a.al; const ph = G.phs[G.pi];
      if (ring !== null && a.fi === ring) { g.strokeStyle = '#fdc700'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, r + 11 + (still ? 0 : Math.sin(T * 5) * 2.5), 0, 7); g.stroke(); }
      { const list = nbs(a.id).map(n => Math.atan2(P[n.id].y - p.y, P[n.id].x - p.x)); if (D && D.tent && D.tent.o.id === a.id) list.push(Math.atan2(P[D.tent.m.id].y - p.y, P[D.tent.m.id].x - p.x));
        const first = G.walk && !G.walk.i && has('lone'); let pairs = a.lp, one = a.rad; if (a.held || first) { const v = EL[a.el].v, slots = Math.min(4, v), dbl = Math.max(0, v - 4); pairSpots(list, slots).forEach((t, i) => dots(p.x, p.y, t, r + 10, i < dbl ? 2 : 1, '#eef4f8')); pairs = one = 0; }
        if (pairs + one) pairSpots(list, pairs + one).forEach((t, i) => dots(p.x, p.y, t + (still ? 0 : Math.sin(T * 2.2 + a.ph + i) * .05), r + (L < 40 ? 7 : 10), i < pairs ? 2 : 1)); }
      if (D && D.over === a || G.walk && G.walk.i && G.walk.hot.includes(a.id)) { g.strokeStyle = '#fdc700'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, r + 9, 0, 7); g.stroke(); }
      if (G.card && G.card.line && a.el === 'C') { if (ph && ph.t === 'hyd') { if (a.hc) pill(p.x, p.y, 'CH' + (a.hc > 1 ? '₂₃'[a.hc - 2] : ''), a.bad > 0 ? '#ff6b57' : '#f6f7f0', '#0b2136', 15); else { g.fillStyle = a.bad > 0 ? '#ff6b57' : '#14191d'; g.strokeStyle = '#fdc700'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fill(); g.stroke(); } } g.globalAlpha = 1; return; }
      ball(p.x, p.y, r, a.el, { vx: a.vx, vy: a.vy, sp: still ? 0 : Math.hypot(a.vx, a.vy), bad: a.bad > 0 });
      if ((numbered(ph) || a.held && has('lone')) && !(G.card && a.el === 'H')) { const list = nbs(a.id).map(n => Math.atan2(by(n.id).ty - a.ty, by(n.id).tx - a.tx)), dl = a.lp + a.rad ? pairSpots(list, a.lp + a.rad) : [], own = a.held || G.walk && !G.walk.i, n = own ? EL[a.el].v : around(a), t = own ? Math.PI / 4 : freeSide(a, [...list, ...dl]), q = r + clamp(r * .1, 2, 5); const un = !own && nbs(a.id).some(x => !x.b.o); tag(p.x + Math.cos(t) * q, p.y + Math.sin(t) * q, un ? '?' : n, un ? 'num' : own ? 'room' : fullness(a, n), clamp(r * .52, 11, 15)); }
      if (a.q) pill(p.x + r * .85, p.y - r * .85, a.q > 0 ? '+' : '−', '#fdc700', '#0b2136', 18); if (ph && ph.k === 'charge' && (!G.card || ph.tags) && !busyHide()) { const t = C.sign(a.fc); pill(p.x + r * .85, p.y - r * .85, t, a.fc ? '#fdc700' : '#14191d', a.fc ? '#0b2136' : '#cde6f6', 16); } g.globalAlpha = 1; });
    { const ph = G.phs[G.pi], told = ph && (ph.f !== undefined || G.hinted || G.tier.counts || G.tries), mid2 = b => [(P[b.a].x + P[b.b].x) / 2, (P[b.a].y + P[b.b].y) / 2];
      if (ph && ph.quiz && told && /^(shape|hybrid|angle)$/.test(ph.k) && ring !== null) { const a = B.atoms.find(x => x.fi === ring); if (a) { // number the regions around the circled atom
        const p = P[a.id], N = nbs(a.id), list = N.map(n => Math.atan2(P[n.id].y - p.y, P[n.id].x - p.x)), r = rad(a.el); let k = 0; N.forEach((n, i) => { const d = Math.hypot(P[n.id].x - p.x, P[n.id].y - p.y); tag(p.x + Math.cos(list[i]) * d * .5, p.y + Math.sin(list[i]) * d * .5, ++k, 'num', 13); }); const more = a.lp + a.rad + (a.nh || 0); if (more) pairSpots(list, more).forEach((t, i) => tag(p.x + Math.cos(t) * (r + 27), p.y + Math.sin(t) * (r + 27), i < a.lp + a.rad ? ++k : `${++k} H`, 'num', 13)); } }
      if (ph && ph.whole && (ph.f !== undefined || G.hinted)) { let k = 0; B.bonds.forEach(b => { const [x, y] = mid2(b); tag(x, y, ++k, 'num', 13); if (b.o > 1) tag(x + 15, y + 15, b.o > 2 ? '+2 pi' : '+1 pi', 'room', 11); }); }
      if (ph && ph.t === 'smash' && G.tier.gauge && !busy) B.bonds.forEach(b => { const [x, y] = mid2(b); tag(x, y, G.card.price(b.src), 'num', 13); });
      if (G.card && G.card.en && ph && (G.pi > 0 || ph.f !== undefined) && ph.t !== 'rank') B.atoms.forEach(a => { const p = P[a.id], r = rad(a.el), t = freeSide(a, [...nbs(a.id).map(n => Math.atan2(by(n.id).ty - a.ty, by(n.id).tx - a.tx)), ...(a.lp ? pairSpots(nbs(a.id).map(n => Math.atan2(by(n.id).ty - a.ty, by(n.id).tx - a.tx)), a.lp) : [])]); tag(p.x + Math.cos(t) * (r + 6), p.y + Math.sin(t) * (r + 6), G.card.en[a.fi], G.card.en[a.fi] === 'δ−' ? 'room' : 'num', 14); }); }
    if (D && D.overB) { const p = P[D.overB.a], q = P[D.overB.b]; g.strokeStyle = '#fdc7008c'; g.lineWidth = L * .45; g.lineCap = 'round'; line(p.x, p.y, q.x, q.y); }
    orbitals(P);
    if (D && (D.t === 'pair' || D.t === 'one')) { g.fillStyle = '#eef4f8'; g.beginPath(); g.arc(D.x, D.y, 18, 0, 7); g.fill(); dots(D.x, D.y, Math.PI / 2, 0, D.t === 'pair' ? 2 : 1, '#0b2136'); }
  }
  const drawA = still => draw3A({ m: A.M, c: A.c, atoms: [A.a, A.b, ...A.oth].map(a => { const b = B.bonds.find(b => b.a === A.c.id && b.b === a.id || b.b === A.c.id && b.a === a.id); a.o = b ? b.o : 1; return a; }), push: A.st > 0 && A.age > .5, clouds: A.st > 0, rings: !busy, odd: A.odd }, still);
  function draw3A(q, still) { // a center and its regions in 3D, the plane of the two ringed bonds, and the pushes on them. c and atoms: { el, x, y, z3, s, al, sh, bad, o }
    const { m, c, atoms } = q, R = m.z.R, to = m.to, h = m.t / 2, CY = '#7fd6ff', GO = '#fdc700', it = [], size = a => a.el === 'H' ? .24 : .33, arcP = (d, r) => to([Math.sin(d * RAD) * r, -Math.cos(d * RAD) * r, 0]), cx = c.x, cy = c.y;
    const ring_ = (d0, d1, r, n) => { for (let i = 0; i <= n; i++) { const p = arcP(d0 + (d1 - d0) * i / n, r); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } };
    it.push({ z: -.04, f: () => { g.beginPath(); ring_(0, 360, 1, 60); g.fillStyle = '#eef4f80e'; g.fill(); g.strokeStyle = '#eef4f83d'; g.lineWidth = 2; g.stroke(); } });
    it.push({ z: -.03, f: () => { g.beginPath(); g.moveTo(cx, cy); for (let i = 0; i <= 24; i++) { const p = arcP(-h + 2 * h * i / 24, .6); g.lineTo(p.x, p.y); } g.closePath(); g.fillStyle = '#eef4f82e'; g.fill(); g.beginPath(); ring_(-h, h, .6, 24); g.strokeStyle = '#eef4f8'; g.lineWidth = 4; g.lineCap = 'butt'; g.stroke(); } });
    const cloud = (v, k0, wide, col, n) => { const p = to(v), vx = p.x - cx, vy = p.y - cy, a = Math.atan2(vy, vx), k = k0 * Math.max(.45, Math.min(1, Math.hypot(vx, vy) / R)); g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(k * .5, -k * wide, k * 1.15, -k * wide * .83, k * 1.15, 0); g.bezierCurveTo(k * 1.15, k * wide * .83, k * .5, k * wide, 0, 0); g.fill(); g.restore(); if (n) dots(cx, cy, a, k * .85, n); };
    m.X.slice(atoms.length).forEach(v => { const z = to(v).z; it.push({ z: z * .5, f: () => cloud(v, R * .8, .58, z < 0 ? '#fdc7003b' : '#fdc70066', q.odd ? 1 : 2) }); });
    atoms.forEach((a, i) => { if (a.al < .03) return; const z = a.z3 || 0, x = a.x + (still ? 0 : Math.sin(T * 60) * 7 * (a.sh || 0)), y = a.y, mine = i < 2, at = k => [cx + (x - cx) * k, cy + (y - cy) * k], [x0, y0] = at(size(c) * .88), [x1, y1] = at(1 - size(a) * .84);
      it.push({ z: z * .5 + (Math.abs(z) < .02 ? -.01 : 0), f: () => { g.globalAlpha = a.al; if (q.clouds) cloud(m.X[i], R * .62, .36, '#7fd6ff38', 0); rods(x0, y0, x1, y1, a.o || 1, clamp(R * .085, 3, 10), 0, z < -.25 ? '#a9c6b4' : '#eef4f8'); g.globalAlpha = 1; } });
      it.push({ z: z + (mine ? .01 : 0), f: () => { const r = R * size(a) * (1 + z * .07) * Math.max(.05, a.s); g.globalAlpha = a.al; if (mine && q.rings) { g.strokeStyle = GO; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, r + 7 + (still ? 0 : Math.sin(T * 3) * 1.5), 0, 7); g.stroke(); } ball(x, y, r, a.el, { bad: a.bad > 0 }); g.globalAlpha = 1; } }); });
    it.push({ z: 0, f: () => ball(cx, cy, R * size(c) * c.s, c.el, { bad: c.bad > 0 }) });
    const go = () => it.sort((a, b) => a.z - b.z).forEach(o => o.f()); if (!q.push) return go(); const arrow = (s, d, f, a, col) => { const len = f * 86, d0 = h + d * (size(a) / RAD + 6); if (len < 3) return; const head = Math.min(len * .55, 11), N = 12, P2 = k => arcP(s * (d0 + d * k), 1), w = clamp(R * .05, 5, 9); // as long as the push is strong
      [['#14191d', w + 5, 3], [col, w, 0]].forEach(([cl, lw, more]) => { g.strokeStyle = g.fillStyle = cl; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= N; i++) { const p = P2((len - head) * i / N); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.stroke(); const e = P2(len), b = P2(len - head), dx = e.x - b.x, dy = e.y - b.y, l = Math.hypot(dx, dy) || 1, n = w * 1.35; g.lineWidth = more * 2; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(b.x - dy / l * n, b.y + dx / l * n); g.lineTo(b.x + dy / l * n, b.y - dx / l * n); g.closePath(); g.fill(); if (more) g.stroke(); }); };
    [1, -1].forEach((s, i) => it.push({ z: Math.max(atoms[i].z3 || 0, .01) + .02, f: () => { arrow(s, 1, m.F.out, atoms[i], CY); arrow(s, -1, m.F.in, atoms[i], m.P.lone ? GO : CY); } })); go();
  }
  function paint3(ctx, q, t, still) { const was = g, T0 = T; g = ctx; T = t; try { draw3A(q, still); if (q.label) pill(q.label[0], q.label[1], q.label[2], '#eef4f8', '#0b2136', q.label[3] || 18); } finally { g = was; T = T0; } } // the same picture on another canvas, for js/vsepr.js
  const busyHide = () => false;
  function draw3(dt) {
    const m = M3, z = V3 || zoneC(); m.t += dt; if (D && D.t === 'spin') m.hold = .5; else if (m.hold > 0) m.hold -= dt; else { if (!S.calm) m.ry += dt * 2 * Math.PI / 7; m.rx += (-.35 - m.rx) * Math.min(1, dt * 2.5); } const pop = calm() ? 1 : 1 + 1.1 * Math.exp(-m.t * 6) * -Math.cos(m.t * 14), most = V3 ? 1.05 : 1.4, sc = Math.min(z.w, z.h * 1.1) * .43 / (m.size + .25) * clamp(pop, .05, most), cy = Math.cos(m.ry), sy = Math.sin(m.ry), cx = Math.cos(m.rx), sx = Math.sin(m.rx);
    const R3 = v => { const x = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy; return [x, v[1] * cx - z1 * sx, v[1] * sx + z1 * cx]; }, P = m.pos.map(R3), X = p => z.x + p[0] * sc, Y = p => z.y + 6 - p[1] * sc, r3 = (el, p) => sc * (el === 'H' ? .24 : .33) * (1 + p[2] * .07), it = [];
    m.bonds.forEach(b => { const p = P[b.a], q = P[b.b]; const d = C.V.unit(C.V.sub(q, p)), e = i => m.atoms[i].el === 'H' ? .2 : .29, p1 = C.V.add(p, C.V.mul(d, e(b.a))), q1 = C.V.sub(q, C.V.mul(d, e(b.b))); it.push({ z: (p[2] + q[2]) / 2, f: () => rods(X(p1), Y(p1), X(q1), Y(q1), b.o, clamp(sc * .085, 2, 9), 0, (p[2] + q[2]) / 2 < -.25 ? '#a9c6b4' : '#eef4f8') }); });
    m.atoms.forEach((a, i) => it.push({ z: P[i][2], f: () => ball(X(P[i]), Y(P[i]), r3(a.el, P[i]), a.el) }));
    m.lobes.forEach(l => { if (C.nb(m, l.i).length < 2 && m.atoms.length > 2) return; const v = R3(l.v), p = P[l.i]; it.push({ z: p[2] + v[2] * .5, f: () => { const x = X(p), y = Y(p), a = Math.atan2(-v[1], v[0]), k = sc * .74 * Math.max(.45, Math.hypot(v[0], v[1])); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = v[2] < 0 ? '#fdc7003b' : '#fdc70066'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(k * .5, -k * .6, k * 1.15, -k * .5, k * 1.15, 0); g.bezierCurveTo(k * 1.15, k * .5, k * .5, k * .6, 0, 0); g.fill(); g.restore(); dots(x, y, a, k * .85, m.atoms[l.i].rad ? 1 : 2); } }); });
    it.sort((a, b) => a.z - b.z).forEach(o => o.f());
  }

  /* ---------- opening a link: js/links.js says what it asks for ---------- */
  function linked(list, o, lv) { // questions from a link. They count for the ideas you know, but not for a level's stars, and the round you had going stays as it was
    const seed = {}, ids = {}; list.forEach(x => { if (x.seed) seed[x.key] = x.seed; ids[x.key] = COACH.idea(x.key, x.lv || lv && lv.id).id; });
    start({ mode: 'link', guest: 1, link: o, from: lv || null, name: lv ? titleOf(lv) : list.length > 1 ? 'A round for you' : COACH.ALL[ids[list[0].key]] ? COACH.ALL[ids[list[0].key]].name : 'One question', keys: list.map(x => x.key), ids, seed, skills: lv ? lv.skills : ['lone'], tier: o.mode === 'exam' ? 2 : 0, ...(list.length < 2 ? { write: {} } : {}) });
  }
  function lost(t) { LINKS.show(null); $('sheetIn').innerHTML = `<h2 id="shT">That link didn’t work</h2><p>${t || 'Part of it may be missing. Ask for it again, or pick a level.'}</p><div class="row"><button class="big" id="shGo">All levels</button></div>`; dress('shrug'); $('shGo').onclick = () => $('sheet').close(); if (!$('sheet').open) $('sheet').showModal(); }
  function go(o) {
    going = true; try { if ($('map').hidden) home(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); } finally { going = false; } if (!o) return;
    const lv = o.lv && LEVELS.find(l => l.id === o.lv), r = S.run, P = o.page;
    if (o.q) return runOK(r) && r.lv !== 'chain' && r.left[0] === o.q && (!o.n || (r.seed || {})[o.q] === o.n) ? resume() : linked([{ key: o.q, seed: o.n }], o, lv); // a reload lands here too, and carries on with the round
    if (P === 'round') return linked(o.list, o, lv);
    if (P === 'level') { sheet(lv, o.mode); if (o.lost) $('shT').insertAdjacentHTML('afterend', '<p>The question in that link isn’t in the game now, so here’s its level.</p>'); return; }
    if (P === 'read') return o.sec ? readSheet(o.sec.includes('.') ? SECTIONS.find(s => s.n === o.sec) : +o.sec, o.mode) : readList();
    if (P === 'match') { $('match').classList.toggle('still', calm()); return MATCH.open(o.deck ? { deck: o.deck } : {}); } if (P === 'vsepr') return VSEPR.open({ step: o.step }); if (P === 'exam') return EXAM.open(o.list || o.mock || o.own ? o : null);
    if (P === 'lewis') return lewis(); if (P === 'chain') return sheet(CHAIN.LEVEL); if (P === 'test') return sheet(null); if (P === 'save') { LINKS.show(null); if (o.key) { const same = SAVE.mine(o.code); SAVE.unlock(o.key).then(ok => { if (same && ok && !document.querySelector('dialog[open]')) EXAM.open(); }); if (same) return; } $('mapOpts').onclick(); return SAVE.link(o.code) || ($('opts').close(), lost('Saves aren’t backed up online yet, so there’s nothing to open.')); } lost();
  }

  paintSound(); paintMap(); SAVE.ui({ S, $, paint: () => { if (!$('map').hidden) paintMap(); paintSound(); } }); if (document.fonts) document.fonts.load('400 20px "Paytone One"').catch(() => {}); requestAnimationFrame(frame);
  LINKS.start(go); if (!LINKS.at) SAVE.hello();
}
