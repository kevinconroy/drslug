/* Dr. Slug’s Molecules: screens, board, drawing and scoring. Chemistry is in chem.js, content in data.js and atoms.js, saving in save.js. */
{
  const { ELEMENTS: EL, LEVELS, PARTS, SKILLS, TIERS, BOOK, COMPOUNDS } = DATA, { SECTIONS } = READ, C = CHEM, $ = id => document.getElementById(id);
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = d => { d = (d + Math.PI) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI; return d - Math.PI; };

  const item = k => k.includes(':') ? CARDS.get(k) : C.get(k), how = p => p.t || (p.quiz ? 'quiz' : p.k); // what a key stands for, and how a step plays

  /* ---------- saved progress ---------- */
  const S = SAVE.load(), save = () => SAVE.write(S);
  if (!S.v) { Object.entries(S.pick).forEach(([id, k]) => { const l = LEVELS.find(l => l.id === id); if (l && l.skills.includes('count') && !k.skills.includes('count')) k.skills.unshift('count'); }); S.v = 2; } // the electron count is new, so switch it on where it belongs
  const calm = () => S.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- small drawings ---------- */
  const STAR = '<svg viewBox="0 0 24 24" class="CLS"><path d="M12 2.2l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.400l-6.100 3.400 1.400-6.800L2.200 9.300l6.900-.8z"/></svg>';
  const stars = n => [0, 1, 2].map(i => STAR.replace('CLS', i < n ? 'on' : '')).join('');
  const SND = on => `<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/>${on ? '<path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>' : '<path d="M17 10l4 4M21 10l-4 4"/>'}</svg>`;
  BOARD.mount($('slate'));
  SLUG.mount({ hero: $('slugHero'), track: $('slugTrack') });
  const paintSound = () => { const on = S.sound || S.music; ['mapSound', 'playSound'].forEach(i => { $(i).innerHTML = SND(on); $(i).setAttribute('aria-pressed', on); }); $('oSound').checked = S.sound; $('oMusic').checked = S.music; SFX.set(S.sound); SFX.music(S.music); }; let heard = null;
  ['mapSound', 'playSound'].forEach(i => $(i).onclick = () => { if (S.sound || S.music) { heard = [S.sound, S.music]; S.sound = S.music = false; } else [S.sound, S.music] = heard || [true, true]; save(); paintSound(); SFX.play('tap'); });
  addEventListener('pointerdown', () => SFX.wake(), true);
  addEventListener('keydown', () => SFX.wake(), true);

  /* ---------- map ---------- */
  const bestOf = id => { const s = S.stars[id] || []; let t = -1; s.forEach((v, i) => { if (v) t = i; }); return { t, n: t < 0 ? 0 : s[t] }; };
  /* Suggest from the furthest level finished: repeat it if it was shaky, else move on. Skipped levels come back at the end. */
  const nextLevel = () => { const top = LEVELS.filter(l => bestOf(l.id).n).pop(); if (!top) return LEVELS[0]; if (bestOf(top.id).n < 2) return top; return LEVELS.slice(top.n).find(l => bestOf(l.id).n < 2) || LEVELS.find(l => bestOf(l.id).n < 2) || LEVELS.find(l => bestOf(l.id).n < 3 || bestOf(l.id).t < 2) || top; };
  const KEEP = ['mode', 'name', 'skills', 'pool', 'n', 'keys', 'of', 'score', 'chain', 'got', 'max', 'by', 'missed', 'solved', 'angN', 'rules', 'off', 'sec'];
  function park() { // save the round so closing the page doesn't lose it
    if (!G || G.mode === 'rush') return; S.run = Object.fromEntries(KEEP.map(k => [k, G[k]])); S.run.lv = G.lv && G.lv.id; S.run.tier = G.tierN; S.run.left = [G.key, ...G.queue]; save();
  }
  const runOK = r => r && r.left && r.left.length && r.left.every(k => k.includes(':') ? CARDS.has(k) : COMPOUNDS[k]) && TIERS[r.tier];
  function resume() { const r = S.run, lv = LEVELS.find(l => l.id === r.lv); start({ mode: r.mode, name: lv ? `${lv.n}. ${lv.name}` : r.name, skills: r.skills, pool: r.pool, n: r.n, keys: r.keys, tier: r.tier, lv }, r); }
  const NAME = { read: 'Reading', count: 'Electron count', build: 'Structure', ...Object.fromEntries(SKILLS.map(s => [s.k, s.name])), flip: 'Resonance', energy: 'Bond energy', orbit: 'Sigma and pi', line: 'Line drawings', paint: 'Polar parts', hbond: 'Hydrogen bonds', force: 'Forces', react: 'Reactions', light: 'Light', atom: 'Atoms', level: 'Energy levels', config: 'Orbitals', trend: 'Trends', ion: 'Ions', pull: 'Bond polarity', name: 'Names', mo: 'Molecular orbitals', heat: 'Motion', unit: 'Measuring', mole: 'Moles', formula: 'Formulas', conc: 'Solutions', type: 'Reaction types' };
  function record(box, dark) {
    const ks = Object.keys(NAME).filter(k => S.stats[k] && S.stats[k][1]);
    if (!ks.length) return box.innerHTML = '<p>Play a level and your score for each skill shows up here.</p>';
    const tr = Object.keys(S.tricky).filter(k => k.includes(':') ? CARDS.has(k) : COMPOUNDS[k]);
    box.innerHTML = `<div class="rec">${ks.map(k => { const [a, b] = S.stats[k]; return `<div><span>${NAME[k]}</span><i style="--w:${Math.round(100 * a / b)}%"></i><span>${a} of ${b}</span></div>`; }).join('')}</div>` +
      (tr.length ? `<p style="margin:14px 0 10px">Missed so far: ${tr.map(k => item(k).html).join(', ')}</p><button class="big" id="redo">Practice these ${tr.length}</button>` : '<p style="margin-top:12px">No misses left to fix.</p>');
    if ($('redo')) $('redo').onclick = () => start({ mode: 'review', name: 'Missed ones', keys: tr.slice(0, 12), skills: skillsFromTricky(tr), tier: 0 });
  }
  const skillsFromTricky = tr => { const s = new Set(['lone']); tr.forEach(k => (S.tricky[k] || []).forEach(x => SKILLS.some(q => q.k === x) && s.add(x))); return [...s]; };
  function paintMap() {
    const nx = nextLevel();
    const r = runOK(S.run) ? S.run : null, rl = r && r.lv && LEVELS.find(l => l.id === r.lv);
    $('goPlay').textContent = r ? `Continue ${rl ? `level ${rl.n}: ${rl.name}` : r.name.toLowerCase()}` : `Play level ${nx.n}: ${nx.name}`; $('goPlay').onclick = r ? resume : () => sheet(nx);
    $('goNext').hidden = !r || r.lv === nx.id; $('goNext').textContent = `Level ${nx.n}: ${nx.name}`; $('goNext').onclick = () => sheet(nx);
    const row = l => { const b = bestOf(l.id);
      return `<li><button data-l="${l.id}" class="${l === nx ? 'next' : ''}"><span class="n">${l.n}</span><span><b>${l.name}</b><small>${l.teach}</small></span><span><span class="stars" role="img" aria-label="${b.n} of 3 stars">${stars(b.n)}</span>${b.t > 0 ? `<em>${TIERS[b.t].name}</em>` : ''}</span></button></li>`; };
    const open = new Set([...$('trail').querySelectorAll('details[open]')].map(d => d.dataset.p)), first = !$('trail').children.length;
    $('trail').innerHTML = PARTS.map(p => { const ls = p.ids.map(i => LEVELS.find(l => l.id === i)), got = ls.reduce((s, l) => s + bestOf(l.id).n, 0);
      return ls.length < 2 ? `<ol class="trail solo">${ls.map(row).join('')}</ol>` : `<details data-p="${p.name}" ${(first ? DESK.matches || ls.includes(nx) : open.has(p.name) || ls.includes(nx)) ? 'open' : ''}><summary><span><b>${p.name}</b><small>${p.what}</small></span><span class="tally">${STAR.replace('CLS', 'on')}${got} of ${3 * ls.length}</span></summary><ol class="trail">${ls.map(row).join('')}</ol></details>`; }).join('');
    const top = LEVELS.filter(l => bestOf(l.id).n).pop(), skipped = top ? LEVELS.slice(0, top.n).filter(l => !bestOf(l.id).n) : []; $('goBack').hidden = !skipped.length || skipped[0] === nx; if (skipped.length) { $('goBack').textContent = `You skipped ${skipped.length === 1 ? 'one' : skipped.length}. Try level ${skipped[0].n}: ${skipped[0].name}`; $('goBack').onclick = () => sheet(skipped[0]); }
    $('trail').querySelectorAll('button').forEach(b => b.onclick = () => sheet(LEVELS.find(l => l.id === b.dataset.l)));
    record($('record'));
$('book').innerHTML = BOOK.map(c => { const l = secs(c.n), got = l.filter(s => bestOf(secId(s)).n).length; return `<li class="${l.length ? 'live' : 'no'}">${l.length ? `<button data-c="${c.n}">` : '<div>'}<span class="num">${c.n}</span><span><b>${c.name}</b><small>${l.length ? `${l.length} section${l.length > 1 ? 's' : ''}${got ? `, ${got} quizzed` : ''}` : 'Not in the game yet'}</small></span>${l.length ? '</button>' : '</div>'}</li>`; }).join('');
    $('book').querySelectorAll('button').forEach(b => b.onclick = () => { S.readCh = +b.dataset.c; readList(); });
  }

  /* ---------- start card: pick content, skills, help ---------- */
  const seg = (name, opts, val) => opts.map((o, i) => `<label><input type="radio" name="${name}" id="${name}${i}" value="${i}" ${i === val ? 'checked' : ''}><span>${o.name}<small>${o.what || ''}</small></span></label>`).join('');
  function sheet(lv, rush) {
    const T = S.test || { levels: ['lone', 'multi', 'angle'], skills: ['count', 'lone', 'angle'], tier: 2, n: 1 }, NS = [5, 10, 15, 20];
    const pk = lv && S.pick[lv.id], on = lv ? (pk ? pk.skills : lv.skills) : T.skills, up = lv && bestOf(lv.id).n === 3, tier = pk && !up ? pk.tier : lv ? Math.max(lv.tier, bestOf(lv.id).n === 3 ? Math.min(2, bestOf(lv.id).t + 1) : 0) : T.tier;
    $('sheetIn').innerHTML = `<h2 id="shT">${lv ? `${lv.n}. ${lv.name}` : rush ? 'Rush' : 'Build a test'}</h2>` +
      (lv ? `<p>${lv.teach}</p>${lv.bonus ? `<p><b>${lv.bonus}</b></p>` : ''}<p>${['Five', 'Six', 'Seven', 'Eight'][(lv.mix ? lv.mix.length + 1 : Math.min(6, new Set(lv.pool).size + 1)) - 5] || 'Six'} per round, ending on ${item(lv.boss).html}. <a href="${lv.url}">${lv.sec ? 'Read section ' + lv.sec : 'Open the book'}</a></p>`
        : `<p>${rush ? 'Clear the tube before it fills up.' : 'Pick your topics.'}</p><div><h3>Topics</h3><div id="pT">${PARTS.map(p => `<details class="grp" ${p.ids.some(i => T.levels.includes(i)) ? 'open' : ''}><summary>${p.name}</summary><div class="pick">${p.ids.map(i => LEVELS.find(l => l.id === i)).map(l => `<label><input type="checkbox" id="t_${l.id}" value="${l.id}" ${T.levels.includes(l.id) ? 'checked' : ''}><span>${l.n}. ${l.name}<small>${l.sec ? 'OpenStax ' + l.sec : 'A mix of everything'}</small></span></label>`).join('')}</div></details>`).join('')}</div></div>`) +
      (lv && lv.kind ? '' : `<div><h3>Skills to practice</h3>${lv ? '' : '<p style="margin:-4px 0 8px;font-size:15px">For Lewis structures and shapes.</p>'}<div class="pick" id="pS">${SKILLS.map(s => `<label><input type="checkbox" id="s_${s.k}" value="${s.k}" ${on.includes(s.k) ? 'checked' : ''}><span>${s.name}</span></label>`).join('')}</div></div>`) +
      `<div><h3>Difficulty</h3><div class="pick one">${seg('tier', TIERS, tier)}</div></div>` +
      (lv || rush ? '' : `<div><h3>How many compounds</h3><div class="pick four">${seg('num', NS.map(n => ({ name: n })), T.n)}</div></div>`) +
      `<p id="shErr" role="alert" hidden style="color:#9c2b17;font-weight:800">Pick at least one topic first.</p><div class="row"><button class="big" id="shGo">${rush ? 'Start rush' : lv ? 'Play' : 'Start test'}</button>${lv ? '<button class="big alt" id="shRush">Rush this level</button>' : ''}</div>`;
    const read = () => { const skills = $('pS') ? [...$('pS').querySelectorAll(':checked')].map(i => i.value) : [], t = +$('sheetIn').querySelector('[name=tier]:checked').value;
      if (lv) { S.pick[lv.id] = { skills, tier: t }; save(); } if (lv) return { lv, skills, tier: t, pool: [...lv.pool, lv.boss], name: `${lv.n}. ${lv.name}` };
      const levels = [...$('pT').querySelectorAll(':checked')].map(i => i.value), nn = $('sheetIn').querySelector('[name=num]:checked');
      if (!levels.length) { $('shErr').hidden = false; $('shErr').scrollIntoView({ block: 'nearest' }); return null; }
      S.test = { levels, skills, tier: t, n: nn ? +nn.value : T.n }; save();
      return { skills, tier: t, n: NS[S.test.n], pool: [...new Set(LEVELS.filter(l => levels.includes(l.id)).flatMap(l => [...l.pool, l.boss]))], name: rush ? 'Rush' : 'Your test' }; };
    $('shGo').onclick = () => { const r = read(); if (!r) return; $('sheet').close();
      if (rush) return start({ ...r, mode: 'rush' });
      let keys;
      if (lv) { const p = lv.mix ? lv.mix.map(g => g[rnd(g.length)]) : shuffle([...new Set(lv.pool)]).slice(0, 5).sort((a, b) => item(a).d - item(b).d); keys = [...p, lv.boss]; }
      else { let p = shuffle(r.pool); while (p.length < r.n) p = p.concat(shuffle(r.pool)); keys = p.slice(0, r.n).sort((a, b) => item(a).d - item(b).d); }
      start({ ...r, mode: lv ? 'level' : 'test', keys }); };
    if ($('shRush')) $('shRush').onclick = () => { const r = read(); $('sheet').close(); start({ ...r, mode: 'rush', name: lv.name + ' rush' }); };
    $('sheet').showModal(); $('sheet').scrollTop = 0;
  }
  /* ---------- just Lewis structures ---------- */
  const poolOf = id => { const l = LEVELS.find(l => l.id === id); return [...new Set([...l.pool, l.boss])].filter(k => !k.includes(':')); };
  const KINDS = [['mix', 'Easy to hard', 'A bit of everything'], ['single', 'Single bonds', 'H₂O, NH₃, CH₄'], ['multi', 'Double and triple', 'CO₂, N₂, HCN'], ['chains', 'Longer chains', 'CH₃OH, C₂H₆'], ['ions', 'Ions', 'NO₃⁻, NH₄⁺'], ['rules', 'Rule breakers', 'BF₃, SF₆']];
  const ofKind = k => k === 'single' ? [...new Set([...poolOf('first'), ...poolOf('lone')])] : k === 'ions' ? Object.keys(COMPOUNDS).filter(x => C.get(x).q && C.get(x).centers.length) : k === 'mix' ? [...new Set(['single', 'multi', 'chains', 'ions', 'rules'].flatMap(ofKind))] : poolOf(k);
  function lewis() {
    const L = { kind: 'mix', tier: 0, n: 0, count: true, charge: false, ...(S.lewis || {}) }, NS = [5, 10, 20], built = Object.keys(COMPOUNDS).filter(k => S.built[k]);
    $('sheetIn').innerHTML = `<h2 id="shT">Lewis structures</h2><p>Just building. Count the electrons, join the atoms, place every pair.</p>
      <div><h3>Which ones?</h3><div class="pick" id="lwK">${KINDS.map(([k, n, w], i) => `<label><input type="radio" name="lwk" value="${k}" ${k === L.kind ? 'checked' : ''}><span>${n}<small>${w}</small></span></label>`).join('')}</div></div>
      <div><h3>Difficulty</h3><div class="pick one">${seg('tier', TIERS, L.tier)}</div></div>
      <div><h3>How many</h3><div class="pick one">${seg('num', NS.map(n => ({ name: n })), L.n)}</div></div>
      <div class="pick"><label><input type="checkbox" id="lwCount" ${L.count ? 'checked' : ''}><span>Count electrons first</span></label><label><input type="checkbox" id="lwCharge" ${L.charge ? 'checked' : ''}><span>Add formal charges</span></label></div>
      <details class="grp" id="lwOne"><summary>Or pick one to build</summary><p style="margin:8px 0">${built.length ? `${built.length} of ${Object.keys(COMPOUNDS).length} drawn right so far.` : 'Tap one and build it.'}</p><div class="chipset">${Object.keys(COMPOUNDS).sort((a, b) => C.get(a).d - C.get(b).d).map(k => `<button data-k="${k}" class="${S.built[k] ? 'got' : ''}" aria-label="${C.get(k).name}${S.built[k] ? ', drawn right' : ''}">${C.get(k).html}</button>`).join('')}</div></details>
      <div class="row"><button class="big" id="shGo">Start building</button></div>`;
    const read = () => { const v = n => $('sheetIn').querySelector(`[name=${n}]:checked`).value; S.lewis = { kind: v('lwk'), tier: +v('tier'), n: +v('num'), count: $('lwCount').checked, charge: $('lwCharge').checked }; save(); return S.lewis; };
    const go = (keys, l) => { $('sheet').close(); start({ mode: 'lewis', name: 'Lewis structures', keys, skills: [...(l.count ? ['count'] : []), 'lone', ...(l.charge ? ['charge'] : [])], tier: l.tier }); };
    $('shGo').onclick = () => { const l = read(), n = NS[l.n]; let p = shuffle(ofKind(l.kind)); p.sort((a, b) => !!S.built[a] - !!S.built[b]); while (p.length < n) p = p.concat(shuffle(ofKind(l.kind))); go(p.slice(0, n).sort((a, b) => C.get(a).d - C.get(b).d), l); };
    $('sheetIn').querySelectorAll('.chipset button').forEach(b => b.onclick = () => go([b.dataset.k], read()));
    $('sheet').showModal(); $('sheet').scrollTop = 0;
  }

  /* ---------- I just read... : a quiz for any section or chapter ---------- */
  const secs = ch => SECTIONS.filter(s => s.ch === ch), secId = s => '§' + (s.n || s);
  function find(q) { // "4.4", "chapter 4", "i just read about resonance"
    q = q.toLowerCase(); const num = q.match(/\b(\d{1,2}\.\d)\b/); if (num) return SECTIONS.filter(s => s.n === num[1]); const ch = q.match(/\bch(?:apter|\.)?\s*(\d{1,2})\b/) || q.match(/^\s*(\d{1,2})\s*$/); if (ch) return secs(+ch[1]);
    const skip = /^(i|just|read|the|a|an|on|about|of|and|section|sections|chapter|we|did|finished|quiz|me|for|to|in|my)$/, w = q.split(/[^a-z0-9₀-₉-]+/).filter(x => x && !skip.test(x)).map(x => x.length > 4 ? x.replace(/(ing|ies|es|s)$/, '') : x); if (!w.length) return null; const all = SECTIONS.filter(s => w.every(x => s.words.includes(x))); return all.length ? all : SECTIONS.filter(s => w.some(x => x.length > 3 && s.words.includes(x)));
  }
  function readList(q = '') {
    $('sheetIn').innerHTML = `<h2 id="shT">What did you just read?</h2><p>Pick a section or a whole chapter of Atoms First, and play a level built from it.</p><input type="search" id="rdQ" placeholder="Try 4.4, chapter 3 or resonance" aria-label="Search sections" autocomplete="off" value=""><div id="rdL"></div>`;
    const btn = s => { const b = bestOf(secId(s)); return `<button class="secb" data-n="${s.n}"><b>${s.n}</b><span>${s.t}</span><span class="stars" role="img" aria-label="${b.n} of 3 stars">${stars(b.n)}</span></button>`; };
    const paint = q => { const hit = q.trim() ? find(q) : null; $('rdL').innerHTML = hit ? hit.length ? hit.map(btn).join('') : '<p>Nothing matches. Try a section number, like 4.4.</p>' : BOOK.map(c => { const l = secs(c.n); if (!l.length) return ''; const b = bestOf(secId(c.n)); return `<details class="grp" ${S.readCh === c.n ? 'open' : ''}><summary>${c.n}. ${c.name}</summary>${l.length > 1 ? `<button class="secb all" data-ch="${c.n}"><b>All</b><span>The whole chapter</span><span class="stars" role="img" aria-label="${b.n} of 3 stars">${stars(b.n)}</span></button>` : ''}${l.map(btn).join('')}</details>`; }).join('') + '<p style="font-size:14px">Chapters 12 to 20 aren’t in the game yet.</p>';
      $('rdL').querySelectorAll('button').forEach(b => b.onclick = () => readSheet(b.dataset.ch ? +b.dataset.ch : SECTIONS.find(s => s.n === b.dataset.n))); };
    $('rdQ').value = q; paint(q); $('rdQ').oninput = e => paint(e.target.value); if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0;
  }
  const label = k => k.startsWith('q:') ? 'Quick questions' : k.includes(':') ? '' : 'Structures to draw';
  function readSheet(s) {
    const whole = typeof s === 'number', L = whole ? secs(s) : [s], title = whole ? `Chapter ${s}` : s.n, name = whole ? BOOK.find(c => c.n === s).name : s.t, id = secId(whole ? s : s.n), has3 = bestOf(id), pk = S.pick[id], tier = pk ? pk.tier : has3.n === 3 ? Math.min(2, has3.t + 1) : 0, keysN = new Set(L.flatMap(x => x.keys)).size, NS = [5, 10].filter((n, i) => !i || keysN > 5); S.readCh = whole ? s : s.ch;
    const kinds = [...new Set(L.flatMap(x => x.keys).map(label).filter(Boolean))], hands = L.flatMap(x => x.keys).some(k => k.includes(':') && !k.startsWith('q:'));
    $('sheetIn').innerHTML = `<button class="backb" id="rdBack">All sections</button><h2 id="shT">${title}<small class="sub2">${name}</small></h2><p>${[...(hands ? ['Hands-on steps'] : []), ...kinds].join(', ').toLowerCase().replace(/^./, c => c.toUpperCase())}.${whole ? ' A mix from every section.' : ` <a href="${s.url}" target="_blank" rel="noopener">Read ${s.n} again</a>`}</p>
      <div><h3>Difficulty</h3><div class="pick one">${seg('tier', TIERS, tier)}</div></div>${NS.length > 1 ? `<div><h3>How long</h3><div class="pick">${seg('num', [{ name: 'Quick check', what: '5 rounds' }, { name: 'Full drill', what: '10 rounds' }], 0)}</div></div>` : ''}
      <div class="row"><button class="big" id="shGo">Quiz me</button></div>`;
    $('rdBack').onclick = () => readList(); $('shGo').onclick = () => { const t = +$('sheetIn').querySelector('[name=tier]:checked').value, nn = $('sheetIn').querySelector('[name=num]:checked'), n = nn ? NS[+nn.value] : 5; S.pick[id] = { skills: [], tier: t }; save();
      const bags = shuffle(L.map(x => { const q = shuffle(x.keys.filter(k => k.startsWith('q:'))), r = shuffle(x.keys.filter(k => !k.startsWith('q:'))), o = []; while (q.length || r.length) { if (r.length) o.push(r.pop()); if (r.length) o.push(r.pop()); if (q.length) o.push(q.pop()); } return whole ? shuffle(o) : o; })), keys = []; // take turns, so every section gets its share
      for (let i = 0; keys.length < n && bags.some(b => b.length); i++) { const b = bags[i % bags.length]; if (b.length) { const k = b.shift(); if (!keys.includes(k)) keys.push(k); } }
      $('sheet').close(); start({ mode: 'book', name: title + (whole ? '' : ' ' + name), sec: whole ? String(s) : s.n, keys: keys.sort((a, b) => item(a).d - item(b).d), skills: [...new Set(L.flatMap(x => x.skills))], tier: t }); };
    if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0;
  }
  $('goLewis').onclick = lewis; $('goRead').onclick = () => readList();
  $('goTest').onclick = () => sheet(null); $('goRush').onclick = () => sheet(null, true);
  document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => b.closest('dialog').close());
  ['sheet', 'opts'].forEach(i => $(i).addEventListener('click', e => { if (e.target === $(i)) $(i).close(); }));
  { const I = globalThis.SLUG_INFO || { news: [] }, link = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(I.repo) ? I.repo : ''; $('aboutIn').innerHTML = I.news.map(([v, d, l]) => `<p style="margin-top:10px"><b>Version ${v}</b>, ${d}</p><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`).join('') + (link ? `<p style="margin-top:12px"><a href="${link}/issues/new/choose" target="_blank" rel="noopener">Report a mistake or share an idea</a></p>` : ''); $('about').querySelector('summary').textContent = `Version ${I.version}: what’s new`; }
  $('mapOpts').onclick = () => { $('oSlug').checked = S.slug; $('oCalm').checked = S.calm; $('tbRows').value = S.table.rows; $('tbInfo').value = S.table.info; $('tbTint').checked = S.table.tint; $('wipe').textContent = 'Erase my stars and record'; $('opts').showModal(); };
  $('oSound').onchange = e => { S.sound = e.target.checked; save(); paintSound(); SFX.play('good', 0); }; $('oMusic').onchange = e => { S.music = e.target.checked; save(); paintSound(); };
  $('tbRows').onchange = e => { S.table.rows = +e.target.value; save(); relay(); }; $('tbInfo').onchange = e => { S.table.info = e.target.value; save(); relay(); }; $('tbTint').onchange = e => { S.table.tint = e.target.checked; save(); relay(); };
  $('oSlug').onchange = e => { S.slug = e.target.checked; save(); }; $('oCalm').onchange = e => { S.calm = e.target.checked; save(); };
  $('wipe').onclick = e => { if (e.target.textContent !== 'Tap again to erase') return e.target.textContent = 'Tap again to erase';
    Object.assign(S, { stars: {}, best: {}, rush: 0, stats: {}, tricky: {}, pick: {}, built: {}, run: null, wiped: Date.now() }); save(); paintMap(); e.target.textContent = 'Erased'; };

  /* ---------- game state ---------- */
  let G = null;                       // the run
  let B = { atoms: [], bonds: [] };   // the board
  let hist = [], nid = 1, D = null, fx = [], pops = [], arcs = null, A = null, M3 = null, ring = null, busy = false, sayT = 0;
  const cv = $('cv'), g = cv.getContext('2d'); let W = 0, H = 0, Z = { x: 0, y: 0, w: 0, h: 0 }, L = 80, PR = 1, K = 1; // K: how much the board is enlarged. Positions on the board are in unenlarged pixels.
  const DESK = matchMedia('(min-width:1000px) and (min-height:521px)');

  function start(o, r) {
    G = { ...o, tierN: o.tier, tier: TIERS[o.tier], score: 0, chain: 0, got: 0, max: 0, by: {}, missed: [], solved: 0, time: 0, angN: 0, rules: {}, big: (o.keys || o.pool).some(k => { if (k.includes(':')) return false; const m = C.get(k); return m.centers.some(i => C.site(m.forms[0], i).sn > 4); }) };
    if (o.mode === 'rush') { G.bag = []; G.queue = [draw(), draw(), draw()]; G.every = G.pool.some(k => k.includes(':')) ? 62 : 26 + 9 * o.skills.length; G.drop = 0; }
    else { G.queue = o.keys.slice(); G.of = o.keys.length; }
    if (r) { KEEP.forEach(k => { if (r[k] !== undefined && k !== 'name') G[k] = r[k]; }); G.queue = r.left.slice(); }
    BOARD.show('black'); $('map').hidden = true; $('play').hidden = false; $('where').textContent = o.name; G.rows = rows(); $('play').dataset.rows = G.rows; hud(); size(); next();
  }
  const draw = () => { if (!G.bag.length) { const p = shuffle(G.pool); G.bag = G.solved < 4 ? p.sort((a, b) => item(b).d - item(a).d) : p; } return G.bag.pop(); };
  const hud = () => { $('score').textContent = G.score.toLocaleString(); const m = mult(); $('chain').hidden = m <= 1; $('chain').textContent = '×' + m.toFixed(1); };
  const mult = () => 1 + Math.min(10, G.chain) * .1;
  const has = k => G.skills.includes(k);

  function phases(m) {
    const f = m.forms[0], P = [...(has('count') && G.mode !== 'rush' ? [{ k: 'count', base: 50 }] : []), { k: 'build', base: 100 }], Q = (k, i, o) => P.push({ k, quiz: 1, base: 50, c: i, ...o });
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
          opts: pick(s.shape, Object.entries(C.SHAPE).filter(([k]) => Math.abs(+k[0] - s.sn) < 2).map(e => e[1]), s.epg), why: s.lp ? `Leave out the lone ${odd ? 'electron' : s.lp > 1 ? 'pairs' : 'pair'} and the atoms alone are ${low(s.shape)}.` : `${regs} and no lone pairs: ${low(s.shape)}.`, clue: s.lp ? `Cover up the lone pair${s.lp > 1 ? 's' : ''}. What do the atoms alone look like?` : regs + '.' });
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
    if (m.key === 'PH3') return 'P and H pull almost equally, but the lone pair sits on one side, so the electrons aren’t spread evenly.';
    const s = C.site(f, m.centers[0]), out = new Set(C.nb(f, m.centers[0]).map(n => f.atoms[n.i].el));
    if (!p) return f.atoms.every(a => a.el === 'C' || a.el === 'H') ? 'The shape is even and the C–H bonds barely pull.' : s.lp ? 'The lone pairs are spread evenly, so the shape is balanced and the pulls cancel.' : 'The pulls are equal and evenly spread, so they cancel.';
    if (mids > 1) return 'The pulls around its atoms don’t line up to cancel, so one side ends up more negative.';
    if (out.size > 1 && !s.lp) return 'The outer atoms don’t all pull equally, so one side wins.';
    return s.lp ? `The ${low(s.shape).replace('T-shaped', 'T')} shape is lopsided, so the pulls add up instead of canceling.` : 'The pulls don’t cancel.';
  }

  function next() {
    if (!G) return;
    if (!G.queue.length) { if (G.mode !== 'rush') return finish(); G.queue.push(draw()); G.drop = 0; }
    load(G.queue.shift());
  }
  // Seconds a careful player needs for one step. Dr. Slug takes the total, stretched or squeezed by the difficulty (slug in TIERS; 0 means no race).
  function stepTime(p, m) {
    const f = m.forms[0], words = t => String(t || '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
    if (p.k === 'count' && !p.quiz) return 10 + 5 * Object.keys(m.count).length; if (p.k === 'build') return 14 + 6 * f.atoms.length + (has('lone') ? 10 : 0); if (p.k === 'charge' && !p.quiz) return 8 + 4 * f.atoms.length;
    if (p.t === 'explain') return 75; if (typed(p)) return 60; if (p.quiz) return (p.multi ? 18 : 10) + (words(p.ask) + words(p.sub) + (p.opts || []).reduce((s, o) => s + words(o), 0)) / 2.5; return p.t ? 25 : 15;
  }
  const racing = () => !!(S.slug && G.tier.slug && G.mode !== 'rush'), speed = () => Math.round(50 * Math.max(0, 1 - G.clock / G.capT));
  function load(key) {
    const it = item(key), z = G.card = it.card ? it.make() : null, from = pillAt(key); let m = it;
    if (z) { const f = { atoms: z.atoms.map(a => ({ el: a.el, lp: a.tlp, rad: a.rad })), bonds: z.bonds.map(b => ({ a: b.a, b: b.b, o: b.o })) }; m = { key, name: z.name, html: z.html, text: it.text, fact: z.fact, q: 0, res: 1, centers: [], count: it.count, opt: {}, forms: [f], total: C.placed(f), d: it.d }; G.form = f; }
    G.key = key; G.m = m; G.won = false; G.orb = null; G.glued = false; G.co = null; G.phs = z ? z.phases.filter(p => p.t !== 'explain' || G.mode !== 'rush') : phases(m); G.pi = -1; G.firstMiss = false; G.pts = 0; G.real = z ? [] : C.angles(m).map(q => q.real);
    B = { atoms: [], bonds: [] }; hist = []; G.tell = ''; D = null; arcs = null; A = null; M3 = null; ring = null; busy = false; say('');
    $('formula').innerHTML = m.html; $('formula').className = z ? 'small' : ''; $('cname').innerHTML = m.name; $('zone').classList.remove('done');
    G.arm = null; G.capT = Math.max(20, G.phs.reduce((s, p) => s + stepTime(p, m), 0) * G.tier.slug); G.clock = 0;
    place(onTable(G.phs[0])); park(); SLUG.mood(''); tube(); if (z) lay(); else scale(); advance(); fly(key, from);
    if (G.solved === 0 && G.tierN === 0 && G.mode === 'level' && !z) say(G.phs[0].k === 'count' && G.lv.id !== 'lone' ? 'First, add up the valence electrons.' : G.lv.id === 'first' ? 'Drag up a glowing element. Bring the next one close to join them.' : G.lv.id === 'lone' ? 'First, add up the valence electrons. The column numbers below tell you how many each atom has.' : G.lv.id === 'multi' ? 'Tap a bond to make it double, then triple.' : G.lv.teach);
  }
  function advance() {
    G.pi++; G.tries = 0; G.hinted = false; busy = false; steps();
    const p = G.phs[G.pi]; if (!p) return solved();
    G.orb = null; place(onTable(p)); $('con').className = ''; $('acts').classList.remove('off');
    $('undo').hidden = p.k !== 'build' && p.t !== 'flip'; $('clear').hidden = p.k !== 'build'; $('hint').hidden = !G.tier.hints || ((p.quiz || p.t) && !p.clue); $('lock').hidden = !!p.quiz && !p.multi && !typed(p) || p.t === 'smash';
    $('acts').classList.toggle('off', $('lock').hidden && $('hint').hidden);
    ring = null; arcs = null; say(''); info();
    if (A && how(p) !== 'angle') goHome();
    if (p.k === 'count') { $('lock').textContent = 'Lock the count'; G.num = ''; table(); }
    if (p.k === 'build') { $('lock').textContent = 'Lock it in'; if (G.phs[0].k === 'count') { SFX.play('drop'); scale(); } table(); if (banked() && G.solved === 0 && G.tierN === 0 && G.mode === 'level') setTimeout(() => G && G.pi === 1 && !G.solved && say('Here are your electrons. Drag the atoms up first, then use up every pair.'), 60); }
    bank();
    if (p.k === 'charge' && !p.quiz) { $('lock').textContent = 'Lock the charges'; B.atoms.forEach(a => a.fc = 0); conCharge(); }
    if (how(p) === 'angle') { $('lock').textContent = 'Lock the angle'; angleIn(p.q); }
    if (p.t) task(p); if (p.lam) G.card.wave = p.lam;
    if (p.quiz) { if (p.c !== undefined && p.k !== 'polar') ring = p.c; if (p.multi) $('lock').textContent = p.lock || 'Lock the forces'; if (typed(p)) conNum(p); else conQuiz(p); }
  }
  const steps = () => { const n = G.phs.length; const one = new Set(G.phs.map(p => p.k)).size < 2; $('steps').innerHTML = G.phs.map((p, i) => i === G.pi || n < 3 && !one ? `<span class="${i < G.pi ? (p.f >= .85 ? 'ok' : 'miss') : i === G.pi ? 'now' : ''}">${NAME[p.k]}</span>` : `<i class="${i < G.pi ? (p.f >= .85 ? 'ok' : 'miss') : ''}" title="${NAME[p.k]}"></i>`).join(''); };

  /* ---------- scoring ---------- */
  function score(f, x, y, word) {
    const p = G.phs[G.pi]; if (G.hinted && G.tier.hintCost) f *= .7; p.f = f;
    const st = S.stats[p.k] = S.stats[p.k] || [0, 0], by = G.by[p.k] = G.by[p.k] || [0, 0]; st[1]++; by[1]++; if (f >= .85) { st[0]++; by[0]++; }
    if (f >= .85) { G.chain++; $('chain').classList.remove('pop'); void $('chain').offsetWidth; $('chain').classList.add('pop'); }
    else { G.chain = 0; if (p.t !== 'smash') { (S.tricky[G.key] = S.tricky[G.key] || []).includes(p.k) || S.tricky[G.key].push(p.k); } G.firstMiss = true; G.missed.includes(G.key) || G.missed.push(G.key); }
    const pts = Math.round(p.base * f * mult());
    G.got += p.base * f; G.max += p.base; G.score += pts; G.pts += pts; hud(); save();
    if (word) pops.push({ x, y: y - 24, t: 0, s: word, big: 1 }); if (pts) pops.push({ x, y: y + 14, t: -.12, s: '+' + pts });
  }
  const PRAISE2 = ['Nailed it!', 'Locked in!', 'Yes!', 'Spot on!'];
  const PRAISE = ['Perfect octet!', 'Locked in!', 'Nailed it!', 'Stable!', 'Bonded!'];

  /* ---------- board helpers ---------- */
  const idx = () => ({ atoms: B.atoms.map(a => ({ el: a.el, lp: a.lp, rad: a.rad })), bonds: B.bonds.map(b => ({ a: B.atoms.findIndex(x => x.id === b.a), b: B.atoms.findIndex(x => x.id === b.b), o: b.o })) });
  const by = id => B.atoms.find(a => a.id === id), nbs = id => B.bonds.filter(b => b.a === id || b.b === id).map(b => ({ id: b.a === id ? b.b : b.a, b }));
  const ord = id => nbs(id).reduce((s, n) => s + n.b.o, 0);
  const frag = id => { const s = new Set([id]), q = [id]; while (q.length) nbs(q.pop()).forEach(n => { if (!s.has(n.id)) { s.add(n.id); q.push(n.id); } }); return s; };
  const rad = el => G && G.card && G.card.line ? el === 'C' ? L * .16 : el === 'H' ? Math.max(8.5, L * .3) : Math.max(10.5, L * .38) : el === 'H' ? Math.max(15, L * .3) : Math.max(18, L * .375);
  const push = () => { hist.push(JSON.stringify({ a: B.atoms.filter(a => !a.held).map(({ id, el, tx, ty, lp, rad }) => ({ id, el, tx, ty, lp, rad })), b: B.bonds.map(({ a, b, o }) => ({ a, b, o })) })); if (hist.length > 60) hist.shift(); };
  function undo() { if (!hist.length || !['build', 'flip'].includes(how(G.phs[G.pi] || {})) || busy) return; const h = JSON.parse(hist.pop()), old = B.atoms;
    B.atoms = h.a.map(a => { const o = old.find(x => x.id === a.id); return o ? Object.assign(o, a) : mk(a.el, a.tx, a.ty, a); }); B.bonds = h.b.map(b => ({ ...b, pl: 1 })); SFX.play('unpair'); say(''); table(); }
  const mk = (el, x, y, o) => ({ id: nid++, el, x, y, tx: x, ty: y, vx: 0, vy: 0, lp: 0, rad: 0, fc: 0, s: .3, sv: 0, ph: Math.random() * 7, sh: 0, al: 1, ...o });
  const tubeW = () => DESK.matches ? ($('panel').hidden ? 84 : 14) / K : 74; // room kept clear on the right: the pills on a phone, the undo buttons on a computer
  const zoneC = () => { const b = bankH(), tw = tubeW(); if (DESK.matches && $('panel').hidden) { const side = Math.min(Z.w * .24, 400 / K); return { x: Z.x + (Z.w - tw) / 2, y: Z.y + 14 + (Z.h - 14 - b) / 2, w: Z.w - tw - 2 * side, h: Z.h - 18 - b }; } const top = DESK.matches ? 120 / K : 88; return { x: Z.x + (Z.w - tw) / 2 + 4, y: Z.y + top + (Z.h - top - b) / 2 - 4, w: Z.w - tw, h: Z.h - top - b }; };
  function scale() { if (!G || !G.m) return; if (G.card) return L; const P = C.flat(G.m.forms[0]), e = Math.max(...P.map(p => Math.abs(p[0])), ...P.map(p => Math.abs(p[1]))) * 2, c = zoneC();
    const old = L; L = clamp(Math.min(c.w, c.h * 1.15) / (e + 1.3), 36, 96); return old; }

  /* ---------- periodic table ---------- */
  const PT = TABLE.mount($('ptable'), `<div id="mid"><div id="tip"></div><div id="pad"><output id="num"></output>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(k => `<button data-k="${k}">${k}</button>`).join('')}<button data-k="x" aria-label="Delete">⌫</button></div><div class="chips" id="chips"><button id="chipPair" aria-label="Lone pair. Drag onto an atom."><span></span>Pair</button><button id="chipOne" aria-label="Single electron. Drag onto an atom."><span></span>Single</button></div></div><div id="side" data-side="1"></div>`), cells = PT.cells;
  $('pad').onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
  const whereIs = k => { const e = TABLE.get(k); SFX.play('tap'); (G.said = G.said || {})[k] = 1; say(`${e.name} is in column ${e.g}, row ${e.p}.${G.tier.counts && e.v ? ` That’s ${e.v} valence electron${e.v > 1 ? 's' : ''}.` : G.tier.hints && e.g > 12 ? ' Use the last digit.' : ''}`); };
  const elsIn = k => TABLE.inItem(k, item(k)), onTable = p => !!p && (p.k === 'build' || p.k === 'count');
  // Rows: early levels stop at argon unless an atom is heavier. Later levels go to xenon on a computer and krypton on a phone. Settings can ask for more or fewer, but never fewer than the level needs.
  function rows() {
    const need = Math.max(3, ...(G.keys || G.pool || []).flatMap(k => elsIn(k).map(s => TABLE.get(s).p))), early = G.lv ? PARTS.slice(0, 3).some(p => p.ids.includes(G.lv.id)) : ['lewis', 'test'].includes(G.mode);
    return Math.max(need, (DESK.matches ? S.table.rows : Math.min(4, S.table.rows)) || (early ? 3 : DESK.matches ? 5 : 4));
  }
  // The number in each box: Guided picks what helps with this step, Standard does after a hint, Exam always shows atomic mass. Settings can fix it on Guided and Standard.
  function info() {
    const p = G.phs[G.pi], easy = G.tier.light, aid = easy && (!G.tier.hintCost || G.hinted), i = easy && S.table.info ? S.table.info : aid ? TABLE.mode(G.key, p) : 'mass', els = elsIn(G.key);
    PT.set({ rows: G.rows, info: i, tint: S.table.tint, samples: aid || !/^name:/.test(G.key) ? [...els].sort((a, b) => (a === 'H') - (b === 'H')) : [] }); if (onTable(p) && !G.won) return;
    PT.set({ focus: aid ? els : [], left: {}, columns: [], still: true }); $('pad').hidden = $('chips').hidden = true; $('tip').innerHTML = `<span>${TABLE.tip(i)}</span>`;
  }
  // Where things sit. Phone: the question takes the table's place. Computer: the question gets its own sign beside the board, and the table stays put.
  const put = (box, ...els) => els.forEach(e => { if (e.parentNode !== box) box.append(e); });
  function place(onT) {
    const d = DESK.matches, p = G.phs && G.phs[Math.max(0, G.pi)], cnt = onT && !!p && p.k === 'count', free = d && onT && !cnt, bare = d && !onT && !TABLE.useful(G.key), was = $('play').className, btn = ['undo', 'clear', 'hint', 'lock'].map($);
    $('play').className = (d && !free ? 'asks' : '') + (bare ? ' bare' : ''); $('panel').hidden = !d || free; $('ptable').hidden = d ? bare : !onT; $('con').hidden = onT; $('padQ').hidden = !(d && cnt);
    put(d ? $('play') : $('zone'), $('tube')); if (d) { put($('panel'), $('con')); if (cnt) { put($('panel'), $('pad')); } $('panel').append($('acts')); } else { put($('deck'), $('con')); if ($('pad').parentNode !== $('mid')) $('mid').insertBefore($('pad'), $('chips')); if ($('acts').parentNode !== $('ctl')) $('ctl').prepend($('acts')); }
    if (free) { put($('tools'), btn[0], btn[1], btn[2]); put($('side'), btn[3]); } else if (btn.some(b => b.parentNode !== $('acts'))) $('acts').append(...btn);
    if (was !== $('play').className) size(1);
  }
  const relay = () => { if (!G || !G.phs) return; G.rows = rows(); $('play').dataset.rows = G.rows; place(!G.won && onTable(G.phs[G.pi])); info(); if (!G.won && onTable(G.phs[G.pi])) table(); size(); };
  const left = el => (G.m.count[el] || 0) - B.atoms.filter(a => a.el === el && !a.held).length;
  function table() {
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
    if (!G.tier.gauge) return say(''); const n = around(a), d = 2 * a.lp + a.rad, k = fullness(a, n), left_ = Math.max(...goalsFor(a)) - n; note(`${EL[a.el].name}: ${d} in dots + ${n - d} shared = <b>${n}</b>${k === 'room' ? `<span class="nl"></span>Room for ${left_} more` : k === 'over' ? '<span class="nl"></span>That’s too many' : ''}`); }
  const note = h => { if ($('con').hidden) { G.tell = h; say(''); } else say(h.replace(/<br>/g, '. ').replace(/<[^>]+>/g, '') + '.'); };
  function freeSide(a, list) { // the clearest spot next to an atom for its number, held steady so it doesn't jump around
    const gap = t => Math.min(Math.PI, ...list.map(u => Math.abs(norm(u - t)))); let best = Math.PI / 4, bs = -1; for (let i = 0; i < 12; i++) { const t = Math.PI / 4 + i * Math.PI / 6, s = gap(t) + (i === 0 ? .06 : 0); if (s > bs) { bs = s; best = t; } } if (a.ta === undefined || gap(a.ta) < bs - .3) a.ta = best; return a.ta; }

  /* ---------- the tube ---------- */
  const split2 = t => { if (t.length < 9) return t; const m = t.length / 2, sp = [...t].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0).sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0]; return sp ? t.slice(0, sp) + '<br>' + t.slice(sp + 1) : t.length < 11 ? t : t.slice(0, Math.ceil(m)) + '-<br>' + t.slice(Math.ceil(m)); };
  function tube(entry) {
    const zh = DESK.matches && $('tube').clientHeight || Z.h * K, row = DESK.matches ? 46 : 35, max = Math.max(4, Math.floor((zh - 40) / row)), q = G.queue.slice(0, G.mode === 'rush' ? 9 : Math.min(9, max)), more = G.queue.length - q.length, T = $('tube');
    G.cap = Math.min(8, max); T.classList.toggle('hot', G.mode === 'rush' && G.queue.length >= G.cap - 1);
    const old = Object.fromEntries([...T.querySelectorAll('button')].map(b => [b.dataset.u, b])); T.querySelectorAll('p').forEach(p => p.remove());
    G.uid = G.uid || new Map(); const seen = {}, keep = new Set();
    q.forEach((k, i) => { const u = k + '_' + (seen[k] = (seen[k] || 0) + 1); keep.add(u); let b = old[u];
      if (!b) { b = document.createElement('button'); b.dataset.u = u; const m = item(k), els = Object.keys(m.count); b.style.setProperty('--c1', EL[els[0]].col); b.style.setProperty('--c2', EL[els[1] || els[0]].col); b.innerHTML = `<span>${m.text}</span>`; b.setAttribute('aria-label', 'Switch to ' + m.name); b.style.bottom = zh + 'px'; T.append(b); void b.offsetWidth; }
      const tx = item(k).text; if (k.includes(':')) { b.firstChild.innerHTML = split2(tx); b.firstChild.className = 'two wee'; } else if (tx.length > 6) { b.firstChild.innerHTML = (tx.match(/CH₃O?|NH₂CH₂|COOH|CH₂OH/g) || [tx]).join('<br>'); b.firstChild.className = 'two'; } b.style.bottom = 9 + i * row + 'px'; b.onclick = () => swap(G.queue.indexOf(k)); });
    Object.keys(old).forEach(u => { if (!keep.has(u)) old[u].remove(); });
    if (more > 0) T.insertAdjacentHTML('beforeend', `<p>+${more}</p>`);
  }
  const pillAt = key => { const b = [...$('tube').querySelectorAll('button')].find(x => x.dataset.u === key + '_1'), t = $('tube').getBoundingClientRect(), r = b && b.getBoundingClientRect(); return r && r.top > t.top - 4 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: t.left + t.width / 2, y: t.top }; };
  function fly(key, from) {
    document.querySelectorAll('.fly').forEach(e => e.remove()); if (calm() || !cv.animate) return; const it = item(key), els = Object.keys(it.count), o = $('play').getBoundingClientRect(), c = zoneC(), x0 = from.x - o.left, y0 = from.y - o.top, x1 = c.x * K, y1 = c.y * K, s = DESK.matches ? 2.3 : 1.9, me = G, ms = 760;
    const p = document.createElement('div'); p.className = 'fly'; p.setAttribute('aria-hidden', 'true'); p.style.cssText = `--c1:${EL[els[0]].col};--c2:${EL[els[1] || els[0]].col}`; p.innerHTML = `<i></i><i></i><span>${it.text}</span>`; $('play').append(p);
    const at = (x, y, k, r) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${k}) rotate(${r}deg)`, lift = Math.min(y0, y1) - 46;
    p.animate([{ transform: at(x0, y0, 1, 0), easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: at((x0 + x1) / 2, lift, 1.5, -14), offset: .32, easing: 'cubic-bezier(.3,.2,.5,1)' }, { transform: at(x1, y1, s, 0), offset: .58, easing: 'ease-out' }, { transform: at(x1, y1, s * 1.08, 0), offset: .68 }, { transform: at(x1, y1, s * 1.08, 0) }], { duration: ms, fill: 'both' }).onfinish = () => p.remove();
    [...p.querySelectorAll('i')].forEach((h, i) => h.animate([{ transform: 'none', opacity: 1, offset: 0 }, { transform: 'none', opacity: 1, offset: .68, easing: 'ease-out' }, { transform: `translateX(${i ? 46 : -46}px) rotate(${i ? 24 : -24}deg)`, opacity: 0 }], { duration: ms, fill: 'both' })); p.lastChild.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: .66 }, { opacity: 0, offset: .8 }, { opacity: 0 }], { duration: ms, fill: 'both' });
    cv.animate([{ opacity: 0 }, { opacity: 0, offset: .66 }, { opacity: 1 }], { duration: ms }); setTimeout(() => { if (G === me && G.key === key && !G.won) burst(c.x, c.y, 10); }, ms * .68);
  }
  function swap(i) { const p = G.phs[G.pi]; if (busy || i < 0 || !p || (p.k !== 'build' && G.pi) || G.tries) return say('Finish this one first.'); const k = G.queue[i]; G.queue[i] = G.key; const c = G.clock; load(k); if (G.mode !== 'rush') G.clock = Math.min(c, G.capT * .9); SFX.play('drop'); }

  /* ---------- the slug ---------- */
  function say(t, bad) { sayT = t ? 9 : 0; $('say').className = bad ? 'bad' : ''; $('say').innerHTML = ''; const n = !$('con').hidden && $('note'); if (n) { n.textContent = t; n.className = t ? bad ? 'bad' : 'good' : ''; if (t) n.scrollIntoView({ block: 'nearest' }); sayT = 0; return; } if (t) { const p = document.createElement('p'); p.textContent = t; $('say').append(p); } }

  /* ---------- lock in ---------- */
  $('lock').onclick = () => { if (busy || !G) return; const p = G.phs[G.pi], k = p && how(p); if (!p) return; k === 'count' ? lockCount() : k === 'build' ? lockBuild() : k === 'charge' ? lockCharge() : k === 'angle' ? lockAngle() : typed(p) ? lockNum(p) : p.multi ? lockMulti(p) : p.t && lockTask(p); };
  const F = () => [1, .6, .3][G.tries] || 0;
  function shake(ids) { B.atoms.forEach((a, i) => { if (!ids.length || ids.includes(i)) { a.sh = 1; a.bad = ids.length ? 2.5 : 0; } }); }
  function miss(msg, ids) { G.tries++; SFX.play('no'); SLUG.mood('sad'); setTimeout(() => SLUG.is('sad') && SLUG.mood(''), 1500); if (ids) shake(ids); G.chain = 0; hud(); say(msg, true); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} return G.tries >= G.tier.tries; }
  let pend = null;
  const after = (ms, fn, skip) => { busy = true; const key = G.key, run = G, go = () => { clearTimeout(t); pend = null; if (G === run && G.key === key) fn(); }, t = setTimeout(go, ms); pend = { go, skip, at: performance.now() }; if (skip) $('con').classList.add('ans'); if (skip && $('note')) $('note').insertAdjacentHTML('beforeend', '<small>Tap to go on</small>'); };
  const readTime = t => clamp(1100 + t.length * 45, 1500, 5200) * (G.mode === 'rush' ? .55 : 1);
  $('play').addEventListener('click', () => { if (pend && pend.skip && performance.now() - pend.at > 350) pend.go(); });
  /* counting valence electrons: the column number on the table tells you */
  const colV = el => `column ${EL[el].g}, so ${EL[el].v}`;
  const ionQ = q => (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
  const countWhy = () => { const m = G.m, e = Object.entries(m.count), q = m.q || 0; return `${e.map(([k, n]) => `${k}: ${n > 1 ? n + ' × ' : ''}${EL[k].v}`).join(', ')}${q ? `, ${q < 0 ? 'plus' : 'minus'} ${Math.abs(q)} for the ${ionQ(q)} charge` : ''}. That’s ${m.total}.`; };
  function lockCount() {
    const m = G.m, n = +G.num, q = m.q || 0, e = Object.entries(m.count), c = zoneC(); if (!G.num) { SFX.play('tap'); return say('Type a number first.'); }
    const done = f => { G.num = String(m.total); table(); score(f, c.x, c.y, f ? (G.tries ? 'Got it' : 'Counted!') : ''); say(countWhy()); after(readTime(countWhy()), advance, 1); };
    if (n === m.total) { SFX.play('good', G.chain); SLUG.mood('hop'); burst(c.x, c.y, 18); return done(F()); }
    const all = e.reduce((s, [k, x]) => s + x * EL[k].z, 0) - q, once = e.reduce((s, [k]) => s + EL[k].v, 0) - q, multi = e.filter(x => x[1] > 1).map(([k, x]) => `${x} ${k}`).join(' and ');
    const msg = q && n === m.total + q ? `That’s right without the charge. ${q < 0 ? `A ${ionQ(q)} charge means ${-q} extra.` : `A ${ionQ(q)} charge means ${q} fewer.`}` : q && n === m.total + 2 * q ? `Other way. A − charge adds electrons, a + takes them away.` : n === all ? 'That’s every electron. Only count the outer ones, using the column number.' : multi && (n === once || n === once + q) ? `Count every atom. There ${e.find(x => x[1] > 1)[1] > 1 ? 'are' : 'is'} ${multi}.` : `Not ${n}. ${G.tier.hints ? 'Find each element’s column. From 13 up, use the last digit.' : ''}`;
    if (miss(msg)) after(1500, () => done(0)); else { G.num = ''; table(); }
  }
  const press = k => { if (busy || !G || !G.phs[G.pi] || G.phs[G.pi].k !== 'count') return; G.num = k === 'x' ? G.num.slice(0, -1) : (G.num + k).replace(/^0/, '').slice(0, 2); SFX.play('tap'); say(''); table(); };
  function drawCount() { // the atoms in the formula, lined up to be counted
    const c = zoneC(), e = Object.entries(G.m.count), q = G.m.q || 0, n = e.length + (q ? 1 : 0), w = Math.min(92, (c.w + 6) / n), y = c.y - 6; g.textAlign = 'center'; g.textBaseline = 'middle';
    e.forEach(([k, x], i) => { const X = c.x + (i - (n - 1) / 2) * w, r = Math.min(30, w * .34); ball(X, y + (calm() ? 0 : Math.sin(T * 1.6 + i) * 3), r, k); g.font = '400 20px "Paytone One",Nunito,sans-serif'; g.fillStyle = '#e4f2e3'; g.textAlign = 'center'; { const P = G.phs[G.pi], done = P && P.f !== undefined; g.fillText('× ' + x, X, y + r + 20); if (done || G.tier.counts && G.said && G.said[k]) tag(X, y + r + 42, done ? `${x} × ${EL[k].v} = ${x * EL[k].v}` : `${EL[k].v} each`, done ? 'full' : 'room', 13); } if (G.hinted || G.said && G.said[k]) { g.font = '900 14px Nunito,sans-serif'; g.fillStyle = '#ffd02e'; g.fillText(`column ${EL[k].g}`, X, y - r - 16); } });
    if (q) { const X = c.x + (n - 1) / 2 * w; pill(X, y, ionQ(q), '#ffd02e', '#16211d', 24); g.font = '900 14px Nunito,sans-serif'; g.fillStyle = '#e4f2e3'; g.fillText('charge', X, y + 34); }
  }
  /* the electron bank: one : per pair, grayed out as it gets used */
  const banked = () => G && !G.card && has('lone') && G.tier.gauge, bankH = () => { const p = G && G.phs && G.phs[G.pi]; return banked() && (!p || p.k === 'build' || p.k === 'count') ? (DESK.matches ? 60 : 42) / K : 0; };
  function bank() {
    const p = G.phs[G.pi], on = banked() && p && p.k === 'build', K = $('bank'); K.hidden = !on; $('zone').classList.toggle('banked', !!on); if (!on) return;
    const t = G.m.total, u = C.placed(idx()), odd = t % 2, rads = B.atoms.reduce((s, a) => s + a.rad, 0), one = odd && (rads > 0 || u >= t) ? 1 : 0, pu = Math.ceil((u - one) / 2), pairs = (t - odd) / 2, over = u - t;
    if (K.dataset.t !== String(t)) { K.dataset.t = t; K.innerHTML = `<div>${'<i><b></b><b></b></i>'.repeat(pairs)}${odd ? '<i class="one"><b></b></i>' : ''}</div><span></span>`; }
    K.querySelectorAll('i').forEach((e, i) => e.classList.toggle('used', e.className.includes('one') ? !!one : i < pu)); K.className = over > 0 ? 'over' : over ? '' : 'full'; K.lastChild.innerHTML = `${u} of ${t}<small>${over > 0 ? `${over} too many` : over ? `${-over} left` : 'all used'}</small>`; K.classList.toggle('arm', !!G.arm);
  }
  $('bank').addEventListener('pointerdown', e => {
    if (busy || !G || e.button) return; e.preventDefault(); e.stopPropagation(); const p = pt(e), lift = e.pointerType === 'mouse' ? 0 : 44, free = [...$('bank').querySelectorAll('i:not(.used)')]; if (!free.length) { SFX.play('tap'); return say('They’re all in use. Tap an atom until its dots clear to get some back.'); }
    const hit = free.map(i => { const r = i.getBoundingClientRect(); return { i, d: Math.abs(r.left + r.width / 2 - e.clientX) }; }).sort((a, b) => a.d - b.d)[0].i; D = { t: hit.classList.contains('one') ? 'one' : 'pair', bank: 1, x: p.x, y: p.y - lift, sx: p.x, sy: p.y, lift, id: e.pointerId }; SFX.play('pick', 6);
  });
  function lockBuild() {
    const r = C.check(idx(), G.m, has('lone'));
    if (r.ok) { B.atoms.forEach((a, i) => { a.fi = r.map[i]; const t = r.form.atoms[a.fi]; a.lp = t.lp; a.rad = t.rad; }); G.form = r.form; const c = mid(); score(F(), c.x, c.y, G.tries ? 'Got it' : PRAISE[rnd(PRAISE.length)]); SFX.play('good', G.chain); SLUG.mood('hop'); say(''); burst(c.x, c.y, 26); B.bonds.forEach(b => b.pl = 1); return after(950, advance); }
    if (r.stage === 'atoms' || r.stage === 'float') { SFX.play('tap'); if (r.bad.length) shake(r.bad); return say(G.tier.hints ? r.msg : r.stage === 'atoms' ? 'Not every atom is on the board yet.' : 'Something isn’t joined yet.'); }
    if (r.stage === 'count' && r.short && G.tier.gauge) { SFX.play('tap'); return say(r.msg); }
    if (miss(r.msg, r.bad)) { after(1700, () => { answer(); say(`Here’s ${G.m.text} drawn correctly.`); const c = mid(); score(0, c.x, c.y); after(2300, advance); }); }
  }
  function answer() { // morph the board into the right drawing
    const f = G.m.forms[0], P = C.flat(f), c = zoneC(), pool = B.atoms.slice(); G.form = f;
    B.atoms = f.atoms.map((a, i) => { const x = c.x + P[i][0] * L, y = c.y - 20 - P[i][1] * L, k = pool.findIndex(o => o.el === a.el); const o = k >= 0 ? pool.splice(k, 1)[0] : mk(a.el, x, y); return Object.assign(o, { tx: x, ty: y, lp: a.lp, rad: a.rad, fi: i, bad: 0 }); });
    B.bonds = f.bonds.map(b => ({ a: B.atoms[b.a].id, b: B.atoms[b.b].id, o: b.o, pl: 1 })); SFX.play('unpair');
  }
  const mid = () => { const n = B.atoms.length || 1, c = zoneC(); return B.atoms.length ? { x: B.atoms.reduce((s, a) => s + a.x, 0) / n, y: B.atoms.reduce((s, a) => s + a.y, 0) / n } : c; };

  /* charges */
  const need = a => C.fc(G.form, a.fi);
  function conCharge() { const sum = B.atoms.reduce((s, a) => s + a.fc, 0); $('con').innerHTML = `<h3>Tap each atom to set its formal charge</h3><p>valence electrons − lone electrons − bonds</p><p>${G.tier.gauge ? `Your charges add up to <b>${C.sign(sum)}</b>. They need to reach <b>${C.sign(G.m.q)}</b>.` : 'Leave an atom at 0 if it has no charge.'}</p><p id="note" role="status"></p>`; }
  function lockCharge() {
    const bad = B.atoms.map((a, i) => a.fc !== need(a) ? i : -1).filter(i => i >= 0), c = mid();
    if (!bad.length) { score(F(), c.x, c.y, 'Charged up!'); SFX.play('good', G.chain); SLUG.mood('hop'); burst(c.x, c.y, 18); const t = G.m.res > 1 ? 'Right. This one also has resonance: the real bonds are an average of its forms.' : ''; say(t); return t ? after(readTime(t), advance, 1) : after(950, advance); }
    if (miss(chargeClue(B.atoms[bad[0]]), bad)) after(1900, () => { B.atoms.forEach(a => a.fc = need(a)); conCharge(); score(0, c.x, c.y); after(2000, advance); });
  }
  const chargeClue = a => { const t = G.form.atoms[a.fi]; return `${EL[a.el].name}: ${EL[a.el].v} valence − ${2 * t.lp + t.rad} lone − ${C.sumO(G.form, a.fi)} bond${C.sumO(G.form, a.fi) > 1 ? 's' : ''} = ?`; };

  /* magnets: strong early in a round, then light, then off */
  const stage = n => n < G.tier.mag[0] ? 2 : n < G.tier.mag[1] ? 1 : 0;
  const ripples = [], click = (x, y) => { SFX.play('mag'); ripples.push({ x, y, t: 0 }); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} };
  const ease = (d, w) => Math.sign(d) * Math.max(0, Math.abs(d) - w / 2) * 2; // holds still in the inner half, catches up in the outer half
  function magnets(q, st) {
    if (!st) return []; const ideals = [90, 109.5, 120, 180], near = ideals.find(t => Math.abs(t - q.real) <= 1.6), rest = ideals.filter(t => t !== near);
    if (st > 1) return [{ t: q.real, w: 12, main: 1, lab: deg(q.real) }, ...rest.map(t => ({ t, w: 3, lab: Math.abs(t - q.real) > 9 ? deg(t) : '' }))];
    const all = near ? ideals : [q.real, ...ideals]; return all.map(t => ({ t, w: Math.min(6, ...all.filter(u => u !== t).map(u => Math.abs(u - t) / 2)), lab: ideals.includes(t) ? deg(t) : '' }));
  }
  function snapA(t) { // the angle after any magnet has had its say
    const m = A.mags.find(m => Math.abs(t - m.t) < m.w), on = m && Math.abs(t - m.t) <= m.w / 2 ? m : null; if (on && A.on !== on) { const b = A[A.mv]; A.pop = 1; b.sv += 5; } A.on = on; return m ? m.t + ease(t - m.t, m.w) : t; }
  const bonded = s => `${s.n} bonded atom${s.n > 1 ? 's' : ''}`;
  const regs = (m, i) => { const f = m.forms[0], s = C.site(f, i); return `${bonded(s)}${s.lp ? f.atoms[i].rad ? ' + a lone electron' : ` + ${s.lp} lone pair${s.lp > 1 ? 's' : ''}` : ''} = ${s.sn} regions`; };
  /* the rules, shown as a strip: lit early, plain later, hidden once the magnets are off, back after every answer */
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const RULES = [[2, '180°'], [3, '120°'], [4, '109.5°'], [5, '90, 120, 180°'], [6, '90°']];
  const strip = (q, lit) => `<div class="rules${lit && G.big ? ' few' : ''}">${RULES.filter(r => r[0] < 5 || G.big).map(([n, t]) => `<span class="${lit && q.site.sn === n ? 'me' : ''}">${n} regions<b>${t}</b>${G.rules[n] ? `<i>${'✓'.repeat(Math.min(3, G.rules[n]))}</i>` : ''}</span>`).join('')}<span class="${lit && q.site.lp && q.real < q.ideal - .6 ? 'me' : ''}">Lone pair<b>tighter</b>${G.rules.lp ? `<i>${'✓'.repeat(Math.min(3, G.rules.lp))}</i>` : ''}</span></div>`;
  function help(st) { // set how much help this angle gets
    const q = A.q, el = EL[G.form.atoms[q.c].el].name.toLowerCase(); A.st = clamp(st, 0, 2); A.mags = magnets(q, A.st); A.on = null; $('rl').innerHTML = A.st ? strip(q, A.st > 1) : '';
    const go = A.odd ? `One lone electron pushes less than a pair, so go wider than ${deg(q.ideal)}.` : q.real < q.ideal - .6 && q.site.lp ? `Lone pairs push harder, so go ${q.ideal - q.real > 12 ? 'well' : 'a bit'} under ${deg(q.ideal)}.` : LAYOUT[q.site.sn + ',' + q.site.lp] ? cap(LAYOUT[q.site.sn + ',' + q.site.lp]) + '.' : `They spread to ${deg(q.ideal)}.${bend(q)}`;
    $('cnt').textContent = A.st > 1 ? `${G.angN === 1 ? 'Swing a bond to the glowing spot. ' : ''}${regs(G.m, q.c)}. ${go}` : A.st ? `Every common angle clicks now. Count the regions around ${el} to pick one.` : G.tier.mag[1] && !G.off ? (G.off = 1, 'Magnets are off. Count the regions and trust the rules.') : '';
  }

  /* angles */
  function angleIn(q) {
    const at = i => B.atoms.find(a => a.fi === i), c = at(q.c), a = at(q.a), b = at(q.b);
    if (!A) B.atoms.forEach(x => { x.hx = x.tx; x.hy = x.ty; });
    let aa = Math.atan2(a.hy - c.hy, a.hx - c.hx), bb = Math.atan2(b.hy - c.hy, b.hx - c.hx);
    if (Math.abs(norm(aa - bb)) < .5) aa = bb + .6;
    const u = q.D.b[q.ai], v = q.D.b[q.bi], V = C.V; let s = V.add(u, v); if (V.len(s) < .06) s = q.D.l[0] || (Math.abs(u[1]) < .9 ? [0, 1, 0] : [0, 0, 1]);
    const e2 = V.unit(V.sub(u, v)), e1 = V.unit(V.sub(s, V.mul(e2, V.dot(s, e2)))), e3 = V.cross(e1, e2);
    const proj = w => { let x = V.dot(w, e2), y = V.dot(w, e1); const z = V.dot(w, e3); x += .42 * z; y -= .1 * z; const l = Math.hypot(x, y) || 1, k = clamp(l, .7, 1) / l; return { x: x * k, y: y * k, z }; };
    A = { q, c, a, b, aa, bb, R: 0, others: q.nbs.map((n, k) => ({ at: at(n), k })).filter(o => o.k !== q.ai && o.k !== q.bi).map(o => ({ at: o.at, ...proj(q.D.b[o.k]) })), lobes: q.D.l.map(proj), odd: G.form.atoms[q.c].rad, mv: 'a', mags: [], pop: 0 };
    const show = new Set([c, a, b, ...A.others.map(o => o.at)]); B.atoms.forEach(x => x.hide = !show.has(x));
    const el = i => G.form.atoms[i].el;
    $('con').innerHTML = `<div class="angrow"><h3>Set the ${el(q.a)}–${el(q.c)}–${el(q.b)} angle${q.note ? ' ' + q.note : ''}</h3><div class="deg" id="deg"></div></div><input type="range" id="sl" min="50" max="180" step="0.5" aria-label="Bond angle in degrees"><div id="rl"></div><p id="cnt"></p><p id="note" role="status"></p>`;
    help(stage(G.angN++));
    $('sl').oninput = e => { if (busy) return; setTh(snapA(+e.target.value)); tickA(); }; layA(); lastTick = Math.round(th());
  }
  const th = () => Math.abs(norm(A.aa - A.bb)) / RAD;
  function setTh(t) { const d = norm(A.aa - A.bb), m = A.bb + d / 2, s = d < 0 ? -1 : 1; A.aa = m + s * t * RAD / 2; A.bb = m - s * t * RAD / 2; layA(); }
  let lastTick = 0; const tickA = () => { const t = Math.round(th() / 3); if (t !== lastTick) { lastTick = t; SFX.play('tick', th()); } };
  function layA() {
    const z = zoneC(), R = Math.min(z.w * .42, z.h * .41); A.R = R; const d = norm(A.aa - A.bb), be = A.bb + d / 2, sd = d < 0 ? -1 : 1;
    const e1 = [Math.cos(be), Math.sin(be)], e2 = [-Math.sin(be) * sd, Math.cos(be) * sd], P = o => [z.x + R * (o.y * e1[0] + o.x * e2[0]), z.y + 6 + R * (o.y * e1[1] + o.x * e2[1])];
    Object.assign(A.c, { tx: z.x, ty: z.y + 6 }); Object.assign(A.a, { tx: z.x + R * Math.cos(A.aa), ty: z.y + 6 + R * Math.sin(A.aa) }); Object.assign(A.b, { tx: z.x + R * Math.cos(A.bb), ty: z.y + 6 + R * Math.sin(A.bb) });
    A.others.forEach(o => { [o.at.tx, o.at.ty] = P(o); }); A.lobes.forEach(o => { o.p = P(o); });
    B.atoms.forEach(x => { if (x.hide) { x.tx = A.c.tx; x.ty = A.c.ty; } });
    const t = th(); if (!$('deg')) return; $('deg').textContent = fmt(t) + '°'; if (document.activeElement !== $('sl')) $('sl').value = t;
  }
  const fmt = t => { t = Math.round(t * 2) / 2; return t % 1 ? t.toFixed(1) : t.toFixed(0); }, deg = t => (t % 1 ? t.toFixed(1) : t) + '°';
  function goHome() { B.atoms.forEach(a => { if (a.hx !== undefined) { a.tx = a.hx; a.ty = a.hy; } a.hide = false; }); A = null; }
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
    if (r.r === 'bull') { SFX.play('bull'); burst(c.x, c.y, 34); SLUG.mood('hop'); } else if (r.f) SFX.play('good', 0); say(m, !r.f);
    if (f >= .85) { G.rules[q.site.sn] = (G.rules[q.site.sn] || 0) + 1; if (sq) G.rules.lp = (G.rules.lp || 0) + 1; } A.mags = []; $('rl').innerHTML = strip(q, true); $('con').classList.add('done');
    A.from = th(); A.to = q.real; A.tt = 0; after(readTime(m), advance, 1);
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
      if (b === good || (p.also && b.textContent === p.also)) { b.classList.add('y'); G.orb = p.orb ? { t: p.orb, b: p.bond } : null; score(F(), c.x, c.y, G.tries ? 'Got it' : 'Yes!'); SFX.play('good', G.chain); SLUG.mood('hop'); burst(c.x, c.y, 16); say(p.why); return after(readTime(p.why) + (p.orb ? 900 : 0), advance, 1); }
      b.classList.add('x'); miss(G.tries + 1 >= t0 ? p.why : p.clue || 'Not that one.'); if (G.tries >= t0) { good.classList.add('y'); G.orb = p.orb ? { t: p.orb, b: p.bond } : null; score(0, c.x, c.y); after(readTime(p.why) + 600, advance, 1); } });
  }
  /* ---------- typing a number: Standard and Exam ask for it, Guided lets you pick ---------- */
  const EXPO = '⁰¹²³⁴⁵⁶⁷⁸⁹', UNITS = /^(J|Hz|nm|m|g|K|°C|mol|g\/mol|g\/mL|M|%|kJ|m\/s|amu|L|atm|mmHg|kPa|ppm|J\/\(g·°C\))?$/, nums = {};
  function readNum(s) { // "−3.06 × 10⁻¹⁹ J" to a value and a unit, or null if the answer isn't a number with a unit
    if (typeof s !== 'string') return null; if (s in nums) return nums[s]; const m = s.match(/^([+−]?)([\d,]*\.?\d+)(?: × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?: ?(\D.*))?$/);
    return nums[s] = !m || !UNITS.test(m[4] || '') || !m[4] && !m[3] ? null : { v: +((m[1] === '−' ? '-' : '') + m[2].replace(/,/g, '') + 'e' + (m[3] ? [...m[3]].map(c => c === '⁻' ? '-' : EXPO.indexOf(c)).join('') : 0)), unit: m[4] || '', signed: !!m[1], sci: !!m[3] };
  }
  const typed = p => !!(p && p.quiz && !p.multi && G.tierN > 0 && G.mode !== 'rush' && readNum(p.right));
  const showNum = s => { const [m, e] = s.split('e'); return (m.replace('-', '−') || (e === undefined ? '' : '1')) + (e === undefined ? '' : ` × 10${[...e].map(c => c === '-' ? '⁻' : EXPO[c]).join('') || '<i>□</i>'}`); };
  function conNum(p) {
    const n = readNum(p.right), K = [1, 2, 3, 4, 5, 'x', 6, 7, 8, 9, 0, '.', ...(n.sci || n.signed ? ['-'] : []), ...(n.sci ? ['e'] : [])], T = { x: '⌫', '-': '+/−', e: '×10<sup>x</sup>' }, A1 = { x: 'Delete', '-': 'Change the sign', e: 'Times ten to the power', '.': 'Decimal point' };
    G.num = ''; $('lock').textContent = 'Lock the number'; $('con').innerHTML = `<h3 class="q">${p.ask}</h3>${p.sub ? `<p>${p.sub}</p>` : ''}<output id="typed" aria-live="polite"></output><div class="keys">${K.map(k => `<button data-k="${k}" class="${'-e'.includes(k) ? 'w' + (n.sci ? '' : ' all') : ''}"${A1[k] ? ` aria-label="${A1[k]}"` : ''}>${T[k] || k}</button>`).join('')}</div><p id="note" role="status"></p>`;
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
    const tol = /^(K|°C|kJ|%|mmHg)$/.test(n.unit) ? .004 : .011, near = (a, b) => Math.abs(a - b) <= tol * Math.abs(b), show = f => { paintNum(p, 1); score(f, c.x, c.y, f ? G.tries ? 'Got it' : 'Yes!' : ''); say(p.why); after(readTime(p.why) + (f ? 0 : 600), advance, 1); };
    if (near(v, n.v)) { SFX.play('good', G.chain); SLUG.mood('hop'); burst(c.x, c.y, 16); return show(F()); }
    const off = v ? Math.log10(Math.abs(v / n.v)) : 0, ten = Math.abs(off) > .5 && Math.abs(off - Math.round(off)) < .005, tip = near(-v, n.v) ? 'Right size, wrong sign.' : ten ? n.sci ? 'Right digits. Check the power of ten.' : 'Right digits, but the decimal point is off. Check your units.' : `Not ${showNum(G.num)}.`;
    if (miss(`${tip} ${G.tier.hints && !ten ? p.clue || '' : ''}`)) show(0); else { G.num = ''; paintNum(p); }
  }
  /* ---------- explain it in your own words, then grade it against a model answer ---------- */
  function conSay(p) {
    $('lock').textContent = 'Compare answers'; $('con').innerHTML = `<h3 class="q">${p.ask}</h3><textarea id="words" rows="3" maxlength="400" aria-label="Your answer" placeholder="Explain it in a sentence or two"></textarea><p id="note" role="status"></p>`;
  }
  function lockSay(p) {
    const w = $('words'), c = mid();
    if (w) { const t = w.value.trim(); if (t.split(/\s+/).length < 4) { SFX.play('tap'); return say('Write a full sentence first.'); } w.blur(); $('con').innerHTML = `<p class="mine"></p><p class="model"><b>Model answer:</b> ${p.model}</p><p>Which of these did you say?</p><div class="opts wide">${p.marks.map(m => `<button aria-pressed="false">${m}</button>`).join('')}</div><p id="note" role="status"></p>`; $('con').querySelector('.mine').textContent = `You: ${t}`; $('lock').textContent = 'Score it'; $('hint').hidden = true; $('con').scrollTop = 0; SFX.play('order', 2);
      return $('con').querySelectorAll('.opts button').forEach(b => b.onclick = () => { if (busy) return; b.setAttribute('aria-pressed', b.classList.toggle('on')); SFX.play('tap'); }); }
    const bs = [...$('con').querySelectorAll('.opts button')], n = bs.filter(b => b.classList.contains('on')).length, f = n / bs.length; bs.forEach(b => b.classList.add(b.classList.contains('on') ? 'y' : 'x0')); score(f, c.x, c.y, f === 1 ? 'Full marks' : f ? 'Partly there' : ''); SFX.play(f === 1 ? 'good' : 'tap', G.chain); const s = f === 1 ? 'That’s a full answer.' : 'Next time, make both points.'; say(s, f < 1); after(readTime(s), advance, 1);
  }
  function lockMulti(p) {
    const bs = [...$('con').querySelectorAll('.opts button')], on = bs.filter(b => b.classList.contains('on')).map(b => b.textContent), extra = on.some(o => !p.right.includes(o) && !(p.okay || []).includes(o)), full = p.right.every(o => on.includes(o) || (p.skip || []).includes(o)), label = on.some(o => /olar$/.test(o)), c = mid(); if (!on.length) return say('Pick at least one.');
    const show = () => { bs.forEach(b => { b.classList.remove('on'); if (p.right.includes(b.textContent)) b.classList.add('y'); }); stick(); };
    if (!extra && full) { show(); score(F(), c.x, c.y, G.tries ? 'Got it' : 'Stuck fast!'); SFX.play('good', G.chain); SLUG.mood('hop'); burst(c.x, c.y, 24); say(p.why); return after(readTime(p.why) + 500, advance, 1); }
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
  const api = (dt, p, still) => ({ g, T, dt: dt || 0, p, pi: G.pi, first: G.phs[0], still, busy, st: G.card.st, card: G.card, tier: G.tier, con: $('con'), $, zone: zoneC, ball, pill, tag, line, hue, rods: (x1, y1, x2, y2, o, w) => rods(x1, y1, x2, y2, o, w, 0), say, play: SFX.play });
  const live = p => { const a = api(0, p, calm()); Object.defineProperties(a, { busy: { get: () => busy }, T: { get: () => T } }); return a; }; // for buttons, which outlive one frame
  function task(p) {
    if (G.card.late) B.atoms.forEach(a => { a.hide = p.t === 'rank'; });
    if (SCENES.task[p.t]) { $('lock').textContent = SCENES.task[p.t].lock; return SCENES.task[p.t].deck(p, live(p)); }
    const say0 = { pick: '', hyd: 'Every corner and line end is a carbon.', pairs: 'Each tap adds a pair.', flip: 'Tap bonds and atoms to change them.', smash: 'Breaking bonds costs energy.' }[p.t];
    $('lock').textContent = { hyd: 'Lock the hydrogens', pairs: 'Lock the electrons', flip: 'Lock this form', balance: 'Lock the equation', tune: 'Lock the light' }[p.t] || 'Lock it in';
    if (p.t === 'balance') return conEq(); if (p.t === 'tune') return conTune(p); if (p.t === 'explain') return conSay(p);
    $('con').innerHTML = `<h3 class="q">${p.t === 'smash' ? 'Smash every bond' : p.ask}</h3>${p.t === 'smash' ? `<div class="deg" id="deg">${B.bonds.length} to go</div>` : ''}<p id="cnt">${say0}</p><p id="gg"></p><p id="note" role="status"></p>`;
    B.atoms.forEach(a => a.sel = false); if (p.t === 'pick') pickLabel(p); if (p.t === 'flip') { hist = []; flipGauge(); $('undo').disabled = true; } if (p.t === 'smash') G.en = 0;
  }
  const pickLabel = p => { const n = B.atoms.filter(a => a.sel).length; if ($('cnt')) $('cnt').textContent = n ? `${n} marked` : ''; $('lock').textContent = p.none && !B.atoms.some(a => a.sel) ? p.none : 'Lock it in'; };
  const flipGauge = () => { const n = C.placed(idx()), t = G.m.total; if ($('gg')) $('gg').innerHTML = `<b>${n}</b> of <b>${t}</b> electrons in use${n > t ? '. Too many.' : ''}`; };
  function lockTask(p) {
    if (p.t === 'explain') return lockSay(p);
    const c = mid(), win = (word, n = 26) => { score(F(), c.x, c.y, G.tries ? 'Got it' : word); SFX.play('good', G.chain); SLUG.mood('hop'); burst(c.x, c.y, n); say(p.why || ''); after(p.why ? readTime(p.why) : 1100, advance, 1); };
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
    $('con').innerHTML = `<h3 class="q">Level every seesaw</h3><div class="eqn">${all.map((x, i) => `${i === e.A.length ? '<i>→</i>' : i ? '<i>+</i>' : ''}<div><button data-i="${i}" data-d="1" aria-label="More ${x.f}">+</button><b>${G.co[i]}</b><span>${fsub(x.f)}</span><button data-i="${i}" data-d="-1" aria-label="Less ${x.f}">−</button></div>`).join('')}</div><p id="note" role="status"></p>`;
    $('con').querySelectorAll('.eqn button').forEach(b => b.onclick = () => { if (busy) return; const i = +b.dataset.i, v = clamp(G.co[i] + +b.dataset.d, 1, 9); if (v === G.co[i]) return; G.co[i] = v; b.parentNode.querySelector('b').textContent = v; const lv = tally().every(x => x.l === x.r); SFX.play(lv ? 'mag' : 'order', 2); say(''); });
  }
  function conTune(p) { $('con').innerHTML = `<div class="angrow"><h3>${p.ask}</h3><div class="deg" id="deg"></div></div><input type="range" id="sl" min="380" max="750" step="2" value="${G.card.wave}" aria-label="Wavelength in nanometers"><p id="note" role="status"></p>`; const f = () => { $('deg').textContent = G.card.wave + ' nm'; }; f(); $('sl').oninput = e => { if (busy) return; G.card.wave = +e.target.value; f(); SFX.play('tick', 180 - (G.card.wave - 380) / 3); }; }
  const hue = l => { const [r, q, b] = l < 440 ? [(440 - l) / 60 * .75 + .25, 0, 1] : l < 490 ? [0, (l - 440) / 50, 1] : l < 510 ? [0, 1, (510 - l) / 20] : l < 580 ? [(l - 510) / 70, 1, 0] : l < 645 ? [1, (645 - l) / 65, 0] : [1, 0, 0]; return `rgb(${[r, q, b].map(v => Math.round(60 + 195 * v)).join()})`; };
  function drawWave(still) { const z = G.card, c = zoneC(), x0 = Z.x + 6, x1 = Z.x + Z.w - tubeW() - 8, w = 26 + (z.wave - 380) / 370 * 84, A = Math.min(58, Z.h * .16), v = still ? 0 : T * 90, col = hue(z.wave); z.seen = (z.seen || w) + (w - (z.seen || w)) * .2; [[26, .16], [14, .3], [6, 1]].forEach(([lw, al]) => { g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let x = x0; x <= x1; x += 3) { const y = c.y + A * Math.sin((x - v) / z.seen * 2 * Math.PI); x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }); g.globalAlpha = 1;
    const m = (x0 + x1) / 2, y = c.y + A + 34; g.strokeStyle = '#e4f2e3'; g.lineWidth = 3; line(m - z.seen / 2, y, m + z.seen / 2, y); line(m - z.seen / 2, y - 7, m - z.seen / 2, y + 7); line(m + z.seen / 2, y - 7, m + z.seen / 2, y + 7); pill(m, y + 24, 'one wavelength', '#171d1bc7', '#c9ecd6', 14); }
  const tip = {};
  function drawEq(dt, still) { // seesaws while balancing, then a bar for each reactant
    const c = zoneC(), e = G.card.eq, p = G.phs[G.pi], w = Math.min(c.w - 20, 420), top = Z.y + 104; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!G.co) return; if (p ? p.t === 'balance' || p.grams : !e.amt) { const T0 = tally(), rh = (Z.h - 116) / T0.length; T0.forEach((x, i) => { const y = top + rh * (i + .5), goal = clamp((x.r - x.l) / Math.max(x.l, x.r) * .42, -.3, .3); tip[x.el] = (tip[x.el] || 0) + (goal - (tip[x.el] || 0)) * Math.min(1, dt * 7); const t = tip[x.el] + (still ? 0 : Math.sin(T * 1.6 + i) * .012), ok = x.l === x.r, h = w * .36, r = Math.min(24, rh * .24);
        g.fillStyle = '#151a18'; g.beginPath(); g.moveTo(c.x, y); g.lineTo(c.x - 15, y + r * 1.5); g.lineTo(c.x + 15, y + r * 1.5); g.fill(); g.strokeStyle = ok ? '#7be08c' : '#e4f2e3'; g.lineWidth = 7; g.lineCap = 'round'; const dx = Math.cos(t) * h, dy = Math.sin(t) * h; line(c.x - dx, y - dy, c.x + dx, y + dy);
        [[-1, x.l], [1, x.r]].forEach(([d, n]) => { const X = c.x + d * dx, Y = y + d * dy - r - 5; ball(X - 13, Y, r, x.el); g.font = '400 24px "Paytone One",Nunito,sans-serif'; g.fillStyle = ok ? '#7be08c' : '#fff'; g.textAlign = 'left'; g.fillText('×' + n, X + r - 8, Y); g.textAlign = 'center'; }); }); return; }
    const know = G.phs.some(x => x.lim && x.f !== undefined), mx = Math.max(...e.amt), bw = w * .92, rh = Math.min(92, (Z.h - 120) / 2); e.A.forEach((x, i) => { const y = top + 24 + i * rh, q = know ? e.q[i] / Math.max(...e.q) : e.amt[i] / mx, lim = know && i === e.lim, x0 = c.x - bw / 2; g.textAlign = 'left'; g.font = '900 16px Nunito,sans-serif'; g.fillStyle = '#e4f2e3'; g.fillText(`${x.f.replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d])}: ${e.amt[i].toFixed(1)} mol${know ? ` ÷ ${x.n} = ${+(e.q[i]).toFixed(2)}` : ''}`, x0, y); g.fillStyle = '#171d1b'; g.beginPath(); g.roundRect(x0, y + 14, bw, 26, 13); g.fill(); tip['b' + i] = (tip['b' + i] || .1) + (q - (tip['b' + i] || .1)) * Math.min(1, dt * 5); g.fillStyle = lim ? '#ff6b57' : EL[Object.keys(CARDS.count(x.f))[0]].col; g.beginPath(); g.roundRect(x0, y + 14, Math.max(26, bw * tip['b' + i]), 26, 13); g.fill(); if (lim) { g.fillStyle = '#fff'; g.fillText('runs out first', x0 + 12, y + 28); } g.textAlign = 'center'; });
  }
  function orbitals(P) { // sigma: head-on along the bond. pi: side by side, above and below
    const o = G.orb; if (!o) return; const a = P[B.atoms[o.b[0]].id], b = P[B.atoms[o.b[1]].id], an = Math.atan2(b.y - a.y, b.x - a.x), d = Math.hypot(b.x - a.x, b.y - a.y), k = calm() ? 1 : 1 + .06 * Math.sin(T * 6), lobe = (x, y, t, l, w, c) => { g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .4, -w, l, -w, l, 0); g.bezierCurveTo(l, w, l * .4, w, 0, 0); g.fill(); g.restore(); };
    if (o.t === 'sigma') { lobe(a.x, a.y, an, d * .66 * k, d * .34, '#7fb2ffb0'); lobe(b.x, b.y, an + Math.PI, d * .66 * k, d * .34, '#ff9c8cb0'); }
    else for (const s of [1, -1]) { const q = an + s * Math.PI / 2, c = s > 0 ? '#7fb2ffb0' : '#ff9c8cb0'; lobe(a.x, a.y, q, d * .95 * k, d * .4, c); lobe(b.x, b.y, q, d * .95 * k, d * .4, c); }
    pill((a.x + b.x) / 2 + Math.cos(an + Math.PI / 2) * d * 1.2, (a.y + b.y) / 2 + Math.sin(an + Math.PI / 2) * d * 1.2, o.t === 'sigma' ? 'sigma: head-on' : 'pi: side by side', '#171d1be6', '#ffe9a0', 14);
  }

  /* solved */
  function solved() {
    if (A) goHome();
    if (racing() && speed() && G.phs.every(p => p.f)) { const n = speed(), z = zoneC(); G.score += n; G.pts += n; hud(); pops.push({ x: z.x, y: z.y + z.h * .3, t: -.5, s: `+${n} beat the slug`, sm: 1 }); }
    const m = G.m, f = G.form, c0 = m.centers[0]; G.solved++; steps(); if (!G.firstMiss) delete S.tricky[G.key]; if (!G.card && has('lone') && G.phs.every(p => p.k !== 'build' || p.f >= .85)) S.built[G.key] = 1; if (S.run) { S.run = { ...S.run, ...Object.fromEntries(KEEP.map(k => [k, G[k]])), left: G.queue.slice() }; } save();
    G.won = true; busy = true; const src = G.card ? G.card.m3 : C.model(m, f); M3 = src ? { ...src, rx: -.35, ry: .5, t: 0 } : null; ring = null; G.orb = null; const z = zoneC(); burst(z.x, z.y, 40); SFX.play('solve'); SLUG.mood('hop'); say('');
    $('acts').classList.add('off'); place(false); info();
    const s = c0 !== undefined && C.site(m.forms[0], c0), bits = [];
    if (m.centers.length > 1) m.centers.forEach(i => bits.push(`${m.forms[0].atoms[i].el}: ${low(C.site(m.forms[0], i).shape)}`)); else if (s) bits.push(s.shape);
    const q = C.angles(m)[0], lay6 = q && LAYOUT[q.site.sn + ',' + q.site.lp], why = !q ? '' : lay6 ? `${EL[m.forms[0].atoms[q.c].el].name}: ${regs(m, q.c)}. ${cap(lay6)}.` : `${EL[m.forms[0].atoms[q.c].el].name}: ${regs(m, q.c)}, so ${q.real === q.ideal ? '' : 'about '}${deg(q.real)}.${q.site.sn === 4 && !q.site.lp ? ' A flat drawing can’t show that, so watch it turn.' : oddAt(q) ? bend(q) : ''}`;
    if (!G.card && !m.q && (has('polar') || has('shape'))) bits.push(C.polar(m) ? 'Polar' : 'Nonpolar'); if (m.res > 1) bits.push('Has resonance');
    const last = !G.queue.length && G.mode !== 'rush';
    $('con').innerHTML = `<h3>${item(G.key).name}, +${G.pts}</h3>${bits.length ? `<div class="res">${bits.map(b => `<span>${b}</span>`).join('')}</div>` : ''}${why ? `<p class="why">${why}</p>` : ''}<p>${m.fact}</p><button class="big" id="nx">${last ? 'See results' : 'Next one'}</button>`;
    const go = () => { if (G && G.won) { SFX.play('drop'); next(); } }; $('nx').onclick = go; $('nx').focus({ preventScroll: true });
    if (G.mode === 'rush') { const run = G, k = G.solved; setTimeout(() => { if (G === run && G.solved === k && G.won) go(); }, 3200); }
  }
  function finish(lost) {
    const run = G, acc = run.max ? run.got / run.max : 0, n = acc >= .9 ? 3 : acc >= .7 ? 2 : 1; M3 = null; let best = false; S.run = null;
    if (run.mode === 'level') { const a = S.stars[run.lv.id] = S.stars[run.lv.id] || [0, 0, 0]; a[run.tierN] = Math.max(a[run.tierN], n); best = run.score > (S.best[run.lv.id] || 0); if (best) S.best[run.lv.id] = run.score; }
    if (run.mode === 'book') { const id = '§' + run.sec, a = S.stars[id] = S.stars[id] || [0, 0, 0]; a[run.tierN] = Math.max(a[run.tierN], n); best = run.score > (S.best[id] || 0); if (best) S.best[id] = run.score; }
    if (run.mode === 'rush') { best = run.score > S.rush; if (best) S.rush = run.score; }
    save(); const miss = run.missed, nl = run.lv && LEVELS[run.lv.n], ns = run.mode === 'book' && run.sec.includes('.') && SECTIONS[SECTIONS.findIndex(s => s.n === run.sec) + 1];
    const head = run.mode === 'rush' ? `Tube’s full. You cleared ${run.solved}.` : ['Keep at it', 'Nice work', 'Three stars!'][n - 1];
    $('doneIn').innerHTML = `${run.mode === 'rush' ? '' : `<div class="starsBig" role="img" aria-label="${n} of 3 stars">${stars(n)}</div>`}<h2 id="dnT" style="text-align:center;padding:0">${head}</h2><div class="tot">${run.score.toLocaleString()}</div><p style="text-align:center">${best ? 'Your best score yet.' : run.mode === 'rush' ? `Best so far: ${S.rush.toLocaleString()}.` : `${Math.round(acc * 100)}% of the points available${n < 3 ? `. Three stars takes 90%.` : '.'}`}</p>
      <div class="rec">${Object.keys(NAME).filter(k => run.by[k]).map(k => `<div><span>${NAME[k]}</span><i style="--w:${100 * run.by[k][0] / run.by[k][1]}%"></i><span>${run.by[k][0]} of ${run.by[k][1]}</span></div>`).join('')}</div>
      ${Object.keys(run.rules).length ? `<div><h3>Angle rules you got right</h3>${strip(null, false)}</div>` : ''}
      ${miss.length ? `<div><h3>Worth another look</h3><div class="lst">${miss.map(k => `<span>${item(k).html}</span>`).join('')}</div></div>` : ''}
      <div class="row">${miss.length ? '<button class="big" id="dMiss">Retry the missed ones</button>' : nl && n > 1 ? `<button class="big" id="dNext">Level ${nl.n}: ${nl.name}</button>` : ns && n > 1 ? `<button class="big" id="dSec">Next: ${ns.n} ${ns.t.split(/[:,(]/)[0]}</button>` : ''}<button class="big alt" id="dAgain">Play again</button><button class="big alt" id="dMap">All levels</button></div>`;
    SAVE.nudge(); const shut = () => { $('done').close(); };
    $('dMap').onclick = () => { shut(); home(); }; $('dAgain').onclick = () => { shut(); if (run.mode === 'level') { home(); sheet(run.lv); } else if (run.mode === 'book') { home(); readSheet(run.sec.includes('.') ? SECTIONS.find(s => s.n === run.sec) : +run.sec); } else if (run.mode === 'lewis') { home(); lewis(); } else { const { mode, name, keys, skills, tier: t, tierN, pool, n } = run; start({ mode, name, keys, skills, tier: tierN, pool, n }); } };
    if ($('dMiss')) $('dMiss').onclick = () => { shut(); start({ mode: 'review', name: 'Missed ones', keys: miss, skills: run.skills, tier: run.tierN }); }; if ($('dSec')) $('dSec').onclick = () => { shut(); home(); readSheet(ns); }; if ($('dNext')) $('dNext').onclick = () => { shut(); home(); sheet(nl); };
    G = null; $('done').showModal(); if (lost) SFX.play('over'); else [0, 1, 2].slice(0, n).forEach(i => setTimeout(() => SFX.play('star', i), 200 + i * 350));
  }
  $('done').addEventListener('cancel', e => { e.preventDefault(); $('done').close(); home(); });
  function home() { G = null; B = { atoms: [], bonds: [] }; D = null; A = null; M3 = null; fx = []; pops = []; $('play').hidden = true; $('map').hidden = false; BOARD.show('white'); paintMap(); }
  $('quit').onclick = home; $('undo').onclick = undo;
  $('clear').onclick = () => { if (busy || !B.atoms.length) return; push(); B = { atoms: [], bonds: [] }; SFX.play('snap'); say(''); table(); };
  $('hint').onclick = () => {
    if (busy || !G) return; const p = G.phs[G.pi]; if (!p) return; if (G.tier.hintCost && !G.hinted) pops.push({ x: Z.x + Z.w / 2, y: Z.y + Z.h - 60, t: 0, s: 'Hint: −30% on this step', sm: 1 }); G.hinted = true; SFX.play('slug'); info();
    if (p.k === 'count') { const e = Object.keys(G.m.count); table(); return say(G.tier.counts || G.asked === G.key ? `${e.map(k => `${k} is ${colV(k)}`).join('. ')}.` : (G.asked = G.key, 'The column number tells you. For columns 13 to 18, use the last digit.')); }
    if (p.quiz || p.t) return say(p.clue || ''); if (p.k === 'angle') { help(A.st + 1); return say(regions(p.q)); }
    if (p.k === 'charge') { const a = B.atoms.find(x => x.fc !== need(x)); return say(a ? chargeClue(a) : 'Those look right. Lock them in.'); }
    const f = G.m.forms[0], mids = f.atoms.map((a, i) => C.nb(f, i).length > 1 ? a.el : 0).filter(Boolean);
    if (!B.atoms.length) return say(!mids.length ? 'Just two atoms. Drag both up and join them.' : mids.length > 1 ? `Start with the chain in the middle: ${mids.join(', ')}.` : `Start with ${EL[mids[0]].name.toLowerCase()} in the center.`);
    const r = C.check(idx(), G.m, has('lone')); if (r.bad.length) shake(r.bad); say(r.ok ? 'That looks right. Lock it in.' : r.msg);
  };

  /* ---------- placing atoms ---------- */
  function canTake(o) { return !(o.el === 'H' && nbs(o.id).length); }
  function nearest(ids, reach) { // closest atom outside the dragged set
    let best = null; ids.forEach(i => { const m = by(i); if (!m || !canTake(m) && ids.size > 1) return; B.atoms.forEach(o => { if (ids.has(o.id) || !canTake(o)) return; const d = Math.hypot(m.tx - o.tx, m.ty - o.ty); if (d < reach && (!best || d < best.d)) best = { m, o, d }; }); }); return best;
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
  function join(t) { // t.m is dragged, t.o stays
    const ang = Math.atan2(t.m.ty - t.o.ty, t.m.tx - t.o.tx); let a = ang; const grp = frag(t.m.id), clash = x => B.atoms.some(q => !grp.has(q.id) && q !== t.o && Math.hypot(q.tx - (t.o.tx + L * Math.cos(x)), q.ty - (t.o.ty + L * Math.sin(x))) < L * .7);
    for (let k = 1; clash(a) && k < 18; k++) a = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 10 * RAD;
    const dx = t.o.tx + L * Math.cos(a) - t.m.tx, dy = t.o.ty + L * Math.sin(a) - t.m.ty; grp.forEach(i => { const q = by(i); q.tx += dx; q.ty += dy; });
    B.bonds.push({ a: t.o.id, b: t.m.id, o: 1, pl: 1 }); SFX.play('bond'); const c = { x: (t.o.tx + t.m.tx) / 2, y: (t.o.ty + t.m.ty) / 2 }; burst(c.x, c.y, 7); keepIn(); showArcs(t.o, t.m, 2.2);
  }
  function keepIn() { // slide everything back inside the board
    if (!B.atoms.length) return; const c = zoneC(), x = B.atoms.map(a => a.tx), y = B.atoms.map(a => a.ty), r = L * .5; const x0 = Math.min(...x) - r, x1 = Math.max(...x) + r, y0 = Math.min(...y) - r, y1 = Math.max(...y) + r, l = Z.x + 4, ri = Z.x + Z.w - tubeW() - 4, t = Z.y + (DESK.matches ? 10 : 70), b = Z.y + Z.h - 6 - (bankH() ? bankH() + 14 : 0);
    const dx = x1 - x0 > ri - l ? (l + ri - x0 - x1) / 2 : x0 < l ? l - x0 : x1 > ri ? ri - x1 : 0, dy = y1 - y0 > b - t ? (t + b - y0 - y1) / 2 : y0 < t ? t - y0 : y1 > b ? b - y1 : 0; B.atoms.forEach(a => { a.tx += dx; a.ty += dy; });
  }
  function showArcs(c, m, ttl) { if (!G.tier.live) return arcs = null; arcs = { c: c.id, m: m.id, t: ttl }; }
  const m2 = () => { const f = G.m.forms[0]; return f.atoms.filter((_, i) => C.nb(f, i).length > 1).length > 1; };
  function quickAdd(el) { // tap or keyboard: place it for you
    if (busy) return; if (!G.m.count[el]) return notHere(el); if (left(el) < 1) return say(`That’s all the ${EL[el].name.toLowerCase()} in ${G.m.text}.`); push(); const c = zoneC(), f = G.m.forms[0];
    const cap = a => Math.max(...f.atoms.map((x, i) => x.el === a.el ? C.nb(f, i).length : 0)) - nbs(a.id).length, o = B.atoms.filter(a => cap(a) > 0 && canTake(a)).sort((p, q) => cap(q) - cap(p) || p.id - q.id)[0];
    if (!o || m2()) { let best = [c.x, c.y], bd = -1; if (B.atoms.length) for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const x = Z.x + L * .6 + i / 4 * (Z.w - tubeW() - 6 - L * 1.2), y = Z.y + (DESK.matches ? L * .6 : 96) + j / 5 * (DESK.matches ? Z.h - bankH() - L * 1.2 : Z.h - 110 - L * .5), d = Math.min(L * 1.9, ...B.atoms.map(q => Math.hypot(q.tx - x, q.ty - y))) - Math.hypot(x - c.x, y - c.y) * .15 - (DESK.matches && x < 330 / K && y < 130 / K ? 999 : 0); if (d > bd) { bd = d; best = [x, y]; } }
      B.atoms.push(mk(el, ...best)); SFX.play('drop'); if (B.atoms.length === 2) say('Now drag it next to the atom it joins.'); return table(); }
    const used = nbs(o.id).map(n => Math.atan2(by(n.id).ty - o.ty, by(n.id).tx - o.tx)); let best = 0, bs = -1; for (let k = 0; k < 24; k++) { const t = k * 15 * RAD, s = Math.min(Math.PI, ...used.map(u => Math.abs(norm(u - t)))) + .3 * Math.min(2, ...B.atoms.filter(q => q !== o).map(q => Math.hypot(q.tx - o.tx - L * Math.cos(t), q.ty - o.ty - L * Math.sin(t)) / L)); if (s > bs + .001) { bs = s; best = t; } }
    const a = mk(el, o.tx + L * 1.4 * Math.cos(best), o.ty + L * 1.4 * Math.sin(best)); B.atoms.push(a); join({ m: a, o }); say(''); table();
  }
  const notHere = el => { SFX.play('tap'); const e = TABLE.get(el); say(`${e.name}${e.v ? `: ${e.v} valence electron${e.v > 1 ? 's' : ''}` : ''}. There isn’t any in ${G.m.text}.`); };
  const limit = a => { const s = ord(a.id); return a.el === 'H' ? 0 : EL[a.el].p > 2 ? 3 : Math.max(0, 4 - Math.max(1, s)); };
  function addPair(a, wrap) { if (a.el === 'H') { a.sh = 1; SFX.play('tap'); return say('Hydrogen only has room for its bond.'); } const l = limit(a); if (a.lp >= l) { if (!wrap && a.lp >= l) { a.sh = 1; return say(`${EL[a.el].name} is full.`); } if (!l && !a.lp) { a.sh = 1; return say(`${EL[a.el].name} is full.`); } push(); a.lp = 0; SFX.play('unpair'); } else { push(); a.lp++; SFX.play('pair'); } a.sv += 5; tell(a); table(); }
  function addOne(a) { if (a.el === 'H') { a.sh = 1; return; } push(); a.rad = a.rad ? 0 : 1; SFX.play(a.rad ? 'pair' : 'unpair'); a.sv += 5; tell(a); table(); }
  function thicken(b) { const x = by(b.a), y = by(b.b); if (x.el === 'H' || y.el === 'H') { SFX.play('tap'); return say('Hydrogen can only make one bond.'); } if (b.o > 2) { SFX.play('tap'); return say('Three is the most two atoms can share.'); } cycle(b); }
  function cycle(b) { const x = by(b.a), y = by(b.b); if (x.el === 'H' || y.el === 'H') { b.pl = 1; SFX.play('tap'); return say('Hydrogen has one electron to share, so it makes one bond.'); } push(); b.o = b.o % 3 + 1; b.pl = 1.4; SFX.play('order', b.o); [x, y].forEach(a => { if (EL[a.el].p < 3) a.lp = Math.min(a.lp, limit(a)); }); if (G.tier.gauge) note(`${x.el} and ${y.el} share <b>${2 * b.o}</b> electrons`); else say(''); table(); }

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
    if (!G.m.count[el]) return notHere(el); if (left(el) < 1) { SFX.play('tap'); return say(`That’s all the ${EL[el].name.toLowerCase()} in ${G.m.text}.`); }
    const a = mk(el, p.x, p.y - lift, { held: true }); B.atoms.push(a); D = { t: 'new', a, x: p.x, y: p.y - lift, sx: p.x, sy: p.y, lift, id: e.pointerId, ids: new Set([a.id]) }; SFX.play('pick', EL[el].z); say('');
  });
  $('ptable').addEventListener('click', e => { if (e.detail) return; const c = e.target.closest('.el'); if (!onTable(G.phs[G.pi]) || G.won) { if (c) PT.look(c.dataset.el); return; } const ch = e.target.closest('#chipPair,#chipOne'); if (c && G.phs[G.pi].k === 'count') whereIs(c.dataset.el); else if (c) quickAdd(c.dataset.el); else if (ch) { const a = B.atoms.filter(x => x.el !== 'H').sort((p, q) => (limit(q) - q.lp) - (limit(p) - p.lp))[0]; if (a) ch.id === 'chipPair' ? addPair(a) : addOne(a); } });
  const hitAtom = (p, pad) => { let b = null; B.atoms.forEach(a => { if (a.hide) return; const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < rad(a.el) + pad && (!b || d < b.d)) b = { a, d }; }); return b && b.a; };
  const hitBond = (p, reach) => { let b = null; B.bonds.forEach(q => { const x = by(q.a), y = by(q.b), d = Math.hypot((x.x + y.x) / 2 - p.x, (x.y + y.y) / 2 - p.y); if (d < (reach || Math.max(20, L * .3)) && (!b || d < b.d)) b = { q, d }; }); return b && b.q; };
  $('zone').addEventListener('pointerdown', e => {
    if (!G || e.button || e.target.closest('#tube')) return; const p = pt(e);
    if (M3) { D = { t: 'spin', x: p.x, y: p.y, id: e.pointerId }; return; } if (busy) return; const ph = G.phs[G.pi], k = ph && how(ph);
    if (k === 'angle') { const ds = [A.a, A.b].map(a => Math.hypot(a.x - p.x, a.y - p.y)), w = ds[0] < ds[1] ? 'a' : 'b'; if (Math.min(...ds) < Math.max(60, A.R * .75)) { D = { t: 'swing', w, id: e.pointerId }; A[w].sv += 3; } return; }
    if (SCENES.task[k]) { const t = SCENES.task[k]; if (t.tap) t.tap(p, ph, live(ph)); return; }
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
    if (D.t === 'spin') { M3.ry += (p.x - D.x) * .01; M3.rx = clamp(M3.rx + (p.y - D.y) * .01, -1.5, 1.5); D.x = p.x; D.y = p.y; M3.hold = 1.5; return; }
    if (D.t === 'swing') { const k = D.w === 'a' ? 'aa' : 'bb', o = D.w === 'a' ? A.bb : A.aa, d = norm(Math.atan2(p.y - A.c.ty, p.x - A.c.tx) - o); A.mv = D.w; A[k] = o + (d < 0 ? -1 : 1) * snapA(Math.max(45, Math.abs(d) / RAD)) * RAD; layA(); tickA(); return; }
    if (D.t === 'pair' || D.t === 'one') { D.x = p.x; D.y = p.y - D.lift; const at = q => { const b = D.t === 'pair' ? hitBond(q, Math.max(13, L * .19)) : null; return b ? { b } : { a: hitAtom(q, 18) }; }; let h = at({ x: D.x, y: D.y }); if (!h.b && !h.a && D.lift) h = at(p); D.overB = h.b || null; D.over = h.a || null; return; } // the dots float above a finger, so either spot counts
    if (D.t === 'new') { D.x = p.x; D.y = p.y - D.lift; D.a.tx = D.x; D.a.ty = D.y; D.mags = null; D.tent = inZone(D) ? nearest(D.ids, L * 2.3) : null; if (D.tent) snapB(D.tent.o, D.a); else D.on = null; return; }
    if (!D.moved) { if (Math.hypot(p.x - D.sx, p.y - D.sy) < 7) return; D.moved = true; push(); SFX.play('pick', EL[D.a.el].z); }
    const nx = p.x + D.ox, ny = p.y + D.oy;
    if (D.leaf) { D.a.tx = nx; D.a.ty = ny; D.mags = null; const n = nbs(D.a.id)[0]; if (n) { const o = by(n.id), d = Math.hypot(nx - o.tx, ny - o.ty); D.tent = null; if (d > L * 1.55) { B.bonds.splice(B.bonds.indexOf(n.b), 1); SFX.play('snap'); burst((nx + o.tx) / 2, (ny + o.ty) / 2, 5); D.leaf = 'free'; table(); } else { D.hold = o; snapB(o, D.a); } } if (D.leaf === 'free') { D.hold = null; D.tent = nearest(D.ids, L * 1.5); if (D.tent) snapB(D.tent.o, D.a); } }
    else { const dx = nx - D.a.tx, dy = ny - D.a.ty; D.ids.forEach(i => { const q = by(i); q.tx += dx; q.ty += dy; }); D.tent = nearest(D.ids, L * 1.6); }
  });
  function up(e) {
    if (!D || (e.pointerId !== undefined && e.pointerId !== D.id)) return; const d = D, p = pt(e), cancel = e.type === 'pointercancel'; D = null;
    if (['spin', 'swing', 'paint'].includes(d.t) || !G) return;
    if (d.t === 'pair' || d.t === 'one') { const tap = Math.hypot(p.x - d.sx, p.y - d.sy) < 10; if (d.over && !tap && !cancel) d.t === 'pair' ? addPair(d.over) : addOne(d.over); else if (d.overB && !tap && !cancel) thicken(d.overB); else if (tap && d.bank) { if (!B.atoms.length) return say('Drag some atoms up first.'); G.arm = G.arm === d.t ? null : d.t; bank(); say(G.arm ? `Now tap the atom${d.t === 'pair' ? ' or bond' : ''} it goes on.` : ''); } else if (tap) say(d.t === 'pair' ? 'Drag this onto an atom, or just tap the atom.' : 'Drag this onto an atom that has an odd electron.'); return; }
    if (d.t === 'new') { const a = d.a; B.atoms.splice(B.atoms.indexOf(a), 1); const tap = Math.hypot(p.x - d.sx, p.y - d.sy) < 10; if (cancel) return; if (tap) return quickAdd(a.el);
      if (!inZone(d) || d.y > Z.y + Z.h - 4) { return table(); } push(); a.held = false; B.atoms.push(a); if (d.tent && by(d.tent.o.id)) join(d.tent); else { SFX.play('drop'); a.sv += 4; keepIn(); } return table(); }
    if (d.t === 'atom') { if (!d.moved) { if (!cancel && has('lone')) addPair(d.a, true); else { d.a.sv += 5; SFX.play('tap'); } return; }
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
      if (plain && p && !busy) { if (e.key === '?' && !$('hint').hidden) { e.preventDefault(); return $('hint').click(); }
        if (p.quiz && !typed(p) && /^[1-9]$/.test(e.key)) { const b = $('con').querySelectorAll('.opts button')[e.key - 1]; if (b) { e.preventDefault(); return b.click(); } }
        if (p.k === 'build' && /^[a-z]$/i.test(e.key)) { e.preventDefault(); return elKey(e.key); } if (['build', 'flip'].includes(how(p)) && e.key === 'Backspace') { e.preventDefault(); return undo(); } }
      if (plain && p && !busy && e.key === 'Enter' && !typed(p) && p.k !== 'count' && !$('lock').hidden && e.target.tagName !== 'BUTTON') { e.preventDefault(); return $('lock').click(); } }
    if ((e.key === 'z' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); undo(); } const p = G.phs[G.pi]; if (e.target.tagName === 'TEXTAREA') return; if (typed(p) && !busy) { if (/^[0-9.e-]$|^Backspace$/.test(e.key)) { e.preventDefault(); return pressNum(e.key === 'Backspace' ? 'x' : e.key); } if (e.key === 'Enter') { e.preventDefault(); return $('lock').click(); } } if (e.key === 'Enter' && pend && pend.skip && e.target.tagName !== 'BUTTON') { e.preventDefault(); return pend.go(); } if (p && p.k === 'count' && e.key === 'Enter' && !busy) { e.preventDefault(); return $('lock').click(); } if (p && p.k === 'count' && /^[0-9]$|^Backspace$/.test(e.key)) return press(e.key === 'Backspace' ? 'x' : e.key); if (p && p.k === 'build' && '123'.includes(e.key) && B.bonds.length) { const b = B.bonds[B.bonds.length - 1]; if (b.o !== +e.key) { b.o = (+e.key + 1) % 3 + 1; b.o = b.o === 1 ? 3 : b.o - 1; cycle(b); } } });

  /* ---------- drawing ---------- */
  // On a computer the question is enlarged to fill its box, then eased back until all of it fits.
  function fitCon() {
    const q = $('con'), b = $('panel'); if (!DESK.matches) { q.style.zoom = ''; return; } if (b.hidden || q.hidden) return;
    let z = clamp(Math.min((b.clientWidth - 44) / 350, q.parentNode.clientHeight / 250), .9, 2); q.style.zoom = z; while (z > .72 && q.scrollHeight > q.clientHeight + 1) { z *= .95; q.style.zoom = z; }
  }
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
  const COLS = ['#ffe08a', '#f3f6ef', '#a9e3b4', '#ffa593', '#a6cdea']; // chalk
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
    for (const [c, ww, off] of [['#151a18', w + 5, 0], [col || '#e4f2e3', w, 0]]) { g.strokeStyle = c; g.lineWidth = ww; for (let i = 0; i < o; i++) { const s = (i - (o - 1) / 2) * gap, mx = (x1 + x2) / 2 + nx * (s + bend), my = (y1 + y2) / 2 + ny * (s + bend); g.beginPath(); g.moveTo(x1 + nx * s, y1 + ny * s); g.quadraticCurveTo(mx + nx * 0, my, x2 + nx * s, y2 + ny * s); g.stroke(); } } }
  function ball(x, y, r, el, o = {}) {
    const e = EL[el]; g.save(); g.translate(x, y); if (o.sp > 60) { const a = Math.atan2(o.vy, o.vx), k = Math.min(.22, o.sp / 5200); g.rotate(a); g.scale(1 + k, 1 - k); g.rotate(-a); }
    g.beginPath(); g.arc(0, 0, r + (r < 12 ? 1.5 : 3), 0, 7); g.fillStyle = o.bad ? '#ff6b57' : '#e4f2e3'; g.fill(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = e.col; g.fill(); g.save(); g.clip();
    g.fillStyle = '#0000002b'; g.beginPath(); g.arc(0, 0, r + 1, 0, 7); g.closePath(); g.moveTo(-r * .16 + r * 1.02, -r * .24); g.arc(-r * .16, -r * .24, r * 1.02, 0, 2 * Math.PI); g.closePath(); g.fill('evenodd'); g.restore();
    g.fillStyle = '#ffffff8c'; g.beginPath(); g.ellipse(-r * .42, -r * .56, r * .3, r * .15, -.6, 0, 7); g.fill();
    if (r < 7) return g.restore(); g.fillStyle = e.dark ? '#16211d' : '#fff'; g.font = `400 ${r * (el.length > 1 ? .92 : 1.08)}px "Paytone One",Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(el, 0, r * .08); g.restore();
  }
  function dots(x, y, a, r, n, col) { const px = Math.cos(a), py = Math.sin(a), s = clamp(L * .055, 3.2, 5), k = n > 1 ? s * 1.55 : 0; for (const [c, q] of [['#151a18', s + 2], [col || '#ffd02e', s]]) { g.fillStyle = c; [-k, k].slice(0, n).forEach(d => { g.beginPath(); g.arc(x + px * r - py * d, y + py * r + px * d, q, 0, 7); g.fill(); }); } }
  const TAG = { room: ['#ffb020', '#16211d', '#fff3d6'], full: ['#74460a', '#ffe9b8', '#e9b44c'], over: ['#ff6b57', '#16211d', '#fff'], p: ['#e0432f', '#fff', '#ffc7bd'], n: ['#c3cfc8', '#16211d', '#fff'], num: ['#171d1b', '#e4f2e3', '#c9ecd6'] };
  function tag(x, y, t, kind, f = 14, al = 'center') { const [bg, fg, line_] = TAG[kind]; t = String(t); g.font = `900 ${f}px Nunito,sans-serif`; const w = Math.max(f * 1.5, g.measureText(t).width + f * .75), h = f * 1.42; if (al === 'left') x += w / 2; if (al === 'right') x -= w / 2; g.fillStyle = bg; g.strokeStyle = line_; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - h / 2, w, h, h / 2) : g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); return w; }
  function pill(x, y, t, bg, fgc, f = 15) { g.font = `900 ${f}px Nunito,sans-serif`; const w = g.measureText(t).width + 14; g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - f * .78, w, f * 1.56, f * .6) : g.rect(x - w / 2, y - f * .78, w, f * 1.56); g.fill(); g.fillStyle = fgc; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); }
  function arc(cx, cy, a0, a1, r, txt, hot) { const d = norm(a1 - a0); g.strokeStyle = hot ? '#ffd02e' : '#ffe9a0'; g.lineWidth = 4; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, r, a0, a0 + d, d < 0); g.stroke(); if (txt) { const m = a0 + d / 2; pill(cx + Math.cos(m) * (r + 20), cy + Math.sin(m) * (r + 20), txt, '#171d1be6', '#ffe9a0', 15); } }
  const dirT = (c, m) => Math.atan2(by(m).ty - by(c).ty, by(m).tx - by(c).tx);
  const nice = v => { const t = G.real.find(r => Math.abs(r - v) < .3); return (t || Math.round(v)) + '°'; };
  function sideArcs(c, a, others) { // angles to the neighbors on either side of direction a
    const ds = others.map(o => norm(o - a)).sort((x, y) => x - y); if (!ds.length) return; const pos = ds.filter(d => d >= 0), neg = ds.filter(d => d < 0), pick = []; if (pos.length) pick.push(pos[0]); if (neg.length) pick.push(neg[neg.length - 1]); if (pick.length === 1 && ds.length > 1) pick.push(pick[0] > 0 ? ds[ds.length - 1] : ds[0]);
    [...new Set(pick)].forEach((d, i) => { if (Math.abs(d) > .12) arc(c.x, c.y, a, a + d, rad(c.el) + 11 + i * 5, nice(Math.abs(d) / RAD)); });
  }

  let last = 0, T = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!G || $('play').hidden) return; if (document.hidden) return; T += dt; const still = calm();
    if (sayT > 0 && (sayT -= dt) <= 0) say('');
    /* clocks */
    const p = G.phs[G.pi], open = document.querySelector('dialog[open]');
    if (G.mode === 'rush') { // he brings the next pill
      if (!open) G.drop += dt; const k = Math.min(1, G.drop / (G.every * Math.max(.4, Math.pow(.96, G.solved)))); SLUG.crawl(k, { go: !open, flag: 'Next pill' });
      if (k >= 1) { G.drop = 0; G.queue.push(draw()); tube(); SFX.play('drop'); if (G.queue.length > G.cap) return finish(true); } }
    else if (!racing()) SLUG.rest();
    else { // he races you for the speed bonus. The clock stops while you read an explanation.
      const on = !open && !!p && !busy && !G.won; if (on) G.clock += dt; const n = speed(), late = G.clock >= G.capT;
      if (late && !G.nap) { const z = zoneC(); SLUG.mood('nap'); SFX.play('slug'); pops.push({ x: z.x, y: Z.y + Z.h - 34, t: 0, s: 'Dr. Slug got there first', sm: 1 }); } G.nap = late; SLUG.crawl(Math.min(1, G.clock / G.capT), { go: on && !late, flag: late ? 'No bonus' : DESK.matches ? `+${n} speed bonus` : `+${n}` }); }
    /* physics */
    B.atoms.forEach(a => { const n = 3, h = dt / n, held = D && D.ids && D.ids.has(a.id); for (let i = 0; i < n; i++) { const k = held ? 620 : 210, c = held ? 34 : still ? 29 : 12.5; a.vx += ((a.tx - a.x) * k - a.vx * c) * h; a.vy += ((a.ty - a.y) * k - a.vy * c) * h; a.x += a.vx * h; a.y += a.vy * h; a.sv += ((1 - a.s) * 260 - a.sv * (still ? 32 : 13)) * h; a.s += a.sv * h; } a.sh = Math.max(0, a.sh - dt * 1.8); if (a.bad > 0) a.bad -= dt; a.al += ((a.hide ? 0 : 1) - a.al) * Math.min(1, dt * 9); });
    B.bonds.forEach(b => b.pl = Math.max(0, (b.pl || 0) - dt * 1.5));
    if (A && A.to !== undefined) { A.tt = Math.min(1, A.tt + dt * 1.3); const e = 1 - Math.pow(1 - A.tt, 3); setTh(A.from + (A.to - A.from) * e); }
    if (arcs && (arcs.t -= dt) <= 0) arcs = null;
    /* paint */
    g.setTransform(PR * K, 0, 0, PR * K, 0, 0); g.clearRect(0, 0, W, H);
    if (M3) draw3(dt); else { if (G.card && G.card.eq) drawEq(dt, still); if (G.card && G.card.wave) drawWave(still); if (p && p.k === 'count') drawCount(); draw2(still); if (G.card && G.card.scene) SCENES.draw[G.card.scene](api(dt, p, still)); }
    for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt * 2.4; if (r.t >= 1) { ripples.splice(i, 1); continue; } g.globalAlpha = 1 - r.t; g.strokeStyle = '#ffd02e'; g.lineWidth = 6 * (1 - r.t) + 1; g.beginPath(); g.arc(r.x, r.y, 20 + r.t * 46, 0, 7); g.stroke(); g.globalAlpha = 1; }
    fx = fx.filter(f => (f.t += dt) < f.l); fx.forEach(f => { f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = 1 - f.t / f.l; g.fillStyle = f.c; g.save(); g.translate(f.x, f.y); g.rotate(f.a + f.t * 6); g.fillRect(-f.r * .8, -f.r * .3, f.r * 1.6, f.r * .6); g.restore(); }); g.globalAlpha = 1;
    pops = pops.filter(f => (f.t += dt) < 1.5); pops.forEach(f => { if (f.t < 0) return; const k = Math.min(1, f.t * 5), sc = still ? 1 : k < 1 ? k * 1.2 : 1 + .2 * Math.max(0, 1 - (f.t - .2) * 6); g.globalAlpha = f.t > 1.1 ? (1.5 - f.t) / .4 : 1; const fs = f.big ? 32 : f.sm ? 17 : 25; g.save(); g.font = `400 ${fs}px "Paytone One",Nunito,sans-serif`; const hw = g.measureText(f.s).width / 2 + 8; g.translate(clamp(f.x, hw, W - hw), f.y - f.t * 34); g.scale(sc, sc); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#151a18'; g.strokeText(f.s, 0, 0); g.fillStyle = f.big ? '#ffd02e' : '#fff'; g.fillText(f.s, 0, 0); g.restore(); }); g.globalAlpha = 1;
  }

  function draw2(still) {
    const wob = a => still ? [0, 0] : [Math.sin(T * 1.5 + a.ph) * 1.8 + (a.sh ? Math.sin(T * 60) * 7 * a.sh : 0), Math.cos(T * 1.2 + a.ph * 2) * 2], P = {}; B.atoms.forEach(a => { const w = wob(a); P[a.id] = { x: a.x + w[0], y: a.y + w[1], el: a.el }; });
    if (A) { const c = P[A.c.id], R = A.R; g.strokeStyle = '#e4f2e330'; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, R, 0, 7); g.stroke(); for (let i = 0; i < 36; i++) { const a = A.bb + i * 10 * RAD, r = i % 3 ? 5 : 10; line(c.x + Math.cos(a) * (R - r), c.y + Math.sin(a) * (R - r), c.x + Math.cos(a) * (R + r), c.y + Math.sin(a) * (R + r)); }
      A.lobes.forEach(l => { const a = Math.atan2(l.p[1] - A.c.ty, l.p[0] - A.c.tx), k = R * .78 * (still ? 1 : 1 + .05 * Math.sin(T * 5 + l.x * 3)) * clamp(Math.hypot(l.x, l.y), .7, 1); g.save(); g.translate(c.x, c.y); g.rotate(a); g.fillStyle = l.z < -.2 ? '#ffd02e2e' : '#ffd02e59'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(k * .5, -k * .62, k * 1.15, -k * .5, k * 1.15, 0); g.bezierCurveTo(k * 1.15, k * .5, k * .5, k * .62, 0, 0); g.fill(); g.restore(); dots(c.x, c.y, a, k * .82, A.odd ? 1 : 2); });
      { const mv = A.mv === 'a', o = mv ? A.bb : A.aa, sd = (norm(A.aa - A.bb) < 0 ? -1 : 1) * (mv ? 1 : -1), now = th(), ball0 = P[A[A.mv].id]; A.mags.forEach(m => { const a = o + sd * m.t * RAD, x = c.x + Math.cos(a) * R, y = c.y + Math.sin(a) * R, gap = Math.abs(now - m.t);
        if (m.main) { const k = still ? 1 : 1 + .12 * Math.sin(T * 5); g.fillStyle = '#ffd02e33'; g.beginPath(); g.arc(x, y, 36 * k, 0, 7); g.fill(); g.fillStyle = '#ffd02e66'; g.beginPath(); g.arc(x, y, 22 * k, 0, 7); g.fill(); if (gap > 1 && gap < 34) { g.strokeStyle = '#ffd02e'; g.lineWidth = 3; g.lineCap = 'round'; g.setLineDash([3, 9]); g.lineDashOffset = -T * 50; [-9, 0, 9].forEach(f => { g.globalAlpha = 1 - gap / 38; line(ball0.x - Math.sin(a) * 0 + Math.cos(a) * f, ball0.y + Math.sin(a) * f, x + Math.cos(a) * f, y + Math.sin(a) * f); }); g.setLineDash([]); g.globalAlpha = 1; } }
        else if (m.lab) { g.fillStyle = '#c9ecd6'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
        if (m.lab) pill(clamp(c.x + Math.cos(a) * (R + 28), 32, W - 32), c.y + Math.sin(a) * (R + 28), m.lab, m.main ? '#ffd02e' : '#171d1bc7', m.main ? '#16211d' : '#c9ecd6', 14); }); if (A.pop) { A.pop = 0; click(ball0.x, ball0.y); } } }
    { const ph = G.phs[G.pi], R = L * .52; if (ph && ph.t === 'pick') { g.fillStyle = '#ffd02e8c'; B.atoms.forEach(a => { if (!a.sel) return; const p = P[a.id]; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.fill(); nbs(a.id).forEach(n => { const q = by(n.id); if (q.sel && q.id > a.id) { g.strokeStyle = '#ffd02e8c'; g.lineWidth = R * 1.1; g.lineCap = 'butt'; line(p.x, p.y, P[q.id].x, P[q.id].y); } }); }); }
      if (ph && ph.bond && B.atoms[ph.bond[0]]) { const p = P[B.atoms[ph.bond[0]].id], q = P[B.atoms[ph.bond[1]].id]; g.strokeStyle = '#ffd02e'; g.globalAlpha = still ? .6 : .5 + .25 * Math.sin(T * 5); g.lineWidth = L * .5; g.lineCap = 'round'; line(p.x, p.y, q.x, q.y); g.globalAlpha = 1; }
      if (G.card && G.card.glue && G.glued) { const p = P[B.atoms[G.card.glue[0]].id], q = P[B.atoms[G.card.glue[1]].id]; g.strokeStyle = '#ffd02e'; g.lineWidth = 6; g.lineCap = 'round'; g.setLineDash([2, 12]); g.lineDashOffset = -T * 30; line(p.x, p.y, q.x, q.y); g.setLineDash([]); } }
    /* bonds */
    B.bonds.forEach(b => { const p = P[b.a], q = P[b.b], a = by(b.a), z = by(b.b); if (!p || !q) return; const al = Math.min(a.al, z.al); if (al < .03) return; g.globalAlpha = al; const w = G.card && G.card.line ? clamp(L * .1, 3, 5) : clamp(L * .085, 3.5, 8), o = A && A.others.find(o => o.at === a || o.at === z);
      if (A && o && o.at !== A.c && Math.abs(o.z) > .2) { const c = P[A.c.id], e = P[o.at.id], dx = e.x - c.x, dy = e.y - c.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; g.fillStyle = '#e4f2e3'; g.strokeStyle = '#e4f2e3'; if (o.z > 0) { g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(e.x + nx * 11, e.y + ny * 11); g.lineTo(e.x - nx * 11, e.y - ny * 11); g.fill(); } else { g.lineWidth = 4; g.lineCap = 'butt'; for (let i = 3; i < 10; i++) { const k = i / 10, h = 11 * k; line(c.x + dx * k + nx * h, c.y + dy * k + ny * h, c.x + dx * k - nx * h, c.y + dy * k - ny * h); } } }
      else rods(p.x, p.y, q.x, q.y, b.o, w, still ? 0 : Math.sin(T * 34) * 13 * b.pl * b.pl); g.globalAlpha = 1; });
    /* tentative bond and live angles */
    if (D && D.mags && D.mags.st > 1 && D.at) { const o = P[D.at.id]; if (o) D.mags.c.forEach(c => { const x = o.x + L * Math.cos(c), y = o.y + L * Math.sin(c); g.fillStyle = '#ffd02e2e'; g.beginPath(); g.arc(x, y, D.mags.r, 0, 7); g.fill(); g.strokeStyle = '#ffd02e'; g.lineWidth = 2.5; g.setLineDash([6, 6]); g.lineDashOffset = -T * 20; g.stroke(); g.setLineDash([]); }); }
    if (D && D.tent && by(D.tent.o.id)) { const m = P[D.tent.m.id], o = P[D.tent.o.id], bend = still ? 0 : Math.sin(T * 22) * 6; g.setLineDash([11, 9]); g.lineDashOffset = -T * 60; g.strokeStyle = '#ffd02e'; g.lineWidth = 6; g.lineCap = 'round'; const mx = (m.x + o.x) / 2, my = (m.y + o.y) / 2, l = Math.hypot(m.x - o.x, m.y - o.y) || 1; g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo(mx - (m.y - o.y) / l * bend, my + (m.x - o.x) / l * bend, m.x, m.y); g.stroke(); g.setLineDash([]);
      if (G.tier.live) sideArcs(o, Math.atan2(D.tent.m.ty - D.tent.o.ty, D.tent.m.tx - D.tent.o.tx), nbs(D.tent.o.id).map(n => dirT(D.tent.o.id, n.id))); }
    else { const src = D && D.hold ? { c: D.hold.id, m: D.a.id } : arcs; if (src && G.tier.live && P[src.c] && P[src.m] && !A) { const o = P[src.c], m = P[src.m]; g.globalAlpha = arcs === src ? Math.min(1, arcs.t * 2) : 1; sideArcs(o, dirT(src.c, src.m), nbs(src.c).filter(n => n.id !== src.m).map(n => dirT(src.c, n.id))); g.globalAlpha = 1; } }
    if (A) { const c = P[A.c.id]; g.globalAlpha = .28; g.fillStyle = '#ffd02e'; g.beginPath(); g.moveTo(c.x, c.y); g.arc(c.x, c.y, A.R * .56, A.aa, A.aa + norm(A.bb - A.aa), norm(A.bb - A.aa) < 0); g.fill(); g.globalAlpha = 1; arc(c.x, c.y, A.aa, A.bb, A.R * .56, '', 1); }
    /* atoms */
    const az = A ? A.R * .235 / (L * .375) : 1; const order = B.atoms.slice().sort((a, b) => (D && D.a === a ? 1 : 0) - (D && D.a === b ? 1 : 0));
    order.forEach(a => { if (a.al < .03) return; const p = P[a.id], r = rad(a.el) * Math.max(.05, a.s) * az; g.globalAlpha = a.al; const ph = G.phs[G.pi];
      if (ring !== null && a.fi === ring && !A) { g.strokeStyle = '#ffd02e'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, r + 11 + (still ? 0 : Math.sin(T * 5) * 2.5), 0, 7); g.stroke(); }
      if (!A || (a !== A.c)) { const list = nbs(a.id).map(n => Math.atan2(P[n.id].y - p.y, P[n.id].x - p.x)); if (D && D.tent && D.tent.o.id === a.id) list.push(Math.atan2(P[D.tent.m.id].y - p.y, P[D.tent.m.id].x - p.x));
        let pairs = a.lp, one = a.rad; if (a.held) { const v = EL[a.el].v, slots = Math.min(4, v), dbl = Math.max(0, v - 4); pairSpots(list, slots).forEach((t, i) => dots(p.x, p.y, t, r + 10, i < dbl ? 2 : 1, '#e4f2e3')); pairs = one = 0; }
        if (pairs + one && !A) pairSpots(list, pairs + one).forEach((t, i) => dots(p.x, p.y, t + (still ? 0 : Math.sin(T * 2.2 + a.ph + i) * .05), r + (L < 40 ? 7 : 10), i < pairs ? 2 : 1)); }
      if (D && D.over === a) { g.strokeStyle = '#ffd02e'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, r + 9, 0, 7); g.stroke(); }
      if (G.card && G.card.line && a.el === 'C') { if (ph && ph.t === 'hyd') { if (a.hc) pill(p.x, p.y, 'CH' + (a.hc > 1 ? '₂₃'[a.hc - 2] : ''), a.bad > 0 ? '#ff6b57' : '#f6f7f0', '#16211d', 15); else { g.fillStyle = a.bad > 0 ? '#ff6b57' : '#171d1b'; g.strokeStyle = '#ffd02e'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fill(); g.stroke(); } } g.globalAlpha = 1; return; }
      ball(p.x, p.y, r, a.el, { vx: a.vx, vy: a.vy, sp: still ? 0 : Math.hypot(a.vx, a.vy), bad: a.bad > 0 });
      if ((numbered(ph) || a.held && has('lone')) && !(G.card && a.el === 'H')) { const list = nbs(a.id).map(n => Math.atan2(by(n.id).ty - a.ty, by(n.id).tx - a.tx)), dl = a.lp + a.rad ? pairSpots(list, a.lp + a.rad) : [], n = a.held ? EL[a.el].v : around(a), t = a.held ? Math.PI / 4 : freeSide(a, [...list, ...dl]), q = r + clamp(r * .1, 2, 5); tag(p.x + Math.cos(t) * q, p.y + Math.sin(t) * q, n, a.held ? 'room' : fullness(a, n), clamp(r * .52, 11, 15)); }
      if (a.q) pill(p.x + r * .85, p.y - r * .85, a.q > 0 ? '+' : '−', '#ffd02e', '#16211d', 18); if (ph && ph.k === 'charge' && (!G.card || ph.tags) && !busyHide()) { const t = C.sign(a.fc); pill(p.x + r * .85, p.y - r * .85, t, a.fc ? '#ffd02e' : '#171d1b', a.fc ? '#16211d' : '#c9ecd6', 16); } g.globalAlpha = 1; });
    { const ph = G.phs[G.pi], told = ph && (ph.f !== undefined || G.hinted || G.tier.counts || G.tries), mid2 = b => [(P[b.a].x + P[b.b].x) / 2, (P[b.a].y + P[b.b].y) / 2];
      if (ph && ph.quiz && !A && told && /^(shape|hybrid|angle)$/.test(ph.k) && ring !== null) { const a = B.atoms.find(x => x.fi === ring); if (a) { // number the regions around the circled atom
        const p = P[a.id], N = nbs(a.id), list = N.map(n => Math.atan2(P[n.id].y - p.y, P[n.id].x - p.x)), r = rad(a.el); let k = 0; N.forEach((n, i) => { const d = Math.hypot(P[n.id].x - p.x, P[n.id].y - p.y); tag(p.x + Math.cos(list[i]) * d * .5, p.y + Math.sin(list[i]) * d * .5, ++k, 'num', 13); }); const more = a.lp + a.rad + (a.nh || 0); if (more) pairSpots(list, more).forEach((t, i) => tag(p.x + Math.cos(t) * (r + 27), p.y + Math.sin(t) * (r + 27), i < a.lp + a.rad ? ++k : `${++k} H`, 'num', 13)); } }
      if (ph && ph.whole && (ph.f !== undefined || G.hinted)) { let k = 0; B.bonds.forEach(b => { const [x, y] = mid2(b); tag(x, y, ++k, 'num', 13); if (b.o > 1) tag(x + 15, y + 15, b.o > 2 ? '+2 pi' : '+1 pi', 'room', 11); }); }
      if (ph && ph.t === 'smash' && G.tier.gauge && !busy) B.bonds.forEach(b => { const [x, y] = mid2(b); tag(x, y, G.card.price(b.src), 'num', 13); });
      if (G.card && G.card.en && ph && (G.pi > 0 || ph.f !== undefined) && ph.t !== 'rank') B.atoms.forEach(a => { const p = P[a.id], r = rad(a.el), t = freeSide(a, [...nbs(a.id).map(n => Math.atan2(by(n.id).ty - a.ty, by(n.id).tx - a.tx)), ...(a.lp ? pairSpots(nbs(a.id).map(n => Math.atan2(by(n.id).ty - a.ty, by(n.id).tx - a.tx)), a.lp) : [])]); tag(p.x + Math.cos(t) * (r + 6), p.y + Math.sin(t) * (r + 6), G.card.en[a.fi], G.card.en[a.fi] === 'δ−' ? 'room' : 'num', 14); }); }
    if (D && D.overB) { const p = P[D.overB.a], q = P[D.overB.b]; g.strokeStyle = '#ffd02e8c'; g.lineWidth = L * .45; g.lineCap = 'round'; line(p.x, p.y, q.x, q.y); }
    orbitals(P);
    if (D && (D.t === 'pair' || D.t === 'one')) { g.fillStyle = '#e4f2e3'; g.beginPath(); g.arc(D.x, D.y, 18, 0, 7); g.fill(); dots(D.x, D.y, Math.PI / 2, 0, D.t === 'pair' ? 2 : 1, '#16211d'); }
  }
  const busyHide = () => false;
  function draw3(dt) {
    const m = M3, z = zoneC(); m.t += dt; if (D && D.t === 'spin') m.hold = .5; else if (m.hold > 0) m.hold -= dt; else { if (!S.calm) m.ry += dt * 2 * Math.PI / 7; m.rx += (-.35 - m.rx) * Math.min(1, dt * 2.5); } const pop = calm() ? 1 : 1 + 1.1 * Math.exp(-m.t * 6) * -Math.cos(m.t * 14), sc = Math.min(z.w, z.h * 1.1) * .43 / (m.size + .25) * clamp(pop, .05, 1.4), cy = Math.cos(m.ry), sy = Math.sin(m.ry), cx = Math.cos(m.rx), sx = Math.sin(m.rx);
    const R3 = v => { const x = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy; return [x, v[1] * cx - z1 * sx, v[1] * sx + z1 * cx]; }, P = m.pos.map(R3), X = p => z.x + p[0] * sc, Y = p => z.y + 6 - p[1] * sc, r3 = (el, p) => sc * (el === 'H' ? .24 : .33) * (1 + p[2] * .07), it = [];
    m.bonds.forEach(b => { const p = P[b.a], q = P[b.b]; const d = C.V.unit(C.V.sub(q, p)), e = i => m.atoms[i].el === 'H' ? .2 : .29, p1 = C.V.add(p, C.V.mul(d, e(b.a))), q1 = C.V.sub(q, C.V.mul(d, e(b.b))); it.push({ z: (p[2] + q[2]) / 2, f: () => rods(X(p1), Y(p1), X(q1), Y(q1), b.o, clamp(sc * .085, 2, 9), 0, (p[2] + q[2]) / 2 < -.25 ? '#a9c6b4' : '#e4f2e3') }); });
    m.atoms.forEach((a, i) => it.push({ z: P[i][2], f: () => ball(X(P[i]), Y(P[i]), r3(a.el, P[i]), a.el) }));
    m.lobes.forEach(l => { if (C.nb(m, l.i).length < 2 && m.atoms.length > 2) return; const v = R3(l.v), p = P[l.i]; it.push({ z: p[2] + v[2] * .5, f: () => { const x = X(p), y = Y(p), a = Math.atan2(-v[1], v[0]), k = sc * .74 * Math.max(.45, Math.hypot(v[0], v[1])); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = v[2] < 0 ? '#ffd02e3b' : '#ffd02e66'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(k * .5, -k * .6, k * 1.15, -k * .5, k * 1.15, 0); g.bezierCurveTo(k * 1.15, k * .5, k * .5, k * .6, 0, 0); g.fill(); g.restore(); dots(x, y, a, k * .85, m.atoms[l.i].rad ? 1 : 2); } }); });
    it.sort((a, b) => a.z - b.z).forEach(o => o.f());
  }

  paintSound(); paintMap(); SAVE.ui({ S, $, paint: () => { if (!$('map').hidden) paintMap(); paintSound(); } }); if (document.fonts) document.fonts.load('400 20px "Paytone One"').catch(() => {}); requestAnimationFrame(frame);
}
