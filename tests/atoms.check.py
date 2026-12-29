# recompute the answers from scratch, with separate constants and formulas, and compare
import os,json,subprocess,re,math,collections
D=json.loads(subprocess.check_output(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'atoms.dump.js')]))
W=dict(H=1.00794,C=12.0107,N=14.0067,O=15.9994,F=18.9984,Na=22.98977,Mg=24.305,Al=26.98154,P=30.97376,S=32.065,Cl=35.453,K=39.0983,Ca=40.078,Fe=55.845) # IUPAC, not the game's rounded table
Z=dict(H=1,Li=3,B=5,C=6,N=7,O=8,F=9,Na=11,Mg=12,Al=13,P=15,S=16,Cl=17,K=19,Ca=20,Cr=24,Fe=26)
SUP=str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺₀₁₂₃₄₅₆₇₈₉−','0123456789-+0123456789-')
def num(s):
    s=s.translate(SUP).replace(',',''); m=re.match(r'\s*(-?[\d.]+) × 10(-?\d+)',s)
    if m: return float(m[1])*10**int(m[2])
    m=re.search(r'-?\d*\.?\d+',s); return float(m[0])
def mass(f):
    f=f.translate(SUP); return sum(W[e]*int(n or 1) for e,n in re.findall(r'([A-Z][a-z]?)(\d*)',f))
def near(a,b,tol=.006): return abs(a-b)<=tol*abs(b)+1e-30
bad=collections.Counter(); ex={}; done=collections.Counter()
def chk(c,k,msg):
    done[k.split(':')[0]]+=1
    if not c: bad[k]+=1; ex.setdefault(k,msg)
def only(q,ok,k): # exactly one option may be right
    r=[o for o in q['opts'] if ok(o)]; chk(r==[q['right']],k,(q['ask'],q['right'],q['opts']))
