# Recompute the catalog's answers with outside data (mendeleev, RDKit, a second table of bond energies) and separate code.
# Needs: pip install mendeleev rdkit. run.sh skips it when they're missing.
import json,re,math,collections,itertools,os,subprocess
from functools import lru_cache
D=json.loads(subprocess.check_output(['node',__file__.replace('.check.py','.dump.js')])); from mendeleev import element
E=lru_cache(None)(element); bad=collections.OrderedDict(); n=collections.Counter()
SUB='₀₁₂₃₄₅₆₇₈₉'; SUP='⁰¹²³⁴⁵⁶⁷⁸⁹'; tr=str.maketrans(SUB+SUP+'⁻⁺−','01234567890123456789-+-')
def chk(ok,k,msg):
    n[k.split(':')[0]]+=1
    if not ok: bad.setdefault(k,msg)
def num(s):
    s=s.translate(tr).replace(',','').replace('½','.5'); m=re.search(r'(-?[\d.]+) × 10(-?\d+)',s)
    if m: return float(m[1])*10**int(m[2])
    m=re.search(r'10(-?\d+)$',s)
    if m and '^' not in s and s.startswith('10') and len(s)>2 and not re.search(r'[a-zA-Z%.]',s): return 10**int(m[1])
    m=re.search(r'-?\d*\.?\d+',s); return float(m[0]) if m else None
near=lambda a,b,t=.008: a is not None and abs(a-b)<=t*abs(b)
def parse(f):
    f=f.translate(tr); f=re.sub(r'\^.*','',f); st=[collections.Counter()]
    for a,num_,o,c,cn in re.findall(r'([A-Z][a-z]?)(\d*)|(\()|(\))(\d*)',f):
        if a: st[-1][a]+=int(num_ or 1)
        elif o: st.append(collections.Counter())
        elif c:
            t=st.pop()
            for x,y in t.items(): st[-1][x]+=y*int(cn or 1)
    return st[0]
