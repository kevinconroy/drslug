/* Links that open one thing in the game. The place is after the # so they work on GitHub Pages, and nothing after the # is sent to any server.
     #/level/lone                 a level's start card. ?mode=exam picks Exam
     #/level/lone/CO2             one question from that level
     #/level/gaslaw/gl.b1?n=k3x   the same, with the same numbers in it (n is the seed)
     #/question/CO2               one question, on its own
     #/round/lone/H2O,NH3,CO2     these questions, in this order. #/round/mix/... when they aren't from one level
     #/read/4.4   #/read/4        the quiz for a section, or for a chapter
     #/exam   #/exam/final/...    the practice exams, or one exact exam
     #/exam/m1   #/exam/m1/a?mode=exam   midterm 1, or version A of it (m1, m2 or f, then a, b or c)
     #/exam/m1/know   /lessons   /plan   /lesson/lewis     what to know by heart, the lessons, and one lesson
     #/exam/own                   the sheet you build yourself
     #/vsepr   #/vsepr/5          the tutorial on shapes, or one step of it
     #/match   #/match/ions       Match up, or one deck
     #/lewis  #/chain  #/test     the other ways to play
     #/save/K7QF-29TM-XWBA        pick up a save that's backed up online. An emailed link can have a few, with + between them
   A question's name in a link is its id with the awkward characters swapped (so:CO(g)|C(s) is so.CO_g~C_s). Old ids still work: js/ids.js says what they became.
   read() turns an address into { page, … } with real ids in it, or { page: 'lost' }. write() goes the other way. No page or game state here, so tests can run it. */
