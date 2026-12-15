"""Import the authorized snapshot and fail on duplicate, missing or drifting references."""
from pathlib import Path
import json,re
path=Path('src')
vt=json.load(open(path/'catalog.json'))[1]
ix=json.load(open(Path.home()/'ai-runs/math-game/research/claude/ixl-grade1.json'))
homes=["F3-4 P11-12","AA1-2 AA3 AA4-6 AA7-8","A1-3 A4-5 A6-10 A11 B1-3 B4-8 B9-10","C1-6 C7-8 C9-14 D1-4 D5-6","E1-5 E6-7 F1-2 G1-4 H1-3 H4-6","I1-6 I7-9 J1-2 J3-4 K1-4 L1-3 L4-7","M1-4 N1-6 N7-9 O1-4 O5-8 O9-10","P1-3 P4-6 P7-9 P10+13 Q1-5 Q6-11 Q12-14 R1-3 Q15+R4","S1-2 S3-5 S6-7 S8-11 T1-5 T6-11 T12-14 U1-3","V1-2 W1-3 W4-6 X1-2 X3-4 X5-6 X7-9 X10-12 X13-15","Y1-2 Y3-6 Y7-8 Z1-2 Z3-6","BB1-3 BB4-6 BB7-9 CC1-2 CC3-5","AA9-10 DD1-4 DD5-8 DD9-11 DD12-14 DD15-19 DD20-22","EE1-3 EE4-7 EE8-10 EE11-12 EE13-14","FF1-3 FF4-7 FF8-10 GG1-2 GG3-4","HH1-2 HH3-4 HH5-6 HH7-9 HH10-12 OO1-3","II1-4 II5-7 II8-11 II12-14 MM1-2","JJ1-2 JJ3-5 KK1-3 KK4-6 KK7-9 KK10-12 KK13-15","LL1-4 LL5-6 LL7-8 LL9-11 LL12-13 LL14-16","NN1+3-5 NN6-9 NN10 NN2"]
titles="The Bridge That Barked|The Runaway Mine Carts|The Great Feather Chase|The Hollow That Hops|The Honeyhill Heist|The Scarecrow Rebellion|The Orchard Twins|The Midnight Bakery|The River Runs Backward|The Missing Ferry|The Two-Sided Tower|The Copperworks Challenge|The Hundred-Heart Engine|The Carpenter’s Giant|The Clock That Sneezed|A Market Full of Mischief|The Great Creature Census|The Upside-Down Garden|The Buried City|The Heart of Millbrook".split('|')
links={}
for adv,row in enumerate(homes,1):
 for lesson,chunk in enumerate(row.split()):
  cat=''
  for bit in chunk.split('+'):
   letter,first,last=re.fullmatch(r'([A-Z]*)([0-9]+)-?([0-9]*)',bit).groups()
   cat=letter or cat
   for i in range(int(first),int(last or first)+1):
    k=f'{cat}.{i}'
    assert k not in links
    links[k]=(adv,f'{adv:02d}'+chr(65+lesson))
nodes=[]
lookup={v["standard"]:v for v in vt["vt"]}
for group in ix['groups']:
 for s in group['skills_detail']:
  code=s['code']
  adv,lesson=links.pop(code)
  canonical=[re.sub(r'(\d)([a-c])$',r'\1.\2',re.sub(r'\.([ABCD])\.', '.',k)) for k in s['ccss_ixl']]
  matches=[lookup[k] for k in canonical if k in lookup]
  nodes.append(dict(id='TR1-'+s['ixl_permacode'],grade=1,category=group['name'],code=code,name=s['name'],standards=s['ccss_ixl'],vtIds=[m['id'] for m in matches],needsReview=not matches or len(matches)<len(canonical),adventure=adv,lesson=lesson,stage='playable'))
assert not links and len(nodes)==len({n['id'] for n in nodes})==357 and len({n['lesson'] for n in nodes})==118
assert [(x['code'],x['name']) for x in nodes]==[(x['code'],x['name']) for g in vt['ref'] for x in g['items']]
json.dump(dict(version=2,snapshot='2026-11-23',titles=titles,references=nodes),open(path/'grade1.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(nodes),len({n['lesson'] for n in nodes}),sum(bool(n['standards']) for n in nodes),len(lookup))
