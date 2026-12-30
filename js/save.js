/* Saving. Progress always lives in this browser, so the game works offline.
   If js/config.js names a cloud address (see aws/), it's also backed up there under a short code. */
(function (root) {
  const KEY = 'octet-grove-1', API = root.SLUG_CLOUD || '', NEW = () => ({ stars: {}, best: {}, rush: 0, sound: true, music: true, race: false, calm: false, chainOn: false, stats: {}, tricky: {}, test: null, pick: {}, built: {}, lewis: null, table: { rows: 0, info: '', tint: true }, know: {}, seen: {}, found: {}, run: null, at: 0, wiped: 0 });
  const words = a => Array.isArray(a) && a.every(k => typeof k === 'string'), round = r => { // a round in progress, or nothing if part of it is missing
    if (!words(r.left) || !r.left.length || !words(r.keys) || !words(r.skills) || typeof r.name !== 'string') return false; ['by', 'log', 'again', 'brk', 'debt', 'rules', 'part', 'rev', 'ids', 'seed', 'write', 'wrote'].forEach(k => { if (!obj(r[k])) delete r[k]; }); if (!Array.isArray(r.missed)) delete r.missed; return true; };
  const obj = x => x && typeof x === 'object' && !Array.isArray(x), read = k => { try { const v = JSON.parse(root.localStorage.getItem(k)); return obj(v) ? v : null; } catch (e) { return null; } };
  let S = null, ok = true, timer = 0, say = null, repaint = null, dirty = false, busy = null;

  /* Make sure anything loaded from outside has the right shape, so a bad save can't break the game. */
  function clean(d) {
    const o = NEW(), num = v => typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0; if (!obj(d)) return o;
    if (obj(d.stars)) Object.entries(d.stars).forEach(([k, v]) => { if (Array.isArray(v)) o.stars[k] = [0, 1, 2].map(i => Math.min(3, Math.floor(num(v[i])))); });
    if (obj(d.best)) Object.entries(d.best).forEach(([k, v]) => { o.best[k] = num(v); }); o.rush = num(d.rush);
    if (obj(d.stats)) Object.entries(d.stats).forEach(([k, v]) => { if (Array.isArray(v)) o.stats[k] = [num(v[0]), num(v[1])]; });
    if (obj(d.tricky)) Object.entries(d.tricky).forEach(([k, v]) => { if (Array.isArray(v)) o.tricky[k] = v.filter(x => typeof x === 'string'); });
    ['sound', 'music', 'race', 'calm', 'chainOn'].forEach(k => { if (typeof d[k] === 'boolean') o[k] = d[k]; });
    if (obj(d.pick)) Object.entries(d.pick).forEach(([k, v]) => { if (obj(v) && Array.isArray(v.skills) && [0, 1, 2, 3].includes(v.tier)) o.pick[k] = { skills: v.skills.filter(x => typeof x === 'string'), tier: v.tier }; });
    if (obj(d.seen)) Object.keys(d.seen).forEach(k => { if (d.seen[k]) o.seen[k] = 1; });
    if (obj(d.revSeen)) { o.revSeen = {}; Object.keys(d.revSeen).forEach(k => { if (d.revSeen[k]) o.revSeen[k] = 1; }); } if (['new', 'off'].includes(d.rev)) o.rev = d.rev; if (['all', 'off'].includes(d.paper)) o.paper = d.paper;
    if (obj(d.found)) Object.keys(d.found).forEach(k => { if (d.found[k]) o.found[k] = 1; });
    if (obj(d.know)) Object.entries(d.know).forEach(([k, v]) => { if (obj(v)) o.know[k] = { r: Math.min(3, Math.floor(num(v.r))), n: num(v.n), m: num(v.m), k: typeof v.k === 'string' ? v.k : '', gap: num(v.gap), due: num(v.due) }; });
    if (obj(d.table)) o.table = { rows: [3, 4, 5].includes(d.table.rows) ? d.table.rows : 0, info: ['mass', 'val', 'ion', 'en', 'blk', 'none'].includes(d.table.info) ? d.table.info : '', tint: d.table.tint !== false };
    if (obj(d.built)) Object.keys(d.built).forEach(k => { if (d.built[k]) o.built[k] = 1; }); if (obj(d.lewis) && typeof d.lewis.kind === 'string' && [0, 1, 2, 3].includes(d.lewis.tier) && [0, 1, 2].includes(d.lewis.n)) o.lewis = { kind: d.lewis.kind, tier: d.lewis.tier, n: d.lewis.n, count: !!d.lewis.count, charge: !!d.lewis.charge };
    if (obj(d.test) && Array.isArray(d.test.levels) && Array.isArray(d.test.skills) && [0, 1, 2].includes(d.test.tier)) o.test = { ...d.test, n: [0, 1, 2, 3].includes(d.test.n) ? d.test.n : 1 }; if (obj(d.run) && round(d.run)) o.run = d.run; if (obj(d.match)) { o.match = {}; Object.entries(d.match).forEach(([k, v]) => { if (obj(v)) o.match[k] = Object.fromEntries(Object.entries(v).map(([t, n]) => [t, Math.min(3, Math.floor(num(n)))])); }); }
    if (obj(d.exam) && Array.isArray(d.exam.L) && d.exam.L.length && d.exam.L.every(x => obj(x) && typeof x.key === 'string' && typeof x.lv === 'string' && typeof x.idea === 'string' && num(x.seed))) o.exam = { f: d.exam.f === 'book' ? 'book' : 'final', L: d.exam.L, marks: obj(d.exam.marks) ? d.exam.marks : {}, at: num(d.exam.at) }; if (Array.isArray(d.exams)) o.exams = d.exams.filter(e => obj(e) && num(e.of)).slice(-20).map(e => ({ at: num(e.at), got: num(e.got), of: num(e.of) })); if (obj(d.examPick) && Array.isArray(d.examPick.parts) && [0, 1, 2].includes(d.examPick.n)) o.examPick = { parts: d.examPick.parts.filter(x => typeof x === 'string'), n: d.examPick.n, f: d.examPick.f === 'book' ? 'book' : 'final' };
    o.at = num(d.at); o.wiped = num(d.wiped); if (d.v) o.v = 2; return o;
  }
  /* Two saves become one: best stars and scores from either, settings from whichever is newer. */
  function merge(a, b) {
    a = clean(a); b = clean(b); if (b.wiped > a.at) return b; if (a.wiped > b.at) return a; const [n, o] = a.at >= b.at ? [a, b] : [b, a], r = { ...o, ...n };
    r.stars = { ...o.stars }; Object.entries(n.stars).forEach(([k, v]) => { r.stars[k] = v.map((x, i) => Math.max(x, (o.stars[k] || [])[i] || 0)); });
    r.best = { ...o.best }; Object.entries(n.best).forEach(([k, v]) => { r.best[k] = Math.max(v, o.best[k] || 0); }); r.rush = Math.max(a.rush, b.rush);
    r.stats = { ...o.stats }; Object.entries(n.stats).forEach(([k, v]) => { r.stats[k] = o.stats[k] && o.stats[k][1] > v[1] ? o.stats[k] : v; }); r.pick = { ...o.pick, ...n.pick }; r.seen = { ...o.seen, ...n.seen }; r.found = { ...o.found, ...n.found }; r.know = { ...o.know }; Object.entries(n.know).forEach(([k, v]) => { r.know[k] = o.know[k] && o.know[k].n > v.n ? o.know[k] : v; }); r.built = { ...o.built, ...n.built }; if (o.match || n.match) { r.match = { ...o.match }; Object.entries(n.match || {}).forEach(([k, v]) => { r.match[k] = { ...(r.match[k] || {}), ...v }; }); } if (o.exams || n.exams) r.exams = [...new Map([...(o.exams || []), ...(n.exams || [])].map(e => [e.at, e])).values()].sort((x, y) => x.at - y.at).slice(-20); if (n.exam) r.exam = n.exam; else delete r.exam; r.run = n.run || o.run; r.wiped = Math.max(a.wiped, b.wiped); return r;
  }
  const put = () => { try { const t = JSON.stringify(S); root.localStorage.setItem(KEY, t); root.localStorage.setItem(KEY + '-copy', t); ok = true; } catch (e) { ok = false; } };
  function load() { // a second copy covers the rare case where the first one is damaged
    S = clean(read(KEY) || read(KEY + '-copy')); mine = S.at || 0; try { root.localStorage.setItem(KEY + '-test', '1'); root.localStorage.removeItem(KEY + '-test'); } catch (e) { ok = false; } return S;
  }
  let mine = 0; // the time on the save this tab last read or wrote. A different time means another tab is open: keep the best of both
  function write() { const d = read(KEY); if (d && d.at && d.at !== mine) { if (!(d.wiped > (S.at || 0))) S.at = Date.now() + 1; const r = merge(S, d); // this tab’s settings are the newest, unless the other one erased everything
      Object.keys(S).forEach(k => delete S[k]); Object.assign(S, r); } S.at = Date.now(); mine = S.at; put(); if (API) { dirty = true; clearTimeout(timer); timer = setTimeout(() => push(), 4000); } }
  function take(d) { const r = merge(S, d); Object.keys(S).forEach(k => delete S[k]); Object.assign(S, r); put(); if (repaint) repaint(); }

  /* ---------- a save you can copy and paste ---------- */
  const pack = () => { const { run, ...d } = S, b = new TextEncoder().encode(JSON.stringify(d)); let s = ''; b.forEach(x => { s += String.fromCharCode(x); }); return 'SLUG1.' + btoa(s).replace(/=+$/, ''); };
  const unpack = t => { t = t.replace(/\s+/g, ''); if (!t.startsWith('SLUG1.')) return null; try { const b = Uint8Array.from(atob(t.slice(6)), c => c.charCodeAt(0)), d = JSON.parse(new TextDecoder().decode(b)); return obj(d) && obj(d.stars) ? d : null; } catch (e) { return null; } };

  /* ---------- the cloud copy ---------- */
  const nice = c => c.replace(/(.{4})(?=.)/g, '$1-'), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let code = ''; const status = t => { if (say) say(t); };
  async function call(method, body, as) { // CloudFront wants a fingerprint of whatever we send
    const h = {}; if (as) h['x-save-code'] = as; if (body) { h['content-type'] = 'application/json'; h['x-amz-content-sha256'] = hex(await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(body))); }
    const r = await fetch(API, { method, headers: h, body, credentials: 'same-origin', cache: 'no-store', keepalive: !!body && body.length < 60000 }); if (r.status === 204) return null; if (r.status === 404) return { missing: 1 }; if (!r.ok) throw new Error(r.status); return r.json();
  }
  const one = f => { busy = (busy || Promise.resolve()).then(f, f); return busy; }; // one request at a time
  const pull = as => one(async () => { const r = await call('GET', null, as); if (r && r.missing) return false; if (r && r.code) { code = r.code; if (r.save) take(r.save); } status(); return !!(r && r.code); });
  const push = quick => one(async () => { // read what's there first, so two devices never overwrite each other
    if (!dirty) return; dirty = false; try { if (!quick) { const got = await call('GET'); if (got && got.save) take(got.save); } const { run, ...d } = S, r = await call('PUT', JSON.stringify(d)); if (r && r.code) code = r.code; status('Backed up just now.'); }
    catch (e) { dirty = true; status('Couldn’t reach the backup. It will try again.'); clearTimeout(timer); timer = setTimeout(() => push(), 60000); } });

  function ui({ $, paint }) {
    repaint = paint; const now = () => !ok ? 'This browser is blocking saves, so progress is lost when you close the page. Copy your save to keep it.' : API ? code ? '' : 'Saved in this browser. The backup starts when you finish a level.' : 'Saved in this browser.';
    say = t => { $('svNow').textContent = t || now(); $('svCode').hidden = !code; $('svCode').innerHTML = code ? `Your save code: <b>${nice(code)}</b>. Type it on another phone or computer to pick up where you left off.` : ''; }; say();
    const show = (v, ask) => { const T = $('svText'); $('svBox').hidden = false; T.value = v; T.readOnly = !ask; $('svUse').hidden = !ask; $('svHow').textContent = ask ? (API ? 'Type a save code, or paste a copied save.' : 'Paste a copied save.') : 'Select all of this and copy it somewhere safe.'; T.focus(); if (!ask) T.select(); };
    $('svCopy').onclick = async () => { const t = pack(); show(t); try { await navigator.clipboard.writeText(t); $('svHow').textContent = 'Copied. Paste it into a note or a message to yourself.'; } catch (e) {} };
    $('svLoad').onclick = () => show('', true);
    $('svUse').onclick = async () => { const t = $('svText').value.trim(), d = unpack(t), c = t.toUpperCase().replace(/[^0-9A-Z]/g, ''); if (d) { S.wiped = d.wiped = 0; take(d); write(); $('svBox').hidden = true; return say('Loaded. Your best stars from both are kept.'); }
      if (API && /^[2-9A-HJ-NP-Z]{12}$/.test(c)) { say('Looking…'); try { if (await pull(c)) { dirty = true; push(); $('svBox').hidden = true; return say('Loaded. Your best stars from both are kept.'); } return say('No save has that code. Check it and try again.'); } catch (e) { return say('Couldn’t reach the backup. Try again in a minute.'); } } say('That doesn’t look like a save. Check that you copied all of it.'); };
    if (API) { pull().catch(() => {}); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty) { clearTimeout(timer); push(true); } }); addEventListener('online', () => { if (dirty) push(); }); }
  }
  const nudge = () => { if (API) { dirty = true; clearTimeout(timer); push(); } if (API && navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); };
  root.SAVE = { load, write, ui, nudge, clean, merge, pack, unpack };
})(globalThis);
