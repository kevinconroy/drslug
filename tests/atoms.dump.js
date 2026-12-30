// many random copies of every number card, for atoms.check.py to recompute
for (const f of ['maths','data','chem','big','cards','atoms','scenes']) require(__dirname + '/../js/'+f+'.js');
const t=s=>String(s).replace(/<[^>]+>/g,''), out=[]; const T=Object.keys(CARDS.types);
for (const k of [...new Set(DATA.LEVELS.flatMap(l=>[...l.pool,l.boss]))].filter(k=>k.includes(':')&&T.includes(k.split(':')[0]))) for (let i=0;i<150;i++) { const c=CARDS.get(k).make(); out.push({k, goal:c.goal, want:Array.isArray(c.want)?c.want:c.want??null, mean:c.mean, n:c.n, rows:c.scene==='boxes'?c.st.rows.map(r=>[r.lab,r.occ.length,r.exp]):null, core:c.core, pct:c.pct, els:c.els, from:c.from, to:c.to, a:c.a, b:c.b, stops:c.stops, par:c.phases.map(p=>p.par&&{goal:p.par.goal,tol:p.par.tol}).find(Boolean), q:c.phases.map(p=>({ask:t(p.ask),sub:p.sub?t(p.sub):'',t:p.t||'quiz',right:p.right&&!p.multi?t(p.right):p.right,opts:p.opts&&p.opts.map(t),also:p.also,why:t(p.why)}))}); }
console.log(JSON.stringify(out));
