/* Keeps a copy of each player's save, so progress survives a cleared browser and follows them to another device. Runs on Cloudflare Workers with one D1 database.
   No names, no logins: the server makes up a 12-letter code, and whoever has the code has the save.
     GET  with x-save-code        { code, save }, or 404
     PUT  a save, with x-save-code if there is one     { code }. Without a code, or with one it doesn't know, it makes a new one
   One row a day for each code, for the last KEEP days it was used, so a bad save can be undone. */
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = /^[2-9A-HJ-NP-Z]{12}$/, MOST = 200 * 1024, KEEP = 10; // no 0, 1, I or O, so a code is easy to read out
const make = () => { let s = ''; while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 12) s += LETTERS[b % 31]; return s; };
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x), int = (v, or) => Number.isInteger(v) && v > 0 ? v : or;

export default {
  async fetch(req, env) {
    const from = req.headers.get('origin') || '', ok = (env.SITES || '').split(',').map(s => s.trim()).includes(from), head = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin', ...(ok ? { 'access-control-allow-origin': from } : {}) };
    const say = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: head });
    if (!ok) return say(403, { error: 'only the game can use this' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...head, 'access-control-allow-methods': 'GET, PUT', 'access-control-allow-headers': 'content-type, x-save-code', 'access-control-max-age': '86400' } });
    const typed = (req.headers.get('x-save-code') || '').toUpperCase().replace(/[^0-9A-Z]/g, ''), code = CODE.test(typed) ? typed : '';
    try {
      const last = () => code ? env.DB.prepare('SELECT v, body FROM saves WHERE code = ? ORDER BY day DESC LIMIT 1').bind(code).first() : null;
      if (req.method === 'GET') { const r = await last(); return r ? say(200, { code, save: JSON.parse(r.body) }) : say(404, { error: 'no such save' }); }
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
