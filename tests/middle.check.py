# Chapters 8 to 11, worked out again from the words of each question, with separate copies of the masses, heats and constants.
import os,json,subprocess,re,math,collections
here=os.path.dirname(os.path.abspath(__file__)); D=json.loads(subprocess.check_output(['node',os.path.join(here,'pack.dump.js'),'^(mano|gl|pv|dal|gst|eff|qm|cup|dh|hess|hf|hc|vap|pd|sld|uc|conc|lyte|hen|fz|osm):','40'],text=True))
SUP='⁰¹²³⁴⁵⁶⁷⁸⁹'; SUB='₀₁₂₃₄₅₆₇₈₉'; plain=lambda s:''.join(str(SUB.index(c)) if c in SUB else c for c in s)
def f(s):
    s=s.replace(',','').replace('−','-').replace('+',''); m=re.search(r'(-?\d*\.?\d+)(?: × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?',s); e=''.join('-' if c=='⁻' else str(SUP.index(c)) for c in (m[2] or '')); return float(m[1])*10**int(e or 0)
bad=collections.Counter(); ex={}; n=0
def flag(ok,k,what):
    global n; n+=1
    if not ok: bad[k]+=1; ex.setdefault(k+str(what)[:30],what)
def chk(want,q,k,tol=.012,ab=0):
    lim=ab or tol*abs(want); flag(abs(f(q['right'])-want)<=lim,k,(q['ask'],q['sub'],q['right'],want)); o=[o for o in q['opts'] if o!=q['right'] and re.search(r'\d',o) and abs(f(o)-want)<=lim]; flag(not o,k,('second right answer',q['ask'],q['right'],o))
N=lambda s:[float(x.replace(',','').replace('−','-')) for x in re.findall(r'(?<![A-Za-z₀-₉\d])[−-]?\d[\d,]*\.?\d*(?!\d)',s)]
AW=dict(H=1.00794,He=4.002602,C=12.0107,N=14.0067,O=15.9994,F=18.9984,Ne=20.1797,Na=22.98977,Mg=24.305,Al=26.98154,P=30.97376,S=32.065,Cl=35.453,Ar=39.948,K=39.0983,Ca=40.078,Fe=55.845,Cu=63.546,Zn=65.38,Br=79.904,Kr=83.798,Ag=107.8682,Ba=137.327,Cr=51.9961,Ni=58.6934,Po=209.0)
def M(t):
    t=plain(re.sub(r'\((s|l|g|aq)\)','',t)); t=re.sub(r'\(([^)]*)\)(\d*)',lambda m:m[1]*int(m[2] or 1),t); return sum(AW[e]*int(k or 1) for e,k in re.findall(r'([A-Z][a-z]?)(\d*)',t))
