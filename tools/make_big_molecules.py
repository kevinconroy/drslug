# Build drawings and 3D shapes for the bigger molecules from their SMILES.
import json, math
from rdkit import Chem
from rdkit.Chem import AllChem, rdDepictor, rdMolDescriptors
rdDepictor.SetPreferCoordGen(True)
M={ # key: (name, smiles, style, fact)  style full = every atom shown, line = line drawing
'cytosine':('Cytosine','NC1=NC(=O)NC=C1','full','It pairs with guanine through three hydrogen bonds.'),
'uracil':('Uracil','O=C1NC(=O)C=CN1','full','RNA uses it where DNA uses thymine.'),
'thymine':('Thymine','CC1=CNC(=O)NC1=O','full','It pairs with adenine through two hydrogen bonds.'),
'adenine':('Adenine','NC1=NC=NC2=C1N=CN2','full','Part of DNA, and of ATP, the molecule cells spend for energy.'),
'urea':('Urea','NC(=O)N','full','How your body gets rid of extra nitrogen.'),
'formamide':('Formamide','NC=O','full','The smallest molecule with the same link that joins amino acids.'),
'alanine':('Alanine','CC(N)C(=O)O','full','One methyl group bigger than glycine.'),
'lactic':('Lactic acid','CC(O)C(=O)O','full','Muscles make it when they work faster than oxygen arrives.'),
'acetone':('Acetone','CC(C)=O','full','Nail polish remover.'),
'propene':('Propene','CC=C','full','The starting point for polypropylene plastic.'),
'acetonitrile':('Acetonitrile','CC#N','full','A common lab solvent.'),
'butane':('Butane','CCCC','line','Lighter fuel.'),
'isobutane':('Isobutane','CC(C)C','line','Same formula as butane, branched instead of straight.'),
'butene':('2-Butene','CC=CC','line','The double bond stops the middle from twisting.'),
'cyclohexane':('Cyclohexane','C1CCCCC1','line','In 3D the ring puckers so every angle stays near 109.5°.'),
'benzene':('Benzene','C1=CC=CC=C1','line','All six C–C bonds are the same length, thanks to resonance.'),
'propanol':('2-Propanol','CC(O)C','line','Rubbing alcohol.'),
'butanone':('Butanone','CCC(C)=O','line','A solvent used in glues and markers.'),
'toluene':('Toluene','CC1=CC=CC=C1','line','Benzene with one methyl group.'),
'isoprene':('Isoprene','CC(=C)C=C','line','The building block of natural rubber. Trees breathe it out.'),
'propyne':('Propyne','CC#C','line','The triple bond keeps three carbons in a straight line.'),
'vanillin':('Vanillin','COC1=C(O)C=CC(C=O)=C1','line','The smell of vanilla. It shares a ring with capsaicin.'),
'capsaicin':('Capsaicin','COC1=C(O)C=CC(CNC(=O)CCCCC=CC(C)C)=C1','line','The heat in chili peppers. The long greasy tail is why water doesn’t wash it away.'),
'dopamine':('Dopamine','NCCC1=CC(O)=C(O)C=C1','line','A neurotransmitter for reward and movement.'),
'serotonin':('Serotonin','NCCC1=CNC2=C1C=C(O)C=C2','line','A neurotransmitter. Most of it is made in the gut.'),
'caffeine':('Caffeine','CN1C=NC2=C1C(=O)N(C)C(=O)N2C','line','It blocks the receptors that make you feel sleepy.'),
'aspirin':('Aspirin','CC(=O)OC1=CC=CC=C1C(=O)O','line','First made from a compound found in willow bark.'),
'acetaminophen':('Acetaminophen','CC(=O)NC1=CC=C(O)C=C1','line','The active ingredient in Tylenol.'),
'octanol':('1-Octanol','CCCCCCCCO','line','One polar end, one long greasy tail.'),
'lauric':('Lauric acid','CCCCCCCCCCCC(=O)O','line','A fatty acid from coconut oil, used to make soap.'),
'ascorbic':('Vitamin C','OCC(O)C1OC(=O)C(O)=C1O','line','It dissolves in water, so your body can’t store much of it.'),
'ibuprofen':('Ibuprofen','CC(C)CC1=CC=C(C=C1)C(C)C(=O)O','line','Mostly greasy, with one polar acid group.'),
}
V={'H':1,'C':4,'N':5,'O':6}
out={}
for k,(name,smi,style,fact) in M.items():
    m0=Chem.MolFromSmiles(smi); Chem.Kekulize(m0,clearAromaticFlags=True)
    mh=Chem.AddHs(m0); full=style=='full'
    # atoms kept in the drawing: all if full, otherwise heavy atoms plus H on N and O
    het=[a.GetIdx() for a in m0.GetAtoms() if a.GetSymbol()!='C']; draw=mh if full else Chem.AddHs(m0,onlyOnAtoms=het) if het else Chem.Mol(m0)
    Chem.Kekulize(draw,clearAromaticFlags=True); rdDepictor.Compute2DCoords(draw); c=draw.GetConformer()
    L=sum(math.dist(c.GetAtomPosition(b.GetBeginAtomIdx()),c.GetAtomPosition(b.GetEndAtomIdx())) for b in draw.GetBonds())/draw.GetNumBonds()
    xy=[[c.GetAtomPosition(i).x/L,c.GetAtomPosition(i).y/L] for i in range(draw.GetNumAtoms())]
    cx=(min(p[0] for p in xy)+max(p[0] for p in xy))/2; cy=(min(p[1] for p in xy)+max(p[1] for p in xy))/2
    m3=Chem.Mol(mh); AllChem.EmbedMolecule(m3,randomSeed=7); AllChem.MMFFOptimizeMolecule(m3,maxIters=4000); q=m3.GetConformer()
    P=[list(q.GetAtomPosition(i)) for i in range(mh.GetNumAtoms())]; n=len(P); ce=[sum(p[j] for p in P)/n for j in range(3)]
    out[k]={'name':name,'style':style,'fact':fact,'f':rdMolDescriptors.CalcMolFormula(mh),
      'a':[a.GetSymbol() for a in draw.GetAtoms()],
      'h':[0 if full else (draw.GetAtomWithIdx(i).GetTotalNumHs() if draw.GetAtomWithIdx(i).GetSymbol()=='C' else 0) for i in range(draw.GetNumAtoms())],
      'xy':[round(v,2) for p in xy for v in (p[0]-cx,p[1]-cy)],
      'b':[[b.GetBeginAtomIdx(),b.GetEndAtomIdx(),int(b.GetBondTypeAsDouble())] for b in draw.GetBonds()],
      'ring':[a.GetIdx() for a in draw.GetAtoms() if a.IsInRing()],
      'a3':''.join(a.GetSymbol() for a in mh.GetAtoms()),'p3':[round((p[j]-ce[j])/1.4,2) for p in P for j in range(3)],'b3':[[b.GetBeginAtomIdx(),b.GetEndAtomIdx(),int(b.GetBondTypeAsDouble())] for b in mh.GetBonds()]}
    # electron check on the drawing
    d=out[k]
    for i,e in enumerate(d['a']):
        s=sum(o for x,y,o in d['b'] if i in (x,y))+d['h'][i]; want={'H':1,'C':4,'N':3,'O':2}[e]
        assert s==want,(k,i,e,s)
    ds=[math.dist(xy[i],xy[j]) for i in range(len(xy)) for j in range(i)]; print(k,d['f'],len(d['a']),'min gap',round(min(ds),2),'span',round(max(p[0] for p in xy)-min(p[0] for p in xy),1),round(max(p[1] for p in xy)-min(p[1] for p in xy),1))
open('js/big.js','w').write("/* Bigger molecules. Drawings (xy), hidden hydrogens (h) and 3D shapes (p3) were computed with RDKit from each structure. */\nglobalThis.BIG = {\n"+',\n'.join(f"  {k}: {json.dumps(v,ensure_ascii=False,separators=(',',':'))}" for k,v in out.items())+"\n};\n")
import os; print(os.path.getsize('js/big.js'))
