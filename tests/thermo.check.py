# Chapter 12, worked out again from scratch with a separate copy of the numbers in the book's Appendix G.
import os,json,subprocess,re,math,collections
here=os.path.dirname(os.path.abspath(__file__)); D=json.loads(subprocess.check_output(['node',os.path.join(here,'pack.dump.js'),'^(micro|ds|so|srx|gf|uni|qt|four|gib|cross|couple):','25'],text=True))
A={'H₂(g)':(0,0,130.7),'O₂(g)':(0,0,205.2),'O₃(g)':(142.7,163.2,238.9),'H₂O(l)':(-285.83,-237.1,70.0),'H₂O(g)':(-241.82,-228.59,188.8),'H₂O₂(l)':(-187.78,-120.35,109.6),'N₂(g)':(0,0,191.6),'NH₃(g)':(-45.9,-16.5,192.8),'NO(g)':(90.25,87.6,210.8),'NO₂(g)':(33.2,51.30,240.1),'N₂O₄(g)':(11.1,99.8,304.4),'N₂O(g)':(81.6,103.7,220.0),'NH₄NO₃(s)':(-365.56,-183.87,151.08),'NH₄Cl(s)':(-314.43,-202.87,94.6),
'C(s)':(0,0,5.740),'CO(g)':(-110.52,-137.15,197.7),'CO₂(g)':(-393.51,-394.36,213.8),'CH₄(g)':(-74.6,-50.5,186.3),'C₂H₂(g)':(227.4,209.2,200.9),'C₂H₄(g)':(52.4,68.4,219.3),'C₂H₆(g)':(-84.0,-32.0,229.2),'C₃H₈(g)':(-103.8,-23.4,270.3),'CH₃OH(l)':(-239.2,-166.6,126.8),'CH₃OH(g)':(-201.0,-162.3,239.9),'HF(g)':(-273.3,-275.4,173.8),'HCl(g)':(-92.307,-95.299,186.9),'HBr(g)':(-36.3,-53.43,198.7),'HI(g)':(26.48,1.70,206.59),'Cl₂(g)':(0,0,223.1),
'Br₂(l)':(0,0,152.23),'Br₂(g)':(30.91,3.142,245.5),'I₂(s)':(0,0,116.14),'I₂(g)':(62.438,19.3,260.7),'SO₂(g)':(-296.83,-300.1,248.2),'SO₃(g)':(-395.72,-371.06,256.76),'Fe(s)':(0,0,27.3),'Fe₂O₃(s)':(-824.2,-742.2,87.40),'Cu(s)':(0,0,33.15),'CuO(s)':(-157.3,-129.7,42.63),'Na(s)':(0,0,51.3),'Na(g)':(107.5,77.0,153.7),'NaCl(s)':(-411.2,-384.1,72.1),'PCl₃(g)':(-287.0,-267.8,311.78),'PCl₅(g)':(-374.9,-305.0,364.4),'Ag(s)':(0,0,42.55),'Ag₂O(s)':(-31.05,-11.20,121.3)}
PH={'ice':(6.01,273.15),'steam':(40.65,373.15),'ethanol':(38.56,351.4),'benzene':(30.72,353.2),'ammonia':(23.33,239.8),'mercury':(2.29,234.3),'gallium':(5.59,302.9),'bromine':(29.96,332.0)}
f=lambda s:float(re.sub(r'[^\d.eE+-]','',s.replace('−','-').split(' × ')[0]))*(10**int(''.join(str('⁰¹²³⁴⁵⁶⁷⁸⁹'.index(c)) if c in '⁰¹²³⁴⁵⁶⁷⁸⁹' else '-' for c in re.search(r'10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)',s)[1])) if '× 10' in s else 1)
bad=collections.Counter(); ex={}; n=0
def chk(v,want,q,k,tol=.012): # the game starts each step from the printed number
    global n; n+=1; got=f(q['right']); hit=[o for o in q['opts'] if abs(f(o)-want)<=max(tol*abs(want),.06 if '×' not in o else 0)]
    if hit!=[q['right']]: bad[k.split(':')[0]]+=1; ex.setdefault(k.split(':')[0]+q['ask'][:20],(k,q['ask'],q['right'],q['opts'],want))
def side(t): return [(int(m[1] or 1),m[2]) for m in (re.match(r'(?:(\d+) )?(\S+)$',x) for x in t.split(' + '))]
def atoms(l):
    c=collections.Counter()
    for k,s in l:
        for e,d in re.findall(r'([A-Z][a-z]?)([₀-₉]*)',s.split('(')[0]): c[e]+=k*int(''.join(str('₀₁₂₃₄₅₆₇₈₉'.index(x)) for x in d) or 1)
    return c
