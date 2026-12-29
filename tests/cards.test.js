for(const f of ['data','chem','big','cards','atoms']) require(__dirname + '/../js/'+f+'.js');
let bad=0; const fail=(...a)=>{bad++;console.log('FAIL',...a)}, seen=new Set(), out=[];
for(const l of DATA.LEVELS.filter(l=>l.kind))for(const k of [...l.pool,l.boss]){ if(!CARDS.has(k)){fail('no card',k);continue} const it=CARDS.get(k); if(/undefined/.test(JSON.stringify(it)))fail('undef',k);
  for(let t=0;t<40;t++){const c=it.make(); if(!c.phases)c.phases=[]; const s=JSON.stringify(c,(q,v)=>v instanceof Set?[...v]:v); if(/undefined|NaN(?!O)/.test(s))fail(k,s.match(/.{60}(undefined|NaN(?!O)).{40}/)[0]);
    c.phases.forEach(p=>{ if(p.quiz){const R=p.multi?p.right:[p.right]; [...R,...(p.okay||[]),...(p.also?[p.also]:[])].forEach(r=>{if(!p.opts.includes(r))fail(k,p.ask,'right not offered',r)}); if(new Set(p.opts).size!==p.opts.length)fail(k,p.ask,'dup',p.opts); if(p.opts.length<2)fail(k,'few'); if(!p.why)fail(k,'no why')} });
    if(t===0)out.push([k,'  ['+it.text+']',...c.phases.map(p=>p.quiz?`   ${p.ask} => ${p.right} | ${p.why}`:`   ${p.t}: ${p.ask||''} ${p.req?'{'+[...p.req].map(i=>c.atoms[i].el+i).join(' ')+'}':''} ${p.why||''}`)].join('\n'))}}
console.log(bad?bad+' failures':'cards OK'); if(process.argv[2]) console.log(out.filter(o=>new RegExp(process.argv[2]).test(o)).join('\n').replace(/<[^>]+>/g,''));
