/* Match up: tap a word, then tap what goes with it. No timer. A pair you miss tells you what it was, and comes back before the end.
     MATCH.open({ deck })     a deck from facts.js, or no deck for the list of them
     MATCH.pick(deck, know, n)   which pairs a round asks: the ones you know least first
   What you know is kept in the save as S.match[deck][word] = 0 to 3, one step up for each time you get it right the first time, back to 0 for a miss. */
(function (root) {
  const F = root.FACTS.slice().sort((a, b) => a.ch - b.ch), shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, ROUND = 10, SEEN = 5;
  const find = id => F.find(d => d.id === id), forLevel = lv => F.filter(d => d.levels.includes(lv)).sort((a, b) => a.levels.length - b.levels.length), box = (know, d, t) => ((know || {})[d] || {})[t] || 0;
  const pick = (d, know, n = ROUND) => shuffle(d.pairs).sort((a, b) => box(know, d.id, a[0]) - box(know, d.id, b[0])).slice(0, n).map(([t, m]) => ({ d: d.id, t, m }));
  /* The shakiest pairs from decks you've started, or from the first few if you haven't. */
  const mixed = (know, n = 12) => { const on = F.filter(d => know && know[d.id]); return shuffle((on.length > 1 ? on : F.slice(0, 6)).flatMap(d => d.pairs.map(([t, m]) => ({ d: d.id, t, m })))).sort((a, b) => box(know, a.d, a.t) - box(know, b.d, b.t)).slice(0, n); };
  const clash = (p, on) => on.some(q => q.t === p.t || q.m === p.m); // two pairs that share a word or a meaning can't be up together
  function deal(queue, on, n) { const out = []; for (let i = 0; i < queue.length && out.length < n;) { if (clash(queue[i], [...on, ...out])) i++; else out.push(...queue.splice(i, 1)); } return out; }

  let H = null, R = null; const $ = id => document.getElementById(id), esc = t => t.replace(/</g, '&lt;');
  const know = d => { const S = H.S; S.match = S.match || {}; return S.match[d] = S.match[d] || {}; }, count = d => d.pairs.filter(([t]) => box(H.S.match, d.id, t) > 1).length;
  function menu() {
    const N = root.NEXT ? root.NEXT.match(H.S) : {}; R = null; $('mmIn').innerHTML = `<div class="mmTop"><h2 id="mmT">Match up</h2><button class="mmX" id="mmClose" aria-label="Close">✕</button></div><p>Tap a word, then what goes with it. No timer. Pairs you miss come back.</p>${N.deck ? `<button class="big" id="mmNx"><span>Next for you: ${N.name}</span><small>${N.why}</small></button>` : ''}<button class="big${N.deck ? ' alt' : ''}" id="mmMix">Mix them: what you know least</button><ul class="mmD">${F.map(d => { const n = count(d), all = d.pairs.length; return `<li><button data-d="${d.id}"><b>${d.name}</b><small>Chapter ${d.ch}</small><span class="mmB" role="img" aria-label="${n} of ${all} known"><i style="width:${Math.round(100 * n / all)}%"></i></span><em>${n} of ${all}</em></button></li>`; }).join('')}</ul>`;
    $('mmClose').onclick = shut; if (N.deck) $('mmNx').onclick = () => deck(N.deck); $('mmMix').onclick = () => begin(mixed(H.S.match), 'A mix', null); $('mmIn').querySelectorAll('[data-d]').forEach(b => { b.onclick = () => deck(b.dataset.d); }); $('match').scrollTop = 0;
  }
  const deck = id => { const d = find(id); begin(pick(d, H.S.match), d.name, id); };
  const shut = () => { if ($('match').open) $('match').close(); };
  function begin(pairs, name, id) {
    R = { all: pairs.slice(), queue: pairs.slice(), name, id, L: Array(SEEN).fill(null), M: Array(SEEN).fill(null), left: pairs.length, done: 0, miss: {}, run: 0, a: null, b: null, busy: 0, pops: 0 }; fill(1);
    $('mmIn').innerHTML = `<div class="mmTop"><h2 id="mmT">${name}</h2><button class="mmX" id="mmClose" aria-label="Close">✕</button></div><div class="mmBar" role="img" id="mmBar"><i></i></div><div class="mmG" id="mmG"></div><p id="mmSay" role="status">Tap a word, then what goes with it.</p>`; $('mmClose').onclick = shut; paint(); $('match').scrollTop = 0;
  }
  /* New pairs drop in two at a time, so a new word and its meaning never arrive alone together. */
  function fill(first) {
    const on = R.L.filter(Boolean), open = R.L.filter(x => !x).length; if (!first && open < 2 && R.queue.length) return; const got = deal(R.queue, on, open), l = shuffle(R.L.map((x, i) => x ? -1 : i).filter(i => i >= 0)), m = shuffle(R.M.map((x, i) => x ? -1 : i).filter(i => i >= 0));
    if (!first && got.length === 1 && on.length && R.queue.length) { R.queue.unshift(...got); return; } got.forEach((p, k) => { R.L[l[k]] = { p, new: 1 }; R.M[m[k]] = { p, new: 1 }; });
  }
  function paint() {
    const g = $('mmG'); if (!g) return; const cell = (x, i, s) => x ? `<button class="mm mm${s}${s === 'L' && /[^ ]{13}/.test(x.p.t) ? ' sm' : ''}${x.new ? ' in' : ''}${(s === 'L' ? R.a : R.b) === i ? ' on' : ''}" data-s="${s}" data-i="${i}" aria-pressed="${(s === 'L' ? R.a : R.b) === i}" style="--d:${i * 45}ms"><kbd>${s === 'L' ? i + 1 : 'ABCDE'[i]}</kbd><span>${esc(s === 'L' ? x.p.t : x.p.m)}</span></button>` : '<span class="mmO"></span>';
    g.innerHTML = R.L.map((x, i) => cell(x, i, 'L') + cell(R.M[i], i, 'M')).join(''); [...R.L, ...R.M].forEach(x => { if (x) x.new = 0; }); g.querySelectorAll('button').forEach(b => { b.onclick = () => tap(b.dataset.s, +b.dataset.i); }); const f = R.done / (R.done + R.left); $('mmBar').firstElementChild.style.width = 100 * f + '%'; $('mmBar').setAttribute('aria-label', `${R.done} cleared, ${R.left} to go`);
  }
  const say = (t, bad) => { const e = $('mmSay'); if (e) { e.textContent = t; e.className = bad ? 'bad' : ''; } };
  function tap(s, i) {
    if (!R || R.busy || !(s === 'L' ? R.L : R.M)[i]) return; const k = s === 'L' ? 'a' : 'b'; R[k] = R[k] === i ? null : i; H.sfx('tap'); const at = (s2, j) => $('mmG').querySelector(`[data-s="${s2}"][data-i="${j}"]`); $('mmG').querySelectorAll('button').forEach(b => { const on = (b.dataset.s === 'L' ? R.a : R.b) === +b.dataset.i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (R.a === null || R.b === null) return; const p = R.L[R.a].p, q = R.M[R.b].p, A = at('L', R.a), B = at('M', R.b); R.busy = 1;
    if (p === q) { const clean = !R.miss[p.d + p.t], K = know(p.d); K[p.t] = clean ? Math.min(3, (K[p.t] || 0) + 1) : 1; H.save(); R.done++; R.left--; R.run++; [A, B].forEach(b => b.classList.add('y')); H.sfx('good', Math.min(6, R.run)); say(R.run > 2 ? `${R.run} in a row!` : `${p.t}: ${p.m[0].toLowerCase() === p.m[0] ? p.m : p.m[0].toLowerCase() + p.m.slice(1)}`.replace(/: (na⁺|pV|q =|p₁|m₁|π)/, (_, x) => ': ' + { 'na⁺': 'Na⁺', pV: 'PV', 'q =': 'q =', 'p₁': 'P₁', 'm₁': 'M₁', 'π': 'Π' }[x]));
      R.L[R.a] = null; R.M[R.b] = null; R.a = R.b = null; setTimeout(() => { if (!R) return; R.busy = 0; fill(); paint(); if (!R.left) end(); }, H.calm() ? 260 : 420); return; }
    const key = p.d + p.t, K = know(p.d); if (!R.miss[key]) { R.miss[key] = p; R.queue.push(p2(p)); R.left++; } K[p.t] = 0; H.save(); R.run = 0; [A, B].forEach(b => b.classList.add('x')); H.sfx('bad'); say(`Not that one. “${q.m}” goes with ${q.t}.`, 1); setTimeout(() => { if (!R) return; R.a = R.b = null; R.busy = 0; paint(); }, 900);
  }
  const p2 = p => ({ ...p }); // the same pair again, later on
  function end() {
    const M = Object.values(R.miss), n = R.all.length, ok = n - M.length, r = R; H.sfx(ok === n ? 'win' : 'good', 3); H.nudge(); const lv = H.level;
    $('mmIn').innerHTML = `<div class="mmTop"><h2 id="mmT">${ok === n ? 'Every one!' : `${ok} of ${n} the first time`}</h2><button class="mmX" id="mmClose" aria-label="Close">✕</button></div><svg id="mmSlug" viewBox="0 0 200 180" aria-hidden="true"></svg>${M.length ? `<h3>Look at these once more</h3><dl class="mmR">${M.map(p => `<div><dt>${esc(p.t)}</dt><dd>${esc(p.m)}</dd></div>`).join('')}</dl>` : `<p>${r.id ? `You know ${count(find(r.id))} of ${find(r.id).pairs.length} in this deck.` : 'All right the first time.'} A pair counts as known when you’ve got it right twice.</p>`}<div class="row"><button class="big alt" id="mmMenu">All decks</button><button class="big" id="mmAgain">${r.id ? 'Another round' : 'Mix again'}</button>${lv ? `<button class="big" id="mmLv">Play level ${lv.n}</button>` : ''}</div>`;
    root.POSE.hero($('mmSlug'), ok === n ? 'cheer' : 'thumbsup', { loops: ok === n ? 3 : 1 }); $('mmClose').onclick = shut; $('mmMenu').onclick = menu; $('mmAgain').onclick = () => r.id ? deck(r.id) : begin(mixed(H.S.match), 'A mix', null); if (lv) $('mmLv').onclick = () => { shut(); H.play(lv); }; R = null; $('match').scrollTop = 0;
  }
  function open(o = {}) { H.level = o.level || null; const d = $('match'); if (o.deck) deck(o.deck); else if (o.pairs) begin(o.pairs, o.name, null); else menu(); if (!d.open) d.showModal(); }
  function init(h) {
    H = h; $('match').addEventListener('close', () => { R = null; if (H.closed) H.closed(); }); $('match').addEventListener('keydown', e => { if (!R || e.ctrlKey || e.metaKey || e.altKey) return; const n = '12345'.indexOf(e.key), m = 'abcde'.indexOf(e.key.toLowerCase()); if (e.key.length === 1 && n >= 0) tap('L', n); else if (e.key.length === 1 && m >= 0) tap('M', m); });
  }
  root.MATCH = { init, open, pick, mixed, deal, forLevel, find, SEEN };
})(globalThis);