def flag(ok,k,what):
    global n; n+=1
    if not ok: bad[k.split(':')[0]]+=1; ex.setdefault(k.split(':')[0]+str(what)[:20],(k,what))
for c in D:
    k,r=c['k'].split(':'); Q=c['q']
    for q in Q:
        if q['t']=='quiz': flag((q['right'] in q['opts']) if isinstance(q['right'],str) else all(x in q['opts'] for x in q['right']),k,'not offered '+str(q['right'])); flag(len(set(q['opts']))==len(q['opts']) and len(q['opts'])>1,k,'options '+str(q['opts']))
    if '→' in c['html'] and k in('ds','srx','gf','four','gib','cross') and not (k=='ds' and Q[0]['t']!='gas') and all(x in A for _,x in side(c['html'].split(' → ')[0])+side(c['html'].split(' → ')[1])):
        L,R=[side(x) for x in c['html'].split(' → ')]; flag(atoms(L)==atoms(R),k,'balance '+c['html']); S=lambda i:sum(a*A[x][i] for a,x in R)-sum(a*A[x][i] for a,x in L); tot=lambda l,i:sum(a*A[x][i] for a,x in l); H,G,s=S(0),S(1),S(2); gl,gr=[sum(a for a,x in l if x.endswith('(g)')) for l in (L,R)]
        if k=='ds': flag(c['want']==[gl,gr],k,'gas count'); flag(Q[1]['right']==('ΔS is positive' if s>0 else 'ΔS is negative'),k,('sign',c['html'],s))
        if k in('srx','gf'): i=2 if k=='srx' else 1; chk(0,tot(R,i),Q[0],k); chk(0,tot(L,i),Q[1],k); chk(0,S(i),Q[2],k)
        want='At every temperature' if H<0<s else 'At no temperature' if s<0<H else 'Only when it’s cool enough' if H<0 else 'Only when it’s hot enough'
        if k=='four': flag(c['want']==[int(s>0),int(H>0)],k,'square'); flag(Q[1]['right']==want,k,('case',c['html'],H,s))
        if k=='gib': chk(0,298.15*s/1000,Q[0],k); chk(0,H-298.15*s/1000,Q[1],k); flag(Q[2]['right']==('It’s spontaneous' if H-298.15*s/1000<0 else 'It isn’t spontaneous'),k,'sign'); flag(abs(H-.29815*s-G)<1.5,k,('two ways disagree',c['html'],H-.29815*s,G))
        if k=='cross': T=1000*H/s; flag(T>0 and abs(Q[0]['goal']-T)<.006*T,k,'goal'); chk(0,T,Q[1],k); flag(Q[2]['right'].startswith('Above' if s>0 else 'Below'),k,'side')
    elif k in('srx','gf','four','gib','cross'): flag(False,k,'not read '+c['html'])
    if k=='micro':
        N=int(r); chk(0,2**N,Q[1],k); flag(Q[2]['right']==f'1 in {2**N}',k,'odds')
        if len(Q)>3: chk(0,1.380649e-23*math.log(math.comb(N,N//2)),Q[3],k)
    if k=='so': W=[x for x in c['want']]; T=lambda x:A[re.sub(r'\d+',lambda m:''.join('₀₁₂₃₄₅₆₇₈₉'[int(d)] for d in m[0]),x)][2]; flag([T(x) for x in W]==sorted([T(x) for x in W],reverse=True) and len({T(x) for x in W})==len(W),k,'order')
    if k in('uni','qt'):
        H,T=PH[r]; S=1000*H/T
        if k=='qt': m=float(re.search(r'([\d.]+) mol',Q[1]['ask'])[1]); chk(0,S,Q[0],k); chk(0,S*m,Q[1],k); chk(0,-S,Q[2],k)
        else: t=float(re.search(r'At (\d+) K',Q[1]['ask'])[1]); chk(0,-1000*H/t,Q[1],k); flag(Q[2]['right']==('Yes' if S-1000*H/t>0 else 'No'),k,'universe'); flag(abs(Q[0]['goal']-T)<.01,k,'goal')
    if k=='couple': a,b=[f(x.split(': ')[-1].replace(' kJ','')) for x in Q[0]['sub'].split(' ; ')]; chk(0,a+b,Q[0],k); flag(Q[1]['right'].startswith('Yes' if a+b<0 else 'No'),k,'pair')
print('thermo: checked',n,'answers on',len({c['k'] for c in D}),'cards'); print('bad',dict(bad)); [print(a,str(b)[:420]) for a,b in list(ex.items())[:10]]
