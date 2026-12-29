# recompute the answers of the reaction, energy, light and big-molecule cards with separate code
import os,json,subprocess,re,collections,math
D=json.loads(subprocess.check_output(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'more.dump.js')],text=True)); bad=collections.Counter(); ex={}; done=collections.Counter()
BE={'H–H':436,'Cl–Cl':243,'F–F':160,'H–Cl':432,'H–F':569,'O–H':464,'O=O':498,'N≡N':946,'N–H':390,'C–H':415,'C–Cl':330,'C=C':611,'C–C':345,'C≡O':1080,'C–O':350}
B={'H2':{'H–H':1},'Cl2':{'Cl–Cl':1},'F2':{'F–F':1},'O2':{'O=O':1},'N2':{'N≡N':1},'HCl':{'H–Cl':1},'HF':{'H–F':1},'H2O':{'O–H':2},'NH3':{'N–H':3},'CH4':{'C–H':4},'CH3Cl':{'C–H':3,'C–Cl':1},'C2H4':{'C=C':1,'C–H':4},'C2H6':{'C–C':1,'C–H':6},'CO':{'C≡O':1},'CH3OH':{'C–H':3,'C–O':1,'O–H':1}}
RX={'en:HCl':('H2 Cl2','HCl HCl'),'en:HF':('H2 F2','HF HF'),'en:H2O':('H2 H2 O2','H2O H2O'),'en:NH3':('N2 H2 H2 H2','NH3 NH3'),'en:CH3Cl':('CH4 Cl2','CH3Cl HCl'),'en:C2H6':('C2H4 H2','C2H6'),'en:split':('HCl HCl','H2 Cl2'),'en:unwater':('H2O H2O','H2 H2 O2'),'en:CH3OH':('CO H2 H2','CH3OH')}
W=dict(H=1.00794,C=12.0107,N=14.0067,O=15.9994,Na=22.98977,Mg=24.305,Al=26.98154,Cl=35.453,K=39.0983,Fe=55.845)
SUP=str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹⁻₀₁₂₃₄₅₆₇₈₉−','0123456789-0123456789-')
def num(s):
    s=s.translate(SUP).replace(',',''); m=re.match(r'\s*([+-]?[\d.]+) × 10(-?\d+)',s); return float(m[1])*10**int(m[2]) if m else float(re.search(r'[+-]?\d*\.?\d+',s)[0])
def cnt(f): 
    c=collections.Counter(); [c.update({e:int(n or 1)}) for e,n in re.findall(r'([A-Z][a-z]?)(\d*)',f)]; return c
mass=lambda f:sum(W[e]*n for e,n in cnt(f).items())
def ck(ok,k,m): 
    done[k.split(':')[0]]+=1
    if not ok: bad[k]+=1; ex.setdefault(k,m)
