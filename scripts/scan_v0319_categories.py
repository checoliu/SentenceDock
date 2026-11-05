"""Read-only source scan. Candidate wording is not proof of a semantic error."""
import gzip,json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
rows=[];parents=[]
for path in sorted((root/'public/dictionary').glob('v0314-*.json.gz')):
 data=json.loads(gzip.decompress(path.read_bytes()))
 for word,entries in data.get('entries',{}).items():
  for entry in entries:
   senses=entry.get('senses',[])
   for sense in senses:
    hierarchy=sense.get('sourceSensePath',[])
    if not hierarchy:continue
    children=[s for s in senses if len(s.get('sourceSensePath',[]))>len(hierarchy) and s['sourceSensePath'][:len(hierarchy)]==hierarchy]
    row=dict(word=word,pos=entry['pos'],sourceId=entry.get('sourceUrl'),record=sense.get('sourceRecord'),path=hierarchy,gloss=sense['gloss'],tags=sense.get('tags',[]),children=len(children))
    if children:parents.append(row)
    if re.search(r'^(?:表[達示]|用[於以]|指)',hierarchy[-1]):rows.append(row)
review=json.loads((root/'src/category-reviews.json').read_text())
for r in rows:
 match=next((s for s in review['rows'] if s['record']==r['record'] and s['sourceId']==r['sourceId']),None)
 usage=next((s for s in review['usageReviews'] if s['evidenceRecord']==r['record']),None)
 r['classification']='confirmed-category' if match else 'reviewed-'+usage['kind'] if usage else 'unresolved-candidate-not-changed'
 if r['word']=='dildo' and r['children']:r['classification']='legitimate-device-definition-not-heading'
out=root/'docs/v0319';out.mkdir(exist_ok=True)
(out/'category-scan.json').write_text(json.dumps(dict(method='Raw hierarchy and wording scan, developer-reviewed source structure only; no independent linguistic certification',parentRecords=len(parents),parentWords=len(set(r['word'] for r in parents)),candidateRecords=len(rows),candidateWords=len(set(r['word'] for r in rows)),historical37x48='Original exact list unavailable; do not claim reconstructed equality',rows=rows),ensure_ascii=False,indent=2))
print(dict(parents=len(parents),candidates=len(rows),words=len(set(r['word'] for r in rows))))
