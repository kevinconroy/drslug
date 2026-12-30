# Saves online

GitHub Pages only serves files, so it can't keep anyone's progress. This small service does. It runs on Cloudflare: one Worker (`worker.js`) and one D1 database (`schema.sql`). The free plan is plenty.

Each player gets a 12-letter code, like `K7QF-29TM-XWBA`. No names, no logins. Whoever has the code has the save, so it's like a library card number: fine for chemistry stars, not for anything private.

## Turn it on

1. Make a free account at cloudflare.com, then in this folder:

       npx wrangler login
       npx wrangler d1 create dr-slug-saves

2. Copy the `database_id` it prints into `wrangler.jsonc`, then:

       npx wrangler d1 execute dr-slug-saves --remote --file schema.sql
       npx wrangler deploy

3. Put the address it prints into `js/config.js`, with a slash on the end, and push:

       window.SLUG_CLOUD = 'https://dr-slug-saves.YOUR-NAME.workers.dev/';

Leave it blank and the game keeps saving in the browser only.

## Good to know

- The game always saves in the browser first. If this service is down or over its daily limit, nobody loses anything, and it tries again later.
- It keeps one copy a day for each code, for the last ten days that code was used. To see them: `npx wrangler d1 execute dr-slug-saves --remote --command "SELECT day, v, app, length(body) FROM saves WHERE code = 'K7QF29TMXWBA'"`.
- A page from before an update can't write over a save from a newer version. It asks the player to reload.
- `SITES` in `wrangler.jsonc` lists the addresses allowed to use it. `NEW_A_DAY` caps how many new codes it makes in a day.
- `node tests/cloud.test.js` checks it without an account.
