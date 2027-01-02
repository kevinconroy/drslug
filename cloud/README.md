# Saves online

GitHub Pages only serves files, so it can't keep anyone's progress. This small service does. It runs on Cloudflare: one Worker (`worker.js`) and one D1 database (`schema.sql`). The free plan is plenty.

Each player gets a 12-letter code, like `K7QF-29TM-XWBA`. There are no passwords. Whoever has the code has the save, so it's like a library card number: fine for chemistry stars, not for anything private.

Players can give an email address. The service keeps a keyed hash of it, not the address, so it can tell when the same person signs up somewhere else but nobody can read the list.

It's running at `https://dr-slug-saves.kevinconroy.workers.dev/`. Opening that address in a browser says "only the game can use this", which is right. A plain visit isn't the game.

## Change it

`worker.js` doesn't update itself when you push. Either paste the new version into the Cloudflare dashboard (**Workers & Pages, dr-slug-saves, Edit code, Deploy**), or run this in the `cloud` folder:

    npx wrangler login
    npx wrangler deploy

To turn backups off, make the address in `js/config.js` blank and push. The game goes back to saving in the browser only.

## Emailed links

Cloudflare's free plan only sends email to addresses verified in the account. Those are listed in the variable `EMAILS` in the dashboard, separated by commas, and not in this project, because it's public. Anyone on the list who types their address on a new device is emailed a link to their save. Anyone else types their code.

To add someone: in the dashboard, **Email Service, Email Routing, Destination addresses**, add the address. When they've clicked the link in Cloudflare's email, add them to `EMAILS` too. To send to everyone, move to the Workers Paid plan and change the check for `can` in `worker.js`.

It needs the binding `EMAIL` (type: send email) and the variables `EMAILS`, `FROM` (the sender, at a domain set up under Email Sending) and `HOME` (the game's address, with a slash on the end). Without them everything else works, and everyone uses a code.

## Private papers

A practice exam can have a version that only some accounts can open. It's kept in the table `papers`, one row for each exam (`m1`, `m2` or `f`), with the same JSON that `js/mocks.js` uses for a version. It's never in this project, because that's public.

The variable `PAPERS` in the dashboard lists the addresses that can open them. They have to be in `EMAILS` too. Typing the address isn't enough: the link we email to it carries a pass, and the game sends that pass to get the papers. To take access away, delete the rows from `passes`, and take the address out of `PAPERS`.

## Set up another one

1. Run `npx wrangler login`, then `npx wrangler d1 create dr-slug-saves`.
2. Put the `database_id` it prints in `wrangler.jsonc`, and your site's address in `SITES`. Then run this. Changes to `schema.sql` are safe to run again:

       npx wrangler d1 execute dr-slug-saves --remote --file schema.sql
       npx wrangler deploy

3. Put your site and the address it prints in `js/config.js`, with a slash on the end, and push.

## Good to know

- The game always saves in the browser first. If this service is down or over its daily limit, nobody loses anything, and it tries again later.
- It keeps one copy a day for each code, for the last ten days that code was used. To see them: `npx wrangler d1 execute dr-slug-saves --remote --command "SELECT day, v, app, length(body) FROM saves WHERE code = 'K7QF29TMXWBA'"`.
- A page from before an update can't write over a save from a newer version. It asks the player to reload.
- `SITES` in `wrangler.jsonc` lists the addresses allowed to use it. `NEW_A_DAY` caps how many new codes it makes in a day.
- `node tests/cloud.test.js` checks it without an account.
