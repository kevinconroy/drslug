# work out every number question in the book quizzes again from its own words, with separate constants
import os,json,subprocess,re,collections,math
D=json.loads(subprocess.check_output(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'book.dump.js')],text=True)); bad=collections.Counter(); ex={}; done=collections.Counter()
f=lambda s:float(s.replace('−','-').replace(',','').replace('+',''))
def num(o): m=re.search(r'[+−-]?\d[\d,]*\.?\d*|[+−-]?\.\d+',o); return f(m[0]) if m else None
R=[ # words in the question, how to work it out from the numbers in it
 (r'([\d.]+) g of carbon burns with ([\d.]+) g of oxygen',lambda a,b:a+b),
 (r'([\d.]+) g of sugar goes into ([\d.]+) g of water',lambda a,b:100*a/(a+b)),
 (r'([\d.]+) kg of water holds ([\d.]+) mg of lead',lambda a,b:b/a),
 (r'0.90% NaCl \(m/v\). How much NaCl is in ([\d.]+) mL',lambda v:.9*v/100),
 (r'takes ([\d.]+) mL of 0.100 M NaOH to neutralize ([\d.]+) mL',lambda v,w:.1*v/w),
 (r'gives ([\d.]+) g of CO₂. How many moles of carbon',lambda m:m/44.0095),
 (r'([\d.]+) g of BaSO₄ forms',lambda m:m/233.39),
 (r'What’s ([\d.]+) atm in mmHg',lambda a:a*760),
 (r'What’s ([\d.]+) kPa in atm',lambda a:a/101.325),
 (r'fills ([\d.]+) L at 1.00 atm. What’s its volume at ([\d.]+) atm',lambda v,p:v/p),
 (r'is ([\d.]+) L at 300 K. What is it at ([\d.]+) K',lambda v,t:v*t/300),
 (r'pressure of ([\d.]+) mol of gas in ([\d.]+) L at 300 K',lambda n,v:n*8.314462/101.325*300/v),
 (r'one mole of gas take up at 0 °C',lambda:8.314462*273.15/101.325),
 (r'O₂ at ([\d.]+) atm and N₂ at ([\d.]+) atm',lambda a,b:a+b),
 (r'1.00 mol He and 3.00 mol Ne share a tank at ([\d.]+) atm',lambda t:t/4),
 (r'over water at ([\d.]+) mmHg. Water vapor is ([\d.]+)',lambda a,b:a-b),
 (r'liters of H₂ react with ([\d.]+) L of N₂',lambda v:3*v),
 (r'He is ([\d.]+) g/mol and \S+ is ([\d.]+) g/mol',lambda a,b:math.sqrt(b/a)),
 (r'How much heat warms ([\d.]+) g of water by ([\d.]+) °C',lambda m,d:m*d*4.184),
 (r'^50.0 g of metal gives off ([\d.]+) J as it cools by 40.0',lambda q:q/50/40),
 (r'A reaction warms 100.0 g of water by ([\d.]+) °C',lambda d:.4184*d),
 (r'Step 1 is (\S+) kJ and step 2 is (\S+) kJ',lambda a,b:a+b),
 (r'^CH₄ \+ 2 O₂ → CO₂',lambda:-393.5+2*-285.8+74.6),
 (r'Melting ice takes 6.01 kJ/mol. How much for ([\d.]+) mol',lambda n:6.01*n),
 (r'freezing point of ([\d.]+) m sugar',lambda m:-1.86*m),
 (r'How many hydrogen atoms are in 2 CH₃OH',lambda:8),(r'atoms are in one Al₂\(SO₄\)₃',lambda:2+3*5),(r'joules are in one calorie',lambda:4.184),
 (r'simple cubic cell',lambda:8/8),(r'body-centered cubic cell',lambda:8/8+1),(r'face-centered cubic cell',lambda:8/8+6/2),(r'One mole of CaCl₂ dissolves',lambda:3),(r'face-centered cubic metal, how many neighbors',lambda:12)]
hit=set()
for q in D['out']:
    k=q['n']; done[k]+=1
    if q['right'] not in q['opts'] or len(set(q['opts']))<3: bad[k]+=1; ex.setdefault(k,q)
    for i,(p,fn) in enumerate(R):
        m=re.search(p,q['ask'])
        if not m: continue
        hit.add(i); v=fn(*[f(x) for x in m.groups()]); ok=[o for o in q['opts'] if num(o) is not None and abs(num(o)-v)<=.007*max(abs(v),1e-9)]
        if ok!=[q['right']]: bad[k]+=1; ex.setdefault(k,(q['ask'],q['right'],q['opts'],v))
print(D['sections'],'sections; checked',sum(done.values()),'questions;',len(hit),'of',len(R),'kinds of calculation seen'); print('bad',dict(bad),D['bad']); [print(a,str(b)[:300]) for a,b in list(ex.items())[:8]]
