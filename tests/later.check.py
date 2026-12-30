# Chapters 16 to 20, worked out again from the words of each question, with separate copies of E°, atomic numbers and masses.
import os,json,subprocess,re,math,collections
here=os.path.dirname(os.path.abspath(__file__)); D=json.loads(subprocess.check_output(['node',os.path.join(here,'pack.dump.js'),'^(ox|hr|rd|cell|oxr|gcell|nern|el|rt|rl|ord|hl|ea|arr|mech|fam|oxd|cx|df|lig|col|nu|nb|nh|age):','40'],text=True,cwd=here))
SUP='⁰¹²³⁴⁵⁶⁷⁸⁹'; SUB='₀₁₂₃₄₅₆₇₈₉'; dig=lambda t,A:''.join(str(A.index(c)) if c in A else '-' if c in '⁻−-' else '' for c in t); plain=lambda s:''.join(str(SUB.index(c)) if c in SUB else c for c in s)
def f(s):
    s=s.replace(',','').replace('−','-').replace('+',''); m=re.search(r'(-?\d*\.?\d+)(?: × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?',s); return float(m[1])*10**int(dig(m[2],SUP) if m[2] else 0)
bad=collections.Counter(); ex={}; n=0
def flag(ok,k,what):
    global n; n+=1
    if not ok: bad[k]+=1; ex.setdefault(k+str(what)[:24],what)
def chk(want,q,k,tol=.012,ab=0):
    got=f(q['right']); lim=ab or tol*abs(want); flag(abs(got-want)<=lim,k,(q['ask'],q['sub'],q['right'],want)); o=[o for o in q['opts'] if o!=q['right'] and abs(f(o)-want)<=lim]; flag(not o,k,('second right answer',q['ask'],q['right'],o))
E0={'Li':-3.04,'K':-2.931,'Ca':-2.868,'Na':-2.71,'Mg':-2.372,'Al':-1.662,'Mn':-1.185,'Zn':-.7618,'Cr':-.744,'Fe':-.447,'Cd':-.403,'Co':-.28,'Ni':-.257,'Pb':-.1262,'Cu':.337,'Ag':.7996,'Au':1.498}; Q0={'Ag':1,'Au':3,'Al':3,'Cr':3}; EH={'F2':2.866,'MnO4^-':1.507,'Au^3+':1.498,'Cl2':1.358,'Br2':1.087,'Ag^+':.7996,'Fe^3+':.771,'I2':.5355,'Cu^2+':.337,'Ni^2+':-.257,'Zn^2+':-.7618,'Al^3+':-1.662}
NAME={'zinc':'Zn','copper':'Cu','silver':'Ag','iron':'Fe','nickel':'Ni','aluminum':'Al','lead':'Pb','cadmium':'Cd','magnesium':'Mg','gold':'Au','chromium':'Cr','lithium':'Li','sodium':'Na'}; MASS={'Cu':63.546,'Ag':107.868,'Au':196.967,'Ni':58.693,'Cr':51.996,'Zn':65.38,'Al':26.982,'Mg':24.305}
AN={e:i+1 for i,e in enumerate('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm'.split())}
EL={'Hydrogen':'H','Helium':'He','Lithium':'Li','Beryllium':'Be','Boron':'B','Carbon':'C','Nitrogen':'N','Oxygen':'O','Fluorine':'F','Neon':'Ne','Sodium':'Na','Magnesium':'Mg','Argon':'Ar','Potassium':'K','Calcium':'Ca','Chromium':'Cr','Manganese':'Mn','Iron':'Fe','Cobalt':'Co','Nickel':'Ni','Copper':'Cu','Rubidium':'Rb','Strontium':'Sr','Yttrium':'Y','Zirconium':'Zr','Tellurium':'Te','Iodine':'I','Xenon':'Xe','Cesium':'Cs','Lead':'Pb','Bismuth':'Bi','Polonium':'Po','Astatine':'At','Radon':'Rn','Francium':'Fr','Radium':'Ra','Actinium':'Ac','Thorium':'Th','Protactinium':'Pa','Uranium':'U','Neptunium':'Np','Plutonium':'Pu','Americium':'Am','Curium':'Cm','Technetium':'Tc','Tritium':'H','Phosphorus':'P'}
def sp(t): # '14 H⁺' or 'Cr2O7^2−' to (count, atoms, charge)
    t=plain(t.strip()); m=re.match(r'(\d+) (.+)$',t); c,t=(int(m[1]),m[2]) if m else (1,t)
    if t in('e⁻','e^−'): return c,{},-1
    q=0; m=re.search(r'\^(\d?)([+−-])$',t)
    if m: q=int(m[1] or 1)*(1 if m[2]=='+' else -1); t=t[:m.start()]
    else:
        m=re.search(r'([⁰¹²³⁴⁵⁶⁷⁸⁹]?)([⁺⁻])$',t)
        if m: q=(int(dig(m[1],SUP)) if m[1] else 1)*(1 if m[2]=='⁺' else -1); t=t[:m.start()]
    a=collections.Counter()
    for e,k in re.findall(r'([A-Z][a-z]?)(\d*)',re.sub(r'\((s|l|g|aq)\)','',t)): a[e]+=int(k or 1)
    return c,a,q
