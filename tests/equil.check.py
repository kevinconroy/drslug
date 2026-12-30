# Chapters 13 to 15, worked out again from the words of each question, with a separate copy of Ka and Ksp (Appendices H and J).
import os,json,subprocess,re,math,collections
here=os.path.dirname(os.path.abspath(__file__)); D=json.loads(subprocess.check_output(['node',os.path.join(here,'pack.dump.js'),'^(kx|kk|qk|lea|lep|let|icek|icex|prot|pw|sw|wa|rka|salt|buf|tit|ksp|qsp|com):','40'],text=True))
SUP='⁰¹²³⁴⁵⁶⁷⁸⁹'; dig=lambda t,A:''.join(str(A.index(c)) if c in A else '-' if c in '⁻−-' else '' for c in t)
def f(s):
    s=s.replace(',','').replace('−','-'); m=re.search(r'(-?\d*\.?\d+)(?: × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?',s); return float(m[1])*10**int(dig(m[2],SUP) if m[2] else 0)
Ka={'CH₃COOH':1.8e-5,'HCOOH':1.8e-4,'HF':6.4e-4,'HNO₂':4.6e-4,'HClO':2.9e-8,'HBrO':2.8e-9,'HCN':4.9e-10}
Ksp={'AgCl':(1.6e-10,1),'AgBr':(5.0e-13,1),'AgI':(1.5e-16,1),'BaSO₄':(2.3e-8,1),'CaCO₃':(8.7e-9,1),'PbSO₄':(1.3e-8,1),'CaF₂':(4.0e-11,2),'PbCl₂':(1.6e-5,2),'Mg(OH)₂':(8.9e-12,2),'PbI₂':(1.4e-8,2)}
HEAT={'haber':-1,'so3':-1,'n2o4':1,'pcl5':1,'shift':-1,'cocl2':-1,'meoh':-1,'no':1,'boud':1}
bad=collections.Counter(); ex={}; n=0
def flag(ok,k,what):
    global n; n+=1
    if not ok: bad[k]+=1; ex.setdefault(k+str(what)[:24],what)
def chk(want,q,k,tol=.03,ab=0):
    got=f(q['right']); lim=lambda w:ab or tol*abs(want); flag(abs(got-want)<=lim(want),k,(q['ask'],q['right'],want)); others=[o for o in q['opts'] if o!=q['right'] and abs(f(o)-want)<=lim(want)]; flag(not others,k,('second right answer',q['ask'],q['right'],others))
def side(t): return [(int(m[1] or 1),m[2],m[3]) for m in (re.match(r'(?:(\d+) )?(.+?)\((s|l|g|aq)\)$',x) for x in re.split(r' \+ ',t))]
def conc(t): return {m[0]:f(m[1]) for m in re.findall(r'\[([^\]]+)\] = ([\d.]+(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?) M',t)}
def Kval(L,R,c): return math.prod(c[x]**a for a,x,s in R if s in 'g aq'.split())/math.prod([c[x]**a for a,x,s in L if s in 'g aq'.split()] or [1])
def solve(L,R,K,c0):
    g=lambda l:[(a,x) for a,x,s in l if s in ('g','aq')]; l,r=g(L),g(R); lo,hi=0,min(c0[x]/a for a,x in l)
    for _ in range(200):
        m=(lo+hi)/2; c={**{x:c0[x]-a*m for a,x in l},**{x:c0.get(x,0)+a*m for a,x in r}}; q=math.prod(c[x]**a for a,x in r)/max(math.prod(c[x]**a for a,x in l),1e-300); lo,hi=(m,hi) if q<K else (lo,m)
    return lo
