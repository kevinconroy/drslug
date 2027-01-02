/* Keeps a copy of each player's save, so progress survives a cleared browser and follows them to another device. Runs on Cloudflare Workers with one D1 database.
   No logins: the server makes up a 12-letter code, and whoever has the code has the save. An email address can stand for one or more codes.
     GET  with x-save-code        { code, save }, or 404
     PUT  a save, with x-save-code if there is one     { code }. Without a code, or with one it doesn't know, it makes a new one
     POST /email  { email, code, send, mine, forget }     { ok, can, known, sent }. Puts the code under that address
       can     this address can be sent a link. Only the ones in EMAILS can, because Cloudflare's free plan sends only to addresses verified in the account. Everyone else keeps their code
       known   there's a save from somewhere else under it
       sent    with send, a link to those saves just went out. With mine, the link has this one too
       more    this address can also open the private papers
     GET  /papers with x-paper-pass     { papers }, or 403. The pass comes in an emailed link, and only to an address in PAPERS, so nobody can get in just by typing one
   Addresses aren't kept, only a keyed hash that can be matched but not read.
   One row a day for each code, for the last KEEP days it was used, so a bad save can be undone. */
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = /^[2-9A-HJ-NP-Z]{12}$/, MOST = 200 * 1024, KEEP = 10; // no 0, 1, I or O, so a code is easy to read out
const make = () => { let s = ''; while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 12) s += LETTERS[b % 31]; return s; };
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x), int = (v, or) => Number.isInteger(v) && v > 0 ? v : or;
const tidy = c => { c = String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return CODE.test(c) ? c : ''; }, nice = c => c.replace(/(.{4})(?=.)/g, '$1-'), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const MAIL = /^[^\s@<>"',;:()\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/, LINKS = 5, WAIT = 60e3, A_DAY = 5, DAY = 864e5, PASS = /^[2-9A-HJ-NP-Z]{24}$/, PASSES = 12, on = (list, who) => (list || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).includes(who); // a link has up to 5 saves. One email a minute to an address, and 5 a day

let key; async function hash(env, t) { // the key is made the first time it's needed, and stays in the database
  if (!key) { await env.DB.prepare('INSERT OR IGNORE INTO keys (id, k) VALUES (1, ?)').bind(hex(crypto.getRandomValues(new Uint8Array(32)))).run(); const r = await env.DB.prepare('SELECT k FROM keys WHERE id = 1').first();
    key = await crypto.subtle.importKey('raw', new TextEncoder().encode(r.k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); }
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(t)));
}
function letter(link, more) {
  const also = more ? ' It also opens your extra practice exams there.' : '', text = `Open this link to bring back your stars in Dr. Slug's Chemistry:\n\n${link}\n\nIt works on any phone or computer, as often as you like.${also} Anyone with the link can open your save, so keep it to yourself.\n\nIf you didn't ask for this, you can ignore it.`;
  const html = `<div style="background:#f0f5f9;padding:28px 16px;font:16px/1.5 Arial,sans-serif;color:#0b2136"><div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;overflow:hidden"><div style="background:#003c6c;color:#fff;padding:18px 24px;font-size:20px;font-weight:bold">Dr. Slug\u2019s Chemistry</div><div style="padding:24px"><p style="margin:0 0 20px">Here\u2019s the link to bring back your stars.</p><p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#fdc700;color:#0b2136;font-weight:bold;text-decoration:none;padding:13px 22px;border-radius:12px">Bring back my stars</a></p><p style="margin:0 0 12px;font-size:14px">It works on any phone or computer, as often as you like.${also} Anyone with the link can open your save, so keep it to yourself.</p><p style="margin:0;font-size:14px;color:#4a6072">If you didn\u2019t ask for this, you can ignore it.</p></div></div></div>`;
  return { subject: 'Your link to Dr. Slug\u2019s Chemistry', text, html };
}
async function send(env, to, mail, who, L, more) { // true if an email went out
  const now = Date.now(), n = await env.DB.prepare('SELECT COUNT(*) AS every, COALESCE(SUM(mail = ?1), 0) AS some, COALESCE(MAX(CASE WHEN mail = ?1 THEN at END), 0) AS last, COALESCE(SUM(who = ?2), 0) AS here FROM sent WHERE at > ?3').bind(mail, who, now - DAY).first();
  if (now - n.last < WAIT || n.some >= A_DAY || n.here >= int(+env.MAIL_A_PLACE, 40) || n.every >= int(+env.MAIL_A_DAY, 90)) return false;
  await env.DB.batch([env.DB.prepare('INSERT INTO sent (mail, who, at) VALUES (?, ?, ?)').bind(mail, who, now), env.DB.prepare('DELETE FROM sent WHERE at < ?').bind(now - 2 * DAY)]);
  let pass = ''; if (more) { pass = make() + make(); await env.DB.batch([env.DB.prepare('INSERT INTO passes (pass, mail, at) VALUES (?, ?, ?)').bind(await hash(env, 'pass ' + pass), mail, now), env.DB.prepare('DELETE FROM passes WHERE mail = ?1 AND pass NOT IN (SELECT pass FROM passes WHERE mail = ?1 ORDER BY at DESC LIMIT ?2)').bind(mail, PASSES)]); }
  await env.EMAIL.send({ to, from: { email: env.FROM, name: 'Dr. Slug' }, ...letter(`${env.HOME}#/save/${L.map(nice).join('+')}${pass ? '/' + pass : ''}`, more) }); return true;
}

