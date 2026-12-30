// The game's files without the drawing, in the order index.html loads them. Tests load the same ones.
const fs = require('fs'), dir = process.env.GAME || __dirname + '/..', page = fs.readFileSync(dir + '/index.html', 'utf8');
module.exports = [...page.matchAll(/<script src="js\/([\w]+)\.js"><\/script>/g)].map(m => m[1]).filter(f => /^(maths|data|chem|big|cards|atoms|catalog|pack|ch\d+|book|coach)$/.test(f));