mass=lambda f:sum(E(e).atomic_weight*k for e,k in parse(f).items())
def ion(s): m=re.match(r'([A-Z][a-z]?)(\d?)([+-]?)$',s); return m[1],(int(m[2] or 1)*(1 if m[3]=='+' else -1) if m[3] else 0)
POLY={'nitrate':('NO3',-1),'sulfate':('SO4',-2),'carbonate':('CO3',-2),'hydroxide':('OH',-1),'phosphate':('PO4',-3),'hydrogen carbonate':('HCO3',-1),'chloride':('Cl',-1),'oxide':('O',-2),'sulfide':('S',-2),'fluoride':('F',-1),'nitride':('N',-3),'bromide':('Br',-1)}
CAT={'sodium':('Na',1),'potassium':('K',1),'lithium':('Li',1),'calcium':('Ca',2),'magnesium':('Mg',2),'aluminum':('Al',3),'ammonium':('NH4',1)}; ROM={'I':1,'II':2,'III':3,'IV':4,'V':5}; PRE=dict(mono=1,di=2,tri=3,tetra=4,penta=5,hexa=6,deca=10,dec=10,tetr=4,pent=5,mon=1)
NON=dict(carbon='C',nitrogen='N',phosphorus='P',sulfur='S',oxygen='O'); ANI={'oxide':'O','chloride':'Cl','fluoride':'F'}
ACID={'hydrochloric':'HCl','hydrofluoric':'HF','hydrobromic':'HBr','nitric':'HNO3','nitrous':'HNO2','sulfuric':'H2SO4','sulfurous':'H2SO3','phosphoric':'H3PO4','carbonic':'H2CO3'}
def formula(name): # a name turned into atoms, by separate rules
    t=name.lower().replace('  ',' ').strip()
    if t.endswith(' acid'): return parse(ACID[t[:-5]])
    m=re.match(r'([a-z]+) ?\(([iv]+)\) ?(.+)',t); 
    if m: a=(E(m[1].capitalize()).symbol if len(m[1])<3 else next(x for x in ('Fe','Cu','Cr','Ti','Mn') if E(x).name.lower()==m[1]),ROM[m[2].upper()]); b=POLY[m[3]]
    elif t.split(' ')[0] in CAT: a=CAT[t.split(' ')[0]]; b=POLY[t.split(' ',1)[1]]
    else:
        x,y=t.split(' '); r=collections.Counter()
        for w,T in ((x,NON),(y,ANI)):
            h=next(z for z in T if w.endswith(z)); p=w[:-len(h)]; r[T[h]]+=PRE[p] if p else 1
        return r
    g=math.gcd(a[1],-b[1]); r=collections.Counter()
    for f,k in ((a[0],-b[1]//g),(b[0],a[1]//g)):
        for e,c in parse(f).items(): r[e]+=c*k
    return r
BE={'H-H':436,'Br-Br':193,'Cl-Cl':243,'F-F':159,'H-Br':366,'H-Cl':431,'H-F':567,'O=O':498,'O-O':142,'O-H':463,'N#N':945,'N-N':163,'N-H':391,'C-H':413,'C-F':485,'C-Br':276,'C-Cl':339,'C-C':347,'C=C':614,'C#C':839}
OX={'O':-2,'H':1,'K':1,'Na':1,'Cl':-1}
for c in D['cards']:
    k=c['k']; ty,_,r=k.partition(':'); Q=c['q']; J=json.dumps(c,ensure_ascii=False)
    for q in Q:
        if q['t']=='quiz' and isinstance(q.get('right'),str) and 'diagram' not in q['ask']: chk(q['opts'].count(q['right'])==1 and len(set(q['opts']))==len(q['opts']),k,('options',q['ask'],q['opts']))
    if ty=='atom':
        m=re.match(r'([A-Z][a-z]?)-(\d+)_?(\d?)([+-]?)$',r); z=E(m[1]).atomic_number; q=int(m[3] or 1)*(1 if m[4]=='+' else -1) if m[4] else 0; chk(c['goal']==dict(p=z,n=int(m[2])-z,e=z-q),k,c['goal']); iso=[i.mass_number for i in E(m[1]).isotopes]; chk(int(m[2]) in iso,k,'no such isotope')
        if q==0: chk(Q[1]['right']==f"{E(m[1]).name.replace('Aluminium','Aluminum').replace('Sulphur','Sulfur')}-{int(m[2])+1}",k,Q[1]['right'])
    if ty=='iso':
        for a,m_,p in c['iso'][:2]:
            i=next(x for x in E(r).isotopes if x.mass_number==a); chk(abs(i.mass-m_)<.002 and abs((i.abundance or 0)-p)<3,k,(a,i.mass,i.abundance,m_,p))
        chk(abs(c['mean']-E(r).atomic_weight)<.02,k,(c['mean'],E(r).atomic_weight))
    if ty=='jump':
        dE=13.605693*1.602177e-19*abs(1/c['from']**2-1/c['to']**2)
        for q in Q:
            if 'energy is in that photon' in q['ask']: chk(near(num(q['right']),dE,.01) and sum(near(num(o),dE,.01) for o in q['opts'])==1,k,q)
            m=re.search(r'with (.*?J) hits',q['ask']); 
            if m: chk(near(num(m[1]),dE,.01),k,m[1])
            m=re.search(r'(\d+) nm',q['why'])
            if m: chk(abs(int(m[1])-6.62607e-34*2.997925e8/dE*1e9)<1.5,k,q['why'])
        lam=6.62607e-34*2.997925e8/dE*1e9
        if r=='violet': chk(380<lam<450,k,lam)
        if r=='short': chk(lam>750,k,lam)
    if ty=='orb':
        el,q=ion(r); want=E(el).ec.ionize(q).conf if q>0 else E(el).ec.conf if q==0 else None
        if q<0: want=E(E(el).atomic_number-q).ec.conf
        W={f'{a}{b}':v for (a,b),v in want.items()}; rows={x[0]:x[2] for x in c['rows']}; core={None:0,'He':2,'Ne':10,'Ar':18}[c['core']]; chk(sum(rows.values())+core==E(el).atomic_number-q,k,rows); chk(all(W.get(s,0)==v for s,v in rows.items()),k,(rows,W))
        un=sum(v if v<=b else 2*b-v for _,b,v in c['rows'])
        for x in Q:
            if 'unpaired' in x['ask']: chk(x['right']==str(un),k,(x['right'],un))
            if 'dots' in x['ask']: chk(x['right']==str(E(el).nvalence()),k,(x['right'],E(el).nvalence()))
            if 'noble gas' in x['ask']: chk(x['right']==E(E(el).atomic_number-q).name,k,x['right'])
            if 'configuration' in x['ask']: got={a+b:int(v) for a,b,v in re.findall(r'(\d)([spd])(\d+)',' '.join(p for p in x['right'].translate(tr).split(' ') if '[' not in p))}; chk(all(W[s]==v for s,v in got.items()) and sum(got.values())+(0 if '[' not in x['right'] else {'He':2,'Ne':10,'Ar':18}[re.search(r'\[(..)\]',x['right'])[1]])==E(el).atomic_number-q,k,(x['right'],W))
    if ty=='ie':
        it=r.split('|'); w=[ (E(ion(i)[0]).ionenergies[1]) for i in it]; o=[ion(re.sub(r'[⁺⁻]','',s).translate(tr))[0] if not s.isalpha() else s for s in c['want']]; v=[E(x).ionenergies[1] for x in o]; up=v==sorted(v); chk(up or v==sorted(v,reverse=True),k,(c['want'],v)); a=Q[0]['ask']; chk(('easiest' in a or 'lowest' in a or 'least' in a)==up or ('hardest' in a or 'highest' in a or 'most' in a)==(not up),k,(a,v))
    if ty=='size':
        S={'Li+':76,'Na+':102,'K+':138,'Mg2+':72,'Al3+':53.5,'Ca2+':100,'F-':133,'O2-':140,'N3-':146,'Cl-':181,'S2-':184}; f=lambda s:S.get(s) or (E(ion(s)[0]).atomic_radius_rahm or E(ion(s)[0]).covalent_radius_pyykko); o=c['want']; v=[f(x) for x in o]
        if all(ion(x)[1] for x in o) or not any(ion(x)[1] for x in o): v=[S.get(x) or E(ion(x)[0]).covalent_radius_cordero for x in o] if not any(ion(x)[1] for x in o) else v; chk(v==sorted(v) or v==sorted(v,reverse=True),k,(o,v))
        elif len(o)==2: neutral=[x for x in o if not ion(x)[1]][0]; i=[x for x in o if ion(x)[1]][0]; big=i if ion(i)[1]<0 else neutral; a=Q[0]['ask']; first=o[0]; chk((('small' in a.split(' to ')[0] or 'smallest to' in a)==(first!=big)) or (('big' in a.split(' to ')[0] or 'largest to' in a)==(first==big)),k,(a,o))
    if ty=='ion':
        m,x=r.split('|'); a=E(m).nvalence(); b=8-E(x).nvalence(); g=math.gcd(a,b); chk(c['want']==[b//g,a//g],k,c['want']); chk(parse(next(q for q in Q if 'formula' in q['ask'])['right'])==collections.Counter({m:b//g,x:a//g}),k,'formula')
    if ty=='tug':
        for q in Q:
            m=re.match(r'(\w+) is (\d\.\d+) and (\w+) is (\d\.\d+)',q['ask'])
            if m: chk(all(abs(E(e).electronegativity('pauling')-float(v))<.06 for e,v in ((m[1],m[2]),(m[3],m[4]))),k,q['ask'])
    if ty=='name':
        nm=re.sub(r' ?\(',' (',' '.join(c['want'])); chk(+formula(nm)==+parse(r),k,(nm,dict(formula(nm)),r)); b=[q for q in Q if 'backward' in q['ask']][0]; w=re.search(r'formula of (.*)\?',b['ask'])[1]; w2=re.sub(r'\(',' (',w); chk(+formula(w2)==+parse(b['right']) and sum(+parse(o)==+parse(b['right']) for o in b['opts'])==1,k,(w,b['right']))
    if ty=='dig':
        s=r.lstrip('0').replace('.','') if not r.startswith('0') else r.replace('.','').lstrip('0'); chk(c['sig']==len(s) and re.search(r'(\d+) sig',Q[0]['why'])[1]==str(len(s)),k,(c['sig'],len(s)))
        m=re.match(r'([\d.]+) ([×÷−]) ([\d.]+) = ([\d.]+)',Q[1]['ask'])
        if m: a,b=float(m[1]),float(m[3]); v=a*b if m[2]=='×' else a/b if m[2]=='÷' else a-b; chk(abs(v-float(m[4]))<1e-9 and float(Q[1]['right'])==float(f'{v+1e-9:.{len(Q[1]["right"].replace(".","").lstrip("0"))}g}'),k,Q[1]['ask'])
    if ty=='mol':
        M=mass(r); mol=float(re.search(r'out ([\d.]+) mol',Q[1]['ask'])[1]); chk(near(num(Q[0]['right']),M,.002),k,(Q[0]['right'],M)); chk(near(num(Q[2]['right']),mol*6.02214e23),k,Q[2]['right']); sy=len(Q)>3 and re.search(r' g of (\w+) in',Q[3]['why'])[1]; chk(len(Q)>3 or len(parse(r))<2,k,'no percent step'); chk(not sy or near(num(Q[3]['right']),100*E(sy).atomic_weight*parse(r)[sy]/M,.004),k,Q[-1]['right'])
    if ty=='emp':
        el=c['els']; m=[float(re.search(r'([\d.]+)% ',Q[0]['ask'])[1])/E(el[0]).atomic_weight]; chk(near(num(Q[0]['right']),m[0]),k,Q[0]['right']); M=sum(E(e).atomic_weight*w for e,w in zip(el,c['want'])); chk(all(abs(p-100*E(e).atomic_weight*w/M)<.1 for p,e,w in zip(c['pct'],el,c['want'])) and math.gcd(*c['want'])==1,k,(c['pct'],c['want']))
        if len(Q)>2: mm=float(re.search(r'weighs ([\d.]+)',Q[2]['ask'])[1]); chk(near(mass(Q[2]['right']),mm,.003),k,(Q[2]['right'],mm))
    if ty=='sol':
        M=float(r); F=re.search(r'Make [\d.]+ M (\S+)',Q[0]['ask'])[1]
        for q in Q[1:]:
            m=re.search(r'in ([\d.]+) mL of',q['ask']); 
            if m and 'moles' in q['ask']: mo=M*float(m[1])/1000; chk(near(num(q['right']),mo),k,q)
            if 'grams' in q['ask']: chk(near(num(q['right']),mo*mass(F)),k,q)
            if 'Cl⁻' in q['ask']: chk(near(num(q['right']),2*M),k,q)
            m=re.search(r'Take ([\d.]+) mL.*to ([\d.]+) mL',q['ask'])
            if m: chk(near(num(q['right']),M*float(m[1])/float(m[2])),k,q)
    if ty in('rx','bal'):
        L,R=collections.Counter(),collections.Counter()
        for s,T in ((c['eq']['A'],L),(c['eq']['Z'],R)):
            for t in s:
                for e,v in parse(t['f']).items(): T[e]+=v*t['n']
        chk(L==R and math.gcd(*[t['n'] for t in c['eq']['A']+c['eq']['Z']])==1,k,(dict(L),dict(R)))
        if ty=='rx': A=c['eq']['A']; am=c['eq']['amt']; lim=0 if am[0]/A[0]['n']<am[1]/A[1]['n'] else 1; chk(c['eq']['lim']==lim,k,(am,A))
    if ty=='gg':
        g=float(re.search(r'with ([\d.]+) g',Q[0]['ask'])[1]); a=re.search(r'g of (\S+?)\.',Q[0]['ask'])[1]; b=re.search(r'moles of (\S+) does',Q[1]['ask'])[1]; x,y=re.search(r'says (\d+) .*? makes (\d+) ',Q[1]['why']).groups(); na=g/mass(a); nb=na*int(y)/int(x); chk(near(num(Q[0]['right']),na),k,Q[0]['right']); chk(near(num(Q[1]['right']),nb),k,Q[1]['right']); chk(near(num(Q[2]['right']),nb*mass(b)),k,(Q[2]['right'],nb*mass(b)))
        for e in parse(a): 
            if e in parse(b) and e!='O' and not(e=='H' and len(parse(a))>1): chk(int(x)*parse(a)[e]==int(y)*parse(b)[e],k,('ratio',a,b,x,y))
    if ty=='mo':
        N=int(re.search(r'Place (\d+)',Q[0]['ask'])[1]); B=sum(v for s,b,v in c['rows'] if '*' not in s); A=N-B; chk(num(Q[1]['right'])==(B-A)/2 or Q[1]['right']=='½' and B-A==1,k,(Q[1]['right'],B,A)); m=re.match(r'([A-Z][a-z]?)2?([+-]?)',r); v=2*(E(m[1]).nvalence() if E(m[1]).atomic_number>2 else E(m[1]).atomic_number)-(1 if m[2]=='+' else -1 if m[2] else 0); chk(N==v,k,(N,v)); un=sum(x if x<=b else 2*b-x for _,b,x in c['rows']); chk((Q[2]['right'].startswith('No'))==(un==0) and (un==0 or str(un) in Q[2]['right']),k,(Q[2]['right'],un))
    if ty=='boil':
        T=dict(CH4=-161.5,H2S=-60,H2O=100,C2H6=-88.6,CH3OCH3=-24.8,CH3CH2OH=78.4,F2=-188,Cl2=-34,CCl4=76.7,HF=19.5,HBr=-66.4,HCl=-85,NH3=-33.3,PH3=-87.7,CH3Cl=-24.2,CH3OH=64.7,SiH4=-112,GeH4=-88.1,CF4=-127.8,CBr4=189.5,Br2=58.8); inv={x.translate(tr):x for x in c['want']}; v=[T[x.translate(tr)] for x in c['want']]; chk(v==sorted(v),k,(c['want'],v))
    if ty=='ask':
        for q in Q:
            a,w=q['ask'],q['right']; val=None; ok=lambda v,t=.008:(near(num(w),v,t),sum(near(num(o),v,t) for o in q['opts'])==1); m=None
            for pat,f in ((r"What’s (\d+) °C in kelvin",lambda x:float(x)+273),(r"What’s (\d+) K in °C",lambda x:float(x)-273),(r"energy is in one (\d+) nm",lambda x:6.62607e-34*2.997925e8/(float(x)*1e-9)),(r"frequency of (\d+) nm",lambda x:2.997925e8/(float(x)*1e-9)),(r"in a mole of (\d+) nm",lambda x:6.62607e-34*2.997925e8/(float(x)*1e-9)*6.02214e23/1000),(r"electrons can shell (\d)",lambda x:2*int(x)**2),(r"meters is (\d+) cm",lambda x:int(x)/100),(r"liters is (\d+) mL",lambda x:int(x)/1000),(r"meters is ([\d.]+) km",lambda x:float(x)*1000),(r"bond is (\d+) pm",lambda x:float(x)*1e-12)):
                m=re.search(pat,a); 
                if m: val=f(m[1]); break
            if val is not None and not (abs(val)<1e-9 and num(w)==0): chk(all(ok(val)),k,(a,w,val,q['opts']))
            for pat,f in ((r'metal is ([\d.]+) g/mL. What does ([\d.]+) mL',lambda x,y:x*y),(r'metal is ([\d.]+) g/mL. How much space does ([\d.]+) g',lambda x,y:y/x),(r'moles are in (\d+)\. mL of ([\d.]+) M',lambda x,y:x*y/1000),(r'balloon is ([\d.]+) L at 300 K. What is it at (\d+) K',lambda x,y:x*y/300),(r'fills ([\d.]+) L at 1.0 atm. You squeeze it to ([\d.]+) atm',lambda x,y:x/y),(r'pressure of ([\d.]+) mol of gas in ([\d.]+) L',lambda x,y:x*.082057*300/y)):
                m=re.search(pat,a)
                if m: v=f(float(m[1]),float(m[2])); chk(all(ok(v,.03 if 'squeeze' in a else .008)),k,(a,w,v,q['opts']))
            m=re.search(r'frequency of (.*?) Hz. What’s its wave',a); 
            if m: chk(all(ok(2.997925e17/num(m[1]))),k,(a,w))
            m=re.search(r'photon carries (.*?) J. What’s its wave',a)
            if m: chk(all(ok(6.62607e-34*2.997925e17/num(m[1]))),k,(a,w))
            m=re.search(r'dilute ([\d.]+) mL of ([\d.]+) M acid to (\d+)',a)
            if m: chk(all(ok(float(m[1])*float(m[2])/float(m[3]))),k,(a,w))
            m=re.search(r'element is (\d+)% mass (\d+) and (\d+)% mass (\d+)',a)
            if m: x=list(map(int,m.groups())); chk(all(ok((x[0]*x[1]+x[2]*x[3])/100,.0001)),k,(a,w))
            m=re.search(r'Write ([\d.,]+) in scientific',a)
            if m: chk(all(ok(float(m[1].replace(',','')),1e-6)),k,(a,w))
            m=re.search(r'What’s 10(\S+) ([×÷]) 10(\S+)\?',a)
            if m: x,y=int(m[1].translate(tr)),int(m[3].translate(tr)); chk(w.translate(tr)==f'10{x+y if m[2]=="×" else x-y}',k,(a,w))
            m=re.search(r'moles of ions are in ([\d.]+) mol of (\S+)\?',a)
            if m: chk(num(w)==float(m[1])*{'CaCl2':3,'Na2CO3':3,'NaCl':2,'AlCl3':4}[m[2].translate(tr)],k,(a,w))
            m=re.search(r'oxidation number of (\w+) in (\S+)\?',a)
            if m:
                f=parse(m[2]); el=m[1]; O=dict(OX); 
                if m[2].translate(tr)=='H2O2': O['O']=None; chk(num(w)==-1,k,(a,w))
                elif len(f)==1: chk(w=='0',k,(a,w))
                else: chk(num(w)*f[el]+sum(O[e]*v for e,v in f.items() if e!=el)==0,k,(a,w))
# molecules: valence electrons, octets and shapes by separate rules
VS={(2,0):'Linear',(3,0):'Trigonal planar',(2,1):'Bent',(4,0):'Tetrahedral',(3,1):'Trigonal pyramidal',(2,2):'Bent',(5,0):'Trigonal bipyramidal',(4,1):'Seesaw',(3,2):'T-shaped',(2,3):'Linear',(6,0):'Octahedral',(5,1):'Square pyramidal',(4,2):'Square planar'}
for k,m in D['mol'].items():
    A=m['atoms'].split(); q=(m['opt'] or {}).get('q',0); tot=sum(E(a).nvalence() if a!='He' else 2 for a in A)-q
    for f in m['forms']:
        used=2*sum(b['o'] for b in f['bonds'])+sum(2*a['lp']+a['rad'] for a in f['atoms']); chk(used==tot,'mol:'+k,(used,tot))
        chk(sum(E(a['el']).nvalence()-2*a['lp']-a['rad']-sum(b['o'] for b in f['bonds'] if i in (b['a'],b['b'])) for i,a in enumerate(f['atoms']))==q,'mol:'+k,'charge')
    f=m['forms'][0]
    for i,s in m['shape']:
        bonds=sum(1 for b in f['bonds'] if i in (b['a'],b['b'])); lp=f['atoms'][i]['lp']+(1 if f['atoms'][i]['rad'] else 0); chk(VS[(bonds,lp)].lower()==s['shape'].lower(),'mol:'+k,(bonds,lp,s['shape']))
    c=f['atoms']; mids=[i for i in range(len(c)) if sum(i in (b['a'],b['b']) for b in f['bonds'])>1]
    if m['polar'] is not None and len(mids)==1:
        i=mids[0]; out=[c[b['b'] if b['a']==i else b['a']]['el'] for b in f['bonds'] if i in (b['a'],b['b'])]; same=len(set(out))==1; lp=c[i]['lp']+c[i]['rad']; want=not(same and (len(out),lp) in ((2,0),(3,0),(4,0),(5,0),(6,0),(2,3),(4,2))); chk(m['polar']==want,'mol:'+k,('polar',m['polar'],out,lp))
from rdkit import Chem
for k,b in D['big'].items():
    H=sum(b['h'])+b['a'].count('H'); C=b['a'].count('C'); O=b['a'].count('O'); chk(b['f']==f"C{C}H{H}"+(('O'+(str(O) if O>1 else '')) if O else ''),'line:'+k,(b['f'],C,H,O))
    for i,e in enumerate(b['a']):
        if e=='C': chk(b['h'][i]+sum(x[2] for x in b['b'] if i in x[:2])==4,'line:'+k,('carbon',i))
# bond energies: the sign and rough size of each new reaction
REA=dict(HBr=(['H-H','Br-Br'],['H-Br']*2),H2O2=(['H-H','O=O'],['O-H']*2+['O-O']),N2H4=(['N#N']+['H-H']*2,['N-N']+['N-H']*4),CH3F=(['C-H','F-F'],['C-F','H-F']),CH3Br=(['C-H','Br-Br'],['C-Br','H-Br']),CH2Cl2=(['C-H','Cl-Cl'],['C-Cl','H-Cl']),C2H4=(['C#C','H-H'],['C=C']+['C-H']*2),unammonia=(['N-H']*6,['N#N']+['H-H']*3),unfluor=(['H-F']*2,['H-H','F-F']),unethane=(['C-C']+['C-H']*2,['C=C','H-H']),unbromide=(['H-Br']*2,['H-H','Br-Br']))
seen={}
for c in D['cards']:
    if c['k'].startswith('en:') and c['k'][3:] in REA:
        for q in c['q']:
            if isinstance(q.get('right'),str) and re.match(r'[+−]\d+ kJ',q['right']) and q['ask'].endswith('What’s ΔH?') and not re.search(r'mole of|per mole|half|one mol|backward|reverse|makes? \d',q['ask']): L,R=REA[c['k'][3:]]; dh=sum(BE[x] for x in L)-sum(BE[x] for x in R); seen[c['k']]=(q['right'],dh); chk((num(q['right'])>0)==(dh>0) and abs(num(q['right'])-dh)<60,c['k'],(q['right'],dh))
print(sum(n.values()),'checks',dict(n)); print('en',seen)
print('PROBLEMS' if bad else 'catalog answers OK'); [print(' ',k,str(v)[:330]) for k,v in list(bad.items())[:40]]