export default {
  async fetch(req, env) {
    const from = req.headers.get('origin') || '', ok = (env.SITES || '').split(',').map(s => s.trim()).includes(from), head = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin', ...(ok ? { 'access-control-allow-origin': from } : {}) };
    const say = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: head });
    if (!ok) return say(403, { error: 'only the game can use this' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...head, 'access-control-allow-methods': 'GET, PUT, POST', 'access-control-allow-headers': 'content-type, x-save-code, x-paper-pass', 'access-control-max-age': '86400' } });
    const code = tidy(req.headers.get('x-save-code'));
    try {
      if (req.method === 'GET' && new URL(req.url).pathname === '/papers') { const p = String(req.headers.get('x-paper-pass') || ''), ok_ = PASS.test(p) && await env.DB.prepare('SELECT 1 AS y FROM passes WHERE pass = ?').bind(await hash(env, 'pass ' + p)).first(); if (!ok_) return say(403, { error: 'not for this link' }); const { results } = await env.DB.prepare('SELECT id, body FROM papers').all(); return say(200, { papers: Object.fromEntries(results.map(r => [r.id, JSON.parse(r.body)])) }); }
      const last = () => code ? env.DB.prepare('SELECT v, body FROM saves WHERE code = ? ORDER BY day DESC LIMIT 1').bind(code).first() : null;
      if (req.method === 'GET') { const r = await last(); return r ? say(200, { code, save: JSON.parse(r.body) }) : say(404, { error: 'no such save' }); }
      if (req.method === 'POST' && new URL(req.url).pathname === '/email') {
        let q = null; try { q = JSON.parse((await req.text()).slice(0, 2000)); } catch (e) {} const to = obj(q) ? String(q.email || '').trim().toLowerCase() : ''; if (to.length > 120 || !MAIL.test(to)) return say(400, { error: 'not an email address' });
        const mail = await hash(env, to), who = await hash(env, 'ip ' + (req.headers.get('cf-connecting-ip') || '')), own = tidy(q.code);
        if (q.forget) { if (own) await env.DB.prepare('DELETE FROM emails WHERE mail = ? AND code = ?').bind(mail, own).run(); return say(200, { ok: true }); }
        if (own) await env.DB.prepare('INSERT OR IGNORE INTO emails (mail, code, at) SELECT ?1, code, ?2 FROM codes WHERE code = ?3').bind(mail, Date.now(), own).run();
        const can = !!env.EMAIL && on(env.EMAILS, to), more = can && on(env.PAPERS, to), { results } = await env.DB.prepare('SELECT code FROM emails WHERE mail = ? AND EXISTS (SELECT 1 FROM saves WHERE saves.code = emails.code) ORDER BY at LIMIT ?').bind(mail, LINKS + 1).all(), all = results.map(r => r.code), else_ = all.filter(c => c !== own);
        let sent = false; if (q.send && can && (q.mine ? all : else_).length) try { sent = await send(env, to, mail, who, (q.mine ? all : else_).slice(0, LINKS), more); } catch (e) { console.error('email not sent:', e.code || e.message); }
        return say(200, { ok: true, can, known: else_.length > 0, sent, ...(more ? { more } : {}) });
      }
      if (req.method !== 'PUT') return say(405, { error: 'use GET or PUT' });
      const text = await req.text(); let d = null; if (new TextEncoder().encode(text).length > MOST) return say(413, { error: 'too big' }); try { d = JSON.parse(text); } catch (e) {} if (!obj(d) || !obj(d.stars)) return say(400, { error: 'not a save' });
      const now = Date.now(), day = new Date(now).toISOString().slice(0, 10), v = int(d.v, 1), old = await last(); let id = code;
      if (old && old.v > v) return say(409, { error: 'this page is older than the save', v: old.v }); // a tab from before an update can't write over a newer kind of save
      if (!old) { // a new player
        const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM codes WHERE made = ?').bind(day).first(); if (n.n >= int(+env.NEW_A_DAY, 1000)) return say(429, { error: 'too many new saves today' });
        id = make(); await env.DB.prepare('INSERT INTO codes (code, made) VALUES (?, ?)').bind(id, day).run();
      }
      await env.DB.batch([
        env.DB.prepare('INSERT INTO saves (code, day, at, v, app, body) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (code, day) DO UPDATE SET at = excluded.at, v = excluded.v, app = excluded.app, body = excluded.body').bind(id, day, now, v, String(d.app || '').slice(0, 20), JSON.stringify(d)),
        env.DB.prepare('DELETE FROM saves WHERE code = ?1 AND day NOT IN (SELECT day FROM saves WHERE code = ?1 ORDER BY day DESC LIMIT ?2)').bind(id, KEEP)
      ]);
      return say(200, { code: id });
    } catch (e) { return say(503, { error: 'try again later' }); } // over the free plan's daily limit, or the database is away. The game keeps its own copy and tries again
  }
};
