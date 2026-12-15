"""Create the offline index from two reviewed snapshots. No network or student records."""
import json, sys
from pathlib import Path

root, reference = map(Path,sys.argv[1:])
def names(items): return [v if isinstance(v,str) else v['skill'] for v in items]
grades={}
for path in root.glob('*.coverage.json'):
    scope=json.loads(path.read_text())
    rows=[]
    for s in scope['skills']:
        rows.append(dict(id=s['skill_id'], name=s['skill'],standard=s['standard'],description=s['standard_text'],domain=s['domain'],cluster=s['cluster'],layer=s['layer'],prior=names(s['needs_in_grade']+s['builds_on_earlier']),together=names(s['corequisites']),next=names(s['leads_to_in_grade']+s['leads_to_later'])))
    assert len(rows)==scope['counts']['active_skills']
    grades[str(scope['grade'])]=dict(vt=rows,ref=[])
for topic in json.loads(reference.read_text()):
    grades[str(topic['grade'])]['ref'].append(dict(code=topic['category_code'],topic=topic['category_name'],items=[dict(code=s['code'],name=s['name']) for s in topic['skills']]))
ordered=[grades[g] for g in 'K12345']
assert [len(x['vt']) for x in ordered]==[24,23,27,33,34,34]
assert [sum(len(t['items']) for t in x['ref']) for x in ordered]==[369,357,354,414,401,392]
Path('src/catalog.json').write_text(json.dumps(ordered,ensure_ascii=False,separators=(',',':'))+'\n')