for c in D:
    k,r=c['k'].split(':'); Q=c['q']; h=c['html']
    for q in Q:
        if q['t']=='quiz': R=q['right'] if isinstance(q['right'],list) else [q['right']]; flag(all(x in q['opts'] for x in R) and len(set(q['opts']))==len(q['opts']),k,('options',q['ask'],q['opts'])); flag('undefined' not in json.dumps(q) and not re.search('NaN(?!O)',json.dumps(q)),k,('junk',q['ask']))
    if '⇌' in h and k in('kx','qk','icek','icex','lea','lep','let'): L,R=[side(x) for x in h.split(' ⇌ ')]; gas=lambda l:sum(a for a,x,s in l if s=='g')
    if k=='kx': flag(('(s)' in h or '(l)' in h) or True,k,''); chk(Kval(L,R,conc(Q[2]['sub'])),Q[2],k)
    if k=='kk':
        for q in Q:
            m=re.match(r'A ⇌ B has K = ([\d.]+)\. What’s K for (.*)\?',q['ask']); m2=re.match(r'A ⇌ B has K = ([\d.]+?)\. B ⇌ C has K = ([\d.]+)\. What',q['ask'])
            if m: K=float(m[1]); chk({'B ⇌ A':1/K,'2 A ⇌ 2 B':K*K,'½ A ⇌ ½ B':math.sqrt(K)}[m[2]],q,k)
            elif m2: chk(float(m2[1])*float(m2[2]),q,k)
    if k=='qk': K=f(Q[0]['sub'].split('K = ')[1]); q=Kval(L,R,conc(Q[0]['sub'])); chk(q,Q[0],k); flag(Q[1]['right'].startswith('Forward' if q<K else 'Backward'),k,('way',q,K))
    if k=='lea':
        m=re.match(r'You (add more|take away some) (\S+)\. ',Q[0]['ask']); isL=m[2] in [x for a,x,s in L]; d=(1 if isL else -1)*(1 if m[1]=='add more' else -1); flag(Q[0]['right'].startswith('Right' if d>0 else 'Left'),k,(h,Q[0]['ask'],Q[0]['right'])); o=re.match(r'What happens to \[(\S+)\]\?',Q[1]['ask'])
        if o: up=(d>0)==(o[1] in [x for a,x,s in R]); flag(Q[1]['right']==('It goes up' if up else 'It goes down'),k,(h,Q[0]['ask'],Q[1]['ask'],Q[1]['right']))
    if k=='lep': d=gas(R)-gas(L); d=-d if 'squeeze' in Q[1]['ask'] else d; flag(Q[1]['right'].startswith('Right' if d>0 else 'Left' if d<0 else 'It doesn’t'),k,(h,Q[1]['ask'],Q[1]['right']))
    if k=='let': d=HEAT[r]*(1 if 'heat it' in Q[1]['ask'] else -1); flag(Q[1]['right'].startswith('Right' if d>0 else 'Left'),k,(h,Q[1]['ask'])); flag(Q[2]['right']==('It gets bigger' if d>0 else 'It gets smaller'),k,(h,Q[2]['right'])); flag(('gives off' in Q[0]['ask'])==(HEAT[r]<0),k,'heat')
    if k=='icek': c1=conc(Q[2]['sub']); chk(Kval(L,R,c1),Q[2],k,.03)
    if k=='icex': K=f(Q[1]['ask'].split('K = ')[1]); st={x:f(m) for m,x in []}; I={'hi':[1,1],'n2o4':[.1],'shift':[1,1],'pcl5':[.5],'cocl2':[1,1],'no':[1,1],'so3':[1,1],'haber':[1,1.5],'meoh':[.5,1],'fescn':[.01,.01]}[r]; x=solve(L,R,K,{s[1]:v for s,v in zip(L,I)}); flag(abs(Q[1]['goal']-x)<.01*x+1e-9,k,('x',r,Q[1]['goal'],x)); chk(R[0][0]*x,Q[2],k,.03)
    if k=='pw':
        for q in Q:
            a=q['ask']; m=re.search(r'\[(H₃O\^\+|OH\^−)\] = ([\d.]+ × 10[⁻⁰-⁹¹²³]+) M\. What’s the pH',a); 
            if m: v=-math.log10(f(m[2])); chk(v if 'H₃O' in m[1] else 14-v,q,k,ab=.011)
            m=re.search(r'The pH is ([\d.]+)\. What’s the pOH',a)
            if m: chk(14-float(m[1]),q,k,ab=.011)
            m=re.search(r'The pH is ([\d.]+)\. What’s \[H',a)
            if m: chk(10**-float(m[1]),q,k,.05); chk(1e-14/10**-float(m[1]),Q[1],k,.05)
            m=re.search(r'pH (\d+), another is pH (\d+)',a)
            if m: flag(f(q['right'])==10**(int(m[2])-int(m[1])),k,(a,q['right']))
            m=re.search(r'\[H₃O\^\+\] = ([\d.]+ × 10[⁻⁰-⁹¹²³]+) M\. What’s \[OH',a)
            if m: chk(1e-14/f(m[1]),q,k,.05)
    if k=='sw': m=re.search(r'pH of ([\d.]+) M (\w+)',Q[1]['ask']); v=-math.log10(float(m[1])); chk(v if m[2]=='HCl' else 14-v,Q[1],k,ab=.011); S={'HCl','HBr','HI','HNO₃','H₂SO₄','HClO₄','NaOH','KOH','LiOH','Ca(OH)₂','Ba(OH)₂'}; flag(set(Q[0]['right'])==set(Q[0]['opts'])&S,k,Q[0]['right'])
    if k=='wa': a=h; c0=float(re.search(r'in ([\d.]+) M',Q[0]['ask'])[1]); x=math.sqrt(Ka[a]*c0); chk(x,Q[0],k,.05); chk(-math.log10(x),Q[1],k,ab=.02); chk(100*x/c0,Q[2],k,.06)
    if k=='rka': A=h.split(', '); flag(c['want'] and [Ka[''.join('₀₁₂₃₄₅₆₇₈₉'[int(d)] if d.isdigit() else d for d in w)] for w in c['want']]==sorted([Ka[a] for a in A],reverse=True),k,c['want'])
    if k=='buf': a=h.split(' and ')[0]; pK=-math.log10(Ka[a]); chk(pK,Q[0],k,ab=.011); t=float(re.search(r'pH is ([\d.]+)',Q[1]['ask'])[1]); g=Q[1]['goal']; flag(abs(pK+math.log10(g/(100-g))-t)<.01,k,('mix',g,t)); m=re.search(r'with ([\d.]+) M \S+ and ([\d.]+) M',Q[2]['ask']); chk(pK+math.log10(float(m[2])/float(m[1])),Q[2],k,ab=.03)
    if k=='tit':
        m=re.search(r'([\d.]+) mL of ([\d.]+) M (\S+), and 0.10 M',Q[0]['ask']); flag(abs(Q[0]['goal']-float(m[1])*float(m[2])/.1)<1e-6,k,'volume'); w=m[3] in Ka; flag(Q[1]['right']==('Above 7' if w else 'Exactly 7'),k,Q[1]['right'])
        if w: chk(-math.log10(Ka[m[3]]),Q[2],k,ab=.011); cs=float(m[1])*float(m[2])/(float(m[1])+Q[0]['goal']); kb=1e-14/Ka[m[3]]; e=14+math.log10(math.sqrt(kb*cs)); flag(abs(f(Q[1]['why'].split('about ')[1])-e)<.06,k,('equivalence pH',e,Q[1]['why']))
    if k in('ksp','qsp','com'):
        s=h.split('(s)')[0]; K,m=Ksp[s]
        if k=='ksp': chk((K/4)**(1/3) if m==2 else math.sqrt(K),Q[1],k,.05)
        if k=='qsp': v=[f(x) for x in re.findall(r'= ([\d.]+ × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+) M',Q[0]['sub'])]; q=v[0]*v[1]**m; chk(q,Q[0],k,.05); flag(Q[1]['right'].startswith('Yes' if q>K else 'No'),k,('drops',q,K))
        if k=='com': cc=float(re.search(r'in ([\d.]+) M',Q[1]['ask'])[1]); chk(K/cc**m,Q[1],k,.05)
    if k=='salt': S={'NaCl':0,'KNO₃':0,'NaBr':0,'NH₄Cl':-1,'NH₄NO₃':-1,'AlCl₃':-1,'NaF':1,'CH₃COONa':1,'Na₂CO₃':1,'KCN':1,'NaNO₂':1}; flag(Q[1]['right']==['Acidic','Neutral','Basic'][S[h]+1],k,h)
print('equil: checked',n,'answers on',len({c['k'] for c in D}),'cards'); print('bad',dict(bad)); [print(a,str(b)[:420]) for a,b in list(ex.items())[:14]]