def perAtom(l,r): # how far the middle atom's oxidation number moves, worked out from the formulas: O is -2, H is +1
    t=[[sp(x) for x in h.split(' + ')] for h in(l,r)]; el=next(e for c,a,q in t[0] for e in a if e not in 'OH'); o=[next((q+2*a['O']-a['H'])/a[el] for c,a,q in h if a and el in a) for h in t]; return abs(o[1]-o[0])
def side(t):
    a=collections.Counter(); q=0
    for x in t.split(' + '): c,b,z=sp(x); q+=c*z; [a.update({e:c*k}) for e,k in b.items()]
    return a,q
def even(t): l,r=re.split(r' [→⇌] ',t); return side(l)==side(r)
for c in D:
    k,r=c['k'].split(':'); Q=c['q']; h=c['html']
    for q in Q:
        if q['t']=='quiz': R=q['right'] if isinstance(q['right'],list) else [q['right']]; flag(all(x in q['opts'] for x in R) and len(set(q['opts']))==len(q['opts']) and len(q['opts'])>1,k,('options',q['ask'],q['opts']))
        flag('undefined' not in json.dumps(q) and not re.search(r'NaN|Infinity',json.dumps(q)),k,q['ask'])
    if k=='ox':
        _,a,z=sp(h); w=Q[0]['w']; flag(sum(a[e]*w[e] for e in a)==z and set(w)==set(a),k,(h,w)); flag(w.get('O',-2)==(-1 if h=='H₂O₂' else -2) and w.get('H',1)==1 and w.get('K',1)==1,k,(h,w)); m=re.match(r'It turns into (\S+)\. What did each (\w+)',Q[1]['ask']); _,b,z2=sp(m[1]); X=[e for e in w if {'manganese':'Mn','sulfur':'S','chromium':'Cr','nitrogen':'N','carbon':'C','oxygen':'O','chlorine':'Cl','iron':'Fe'}[m[2]]==e][0]
        new=(z2-(b['O']*-2 if X!='O' else 0)-(b['H']*1))/b[X]; d=w[X]-new; flag(Q[1]['right'].startswith('Gained' if d>0 else 'Lost') and f(Q[1]['right'])==abs(d) and Q[2]['right']==('Reduced' if d>0 else 'Oxidized'),k,(h,m[1],w[X],new,Q[1]['right']))
    if k=='hr': t=Q[0]['why'].rstrip('.'); flag(even(t),k,t); w=Q[0]['w']; lh,rh=t.split(' → '); flag(Q[1]['right']==('Reduction' if 'e⁻' in lh else 'Oxidation') and (f(Q[2]['right'])==w['h'] if 'in base' in Q[2]['ask'] else perAtom(lh,rh)==f(Q[2]['right'])),k,(t,Q[1]['right'],Q[2]['ask'],Q[2]['right'])); flag(all((f'{v} {s}' if v>1 else s) in t for v,s in((w['w'],'H₂O'),(w['h'],'H⁺'),(w['e'],'e⁻')) if v),k,(t,w))
    if k=='rd': net=Q[0]['why'].split('Net: ')[1].rstrip('.'); flag(even(net),k,net); co=[int(m or 1) for m in re.findall(r'(?:^|(?<= ))(\d+)? ?(?=[A-Z(])',net)]; flag(math.gcd(*[sp(x)[0] for x in re.split(r' \+ | → ',net)])==1,k,('not the smallest',net)); w=Q[0]['w']; e=[int(x) for x in re.findall(r'(\d+) on top and (\d+) on the bottom',Q[0]['clue'])[0]]; flag(w['a']*e[0]==w['b']*e[1] and math.gcd(w['a'],w['b'])==1 and f(Q[2]['right'])==w['a']*e[0],k,(w,e,Q[2]['right'])); flag(Q[1]['right']==h.split(' and ')[0],k,Q[1]['right'])
    if k in('cell','gcell','nern'):
        a,b=[NAME[x.lower()] for x in c['name'].split(' and ')]; E=E0[b]-E0[a]; flag(E>0,k,('anode',a,b)); q=lambda m:Q0.get(m,2); g=math.gcd(q(a),q(b)); N=q(a)*q(b)//g
        if k=='cell': flag({t['t']:t['want'] for t in c['tags']}=={a:'anode',b:'cathode'},k,c['tags']); chk(round(E0[b],2)-round(E0[a],2),Q[1],k,ab=.011); flag(abs(f(Q[1]['right'])-E)<.012,k,('E',E,Q[1]['right'])); R=Q[2]['right']; flag(R in(f'From {[x for x in NAME if NAME[x]==a][0]} to {[x for x in NAME if NAME[x]==b][0]}',[x for x in NAME if NAME[x]==b][0].capitalize(),'Keeps the charge balanced'),k,R)
        if k=='gcell': flag(even(h),k,h); flag(f(Q[0]['right'])==N,k,(h,N,Q[0]['right'])); V=float(re.search(r'E° is ([\d.]+) V',Q[1]['ask'])[1]); flag(abs(V-E)<.012,k,(V,E)); chk(-N*96485*V/1000,Q[1],k); chk(N*V/.0592,Q[2],k,ab=.3)
        if k=='nern': flag(even(h),k,h); s=[float(x) for x in re.findall(r'= ([\d.]+) M',Q[0]['sub'])]; x,y=q(b)//g,q(a)//g; QQ=s[0]**x/s[1]**y; chk(QQ,Q[0],k); V=float(re.search(r'E° is ([\d.]+) V',Q[1]['ask'])[1]); flag(abs(V-E)<.012 and f(Q[1]['ask'].split(', and ')[1])==N,k,(V,E,N)); v=V-.0592/N*math.log10(QQ); chk(v,Q[1],k,ab=.0101); flag(('above' in Q[2]['right'])==(QQ>1),k,(QQ,Q[2]['right']))
    if k=='oxr': T=EH if 'oxidizing' in Q[0]['ask'] else E0; v=[T[x] for x in c['want']]; flag(v==sorted(v,reverse=T is EH),k,c['want'])
    if k=='el': m=re.match(r'([\d.]+) A runs for (\d+) minutes',Q[0]['ask']); C=float(m[1])*int(m[2])*60; chk(C,Q[0],k,.001); chk(C/96485,Q[1],k); M=r; z=Q0.get(M,2); flag((f'^{z}+' if z>1 else '^+') in h,k,h); chk(C/96485/z*MASS[M],Q[2],k,.015); flag(even(h),k,h)
    if k=='rt':
        m=re.match(r'\[(\S+)\] drops from ([\d.]+) M to ([\d.]+) M in ([\d.]+) s',Q[0]['ask']); v=(float(m[2])-float(m[3]))/float(m[4]); l,rr=h.split(' → '); co=lambda t,s:next(sp(x)[0] for x in t.split(' + ') if re.sub(r'^\d+ ','',x)==s); a=co(l,m[1]); b=co(rr,re.match(r'How fast does (\S+) form',Q[2]['ask'])[1]); flag(even(h),k,h); chk(v,Q[0],k,.02); chk(v/a,Q[1],k,.02); chk(v/a*b,Q[2],k,.02)
    if k=='rl':
        T=[[f(x) for x in row] for row in c['T']]; m=math.log(T[1][2]/T[0][2])/math.log(T[1][0]/T[0][0]); nn=math.log(T[2][2]/T[0][2])/math.log(T[2][1]/T[0][1]); w=Q[0]['w']; flag(abs(m-w['m'])<.05 and abs(nn-w['n'])<.05 and T[0][1]==T[1][1] and T[0][0]==T[2][0],k,(T,w)); chk(T[0][2]/(T[0][0]**w['m']*T[0][1]**w['n']),Q[1],k,.03); flag(Q[2]['right']==['M/s','s⁻¹','M⁻¹·s⁻¹','M⁻²·s⁻¹'][w['m']+w['n']],k,Q[2]['right']); flag(even(h),k,h)
    if k=='ord': o=int(r[1]); flag(('Zero','First','Second')[o] in Q[0]['right'],k,Q[0]['right']); a=Q[0]['ask']; x=[float(v) for v in re.findall(r'(\d+) s',a)]; flag((not x) or [x[0]/x[1],x[1]/x[2]]==[[2,2],[1,1],[.5,.5]][o],k,(a,o))
    if k=='hl':
        m=re.match(r'Its half-life is ([\d.]+) (\w+)\. Slide to when 1/(\d+) is left',Q[0]['ask']); H=float(m[1]); flag(abs(Q[0]['goal']-H*math.log2(int(m[3])))<1e-6,k,(m[0],Q[0]['goal'])); chk(math.log(2)/H,Q[1],k); m=re.match(r'You start with ([\d.]+) M\. How much is left after ([\d.]+)',Q[2]['ask']); chk(float(m[1])*2**(-float(m[2])/H),Q[2],k,.03)
    if k=='ea': R,P,b=[float(x) for x in re.findall(r'(\d+) kJ',Q[0]['ask'])]; flag(Q[0]['goal']==P+b,k,(R,P,b,Q[0]['goal'])); chk(P+b-R,Q[1],k,.005); chk(P-R,Q[2],k,.005); flag((h=='Exothermic')==(P<R),k,h)
    if k=='arr': m=re.match(r'k (.*) from (\d+) K to (\d+) K',Q[1]['ask']); x={'doubles':2,'triples':3}.get(m[1]) or f(m[1]); chk(8.314*math.log(x)/(1/int(m[2])-1/int(m[3]))/1000,Q[1],k,.03)
    if k=='mech':
        S=c['steps']; flag(all(even(s) for s in S),k,S); L,Rr=collections.Counter(),collections.Counter()
        for s in S:
            for t,o in zip(s.split(' → '),(L,Rr)):
                for x in t.split(' + '): y=re.match(r'(?:(\d+) )?(.+)',x); o[y[2]]+=int(y[1] or 1)
        ov=Q[1]['right']; flag(even(ov),k,ov); want={}
        for x in set(L)|set(Rr):
            d=Rr[x]-L[x]; fl=next(i for i,s in enumerate(S) if x in re.split(r' \+ | → |(?<=\d) ',s)); left=x in re.split(r' \+ |(?<=\d) ',S[fl].split(' → ')[0]); want[x]='reactant' if d<0 else 'product' if d>0 else 'catalyst' if left else 'intermediate'
        flag({t['t']:t['want'] for t in c['tags']}==want,k,(S,c['tags'],want)); lo,ro=ov.split(' → '); norm=lambda t:sorted((sp(x)[0],plain(re.sub(r'^\d+ ','',x)).replace('^−','⁻')) for x in t.split(' + ')); flag(norm(lo)==sorted((L[x]-Rr[x],plain(x)) for x in want if want[x]=='reactant') and norm(ro)==sorted((Rr[x]-L[x],plain(x)) for x in want if want[x]=='product'),k,(ov,want))
        if 'rate law' in Q[2]['ask']: i=int(re.search(r'Step (\d)',Q[2]['ask'])[1])-1; cc=collections.Counter(); [cc.update({plain(re.sub(r'^\d+ ','',x)).replace('⁻','^−'):sp(x)[0]}) for x in S[i].split(' → ')[0].split(' + ')]; got=collections.Counter({plain(a):int(b or 1) for a,b in re.findall(r'\[([^\]]+)\](?:\^(\d))?',Q[2]['right'])}); flag(got==cc,k,(S[i],Q[2]['right']))
    if k=='fam': K={**{e:'metalloid' for e in 'B Si Ge As Sb Te'.split()},**{e:'nonmetal' for e in 'H C N O F P S Cl Se Br I He Ne Ar'.split()}}; flag(all(K.get(t['t'],'metal')==t['want'] for t in c['tags']),k,c['tags']); flag(K.get(EL.get(Q[1]['right'],{'Silicon':'Si','Germanium':'Ge','Arsenic':'As','Antimony':'Sb','Tellurium':'Te'}.get(Q[1]['right'])))=='metalloid' and sum(K.get(t['t'])=='metalloid' for t in c['tags'])==1,k,Q[1]['right'])
    if k=='oxd':
        ME={'Na','K','Ca','Ba','Li','Mg'}; flag(all(t['want']==('either' if plain(t['t']) in('Al2O3','ZnO') else 'basic' if re.match(r'[A-Z][a-z]?',t['t'])[0] in ME else 'acidic') for t in c['tags']),k,c['tags']); o=plain(re.match(r'You put (\S+) in water',Q[1]['ask'])[1]); a=plain(Q[1]['right']); X=re.match(r'[A-Z][a-z]?',o)[0]; _,b,_=sp(o); zo=2*b['O']/b[X]; m=re.match(r'(\w+)\(OH\)(\d)',a); 
        if m: flag(m[1]==X and int(m[2])==zo,k,(o,a))
        else: _,d,_=sp(a); za=(2*d['O']-d['H'])/d[X]; flag(X in d and za==zo,k,(o,a,zo,za))
    if k=='cx':
        F=plain(h); inn=re.search(r'\[([^\]]+)\]',F)[1]; M=re.match(r'[A-Z][a-z]?',inn)[0]; LQ={'NH3':(0,1),'H2O':(0,1),'CN':(-1,1),'NO2':(-1,1),'en':(0,2),'Cl':(-1,1)}; cn=0; lq=0
        for a,b,d,e in re.findall(r'\(([^)]+)\)(\d*)|(Cl)(\d*)',inn): t=a or d; m=int((b if a else e) or 1); cn+=m*LQ[t][1]; lq+=m*LQ[t][0]
        pre,post=F.split('[')[0],F.split(']')[1]; oq=0
        if pre: oq+=int(re.search(r'\d*$',pre)[0] or 1)
        if post: m=re.match(r'(SO4|Cl)(\d*)',post); oq-= {'SO4':2,'Cl':1}[m[1]]*int(m[2] or 1)
        w=Q[0]['w']; flag(w=={'cn':cn,'z':-lq-oq},k,(F,w,cn,-lq-oq)); nm=Q[1]['why'].split('.')[0]; flag(f"({['','I','II','III','IV'][w['z']]})" in nm and nm.count('ate')==(1 if pre else 0)+('sulfate' in nm),k,nm); flag(Q[2]['right']=={6:'Octahedral',2:'Linear'}.get(cn) or cn==4 and Q[2]['right']==('Square planar' if M in('Pt','Cu') else 'Tetrahedral'),k,(F,Q[2]['right']))
    if k=='df':
        m=re.match(r'How many d electrons does (\w+?)([²³])⁺ have',Q[0]['ask']); d=AN[m[1]]-18-int(dig(m[2],SUP)); flag(f(Q[0]['right'])==d and c['need']==d,k,(h,d)); F=plain(h); L=re.search(r'\((\w+)\)6|(F)6',F); L=L[1] or L[2]; z=int(dig(m[2],SUP)); chq=int(f(re.search(r'\^(\d)([+−])$',h)[1]))*(1 if h.endswith('+') else -1); flag(z+6*{'CN':-1,'F':-1}.get(L,0)==chq,k,(F,z,chq)); low=L=='CN' or (m[1]=='Co' and z==3 and L=='NH3'); P=[0]*5
        for i in range(d): P[(i%3 if i<6 else 3+(i-6)%2) if low else (i if i<5 else i-5)]+=1
        lo,hi=sum(P[:3]),sum(P[3:]); flag([x['exp'] for x in c['rows']]==[lo,hi],k,(h,c['rows'],lo,hi)); flag(f(Q[2]['right'])==sum(x==1 for x in P),k,(h,P,Q[2]['right']))
    if k=='lig': S='I^- Br^- Cl^- F^- H2O NH3 en NO2^- CN^-'.split(); v=[S.index(x) for x in c['want']]; flag(v==sorted(v),k,c['want'])
    if k=='col': l=float(re.search(r'absorbs (\d+) nm',Q[1]['ask'])[1]); chk(6.626e-34*2.998e8/l/1e-9,Q[1],k,.006); a=re.search(r'absorbs (\w+) light',Q[0]['ask'])[1]; flag({'red':'Green','orange':'Blue','yellow':'Violet','green':'Red','blue':'Orange','violet':'Yellow'}[a]==Q[0]['right'],k,a); rg={'violet':(400,430),'blue':(430,490),'green':(490,560),'yellow':(560,590),'orange':(590,630),'red':(630,750)}[a]; flag(rg[0]<=l<=rg[1],k,(a,l))
    if k=='nu':
        m=re.match(r'(\w+)-(\d+) (.*?)\. What’s left',Q[0]['ask']); A=int(m[2]); Z=AN[EL[m[1]]]; dA,dZ={'gives off an alpha particle':(-4,-2),'gives off a beta particle':(0,1),'gives off a positron':(0,-1),'captures an electron':(0,-1)}[m[3]]; flag(Q[0]['w']=={'A':A+dA,'Z':Z+dZ},k,(m[0],Q[0]['w'])); flag(AN[EL[Q[1]['right']]]==Z+dZ,k,(m[0],Q[1]['right'])); flag(('neutron turned' in Q[2]['right'])==(dZ==1) and ('lost 2' in Q[2]['right'])==(dZ==-2),k,Q[2]['right'])
    if k=='nb': m=re.match(r'(\w+)-(\d+) has (\d+) protons and (\d+) neutrons',Q[0]['ask']); A,Z,N=int(m[2]),int(m[3]),int(m[4]); flag(Z+N==A and AN[EL[m[1]]]==Z,k,m[0]); MA={'Helium':4.002602,'Lithium':7.016004,'Carbon':12.0,'Nitrogen':14.003074,'Oxygen':15.994915,'Iron':55.934937,'Nickel':61.928345,'Uranium':235.043928}[m[1]]; d=Z*1.00782503+N*1.00866492-MA; chk(d,Q[0],k,.002); chk(d*931.494,Q[1],k,.005); chk(d*931.494/A,Q[2],k,.005)
    if k=='nh':
        H=f(h.replace('Half-life ','')); real={'Carbon-14':5730,'Iodine-131':8.02,'Cobalt-60':5.27,'Technetium-99m':6.01,'Strontium-90':28.8,'Radium-226':1600,'Radon-222':3.82,'Phosphorus-32':14.3,'Fluorine-18':109.8,'Tritium':12.3,'Potassium-40':1.25,'Uranium-238':4.47}[c['name']]; flag(abs(H-real)<.01*real,k,(c['name'],H)); m=re.search(r'1/(\d+)',Q[0]['ask']); flag(abs(Q[0]['goal']-H*math.log2(int(m[1])))<1e-6*H,k,(Q[0]['ask'],Q[0]['goal'])); m=re.match(r'You start with (\d+) mg\. How much is left after ([\d.,]+)',Q[1]['ask']); chk(int(m[1])*2**(-f(m[2])/H),Q[1],k,.03)
    if k=='age': p=float(re.search(r'has (\d+)% ',Q[0]['ask'])[1]); flag(Q[0]['right']==('Older' if p<50 else 'Younger'),k,p); chk(5730/math.log(2)*math.log(100/p),Q[1],k,.025)
print('later: checked',n,'answers on',len({c['k'] for c in D}),'cards'); print('bad',dict(bad)); [print(a,str(b)[:420]) for a,b in list(ex.items())[:24]]