for c in D:
    k=c['k']; ty,_,r=k.partition(':'); Q=c['q']; byask=lambda s:[q for q in Q if q['t']=='quiz' and s in q['ask']]
    if ty=='atom':
        el,A,ch=re.match(r'([A-Z][a-z]?)-(\d+)_?(.*)',r).groups(); q=(int(ch[:-1] or 1)*(1 if ch[-1]=='+' else -1)) if ch else 0
        chk(c['goal']==dict(p=Z[el],n=int(A)-Z[el],e=Z[el]-q),k,c['goal'])
    if ty=='iso':
        q=byask('average atomic mass')[0]; v=[tuple(map(float,x)) for x in re.findall(r'([\d.]+) amu, ([\d.]+)%',q['sub'])]; m=sum(a*b for a,b in v)/100; chk(abs(sum(b for _,b in v)-100)<1e-6,k,'share'); chk(abs(c['mean']-m)<1e-6,k,'mean'); only(q,lambda o:abs(num(o)-m)<.006,k)
    if ty=='jump':
        a,b=sorted((c['from'],c['to'])); E=13.6057*1.602177e-19*(1/a**2-1/b**2)
        for q in byask('energy is in that photon'): only(q,lambda o:near(num(o),E,.01),k)
        lam=6.62607e-34*2.99792e8/E*1e9
        for q in Q:
            m=re.search(r'(\d+) nm',q['why'])
            if m: chk(abs(int(m[1])-lam)<1.5,k,(q['why'],lam))
        for q in byask('all the way off'): only(q,lambda o:near(num(o),13.6057*1.602177e-19,.01),k)
        if k=='jump:up': chk(near(num(Q[0]['ask'].split('with ')[1]),E,.01),k,Q[0]['ask'])
    if ty=='orb':
        el,ch=re.match(r'([A-Z][a-z]?)(.*)',r).groups(); q=(int(ch[:-1] or 1)*(1 if ch[-1]=='+' else -1)) if ch else 0; n=Z[el]; core={None:0,'He':2,'Ne':10,'Ar':18}[c['core']]
        chk(sum(x[2] for x in c['rows'])+core==n-q,k,c['rows'])
        known={'C':'1s2 2s2 2p2','N':'1s2 2s2 2p3','O':'1s2 2s2 2p4','Na':'[Ne] 3s1','P':'[Ne] 3s2 3p3','Cl':'[Ne] 3s2 3p5','Ca':'[Ar] 4s2','Na+':'1s2 2s2 2p6','Cl-':'[Ne] 3s2 3p6','Cr':'[Ar] 4s1 3d5','Fe2+':'[Ar] 3d6'}
        chk(Q[1]['right'].translate(SUP)==known[r],k,Q[1]['right'])
        for q in byask('Lewis symbol'): only(q,lambda o:int(o)=={'C':4,'N':5,'O':6,'Na':1,'P':5,'Cl':7,'Ca':2}[r],k)
        for q in byask('unpaired'): only(q,lambda o:int(o)=={'N':3,'O':2,'Cr':6,'Fe2+':4}[r],k)
        for q in byask('quantum numbers'):
            def ok(o):
                a,b,m=map(int,re.findall(r'-?\d+',o.translate(SUP))); return a==int(q['ask'].split('fit a ')[1][0]) and b==1 and b<a and abs(m)<=b
            only(q,ok,k)
    if ty in('size','ie'):
        real={'size':{'Na|Al|Cl':['Na','Al','Cl'],'F|Cl|Br':['Br','Cl','F'],'Li|Na|K':['K','Na','Li'],'Mg|S|O':['Mg','S','O'],'Na|Na+':['Na','Na+'],'Cl|Cl-':['Cl-','Cl'],'O2-|F-|Na+|Mg2+':['O2-','F-','Na+','Mg2+']},'ie':{'Na|Si|Ar':['Ar','Si','Na'],'K|Na|Li':['Li','Na','K'],'C|N|O':['N','O','C']}}[ty][r]; chk(c['want']==real,k,c['want'])
    if ty=='ion':
        m,x=r.split('|'); cm={'Na':1,'K':1,'Li':1,'Mg':2,'Ca':2,'Al':3}[m]; cx={'Cl':1,'F':1,'O':2,'S':2,'N':3}[x]; g=math.gcd(cm,cx); chk(c['want']==[cx//g,cm//g] and c['a']==cm and c['b']==cx,k,c['want'])
        f=byask('formula of')[0]
        def ok(o):
            a,b=re.match(m+r'(\d*)'+x+r'(\d*)$',o).groups(); a=int(a or 1);b=int(b or 1); return a*cm==b*cx and math.gcd(a,b)==1
        only(f,ok,k)
    if ty=='tug':
        EN=dict(H=2.20,C=2.55,N=3.04,O=3.44,F=3.98,Cl=3.16,Br=2.96,Na=0.93); w=c['want']; g=[abs(EN[a]-EN[b]) for a,b in (x.split('–') for x in w)]; chk(g==sorted(g,reverse=True) and len(set(g))==len(g),k,w)
        q=byask('kind of bond')[0]; e=[float(x) for x in re.findall(r'\d\.\d\d',q['ask'])]; d=abs(e[0]-e[-1]); chk(q['right']==('Nonpolar covalent' if d<.4 else 'Polar covalent' if d<1.8 else 'Ionic'),k,q)
    if ty=='name':
        CH={'Mg':2,'Fe':2,'Ca':2,'K':1,'NH4':1,'NO3':-1,'O':-2,'SO4':-2,'PO4':-3,'S':-2,'OH':-1,'H':1,'CO3':-2}; q=Q[2]; T={'magnesium nitrate':'Mg(NO3)2','iron(II) oxide':'FeO','dinitrogen trioxide':'N2O3','ammonium sulfate':'(NH4)2SO4','calcium phosphate':'Ca3(PO4)2','potassium sulfide':'K2S','phosphorus trichloride':'PCl3','carbonic acid':'H2CO3','calcium hydroxide':'Ca(OH)2'}; chk(T[q['ask'].split('formula of ')[1].rstrip('?')]==q['right'],k,q)
        N={'CaF2':'calcium fluoride','Al2O3':'aluminum oxide','FeCl3':'iron (III) chloride','Fe2O3':'iron (III) oxide','FeSO4':'iron (II) sulfate','Na2CO3':'sodium carbonate','NH4NO3':'ammonium nitrate','CO2':'carbon dioxide','N2O4':'dinitrogen tetroxide','PCl5':'phosphorus pentachloride','SF6':'sulfur hexafluoride','HCl':'hydrochloric acid','H2SO4':'sulfuric acid','HNO2':'nitrous acid'}; chk(' '.join(c['want'])==N[r],k,c['want'])
    if ty=='mo':
        n={'H2':2,'He2':4,'B2':6,'N2':10,'O2':12,'F2':14,'O2+':11,'O2-':13}[r]; bo={'H2':1,'He2':0,'B2':1,'N2':3,'O2':2,'F2':1,'O2+':2.5,'O2-':1.5}[r]; un={'H2':0,'He2':0,'B2':2,'N2':0,'O2':2,'F2':0,'O2+':1,'O2-':1}[r]
        chk(sum(x[2] for x in c['rows'])==n,k,c['rows']); f=lambda o:float(o.replace('½','') or 0)+(.5 if '½' in o else 0); only(Q[1],lambda o:f(o)==bo,k); chk(('Yes' in Q[2]['right'])==(un>0) and (not un or str(un) in Q[2]['right']),k,Q[2])
        if r in('O2','F2','O2+','O2-'): chk([x[0] for x in c['rows']]==['σ2s','σ*2s','σ2p','π2p','π*2p','σ*2p'],k,'order')
        if r in('B2','N2'): chk([x[0] for x in c['rows']]==['σ2s','σ*2s','π2p','σ2p','π*2p','σ*2p'],k,'order')
    if ty=='kmt':
        if r=='speed': only(Q[1],lambda o:near(num(o),math.sqrt(3*8.314462*300/.0280134),.004),k); chk(c['par']['goal']==200*4,k,'goal')
        if r=='energy': chk(c['par']['goal']==600,k,'goal')
        if r=='squeeze': chk(c['par']['goal']==5,k,'goal')
    if ty=='dig': d=r; s=d.replace('.','').lstrip('0'); chk(Q[0]['why'].startswith(f'{len(s)} sig figs'),k,Q[0]['why'])
    if ty=='conv':
        if r=='nm': n=num(Q[1]['ask'].split('So ')[1]); only(Q[1],lambda o:near(num(o),n*1e-9),k)
        if r=='mg': n=num(Q[1]['ask'].split('So ')[1]); only(Q[1],lambda o:near(num(o),n/1000),k)
        if r=='temp': n=num(Q[0]['ask'].split('What’s ')[1]); only(Q[0],lambda o:num(o)==n+273,k)
        if r=='density': m,v=[float(x) for x in re.findall(r'[\d.]+(?= g| mL)',Q[0]['ask'])]; only(Q[0],lambda o:near(num(o),m/v,.012),k); d=num(Q[0]['right']); from decimal import Decimal as DD, ROUND_HALF_UP as HU, ROUND_HALF_EVEN as HE; mm,vv=re.findall(r'[\d.]+(?= g| mL)',Q[0]['ask']); sf=[(DD(mm)/DD(vv)).quantize(DD('0.1') if d>=10 else DD('0.01'),h) for h in (HU,HE)]; chk(all(abs(float(x)-d)<1e-9 for x in sf),k,('rounds differently',mm,vv,d)); only(Q[1],lambda o:near(num(o),10*d,.012),k)
    if ty=='mol':
        M=mass(r); n=c['n']; only(Q[0],lambda o:near(num(o),M,.002),k); only(Q[2],lambda o:near(num(o),n*6.02214e23,.004),k); el=dict(H2O='O',CO2='C',CH4='C',NaCl='Na',NH3='N',CaCO3='Ca',C6H12O6='C')[r]; cn=dict(re.findall(r'([A-Z][a-z]?)(\d*)',r)); only(Q[3],lambda o:abs(num(o)-100*W[el]*int(cn[el] or 1)/M)<.1,k); chk(near(num(Q[1]['why'].split('= ')[1]),n*M,.006),k,Q[1]['why'])
    if ty=='emp':
        e,m={'peroxide':('HO','H2O2'),'benzene':('CH','C6H6'),'glucose':('CH2O','C6H12O6'),'butane':('C2H5','C4H10'),'ethanol':('C2H6O','C2H6O'),'rust':('Fe2O3',)*2,'phos':('P2O5','P4O10'),'caffeine':('C4H5N2O','C8H10N4O2')}[r]; cn={a:int(b or 1) for a,b in re.findall(r'([A-Z][a-z]?)(\d*)',e)}; Me=mass(e)
        chk(c['want']==[cn[x] for x in c['els']],k,c['want']); [chk(abs(p-100*cn[x]*W[x]/Me)<.06,k,(x,p)) for x,p in zip(c['els'],c['pct'])]
        # from the rounded percents a player sees, would the usual method land on the same formula?
        mo=[round(p,1)/W[x] for x,p in zip(c['els'],c['pct'])]; lo=min(mo); ok=False
        for x in(1,2,3):
            t=[a/lo*x for a in mo]
            if all(abs(a-round(a))<.06 for a in t): ok=[round(a) for a in t]==c['want']; break
        chk(ok,k,('by hand',mo)); p0=float(re.match(r'[\d.]+',Q[0]['ask'])[0]); only(Q[0],lambda o:near(num(o),p0/W[c['els'][0]],.008),k)
        if len(Q)>2: MM=float(re.search(r'weighs ([\d.]+)',Q[2]['ask'])[1]); chk(near(MM,mass(m),.002),k,MM); only(Q[2],lambda o:near(mass(o),MM,.01),k)
    if ty=='sol':
        M=float(r); s=dict([('0.50','NaCl'),('2.0','NaCl'),('0.25','C6H12O6'),('1.5','C6H12O6'),('0.75','CaCl2')])[r]; v=float(re.search(r'in ([\d.]+) mL',Q[1]['ask'])[1]); only(Q[1],lambda o:near(num(o),M*v/1000),k)
        if s=='CaCl2': only(Q[2],lambda o:near(num(o),2*M),k)
        else: only(Q[2],lambda o:near(num(o),M*v/1000*mass(s),.008),k)
        a,b=[float(x) for x in re.findall(r'([\d.]+) mL',Q[3]['ask'])]; only(Q[3],lambda o:near(num(o),M*a/b,.008),k)
    if ty=='gg':
        RX={'H2O':('H2',2,'H2O',2),'MgO':('Mg',2,'MgO',2),'NaCl':('Na',2,'NaCl',2),'NH3':('N2',1,'NH3',2),'CO2':('CH4',1,'CO2',1),'Al2O3':('Al',4,'Al2O3',2),'Fe2O3':('Fe',4,'Fe2O3',2),'C2H6':('C2H6',2,'CO2',4)}[r]; g=float(re.search(r'with ([\d.]+) g',Q[0]['ask'])[1]); na=g/mass(RX[0]); nb=na*RX[3]/RX[1]; gb=nb*mass(RX[2]); only(Q[0],lambda o:near(num(o),na,.007),k); only(Q[1],lambda o:near(num(o),nb,.007),k); only(Q[2],lambda o:near(num(o),gb,.007),k)
print('checked',sum(done.values()),dict(done)); print('bad',dict(bad)); [print(k,v) for k,v in list(ex.items())[:12]]