def only(q,f,k): r=[o for o in q['opts'] if f(o)]; ck(r==[q['right']],k,(q['ask'],q['right'],q['opts'],r))
VAL=dict(H=1,B=3,C=4,N=5,O=6,F=7,S=6,Cl=7,Br=7); HY={1:'s',2:'sp',3:'sp²',4:'sp³'}; ANG={2:'180',3:'120',4:'109.5'}
for c in D:
    k=c['k']; ty=k.split(':')[0]; Q=c['q']; A=c['atoms']; qs=[q for q in Q if q['t']=='quiz']
    deg=lambda i:sum(i in b[:2] for b in c['bonds'])+A[i][2]; order=lambda i:sum(b[2] for b in c['bonds'] if i in b[:2])+A[i][2]
    sn=lambda i:deg(i)+A[i][1]
    if ty=='en':
        r,p=[sum(sum(BE[b]*n for b,n in B[m].items()) for m in s.split()) for s in RX[k]]; dH=r-p; f=RX[k][0].split()[0]; n1=RX[k][0].split().count(f)
        only(qs[0],lambda o:num(o)==r,k); only(qs[1],lambda o:num(o)==p,k); only(qs[2],lambda o:num(o)==dH,k); only(qs[3],lambda o:('lower' in o)==(dH<0) and ('Exo' in o)==(dH<0),k)
        if 'arrow' in qs[4]['ask']: ck(qs[4]['right']==('B' if 'ΔH' in qs[4]['ask'] else 'A'),k,qs[4]); continue
        amt=float(re.search(r'for ([\d.]+) mol\?',qs[4]['ask'])[1]); ck(all(len(o)<14 for o in qs[4]['opts']),k,qs[4]['opts']); ck(f'with {n1} mol of {f}.' in qs[4]['ask'],k,qs[4]['ask']); only(qs[4],lambda o:abs(num(o)-dH*amt/n1)<1e-6,k)
        for q in qs[:2]:
            for b,v in re.findall(r'(\S+) is (\d+)',q['ask']): ck(BE[b]==int(v),k,q['ask'])
    if ty=='best':
        fc=lambda i:VAL[A[i][0]]-2*A[i][1]-order(i)
        for i in range(6): ck(fc(i)==A[i][3] and 2*A[i][1]+2*order(i)==8,k,(i,A))
        for q in qs[:2]: only(q,lambda o:int(o.translate(SUP))==fc(q['c']),k)
        T=[fc(i) for i in(0,1,2)]; L=[fc(i) for i in(3,4,5)]; EN=dict(C=2.55,N=3.04,O=3.44,S=2.58); cost=lambda f,o:(sum(abs(x) for x in f),-max([EN[A[o+i][0]] for i in range(3) if f[i]<0] or [9])); g='Top' if cost(T,0)<cost(L,3) else 'Bottom'; F,o=(T,0) if g=='Top' else (L,3)
        r=qs[2]['right']; ck(r.startswith(g),k,(r,T,L)); m=re.search('−1 sits on (\\w+)',r)
        if m: ck({'oxygen':'O','nitrogen':'N','sulfur':'S'}[m[1]]==[A[o+i][0] for i in range(3) if F[i]==-1][0],k,r)
        ne=6 if 0 else sum(VAL[a[0]] for a in A[:3])+(1 if k.endswith('-') else 0); ck(sum(2*a[1] for a in A[:3])+2*sum(b[2] for b in c['bonds'] if b[0]<3)==ne,k,'e count')
    if ty in('rx','bal'):
        e=c['eq']; L=collections.Counter(); R=collections.Counter(); [L.update({x:n*s['n'] for x,n in cnt(s['f']).items()}) for s in e['A']]; [R.update({x:n*s['n'] for x,n in cnt(s['f']).items()}) for s in e['Z']]; ck(L==R,k,(L,R))
        if ty=='rx':
            n=e['amt']; q=[n[i]/e['A'][i]['n'] for i in(0,1)]; y=min(q)*e['Z'][0]['n']
            for x in qs:
                if 'weigh out' in x['ask']: g=float(re.search(r'out ([\d.]+) g',x['ask'])[1]); only(x,lambda o:abs(num(o)-g/mass(e['A'][0]['f']))<.01*num(o),k)
                if 'limiting' in x['ask']: ck(x['right']==e['A'][q.index(min(q))]['f'],k,x)
                if 'theoretical yield of' in x['ask']: only(x,lambda o:abs(num(o)-y)<.006,k)
                if 'percent yield' in x['ask']: a=float(re.search(r'isolate ([\d.]+)',x['ask'])[1]); only(x,lambda o:abs(num(o)-100*a/y)<.3,k)
    if ty in('big','sig'):
        for q in qs:
            if q['ask'].startswith('What’s the hybridization'): 
                s=sn(q['c']); ck(q['right']==HY[s] and (q['also'] is None or q['also']=='sp²' and s==4),k,q)
            if q['ask'].startswith('What bond angle'): ck(q['right']==f"About {ANG[sn(q['c'])]}°",k,q)
            if q.get('bond') and 'overlap' in q['ask']:
                a,b=q['bond']; o=[x[2] for x in c['bonds'] if {a,b}=={x[0],x[1]}][0]; h=lambda i:HY[sn(i)]; ck(q['right']==f"{h(a)} on {A[a][0]}, {h(b)} on {A[b][0]}",k,q)
            if 'whole molecule' in q['ask']: si=len(c['bonds'])+sum(a[2] for a in A); pi=sum(b[2]-1 for b in c['bonds']); only(q,lambda o:o==f'{si} sigma, {pi} pi',k)
        for i,a in enumerate(A): ck((a[0]=='H' and order(i)==1) or 2*a[1]+2*order(i)==8,k,(i,a))
        for q in Q:
            if 'can hydrogen-bond' in q['ask']: ck(sorted(q['req'])==[i for i,a in enumerate(A) if a[0]=='H' and any(i in b[:2] and A[b[0]+b[1]-i][0] in 'NOF' for b in c['bonds'])],k,q['req'])
    if ty=='bp': T={'H2O':100,'H2S':-60,'F2':-188,'Cl2':-34,'HF':20,'HCl':-85,'HBr':-67,'C2H6':-89,'CH3NH2':-6,'CH4':-161,'CCl4':77,'CHCl3':61,'CH3CH2OH':78,'CH3OCH3':-25}; a,b=k[3:].split('|'); ck(str(max(T[a],T[b])).replace('-','−') in qs[-1]['why'],k,qs[-1])
    if ty=='boil':
        T={'H2O':100,'H2S':-60,'F2':-188,'Cl2':-34,'HF':20,'HCl':-85,'HBr':-67,'C2H6':-89,'CH4':-161,'CCl4':77,'CH3CH2OH':78,'CH3OCH3':-25}; ck([x.translate(SUP) for x in c['want']]==sorted(k[5:].split('|'),key=T.get),k,c['want'])
    if ty=='qn':
        n=int(k[3]); l='spd'.index(k[4]); only(qs[0],lambda o:o==k[4],k)
        def ok(o): a,b,m,s=re.match(r'n = (\d), ℓ = (\d), mₗ = (−?\d), mₛ = (.*)',o).groups(); a,b,m=int(a),int(b),int(m.translate(SUP)); return a==n and b==l and b<a and abs(m)<=b and s in('+½','−½')
        only(qs[1],ok,k); only(qs[2],lambda o:int(o)==(2*l+1)*(2 if 'electrons' in qs[2]['ask'] else 1),k)
    if k=='conv:sci': v=float(re.search(r'Write ([\d.,]+) in',qs[0]['ask'])[1].replace(',','')); only(qs[0],lambda o:abs(num(o)/v-1)<1e-9 and float(o.split(' ')[0])<10,k)
    if ty=='grease':
        far=[0 if a[0] in 'NO' else 99 for a in A]
        for _ in range(40):
            for x,y,_o in c['bonds']: far[x]=min(far[x],far[y]+1); far[y]=min(far[y],far[x]+1)
        P=[q for q in Q if q['t']=='pick']; ck(set(P[0]['req'])=={i for i,a in enumerate(A) if a[0] in 'NO'} and all(A[i][0]=='C' and far[i]>=3 for i in P[1]['req']),k,P); ck(all(i in P[1]['req'] or i in P[1]['opt'] for i,a in enumerate(A) if a[0]=='C' and far[i]>=3) and not any(i in P[0]['opt'] for i,a in enumerate(A) if a[0]=='C' and far[i]>=3),k,('a greasy carbon is graded wrong',P))
    if k=='conv:prefix':
        P=dict(giga=9,mega=6,kilo=3,centi=-2,milli=-3,micro=-6,nano=-9,pico=-12); w=re.search(r'does (\w+)',qs[0]['ask'])[1]; only(qs[0],lambda o:int(o.translate(SUP).split('× 10')[1])==P[w],k); v=float(re.search(r'So ([\d.]+)',qs[1]['ask'])[1])*10**P[w]; only(qs[1],lambda o:abs(num(o)/v-1)<1e-6,k)
    if ty=='ph':
        for q in qs:
            m=re.search(r'(\d+) nm',q['ask']); 
            if m and 'energy' in q['ask']: only(q,lambda o:abs(num(o)/(6.62607e-34*2.99792e8/(int(m[1])*1e-9))-1)<.01,k)
            if m and 'frequency' in q['ask']: only(q,lambda o:abs(num(o)/(2.99792e8/(int(m[1])*1e-9))-1)<.01,k)
            if 'wavelength' in q['ask']: only(q,lambda o:abs(num(o)-6.62607e-34*2.99792e8/num(q['ask'].split('carries ')[1])*1e9)<3,k)
            if m and ('energy' in q['ask'] or 'frequency' in q['ask']): ck(sum(o.split('10')[-1]==q['right'].split('10')[-1] for o in q['opts'])>=2,k,('exponent gives it away',q['opts']))
    if ty=='tug':
        EN=dict(H=2.20,C=2.55,N=3.04,O=3.44,F=3.98,Cl=3.16,Br=2.96,Na=.93,K=.82,Ca=1.0,Mg=1.31); q=[x for x in qs if 'kind of bond' in x['ask']][0]; m=re.findall(r'\b([A-Z][a-z]?) is (\d\.\d\d)',q['ask'])
        if m: ck(all(EN[a]==float(b) for a,b in m),k,q['ask']); d=abs(float(m[0][1])-float(m[1][1])); ck(q['right']==('Nonpolar covalent' if d<.4 else 'Polar covalent' if d<1.8 else 'Ionic'),k,q)
print('checked',sum(done.values()),dict(done)); print('bad',dict(bad)); [print(a,str(b)[:400]) for a,b in list(ex.items())[:6]]