(function (root) {
  const D = () => root.DATA, now = (k, id) => root.IDS.now(k, id), slug = k => k.replace(/\|/g, '~').replace(/[:\/]/g, '.').replace(/\(([a-z0-9]+)\)/g, '_$1').replace(/\(/g, '_').replace(/\)/g, '').replace(/([+-])$/, '$1ion').replace(/\.$/, '.point'); // a link that ends in +, − or a dot can lose it on the way
  let NAMES = null; const names = () => { if (NAMES) return NAMES; NAMES = new Map(); const add = (s, k) => { if (!NAMES.has(s)) NAMES.set(s, k); }; const all = [...new Set([...Object.values(root.COACH.ALL).flatMap(i => i.keys), ...D().LEVELS.flatMap(l => [...l.pool, l.boss]), ...Object.keys(D().COMPOUNDS)])].filter(k => !k.startsWith('chain:'));
    all.forEach(k => add(slug(k), k)); Object.keys(root.IDS.MOVED.question).forEach(k => { const n = now('question', k); if (n) add(slug(k), n); }); [...NAMES].forEach(([s, k]) => add(s.toLowerCase(), k)); return NAMES; };
  const question = s => names().get(s) || names().get(String(s).toLowerCase()) || null, level = s => { const id = now('level', s), L = D().LEVELS; return L.find(l => l.id === id) || L.find(l => l.id === String(id).toLowerCase()) || (/^\d+$/.test(s) ? L.find(l => l.n === +s) : null) || null; }, section = s => { const n = now('section', s); return root.READ.SECTIONS.some(x => x.n === n) ? n : root.READ.SECTIONS.some(x => String(x.ch) === n) ? n : null; };
  const n36 = n => n ? n.toString(36) : '', seed = s => /^[0-9a-z]{1,7}$/.test(s || '') ? parseInt(s, 36) || 0 : 0, MOST = 20, LOST = { page: 'lost' };

  /* One question in a list: name, then its seed, then its level, joined by ! */
  const mcOut = ([a, b]) => a[0] === '@' ? `${a.slice(1)}_${slug(b)}` : `${a}_${b}`, mcIn = s => { const i = s.indexOf('_'), a = s.slice(0, i), b = s.slice(i + 1); if (i < 1) return null; if (/^\d/.test(a)) { const n = now('section', a), L = root.READ.ASK[n]; return L && L[+b] ? [n, +b] : null; } const k = question(b); return k ? ['@' + a, k, root.COACH.idea(k).id] : null; };
  const out = x => [x.key === 'mc' ? 'mc' : x.key.startsWith('set:') ? 'set.' + x.key.slice(4) : slug(x.key), n36(x.seed), x.lv || '', ...(x.mc ? x.mc.map(mcOut) : [])].join('!').replace(/!+$/, '');
  function into(t, lv) {
    const [k, n, l, ...rest] = t.split('!'), L = level(l || lv), key = k === 'mc' ? 'mc' : /^set\.\w+$/.test(k) ? 'set:' + k.slice(4) : question(k); if (!key) return null; const x = { key, seed: seed(n), lv: L ? L.id : '' }; if (key === 'mc') { x.mc = rest.map(mcIn).filter(Boolean); if (!x.mc.length) return null; } if (!/^(mc$|set:)/.test(key)) x.idea = root.COACH.idea(key, x.lv).id; else x.idea = ''; return x; }

  function read(hash) {
    const t = String(hash || '').replace(/^#?\/?/, ''); if (!t) return null; const [path, ask = ''] = t.split('?'), S = path.split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch (e) { return s; } }), Q = Object.fromEntries(ask.split('&').map(x => x.split('='))), [page, a, b, c] = S, mode = Q.mode === 'exam' || Q.mode === 'guided' ? Q.mode : '', n = seed(Q.n);
    if (page === 'level') { if (a === 'chain') return { page: 'chain' }; const L = level(a), q = b && question(b); if (!L) return q ? { page: 'question', q, n, mode } : LOST; return b ? q ? { page: 'level', lv: L.id, q, n, mode } : { page: 'level', lv: L.id, mode, lost: 1 } : { page: 'level', lv: L.id, mode }; } // a question that's gone still gets you to its level
    if (page === 'question' || page === 'q') { const q = question(a); return q ? { page: 'question', q, n, mode } : LOST; }
    if (page === 'read') { if (!a) return { page: 'read' }; const sec = section(a.replace(/^ch(apter)?-?/, '')), q = b && question(b); return sec ? { page: 'read', sec, mode, ...(q ? { q, n } : {}) } : LOST; }
    if (page === 'round') { const L = level(a), list = (b || '').split(',').slice(0, MOST).map(x => into(x, L && L.id)).filter(x => x && !/^(mc$|set:)/.test(x.key)); return list.length ? { page: 'round', lv: L ? L.id : '', list, mode } : LOST; }
    if (page === 'exam') { if (!a) return { page: 'exam' }; if (a === 'own') return { page: 'exam', own: 1 }; if (/^(m1|m2|f)$/.test(a)) return { page: 'exam', mock: a, ...(/^[abc]$/.test(b || '') ? { form: b, mode: mode || 'guided' } : /^(know|lessons|plan)$/.test(b || '') ? { view: b } : b === 'lesson' && /^[a-z0-9]{1,12}$/.test(c || '') ? { view: b, t: c } : {}) }; const list = (b || '').split(',').slice(0, MOST).map(x => into(x)).filter(x => x && x.lv); return list.length ? { page: 'exam', form: a === 'book' ? 'book' : 'final', list } : { page: 'exam' }; }
    if (page === 'vsepr') return { page: 'vsepr', ...(/^\d{1,2}$/.test(a || '') && +a >= 1 && +a <= 20 ? { step: +a } : {}) };
    if (page === 'match') { const d = a && now('deck', a); return { page: 'match', ...(d && root.FACTS.some(x => x.id === d) ? { deck: d } : {}) }; }
    if (page === 'save') { const key = /^[2-9A-HJ-NP-Z]{24}$/.test(b || '') ? { key: b } : {}, L = (a || '').split('+').map(c => c.toUpperCase().replace(/[^0-9A-Z]/g, '')).filter(c => /^[2-9A-HJ-NP-Z]{12}$/.test(c)); return L.length ? { page: 'save', code: L.slice(0, 5).join('+'), ...key } : LOST; }
    return ['lewis', 'chain', 'test'].includes(page) ? { page } : LOST;
  }
  function write(o) {
    if (!o) return ''; const Q = [o.mode === 'exam' ? 'mode=exam' : '', o.q && o.n ? 'n=' + n36(o.n) : ''].filter(Boolean).join('&'), p = [o.page, ...({ level: [o.lv, o.q && slug(o.q)], question: [slug(o.q || '')], read: [o.sec, o.q && slug(o.q)], round: [o.lv || 'mix', (o.list || []).map(x => out({ ...x, lv: x.lv === o.lv ? '' : x.lv })).join(',')], exam: o.list ? [o.form, o.list.map(out).join(',')] : o.mock ? [o.mock, o.form || o.view, o.t] : o.own ? ['own'] : [], match: [o.deck], vsepr: [o.step], save: [(o.code || '').split('+').map(c => c.replace(/(.{4})(?=.)/g, '$1-')).join('+')] }[o.page] || [])].filter(Boolean).join('/'); return `/${p}${Q ? '?' + Q : ''}`;
  }

  /* ---------- the address bar ---------- */
  let cur = '', deep = false, nav = false, L = null; // deep: the first page sits under this one, so Back goes there and not off the site
  const clean = () => root.location.pathname + root.location.search, title = document_ => { if (root.document) root.document.title = document_ ? `${document_}: Dr. Slug’s Chemistry` : 'Dr. Slug’s Chemistry'; };
  function show(o, name) { // put this place in the address bar
    const h = write(o); title(name); if (h === cur) return; const down = !cur && h, turn = !nav && /^\/exam/.test(cur) && /^\/exam/.test(h); cur = h; try { if (turn) root.history.pushState(deep ? { deep: 1 } : null, '', '#' + h); /* the exams are pages, so Back goes to the one before */ else if (down && !deep) { root.history.pushState({ deep: 1 }, '', '#' + h); deep = true; } else root.history.replaceState(deep ? { deep: 1 } : null, '', h ? '#' + h : clean()); } catch (e) {} } // some browsers and embedded pages don't allow this. The game works the same without it
  function start(open) { // open(place): go there. Called once now if the page was opened from a link, then on Back, Forward and new links
    L = open; const go = () => { const h = root.location.hash.replace(/^#/, ''); if (h === cur) return; cur = h && h[0] !== '/' ? '/' + h : h; nav = true; try { L(read(h)); } finally { nav = false; } }; root.addEventListener('popstate', e => { deep = !!(e.state && e.state.deep); go(); }); root.addEventListener('hashchange', go); try { deep = !!(root.history.state && root.history.state.deep); } catch (e) {} go();
  }
  const home = () => /(^|\.)slugchemistry\.com$|^localhost$|^127\.|\.github\.io$/.test(root.location.hostname) ? root.location.origin + root.location.pathname : (root.SLUG_INFO || {}).site || 'https://slugchemistry.com/', url = o => home() + '#' + write(o); // a copy of the game shown somewhere else still gives links to the real one
  /* Send a link: the phone's own share sheet, or a copy on a computer. b is the button, which says what happened. */
  const phone = () => !!(root.navigator && root.navigator.share && root.matchMedia('(pointer:coarse)').matches);
  async function send(b, o, name) {
    const u = url(o), was = b.innerHTML, say = t => { b.textContent = t; clearTimeout(b.t_); b.t_ = setTimeout(() => { b.innerHTML = was; }, 2200); };
    if (phone()) { try { await root.navigator.share({ title: name, url: u }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await root.navigator.clipboard.writeText(u); return say('Link copied'); } catch (e) {} const t = root.document.createElement('input'); t.value = u; t.readOnly = true; t.className = 'lnk'; b.replaceWith(t); t.focus(); t.select(); } // copying is blocked, so show it, ready to copy by hand
  root.LINKS = { slug, question, level, read, write, show, start, url, send, phone, MOST, get at() { return cur; } };
})(globalThis);
