// every question on the cards for chapters 12 and up, as plain text, for the check scripts
for (const f of require('./files.js')) require((process.env.GAME || __dirname + '/..') + '/js/' + f + '.js');
const SUB = '₀₁₂₃₄₅₆₇₈₉', t = s => typeof s === 'string' ? s.replace(/<sub>(\d+)<\/sub>/g, (_, d) => [...d].map(c => SUB[c]).join('')).replace(/<sub>f<\/sub>/g, 'f').replace(/<sup>([^<]*)<\/sup>/g, '^$1').replace(/<br>/g, ' ; ').replace(/<[^>]+>/g, '') : s;
const want = process.argv[2] && new RegExp(process.argv[2]), n = +(process.argv[3] || 12), out = [], ks = [...new Set(Object.keys(PACK.ideas).flatMap(l => COACH.of(l)).flatMap(i => i.keys))].filter(k => k.includes(':') && (!want || want.test(k)));
for (const k of ks) for (let i = 0; i < n; i++) { const c = CARDS.get(k).make(); out.push({ k, name: t(c.name), html: t(c.html), want: Array.isArray(c.want) ? c.want : null, st: c.st, q: c.phases.map(p => ({ t: p.t || 'quiz', ask: t(p.ask || ''), sub: t(p.sub || ''), right: Array.isArray(p.right) ? p.right.map(t) : t(p.right), opts: p.opts && p.opts.map(t), why: t(p.why || ''), clue: t(p.clue || ''), goal: p.par && p.par.goal })) }); }
console.log(JSON.stringify(out));
