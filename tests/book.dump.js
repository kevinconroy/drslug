for (const f of ['data','chem','big','cards','atoms','book']) require(__dirname + '/../js/'+f+'.js');
const out=[]; for (const s of READ.SECTIONS) for (const k of s.ask) for (let i=0;i<120;i++) { const c=CARDS.get(k).make(); c.phases.forEach((p,j)=>out.push({n:s.n,k,ask:p.ask,sub:p.sub||'',right:p.right,opts:p.opts,why:p.why,note:c.notes[j]})); }
const bad=[]; READ.SECTIONS.forEach(s=>{ if(!s.keys.length) bad.push(s.n); s.keys.forEach(k=>{ if(!(k.includes(':')?CARDS.has(k):DATA.COMPOUNDS[k])) bad.push(k); }); });
console.log(JSON.stringify({out,bad,sections:READ.SECTIONS.length}));
