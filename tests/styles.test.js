// The periodic table's own class names must never be styled on their own, or a style meant for another page lands on the table.
const fs = require('fs'), dir = __dirname + '/..', page = fs.readFileSync(dir + '/index.html', 'utf8'), css = [...page.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('').replace(/\/\*[\s\S]*?\*\//g, '');
const used = new Set([...fs.readFileSync(dir + '/js/ptable.js', 'utf8').matchAll(/class="([\w -]+)"/g)].flatMap(m => m[1].split(' ')).filter(c => c && c.length < 4)); let bad = [];
for (const m of css.matchAll(/([^{}]+)\{/g)) for (const s of m[1].split(',')) { const c = (s.trim().match(/^\.([\w-]+)(?=[\s:.[]|$)/) || [])[1]; if (used.has(c) && !['el', 'pt'].includes(c)) bad.push(s.trim()); }
if (bad.length) { console.log('styles that would land on the periodic table:', bad.join(' | ')); process.exit(1); } console.log(`styles OK: ${[...used].join(' ')} are only styled inside the table`);