R=.0820574; CP={'aluminum':.897,'copper':.385,'iron':.449,'lead':.130,'silver':.233,'gold':.129,'ethanol':2.376,'ice':2.093}; W=4.184
HF={'H2O(l)':-285.83,'H2O(g)':-241.82,'CO2(g)':-393.51,'CO(g)':-110.52,'CH4(g)':-74.6,'NH3(g)':-45.9,'NO(g)':90.25,'NO2(g)':33.2,'N2O4(g)':11.1,'C2H4(g)':52.4,'C2H6(g)':-84.0,'C3H8(g)':-103.8,'SO2(g)':-296.83,'SO3(g)':-395.72,'Fe2O3(s)':-824.2,'PCl3(g)':-287.0,'PCl5(g)':-374.9,'CuO(s)':-157.3}
BURN={'CH4':(HF['CO2(g)']+2*HF['H2O(l)']-HF['CH4(g)']),'H2':HF['H2O(l)'],'Mg':-601.6,'S':HF['SO2(g)'],'C2H2':2*HF['CO2(g)']+HF['H2O(l)']-227.4,'C2H5OH':2*HF['CO2(g)']+3*HF['H2O(l)']+277.6,'CH3OH':HF['CO2(g)']+2*HF['H2O(l)']+239.2,'C3H8':3*HF['CO2(g)']+4*HF['H2O(l)']-HF['C3H8(g)']}
VAPOR={20:17.54,22:19.83,25:23.76,30:31.82}
term=lambda x:(lambda m:(int(m[1] or 1),m[2]))(re.match(r'(?:(\d+) )?(.+)$',x.strip())); eq=lambda t:[[term(x) for x in s.split(' + ')] for s in plain(t).split(' → ')]
IONS={'NaCl':2,'HCl':2,'KOH':2,'CaCl2':3,'HNO3':2,'K2SO4':3,'Na3PO4':4,'HBr':2,'Ba(OH)2':3,'NaNO3':2,'MgCl2':3,'KBr':2,'C12H22O11':1,'C2H6O2':1}
KIND={'strong':set(IONS)-{'C12H22O11','C2H6O2'},'weak':{'HF','CH3COOH','NH3','HClO','HNO2'}}; SOLID={'NaCl':'ionic','MgO':'ionic','KBr':'ionic','CaF2':'ionic','LiF':'ionic','Cu':'metallic','Fe':'metallic','W':'metallic','Ag':'metallic','Zn':'metallic','ice':'molecular','I2':'molecular','CO2':'molecular','sugar':'molecular','S8':'molecular','diamond':'network','SiO2':'network','SiC':'network'}
for d in D:
    k=d['k'].split(':')[0]; Q=d['q']; a=[q['ask'] for q in Q]; key=d['k'][len(k)+1:]
    if k=='mano':
        air,gap=N(a[1]); hi=Q[0]['right']=='The gas'; flag(('lower on the gas side' in Q[0]['why'])==hi,k,Q[0]['why']); p=air+gap*(1 if hi else -1); chk(p,Q[1],k,.003); chk(p/760,Q[2],k)
    if k=='gl':
        v=N(a[0])
        if key[0]=='b': flag(abs(Q[0]['goal']-v[0]*v[1]/v[2])<1e-6,k,(a[0],Q[0]['goal'])); u=N(a[2]); chk(u[0]*u[1]/u[2],Q[2],k)
        if key[0]=='c': flag(abs(Q[0]['goal']-v[1]*v[2]/v[0])<1e-6,k,(a[0],Q[0]['goal'])); u=N(a[2]); chk(u[0]*(u[2]+273.15)/(u[1]+273.15),Q[2],k)
        if key[0]=='g': flag(abs(Q[0]['goal']-v[1]*v[2]/v[0])<1e-6,k,(a[0],Q[0]['goal'])); u=N(a[2]); chk(u[0]*u[2]/u[1],Q[2],k)
        if key[0]=='a': flag(abs(Q[0]['goal']-v[0]*v[2]/v[1])<1e-6,k,(a[0],Q[0]['goal'])); u=N(a[2]); chk(u[1]*u[2]/u[0],Q[2],k)
        if key[0]=='x': t1,t2=v; chk(t2+273.15,Q[0],k,.003); v0,p0,T2,p2=N(a[1]); V=v0*T2/(t1+273.15)*p0/p2; chk(V,Q[1],k); big=V>v0; flag(('bigger' in a[2])==big,k,a[2]); flag(Q[2]['right']==('Both of them' if p2<1 else 'Only the heating' if big else 'Only the higher pressure'),k,(V,v0,p2,Q[2]['right']))
    if k=='pv':
        if key[0]=='M': V,T,p=N(a[0]); m=p*V/(R*T); chk(m,Q[0],k); g=N(a[1])[0]; chk(g/m,Q[1],k,.02); g_=plain(Q[2]['right']); flag(abs(M(g_)-g/m)<1.2 and all(abs(M(o)-g/m)>1.2 for o in Q[2]['opts'] if o!=Q[2]['right']),k,(g/m,Q[2]['opts']))
        else:
            T=N(a[0])[0]+273.15; chk(T,Q[0],k,.003); x,y=N(a[1])[:2]
            chk(x*R*T/y if key[0] in 'PV' else y*x/(R*T),Q[1],k)
    if k=='dal':
        if key[0]=='w': c=int(N(Q[0]['sub'])[0]); P=N(a[0])[0]; chk(P-VAPOR[c],Q[0],k,.002); V,T=N(a[1])[:2]; chk((P-VAPOR[c])/760*V/(R*T),Q[1],k)
        else: x,y=N(a[0])[:2]; X=x/(x+y); chk(X,Q[0],k,.004); chk(X*N(a[1])[0],Q[1],k)
    if k=='gst':
        L,Z=eq(d['html']); m=re.match(r'You start with (\S+) g of (.+?)\.',a[0]); fm=plain(m[2]); c=next(q for q,x in L if x.startswith(fm)); gas=re.search(r'moles of (.+?) does',a[1])[1]; g=next(q for q,x in Z if x.startswith(plain(gas)+'(g)')); chk(abs(N(Q[0]['sub'])[0]-M(fm)),{**Q[0],'right':'0','opts':['0']},k,ab=.06); mol=float(m[1])/M(fm); chk(mol,Q[0],k); chk(mol*g/c,Q[1],k,.015); t=N(a[2])[0]; chk(mol*g/c*R*(t+273.15),Q[2],k,.015)
        A=lambda s:sum((collections.Counter({e:q*int(n or 1) for e,n in re.findall(r'([A-Z][a-z]?)(\d*)',re.sub(r'\(.*?\)$','',x))}) for q,x in s),collections.Counter()); flag(sum(M(x)*q for q,x in L)-sum(M(x)*q for q,x in Z)<.01,k,('not balanced',d['html']))
    if k=='eff':
        x,y=[plain(s) for s in d['html'].split(' and ')]; flag(plain(Q[0]['right'])==(x if M(x)<M(y) else y),k,Q[0]); r=math.sqrt(M(y)/M(x)); chk(r,Q[1],k); t=N(a[2])[0]; chk(t*r,Q[2],k)
    if k=='qm':
        m,dt=N(a[0])[:2]; nm=d['html'].lower(); q=m*CP[nm]*dt; r=Q[0]; v=f(r['right'])*(1000 if 'kJ' in r['right'] else 1); flag(abs(v-q)<=.012*q,k,(a[0],r['right'],q)); flag(not [o for o in r['opts'] if o!=r['right'] and abs(f(o)*(1000 if 'kJ' in o else 1)-q)<.02*q],k,r['opts']); m2=N(a[1])[0]; chk(q/(m2*W),Q[1],k,.015)
    if k=='cup':
        if Q[0]['t']=='dial':
            m,th,w,tc=N(a[0]); c=CP[re.search(r'g of (\w+) at',a[0])[1]]; T=(m*c*th+w*W*tc)/(m*c+w*W); flag(abs(T-Q[0]['goal'])<.06,k,(a[0],Q[0]['goal'],T)); t0,t1=N(a[1])[:2]; q=w*W*(t1-t0); v=f(Q[1]['right'])*(1000 if 'kJ' in Q[1]['right'] else 1); flag(abs(v-q)<.012*q,k,(a[1],Q[1]['right'],q))
        else:
            t0,t1=N(a[0])[:2]; m,dt=N(a[1])[:2]; flag(abs(abs(t1-t0)-dt)<.06,k,a[:2]); flag(Q[0]['right']==('Exothermic' if t1>t0 else 'Endothermic'),k,Q[0]); q=m*W*dt/1000; chk(q,Q[1],k,.01); mol=N(a[2])[0]; chk((-1 if t1>t0 else 1)*q/mol,Q[2],k,.012)
    if k=='dh':
        fm=plain(d['html'].replace('Burning ','')); g=N(a[0])[0]; chk(g/M(fm),Q[0],k); H=-BURN[fm]; flag(abs(H-abs(N(Q[1]['sub'])[0]))<.9,k,(fm,H,Q[1]['sub'])); chk(g/M(fm)*H,Q[1],k,.015); w=float(re.search(r'give you ([\d,]+) kJ',a[2])[1].replace(',','')); chk(w/H*M(fm),Q[2],k,.015)
    if k=='hess':
        E=json.loads(subprocess.check_output(['node','-e',"for (const f of require('%s/files.js')) require((process.env.GAME || '%s/..') + '/js/' + f + '.js'); console.log(JSON.stringify(GASHEAT.HE['%s']))"%(here,here,key)],text=True)) if ('E',key) not in ex else ex[('E',key)]; ex[('E',key)]=E
        net=collections.Counter()
        for (t,h),w in zip(E[1],Q[0]['w'].values()):
            l,r=eq(t); 
            for q,x in l: net[x]-=w*q
            for q,x in r: net[x]+=w*q
            if not re.search('graphite|diamond',t): flag(abs(sum(q*M(x) for q,x in l)-sum(q*M(x) for q,x in r))<.01,k,('not balanced',t))
        l,r=eq(E[0]); goal=collections.Counter(); [goal.update({x:-q}) for q,x in l]; [goal.update({x:q}) for q,x in r]; flag({x:v for x,v in net.items() if v}==dict(goal),k,(E[0],net)); hs=[float(x.replace('−','-')) for x in re.findall(r'Step \d: (\S+) kJ',Q[1]['sub'])]; flag(hs==[h for t,h in E[1]],k,hs); chk(sum(w*h for w,h in zip(Q[0]['w'].values(),hs)),Q[1],k,ab=.06)
    if k=='hf':
        s=[sum(q*HF.get(x,0) for q,x in side) for side in eq(d['html'])]; chk(s[1],Q[0],k,ab=.21); chk(s[0],Q[1],k,ab=.21); chk(s[1]-s[0],Q[2],k,ab=.41)
    if k=='hc' and Q[0]['t']=='quiz':
        tot=0
        for q in Q[:-1]:
            t=q['ask']; m=float(re.search(r'You have ([\d.]+) g',t)[1]); u=re.search(r'Warm the (ice|water) from (\S+) °C to (\S+) °C',t); h=m*(2.093 if u[1]=='ice' else W)*(float(u[3])-float(u[2].replace('−','-')))/1000 if u else m*(.334 if 'Melt' in t else 2.257); chk(h,q,k); tot+=h
        chk(tot,Q[-1],k)
    if k=='vap':
        B={'Water':(373.15,40700),'Ethanol':(351.55,38600),'Diethyl ether':(307.75,26500)}; Tb,H=B[d['html']]; p=float(re.search(r'pressure is ([\d,]+) torr',a[0])[1].replace(',','')); T=1/(1/Tb-8.314*math.log(p/760)/H)-273.15; flag(abs(T-Q[0]['goal'])<=.6,k,(a[0],Q[0]['goal'],T)); REAL={526:90,253:70.6,1520:120.5}
        if d['html']=='Water': flag(abs(REAL[int(p)]-Q[0]['goal'])<1.5,k,(p,Q[0]['goal']))
        t=float(re.search(r'pressure at (\S+) °C',a[2])[1]); chk(760*math.exp(-H/8.314*(1/(t+273.15)-1/Tb)),Q[2],k,.015)
    if k=='pd':
        REAL={'c1':-78.5,'c2':-56.5,'c3':-5.6,'w1':0,'w2':100,'w3':-12.9}; ST={'c1':'Solid','c2':'Solid','c3':'Liquid','w1':'Solid','w2':'Liquid','w3':'Solid'}; CH={'c1':'Sublimation','c2':'Melting','c3':'Boiling','w1':'Melting','w2':'Boiling','w3':'Sublimation'}; flag(abs(REAL[key]-Q[1]['goal'])<1,k,Q[1]); flag(Q[0]['right']==ST[key],k,Q[0]); flag(Q[2]['right']==CH[key],k,Q[2])
    if k=='sld': [flag(SOLID[plain(t['t'])]==t['want'],k,t) for t in d['tags']]; flag(SOLID[plain(Q[1]['right']).replace('Ice','ice').replace('Sugar','sugar')]=='molecular',k,Q[1])
    if k=='uc':
        z=sum(Q[0]['w'].values()); g=(key in('Po',)) and 1 or (2 if key in('Fe','Cr','Na') else 4); flag(z==g,k,(key,z)); flag(Q[1]['right']=={1:'6',2:'8',4:'12'}[g],k,Q[1]); e=N(a[2])[0]; chk(g*AW[key]/6.02214e23/(e*1e-10)**3,Q[2],k,.012); RHO={'Po':9.2,'Fe':7.87,'Cr':7.19,'Na':.968,'Cu':8.96,'Al':2.70,'Ag':10.49,'Ni':8.91}; flag(abs(f(Q[2]['right'])/RHO[key]-1)<.015,k,(key,Q[2]['right'],RHO[key])); chk(e*{1:.5,2:math.sqrt(3)/4,4:math.sqrt(2)/4}[g],Q[3],k)
    if k=='conc':
        m,w=[float(x) for x in re.findall(r'(\d[\d.]*) g',a[0])]; fm=plain(re.search(r'g of (\S+) dissolves',a[0])[1]); chk(m/(m+w)*100,Q[0],k); chk(m/M(fm),Q[1],k); chk(m/M(fm)/(w/1000),Q[2],k,.015)
    if k=='lyte':
        for t in d['tags']: s=plain(t['t']); flag(t['want']==('strong' if s in KIND['strong'] else 'weak' if s in KIND['weak'] else 'none'),k,t)
        m=re.match(r'([\d.]+) mol of (\S+) dissolves',a[1]); chk(float(m[1])*IONS[plain(m[2])],Q[1],k)
    if k=='hen':
        c,c2=f(re.search(r'atm, (.*?) M of',a[0])[1]),f(re.search(r'until it’s (.*?) M\.',a[0])[1]); flag(abs(c2/c-Q[0]['goal'])<.02,k,a[0]); chk(c*N(a[1])[0],Q[1],k,.015)
    if k=='fz':
        if key[0]=='u': g,w,dt=N(a[0])[:3]; m=-dt/1.86; chk(m,Q[0],k); chk(m*w/1000,Q[1],k); X=g/(m*w/1000); chk(X,Q[2],k,.012); r=plain(Q[3]['right']); flag(abs(M(r)/X-1)<.03 and min(Q[3]['opts'],key=lambda o:abs(M(o)-X))==Q[3]['right'],k,(X,Q[3]))
        else: m=re.match(r'([\d.]+) m (\S+)',d['html']); i=IONS[plain(m[2])]; flag(Q[0]['right']==str(i),k,Q[0]); flag(abs(Q[1]['goal']+i*1.86*float(m[1]))<1e-6,k,Q[1]); chk(100+i*.512*float(m[1]),Q[2],k,ab=.011)
    if k=='osm':
        i={'blood':1,'salt':2,'sugar':1,'sea':1,'cacl2':3}[key]; c=N(d['html'])[0]; t=N(a[1])[0]; chk(i*c*R*(t+273.15),Q[1],k); cell=re.search(r'cell in (.*?)\. What',a[2])[1]; flag(Q[2]['right']=={'pure water':'It swells, and can burst','very salty water':'It shrinks'}.get(cell,'Nothing'),k,Q[2])
print('middle: checked',n,'answers on',len({d['k'] for d in D}),'cards'); print('bad',dict(bad))
for x,v in list(ex.items()):
    if isinstance(x,str): print('  ',v)
if bad: raise SystemExit(1)
