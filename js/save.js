/* Saving. Progress always lives in this browser, so the game works offline.
   If js/config.js names a cloud address (see cloud/), it's also backed up there under a short code.

   How a save survives updates:
     v          which format it's in. To change the format, raise FORMAT and add a step to UPGRADE. A save goes through every step it hasn't had, in order.
     ids        levels, ideas and questions are saved by id. js/ids.js says what became of an old one, and it's looked up every time a save is read.
     the rest   anything this version doesn't know is kept as it is, so an old tab can't throw away what a newer version added.
     earlier    a copy is put aside at the start of each day, before each update, and before you erase or load anything (KEY-old). Settings can go back to one.
   tests/saves/ holds real saves from old releases, and tests/save.test.js checks that each one still opens with everything in it. */
(function (root) {
  const KEY = 'octet-grove-1', API = root.SLUG_CLOUD || '', FAR = /^https?:/.test(API), APP = (root.SLUG_INFO || {}).version || '', FORMAT = 3, NEW = () => ({ stars: {}, best: {}, rush: 0, sound: true, music: true, race: false, calm: false, chainOn: false, stats: {}, tricky: {}, test: null, pick: {}, built: {}, lewis: null, table: { rows: 0, info: '', tint: true }, know: {}, seen: {}, found: {}, run: null, at: 0, wiped: 0 });
  const words = a => Array.isArray(a) && a.every(k => typeof k === 'string'), round = r => { // a round in progress, or nothing if part of it is missing
    if (!words(r.left) || !r.left.length || !words(r.keys) || !words(r.skills) || typeof r.name !== 'string') return false; ['by', 'log', 'again', 'brk', 'debt', 'rules', 'part', 'rev', 'ids', 'seed', 'write', 'wrote', 'sig'].forEach(k => { if (!obj(r[k])) delete r[k]; }); if (!Array.isArray(r.missed)) delete r.missed; return true; };
  const obj = x => x && typeof x === 'object' && !Array.isArray(x), read = k => { try { const v = JSON.parse(root.localStorage.getItem(k)); return obj(v) ? v : null; } catch (e) { return null; } };
  const UPGRADE = { // d is the save as it was. Each step may assume the one before it has run
    2: d => { if (obj(d.pick) && root.DATA) Object.entries(d.pick).forEach(([id, k]) => { const l = root.DATA.LEVELS.find(l => l.id === id); if (l && obj(k) && Array.isArray(k.skills) && l.skills.includes('count') && !k.skills.includes('count')) k.skills.unshift('count'); }); }, // counting electrons was new, so it's switched on where it belongs
    3: () => {} // the first format that keeps what it doesn't know. Nothing to change
  };
  const vOf = d => Number.isInteger(d.v) && d.v > 0 ? d.v : 1;
  function upgrade(d) { if (!obj(d)) return d; d = JSON.parse(JSON.stringify(d)); for (let v = vOf(d) + 1; v <= FORMAT; v++) { try { UPGRADE[v](d); } catch (e) {} d.v = v; } return d; }
  const MINE = ('stars best rush sound music race calm chainOn stats tricky test pick built lewis table know seen found run at wiped revSeen rev paper match exam exams examPick past readCh v app').split(' ');
  /* Old ids become today's. Two that became one keep the better of the two. */
  function rename(o) {
    const N = (kind, id) => root.IDS ? root.IDS.now(kind, id) : id, place = k => k[0] === '§' ? (n => n && '§' + n)(N('section', k.slice(1))) : N('level', k), idea = k => k[0] === '§' ? place(k) : N('idea', k), q = k => N('question', k);
    const each = (x, f, best) => { const r = {}; Object.entries(x).forEach(([k, v]) => { const n = f(k); if (n) r[n] = n in r && best ? best(r[n], v) : v; }); return r; }, list = (a, f) => [...new Set(a.map(f).filter(Boolean))];
    o.stars = each(o.stars, place, (a, b) => a.map((x, i) => Math.max(x, b[i]))); o.best = each(o.best, place, Math.max); o.pick = each(o.pick, place); o.tricky = each(o.tricky, q); o.built = each(o.built, q); o.found = each(o.found, k => N('mol', k));
    o.know = each(o.know, idea, (a, b) => a.n >= b.n ? a : b); Object.values(o.know).forEach(v => { v.k = v.k && q(v.k); }); if (o.revSeen) o.revSeen = each(o.revSeen, idea); if (o.match) o.match = each(o.match, k => N('deck', k), (a, b) => ({ ...a, ...b })); if (o.test) o.test.levels = list(o.test.levels, k => N('level', k)); if (o.examPick) o.examPick.parts = list(o.examPick.parts, k => N('part', k));
    if (o.past) o.past = o.past.map(r => ({ ...r, id: r.id && (r.mode === 'book' ? N('section', r.id) : N('level', r.id)) || '' }));
    if (o.exam) { o.exam.L = o.exam.L.map(x => ({ ...x, key: /^(mc$|set:)/.test(x.key) ? x.key : q(x.key), lv: N('level', x.lv), idea: x.idea && idea(x.idea), ...(Array.isArray(x.mc) ? { mc: x.mc.map(m => Array.isArray(m) && typeof m[0] === 'string' ? m[0][0] === '@' ? [m[0], q(String(m[1])), idea(String(m[2]))] : [N('section', m[0]), m[1]] : null).filter(m => m && m[0]) } : {}) })).filter(x => x.key && x.lv); if (!o.exam.L.length) delete o.exam; }
    const r = o.run; if (r) { if (typeof r.lv === 'string') r.lv = N('level', r.lv); ['keys', 'left', 'missed', 'pool'].forEach(k => { if (words(r[k])) r[k] = r[k].map(q).filter(Boolean); }); if (Array.isArray(r.did)) r.did = r.did.filter(x => obj(x) && typeof x.key === 'string').map(x => ({ ...x, key: q(x.key) })).filter(x => x.key); ['again', 'brk', 'seed', 'write', 'wrote', 'part', 'sig', 'ids'].forEach(k => { if (obj(r[k])) r[k] = each(r[k], q); }); if (obj(r.ids)) Object.keys(r.ids).forEach(k => { r.ids[k] = idea(String(r.ids[k])); }); if (obj(r.log)) r.log = each(r.log, idea); if (r.sec) r.sec = N('section', String(r.sec)); if (!r.left.length || r.lv === '' || r.sec === '') o.run = null; }
    return o;
  }
  let S = null, ok = true, timer = 0, say = null, repaint = null, dirty = false, busy = null;

  /* Make sure anything loaded from outside has the right shape, so a bad save can't break the game. */
  function clean(d) {
    const o = NEW(), num = v => typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0; o.v = FORMAT; if (!obj(d)) return o; d = upgrade(d); o.v = Math.max(FORMAT, vOf(d)); if (typeof d.app === 'string') o.app = d.app.slice(0, 20); if (num(d.readCh)) o.readCh = d.readCh;
    if (obj(d.stars)) Object.entries(d.stars).forEach(([k, v]) => { if (Array.isArray(v)) o.stars[k] = [0, 1, 2].map(i => Math.min(3, Math.floor(num(v[i])))); });
    if (obj(d.best)) Object.entries(d.best).forEach(([k, v]) => { o.best[k] = num(v); }); o.rush = num(d.rush);
    if (obj(d.stats)) Object.entries(d.stats).forEach(([k, v]) => { if (Array.isArray(v)) o.stats[k] = [num(v[0]), num(v[1])]; });
    if (obj(d.tricky)) Object.entries(d.tricky).forEach(([k, v]) => { if (Array.isArray(v)) o.tricky[k] = v.filter(x => typeof x === 'string'); });
    ['sound', 'music', 'race', 'calm', 'chainOn'].forEach(k => { if (typeof d[k] === 'boolean') o[k] = d[k]; });
    if (obj(d.pick)) Object.entries(d.pick).forEach(([k, v]) => { if (obj(v) && Array.isArray(v.skills) && [0, 1, 2, 3].includes(v.tier)) o.pick[k] = { skills: v.skills.filter(x => typeof x === 'string'), tier: v.tier }; });
    if (obj(d.seen)) Object.keys(d.seen).forEach(k => { if (d.seen[k]) o.seen[k] = 1; });
    if (obj(d.revSeen)) { o.revSeen = {}; Object.keys(d.revSeen).forEach(k => { if (d.revSeen[k]) o.revSeen[k] = 1; }); } if (['new', 'off'].includes(d.rev)) o.rev = d.rev; if (['all', 'off'].includes(d.paper)) o.paper = d.paper;
    if (obj(d.found)) Object.keys(d.found).forEach(k => { if (d.found[k]) o.found[k] = 1; });
    if (obj(d.know)) Object.entries(d.know).forEach(([k, v]) => { if (obj(v)) o.know[k] = { ...v, r: Math.min(3, Math.floor(num(v.r))), n: num(v.n), m: num(v.m), k: typeof v.k === 'string' ? v.k : '', gap: num(v.gap), due: num(v.due) }; });
    if (obj(d.table)) o.table = { rows: [3, 4, 5].includes(d.table.rows) ? d.table.rows : 0, info: ['mass', 'val', 'ion', 'en', 'blk', 'none'].includes(d.table.info) ? d.table.info : '', tint: d.table.tint !== false };
    if (obj(d.built)) Object.keys(d.built).forEach(k => { if (d.built[k]) o.built[k] = 1; }); if (obj(d.lewis) && typeof d.lewis.kind === 'string' && [0, 1, 2, 3].includes(d.lewis.tier) && [0, 1, 2].includes(d.lewis.n)) o.lewis = { kind: d.lewis.kind, tier: d.lewis.tier, n: d.lewis.n, count: !!d.lewis.count, charge: !!d.lewis.charge };
    if (obj(d.test) && Array.isArray(d.test.levels) && Array.isArray(d.test.skills) && [0, 1, 2].includes(d.test.tier)) o.test = { ...d.test, n: [0, 1, 2, 3].includes(d.test.n) ? d.test.n : 1 }; if (obj(d.run) && round(d.run)) o.run = d.run; if (obj(d.match)) { o.match = {}; Object.entries(d.match).forEach(([k, v]) => { if (obj(v)) o.match[k] = Object.fromEntries(Object.entries(v).map(([t, n]) => [t, Math.min(3, Math.floor(num(n)))])); }); }
    if (obj(d.exam) && Array.isArray(d.exam.L) && d.exam.L.length && d.exam.L.every(x => obj(x) && typeof x.key === 'string' && typeof x.lv === 'string' && typeof x.idea === 'string' && num(x.seed))) o.exam = { ...d.exam, f: d.exam.f === 'book' ? 'book' : 'final', L: d.exam.L, marks: obj(d.exam.marks) ? d.exam.marks : {}, at: num(d.exam.at) }; if (Array.isArray(d.exams)) o.exams = d.exams.filter(e => obj(e) && num(e.of)).slice(-20).map(e => ({ at: num(e.at), got: num(e.got), of: num(e.of) })); if (obj(d.examPick) && Array.isArray(d.examPick.parts) && [0, 1, 2].includes(d.examPick.n)) o.examPick = { parts: d.examPick.parts.filter(x => typeof x === 'string'), n: d.examPick.n, f: d.examPick.f === 'book' ? 'book' : 'final' };
    if (Array.isArray(d.past)) o.past = d.past.filter(r => obj(r) && num(r.at) && num(r.of) && typeof r.mode === 'string').slice(-30).map(r => ({ ...r, at: num(r.at), id: typeof r.id === 'string' ? r.id : '', kind: typeof r.kind === 'string' ? r.kind : '', tier: r.tier === 2 ? 2 : 0, of: num(r.of), ok: Math.min(num(r.ok), num(r.of)) })); // the last rounds, for suggesting what's next
    o.at = num(d.at); o.wiped = num(d.wiped); Object.keys(d).forEach(k => { if (!MINE.includes(k) && k !== '__proto__') o[k] = d[k]; }); return rename(o);
  }
  /* Two saves become one: best stars and scores from either, settings from whichever is newer. */
  function merge(a, b) {
    a = clean(a); b = clean(b); if (b.wiped > a.at) return b; if (a.wiped > b.at) return a; const [n, o] = a.at >= b.at ? [a, b] : [b, a], r = { ...o, ...n };
    r.stars = { ...o.stars }; Object.entries(n.stars).forEach(([k, v]) => { r.stars[k] = v.map((x, i) => Math.max(x, (o.stars[k] || [])[i] || 0)); });
    r.best = { ...o.best }; Object.entries(n.best).forEach(([k, v]) => { r.best[k] = Math.max(v, o.best[k] || 0); }); r.rush = Math.max(a.rush, b.rush);
    r.stats = { ...o.stats }; Object.entries(n.stats).forEach(([k, v]) => { r.stats[k] = o.stats[k] && o.stats[k][1] > v[1] ? o.stats[k] : v; }); r.pick = { ...o.pick, ...n.pick }; r.seen = { ...o.seen, ...n.seen }; r.found = { ...o.found, ...n.found }; r.know = { ...o.know }; Object.entries(n.know).forEach(([k, v]) => { r.know[k] = o.know[k] && o.know[k].n > v.n ? o.know[k] : v; }); r.built = { ...o.built, ...n.built }; if (o.match || n.match) { r.match = { ...o.match }; Object.entries(n.match || {}).forEach(([k, v]) => { r.match[k] = { ...(r.match[k] || {}), ...v }; }); } if (o.exams || n.exams) r.exams = [...new Map([...(o.exams || []), ...(n.exams || [])].map(e => [e.at, e])).values()].sort((x, y) => x.at - y.at).slice(-20); if (o.past || n.past) r.past = [...new Map([...(o.past || []), ...(n.past || [])].map(e => [e.at, e])).values()].sort((x, y) => x.at - y.at).slice(-30); if (n.exam) r.exam = n.exam; else delete r.exam; r.run = n.run || o.run; r.wiped = Math.max(a.wiped, b.wiped); r.v = Math.max(a.v, b.v); return r;
  }
  const put = () => { try { const t = JSON.stringify(S); root.localStorage.setItem(KEY, t); root.localStorage.setItem(KEY + '-copy', t); ok = true; } catch (e) { ok = false; } };
  /* ---------- earlier saves, kept in case something goes wrong ---------- */
  const count = d => Object.values(obj(d) && obj(d.stars) ? d.stars : {}).reduce((s, v) => s + (Array.isArray(v) ? Math.max(0, ...v.map(x => +x || 0)) : 0), 0), some = d => obj(d) && (count(d) > 0 || Object.keys(obj(d.know) ? d.know : {}).length > 0 || !!d.exam), MOST = { day: 3, update: 2, erase: 1, load: 1 };
  const earlier = () => { try { const a = JSON.parse(root.localStorage.getItem(KEY + '-old')); return Array.isArray(a) ? a.filter(x => obj(x) && obj(x.save) && MOST[x.why]) : []; } catch (e) { return []; } };
  function keep(why, d = read(KEY)) { // put a copy aside before something changes it
    if (!some(d) || earlier().some(x => x.save.at === d.at && x.why === why)) return; const n = {}; let L = [{ at: Date.now(), why, app: typeof d.app === 'string' ? d.app : '', save: d }, ...earlier()].filter(x => (n[x.why] = (n[x.why] || 0) + 1) <= MOST[x.why]);
    while (L.length) { try { root.localStorage.setItem(KEY + '-old', JSON.stringify(L)); return; } catch (e) { L.pop(); } } // out of room: let the oldest go
  }
  function back(i) { // go back to an earlier save. It counts as newer than everything before it, so another tab or the backup can't undo it
    const x = earlier()[i]; if (!x) return false; keep('load', S); const d = clean(x.save); Object.keys(S).forEach(k => delete S[k]); Object.assign(S, d); S.wiped = Date.now(); write(); if (repaint) repaint(); return true;
  }
  function load() { // a second copy covers the rare case where the first one is damaged
    const d = read(KEY) || read(KEY + '-copy'), today = new Date().toDateString(); if (d) { if (vOf(d) < FORMAT || APP && d.app !== APP) keep('update', d); else if (!earlier().some(x => new Date(x.at).toDateString() === today)) keep('day', d); }
    S = clean(d); mine = S.at || 0; try { root.localStorage.setItem(KEY + '-test', '1'); root.localStorage.removeItem(KEY + '-test'); } catch (e) { ok = false; } return S;
  }
  let mine = 0; // the time on the save this tab last read or wrote. A different time means another tab is open: keep the best of both
  function write() { const d = read(KEY); if (d && d.at && d.at !== mine) { if (!(d.wiped > (S.at || 0))) S.at = Date.now() + 1; const r = merge(S, d); // this tab’s settings are the newest, unless the other one erased everything
      Object.keys(S).forEach(k => delete S[k]); Object.assign(S, r); } S.at = Date.now(); mine = S.at; if (APP) S.app = APP; put(); if (API) { dirty = true; clearTimeout(timer); timer = setTimeout(() => push(), 4000); } }
  function take(d) { const r = merge(S, d); Object.keys(S).forEach(k => delete S[k]); Object.assign(S, r); put(); if (repaint) repaint(); }

  /* ---------- a save you can copy and paste ---------- */
  const pack = () => { const { run, ...d } = S, b = new TextEncoder().encode(JSON.stringify(d)); let s = ''; b.forEach(x => { s += String.fromCharCode(x); }); return 'SLUG1.' + btoa(s).replace(/=+$/, ''); };
  const unpack = t => { t = t.replace(/\s+/g, ''); if (!t.startsWith('SLUG1.')) return null; try { const b = Uint8Array.from(atob(t.slice(6)), c => c.charCodeAt(0)), d = JSON.parse(new TextDecoder().decode(b)); return obj(d) && obj(d.stars) ? d : null; } catch (e) { return null; } };

  /* ---------- the cloud copy ---------- */
  const nice = c => c.replace(/(.{4})(?=.)/g, '$1-'), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let code = ''; try { const c = root.localStorage.getItem(KEY + '-code') || ''; if (/^[2-9A-HJ-NP-Z]{12}$/.test(c)) code = c; } catch (e) {}
  const own = c => { code = c; try { root.localStorage.setItem(KEY + '-code', c); } catch (e) {} }, status = t => { if (say) say(t); }, OLD = 'This page is older than your save. Reload it to update.';
  async function call(method, body, as = code) {
    const h = {}; if (as) h['x-save-code'] = as; if (body) h['content-type'] = 'application/json'; if (body && !FAR) { // CloudFront wants a fingerprint of whatever we send
      h['x-amz-content-sha256'] = hex(await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(body))); }
    const r = await fetch(API, { method, headers: h, body, credentials: 'same-origin', cache: 'no-store', keepalive: !!body && body.length < 60000 }); if (r.status === 204) return null; if (r.status === 404) return { missing: 1 }; if (r.status === 409) return { newer: 1 }; if (!r.ok) throw new Error(r.status); return r.json();
  }
  /* Your email, if you gave one. It stays in this browser, and goes to the service only to be matched or sent a link. It's never part of the save. 'no' means you said not now. */
  const MAILS = !!(API && root.SLUG_EMAIL), jot = (k, v) => { try { if (v === undefined) return root.localStorage.getItem(KEY + k) || ''; if (v) root.localStorage.setItem(KEY + k, v); else root.localStorage.removeItem(KEY + k); } catch (e) {} return v || ''; };
  let mail = jot('-mail'); const addr = () => mail.includes('@') ? mail : '', canMail = () => jot('-can') === '1';
  async function post(q) { const r = await fetch(API + 'email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q), cache: 'no-store' }); if (r.status === 400) return { bad: 1 }; if (!r.ok) throw new Error(r.status); return r.json(); }
  const tie = () => { const m = addr(), now = `${m} ${code}`; if (!MAILS || !m || !code || jot('-tied') === now) return; post({ email: m, code }).then(r => { if (r.ok) jot('-tied', now); }).catch(() => {}); }; // put this save under the email. If it can't now, the next backup tries again
  async function email(to, extra) { // use this address from now on. Says whether there's a save from somewhere else under it, and whether a link went out
    to = to.trim().toLowerCase(); const was = addr(), r = await post({ email: to, code, send: true, ...extra }); if (r.bad) return r; if (was && was !== to && code) post({ email: was, code, forget: true }).catch(() => {}); mail = jot('-mail', to); jot('-can', r.can ? '1' : ''); if (code) jot('-tied', `${to} ${code}`); return r; }
  const one = f => { busy = (busy || Promise.resolve()).then(f, f); return busy; }; // one request at a time
  const pull = as => one(async () => { if (FAR && !as && !code) return false; const r = await call('GET', null, as || code); if (r && r.missing) return false; if (r && r.code) { own(r.code); if (r.save) take(r.save); tie(); } status(); return !!(r && r.code); });
  const CODES = t => t.split('+').map(c => c.toUpperCase().replace(/[^0-9A-Z]/g, '')).filter(c => /^[2-9A-HJ-NP-Z]{12}$/.test(c)).slice(0, 5);
  async function bring(L) { let first = ''; for (const c of L) if (await pull(c)) first = first || c; if (!first) return false; own(first); dirty = true; await push(); return true; } // a link can have a few saves. They're put together, and carry on under the first
  const push = quick => one(async () => { // read what's there first, so two devices never overwrite each other
    if (!dirty) return; dirty = false; try { if (!quick && (code || !FAR)) { const got = await call('GET'); if (got && got.save) take(got.save); } const { run, ...d } = S, r = await call('PUT', JSON.stringify(d)); if (r && r.newer) return status(OLD); if (r && r.code) own(r.code); status('Backed up just now.'); tie(); }
    catch (e) { dirty = true; status('Couldn’t reach the backup. It will try again.'); clearTimeout(timer); timer = setTimeout(() => push(), 60000); } });

  function ui({ $, paint }) {
    repaint = paint; const now = () => S.v > FORMAT ? OLD : !ok ? 'This browser is blocking saves, so progress is lost when you close the page. Copy your save to keep it.' : API ? code ? '' : 'Saved in this browser. It’s backed up online when you finish a level.' : 'Saved in this browser.';
    say = t => { const m = MAILS && addr(); $('svNow').textContent = t && !(m && t === 'Backed up just now.') ? t : m && S.v <= FORMAT && ok ? `Backed up under ${m}.` : now(); $('svMail').hidden = !MAILS; $('svCode').hidden = !code || MAILS; $('svCode').innerHTML = code && !MAILS ? `Your save code: <b>${nice(code)}</b>. Type it on another phone or computer to pick up where you left off, or <button class="lkB" id="svLink">${root.LINKS && root.LINKS.phone() ? 'send yourself a link' : 'copy a link'}</button> that opens it.` : ''; const b = $('svLink'); if (b) b.onclick = () => root.LINKS.send(b, { page: 'save', code }, 'My save in Dr. Slug’s Chemistry'); $('svOld').hidden = !earlier().length; $('mapSave').hidden = !MAILS; }; say();
    const show = (v, ask) => { const T = $('svText'); $('svBox').hidden = false; T.value = v; T.readOnly = !ask; $('svUse').hidden = !ask; $('svHow').textContent = ask ? (API && !MAILS ? 'Type a save code, or paste a copied save.' : 'Paste a copied save.') : 'Select all of this and copy it somewhere safe.'; T.focus(); if (!ask) T.select(); };
    $('svCopy').onclick = async () => { const t = pack(); show(t); try { await navigator.clipboard.writeText(t); $('svHow').textContent = 'Copied. Paste it into a note or a message to yourself.'; } catch (e) {} };
    $('svLoad').onclick = () => show('', true);
    const WHY = { day: 'Start of the day', update: 'Before an update', erase: 'Before you erased it', load: 'Before you loaded another one' }, list = () => { const L = $('svList'); L.innerHTML = earlier().map((x, i) => `<button class="secb old" data-i="${i}"><span><b>${new Date(x.save.at || x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</b><small>${WHY[x.why]}</small></span><span>${count(x.save)} star${count(x.save) === 1 ? '' : 's'}</span></button>`).join('');
      L.querySelectorAll('button').forEach(b => { b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.lastChild.textContent = 'Tap again to go back to it'; return; } if (back(+b.dataset.i)) { L.hidden = true; say('Done. The save you had before is under Earlier saves.'); } }; }); };
    $('svOld').onclick = () => { const L = $('svList'); L.hidden = !L.hidden; if (!L.hidden) list(); };
    /* Save Progress: asks for an email the first time you're on the first page, and shows your code. The button on the first page opens it any time. */
    const D = $('mail'), stars = () => `${count(S)} star${count(S) === 1 ? '' : 's'}`, WRONG = 'That doesn’t look like an email address. Check it and try again.', AWAY = 'Couldn’t reach the backup. Your stars are safe in this browser. Try again in a minute.', LINKB = () => root.LINKS.phone() ? 'Send yourself a link' : 'Copy a link';
    let act = null; // what the main button does
    function card({ h, p = '', mail: m, type, shown, why = '', go, on, other, alt }) { // one card, a few faces: an email box, a code box, or your code
      $('mlT').textContent = h; $('mlP').textContent = p; $('mlP').hidden = !p; $('mlF').hidden = m === undefined; $('mlC').hidden = !type; $('mlMine').hidden = !shown; $('mlErr').textContent = ''; $('mlWhy').textContent = why; $('mlWhy').hidden = !why;
      if (m !== undefined) $('mlIn').value = m; if (type) $('mlCode').value = ''; if (shown) { $('mlNice').textContent = nice(code); $('mlLink').textContent = LINKB(); }
      $('mlGo').textContent = go; act = on || (() => D.close()); $('mlNo').hidden = !other; if (other) { $('mlNo').textContent = other[0]; $('mlNo').onclick = other[1]; } $('mlAlt').hidden = !alt; if (alt) { $('mlAlt').textContent = alt[0]; $('mlAlt').onclick = alt[1]; }
      if (!D.open) D.showModal(); D.scrollTop = 0; const f = m !== undefined ? $('mlIn') : type ? $('mlCode') : $('mlGo'); f.focus({ preventScroll: true }); }
    const err = t => { $('mlErr').textContent = t; }, wait = async (t, f) => { const b = $('mlGo'), was = b.textContent; b.disabled = true; b.textContent = t; err(''); try { await f(); } catch (e) { err(AWAY); } b.disabled = false; if (b.textContent === t) b.textContent = was; };
    const ask = () => card({ h: 'Save your progress', p: 'Type your email, and your stars are backed up under it. There’s no password.', mail: addr(), why: 'It’s only used to get your stars back on another phone or computer.', go: 'Save Progress', on: join, other: ['Not now', () => D.close()], alt: ['I have a code', () => typed()] });
    const typed = (h = 'Bring back my stars', p = 'On your other phone or computer, press Save Progress to see your code. Type it here.') => card({ h, p, type: true, go: 'Bring back my stars', other: ['Back', () => mine_(true)], on: () => { const L = CODES($('mlCode').value); if (!L.length) return err('A code has 12 letters and numbers, like K7QF-29TM-XWBA.'); keep('load', S); return wait('Looking…', async () => { if (await bring(L)) back_(); else err('No save has that code. Check it and try again.'); }); } });
    const back_ = () => { say(); card({ h: 'Your stars are back', p: `You have ${stars()} on this device now.${some(S) ? '' : ' That save was new, so there wasn’t much in it.'}`, go: 'Play' }); };
    const join = () => { const to = $('mlIn').value; if (!to.trim() || !$('mlIn').checkValidity()) return err(WRONG); return wait('Saving…', async () => { const r = await email(to); if (r.bad) return err(WRONG); say(); if (!r.known) return joined();
      if (r.sent) return card({ h: 'Check your email', p: `You’ve played before. We sent a link to ${addr()}. Open it on this device to bring your stars back.`, go: 'OK', alt: ['Type my code instead', () => typed()] });
      typed('You’ve played before', r.can ? 'We couldn’t send a link just now. Try again in a few minutes, or type your code to bring your stars back.' : 'Type your code to bring your stars back.'); $('mlNo').textContent = 'Start fresh'; $('mlNo').onclick = () => wait('Saving…', joined); }); };
    async function joined() { if (!code) { dirty = true; await push(); } if (!code) throw new Error('no code'); tie(); say(); // everyone has a code from the moment they sign up
      card({ h: 'You’re all set', p: canMail() ? `Your stars are backed up under ${addr()}. On another phone or computer, type the same email and we’ll send you a link. You can also use this code:` : 'Your stars are backed up. On another phone or computer, this code brings them back:', shown: true, why: 'You can see it any time: press Save Progress on the first page.', go: 'Play' }); }
    const mine_ = skip => { say(); if (!addr()) return ask(); if (!code) { if (!skip) wait('Loading…', joined); return skip ? ask() : undefined; }
      card({ h: 'Your progress is saved', p: `Your ${stars()} are backed up under ${addr()}. On another phone or computer, use this code:`, shown: true, go: 'Done', other: ['I have a code', () => typed()], alt: ['Change my email', () => ask()] }); $('mlSend').hidden = !canMail(); $('mlSend').textContent = 'Email me a link'; };
    $('mlSend').onclick = async e => { const b = e.currentTarget; b.textContent = 'Sending…'; try { const r = await email(addr(), { mine: true }); b.textContent = r.sent ? 'Sent. Check your email' : 'Couldn’t send it. Try later'; } catch (x) { b.textContent = 'Couldn’t send it. Try later'; } };
    $('mlLink').onclick = e => root.LINKS.send(e.currentTarget, { page: 'save', code }, 'My save in Dr. Slug’s Chemistry');
    $('mlForm').onsubmit = e => { e.preventDefault(); if (act && !$('mlGo').disabled) act(); }; D.addEventListener('close', () => { if (!mail) mail = jot('-mail', 'no'); });
    $('svMail').onclick = () => { $('opts').close(); mine_(); }; $('mapSave').onclick = () => mine_();
    api.hello = () => { if (MAILS && ok && !mail && !root.document.querySelector('dialog[open]')) ask(); };
    api.link = t => { if (!API) return false; const L = CODES(t); if (!L.length) return false; if (L.length === 1 && L[0] === code) { if (MAILS && addr()) { $('opts').close(); mine_(); } else say(); return true; }
      if (MAILS) { $('opts').close(); const go = () => { keep('load', S); return wait('Looking…', async () => { if (await bring(L)) back_(); else card({ h: 'That link didn’t work', p: 'There’s no save behind it.', go: 'Close' }); }); }; card({ h: 'Bring back your stars?', p: some(S) ? `This link opens a save. Its stars are added to the ${stars()} on this device.` : 'This link opens your save. It carries on from here.', go: 'Bring back my stars', on: go, other: ['Not now', () => D.close()] }); if (!some(S)) go(); return true; }
      show(L.map(nice).join(' + '), true); $('svHow').textContent = some(S) ? 'This link opens a save. Loading it adds its stars to the ones on this device.' : 'This link opens a save. Load it to pick up where it left off.'; $('svUse').scrollIntoView({ block: 'nearest' }); return true; }; api.tell = say;
    $('svUse').onclick = async () => { const t = $('svText').value.trim(), d = unpack(t), L = CODES(t); if (d) { keep('load', S); S.wiped = d.wiped = 0; take(d); write(); $('svBox').hidden = true; return say('Loaded. Your best stars from both are kept.'); }
      if (API && L.length) { say('Looking…'); keep('load', S); try { if (await bring(L)) { $('svBox').hidden = true; return say('Loaded. Your best stars from both are kept.'); } return say('No save has that code. Check it and try again.'); } catch (e) { return say('Couldn’t reach the backup. Try again in a minute.'); } } say('That doesn’t look like a save. Check that you copied all of it.'); };
    if (API) { pull().then(got => { if (FAR && !got && some(S)) { dirty = true; push(); } }).catch(() => {}); // stars from before there was a backup go up on the next visit
      addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty) { clearTimeout(timer); push(true); } }); addEventListener('online', () => { if (dirty) push(); }); }
  }
  const nudge = () => { if (API) { dirty = true; clearTimeout(timer); push(); } if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); };
  /* Something big that belongs to this browser only and isn't worth backing up, like the pages of an exam in progress. Leave v out to read it. */
  const side = (name, v) => { const k = `${KEY}-${name}`; if (v === undefined) return read(k); try { if (v) root.localStorage.setItem(k, JSON.stringify(v)); else root.localStorage.removeItem(k); return true; } catch (e) { return false; } };
  const api = root.SAVE = { link: () => false, hello: () => {}, tell: () => {}, load, write, ui, nudge, clean, merge, pack, unpack, upgrade, keep, earlier, back, side, count, FORMAT, APP };
})(globalThis);
