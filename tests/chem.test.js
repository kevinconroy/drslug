for (const f of ['data', 'chem', 'big', 'cards', 'atoms', 'catalog']) require(__dirname + '/../js/' + f + '.js');
const {COMPOUNDS,LEVELS,ELEMENTS}=DATA, C=CHEM; let bad=0; const fail=(...a)=>{bad++;console.log('FAIL',...a)};
const used=new Set(LEVELS.flatMap(l=>[...l.pool,l.boss]));
for(const l of LEVELS)for(const k of [...l.pool,l.boss]) if(!k.includes(':')&&!COMPOUNDS[k]) fail('level key',l.id,k);
for(const k in COMPOUNDS){ const m=C.get(k);
  // atoms in the label match atom list
  const cnt={}; const body=m.q?k.replace(Math.abs(m.q)>1?/\d[+-]$/:/[+-]$/,''):k; body.replace(/([A-Z][a-z]?)(\d*)/g,(_,e,n)=>{cnt[e]=(cnt[e]||0)+(+n||1)});
  if(JSON.stringify(Object.entries(cnt).sort())!==JSON.stringify(Object.entries(m.count).sort())) fail(k,'formula vs atoms',cnt,m.count);
  m.forms.forEach((f,fi)=>{ const p=C.placed(f); if(p!==m.total) fail(k,'form',fi,'electrons',p,'vs',m.total);
    const q=f.atoms.reduce((s,_,i)=>s+C.fc(f,i),0); if(q!==m.q) fail(k,'fc sum',q,m.q);
    f.atoms.forEach((a,i)=>{const n=C.around(f,i); if(a.el==='H'&&n!==2)fail(k,'H duet'); else if(a.el!=='H'&&n!==8&&!(m.opt.lp||m.opt.rad||m.opt.alt||['PF5','PCl5','SF6'].includes(k))) fail(k,a.el,i,'has',n);});
    // shuffled copy still matches, with and without lone pairs
    const n=f.atoms.length, perm=[...Array(n).keys()].sort(()=>Math.random()-.5), g={atoms:[],bonds:f.bonds.map(b=>({a:perm[b.b],b:perm[b.a],o:b.o})).reverse()}; f.atoms.forEach((a,i)=>g.atoms[perm[i]]={...a});
    if(!C.check(g,m,true).ok||!C.check(g,m,false).ok) fail(k,'shuffle not accepted');
    // any single mutation is rejected
    f.atoms.forEach((a,i)=>{const h=JSON.parse(JSON.stringify(f)); h.atoms[i].lp+=1; if(C.check(h,m,true).ok)fail(k,'extra lp accepted')});
    f.bonds.forEach((b,i)=>{const h=JSON.parse(JSON.stringify(f)); h.bonds[i].o=h.bonds[i].o%3+1; const r=C.check(h,m,true); if(r.ok)fail(k,'wrong order accepted'); if(!r.msg)fail(k,'no msg')});
    // flat layout has no overlaps
    const P=C.flat(f); P.forEach((p,i)=>P.forEach((q,j)=>{if(j>i&&Math.hypot(p[0]-q[0],p[1]-q[1])<.6)fail(k,'flat overlap',i,j,Math.hypot(p[0]-q[0],p[1]-q[1]).toFixed(2))}));
  });
  const M=C.model(m); M.pos.forEach((p,i)=>{if(p.some(Number.isNaN))fail(k,'nan');M.pos.forEach((q,j)=>{if(j>i&&C.V.len(C.V.sub(p,q))<.75)fail(k,'3d overlap',i,j,C.V.len(C.V.sub(p,q)))})});
  // angle question matches 3D model
  C.angles(m).forEach(q=>{const u=C.V.sub(M.pos[q.a],M.pos[q.c]),v=C.V.sub(M.pos[q.b],M.pos[q.c]);const t=C.ang3(u,v);if(Math.abs(t-q.real)>9)fail(k,'model angle',t.toFixed(1),'asked',q.real)
    if(C.gradeAngle(q.real,q,3).r!=='bull')fail(k,'real not bull')});
  const f=m.forms[0];
  console.log(k.padEnd(11),String(m.total).padStart(3)+'e','d'+String(m.d).padStart(2), used.has(k)?' ':'unused', m.q?'ion     ':C.polar(m)?'polar   ':'nonpolar', C.dipole(m).toFixed(2), m.centers.map(i=>{const s=C.site(f,i);return f.atoms[i].el+':'+s.epg+'/'+s.shape+'/'+s.hyb}).join(' ; '),'|',C.angles(m).map(q=>f.atoms[q.a].el+'-'+f.atoms[q.c].el+'-'+f.atoms[q.b].el+' '+q.ideal+'>'+q.real).join(', '),'| fc',f.atoms.map((a,i)=>C.fc(f,i)?a.el+C.sign(C.fc(f,i)):'').filter(Boolean).join(' '));
}
// specific wrong answers
const t=(m,g,l=true)=>console.log(m,'->',C.check(g,C.get(m),l).msg);
t('H2O',{atoms:[{el:'H',lp:0,rad:0},{el:'H',lp:0,rad:0},{el:'O',lp:2,rad:0}],bonds:[{a:0,b:1,o:1},{a:1,b:2,o:1}]});
t('CO2',{atoms:[{el:'C',lp:0,rad:0},{el:'O',lp:1,rad:0},{el:'O',lp:3,rad:0}],bonds:[{a:0,b:1,o:3},{a:0,b:2,o:1}]});
t('CO2',{atoms:[{el:'C',lp:0,rad:0},{el:'O',lp:3,rad:0},{el:'O',lp:3,rad:0}],bonds:[{a:0,b:1,o:1},{a:0,b:2,o:1}]});
t('CO2',{atoms:[{el:'O',lp:0,rad:0},{el:'O',lp:3,rad:0},{el:'C',lp:3,rad:0}],bonds:[{a:0,b:1,o:1},{a:0,b:2,o:1}]});
t('NH3',{atoms:[{el:'N',lp:0,rad:0},{el:'H',lp:0,rad:0},{el:'H',lp:0,rad:0},{el:'H',lp:0,rad:0}],bonds:[{a:0,b:1,o:1},{a:0,b:2,o:1},{a:0,b:3,o:1}]});
console.log(bad?bad+' failures':'ALL OK', Object.keys(COMPOUNDS).length,'compounds');
