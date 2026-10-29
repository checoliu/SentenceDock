"""Source structure and conflict candidates, not certified semantic errors.
Read-only: no dictionary, notes or IndexedDB writes. All candidates retained.
"""
import json,gzip,collections,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def main():
 rows=[];counts=collections.Counter();seen=collections.defaultdict(dict);files=0
 for path in sorted((ROOT/'public/dictionary').glob('*.json*')):
  if 'manifest' in path.name or 'review' in path.name:continue
  b=path.read_bytes();o=json.loads((gzip.decompress(b)if path.name.endswith('.gz')else b).decode('utf-8','strict'));files+=1
  entries=o.get('entries',{})if 'entries'in o else o
  if not isinstance(entries,dict):continue
  for word,items in entries.items():
   if not isinstance(items,list):continue
   for i,e in enumerate(items):
    if not isinstance(e,dict)or'senses'not in e:continue
    counts['entries']+=1;pos=e.get('pos','');counts['pos:'+pos]+=1
    for j,s in enumerate(e['senses']):
     counts['senses']+=1;loc=f'{path.name}:{word}:{i}:{j}';g=s.get('gloss');concept=s.get('semanticGroup')or s.get('sourceSynset')or s.get('sourceSense');source=s.get('sourceId')or e.get('sourceUrl')or e.get('source','')
     if not isinstance(g,str)or not g.strip():rows.append({'type':'empty-gloss','word':word,'pos':pos,'location':loc,'source':source});continue
     if not source:rows.append({'type':'asset-level-provenance-review','word':word,'pos':pos,'location':loc,'gloss':g})
     if not pos or pos=='unknown':rows.append({'type':'unresolved-pos','word':word,'pos':pos,'location':loc,'gloss':g,'source':source})
     if concept:
      k=(word,pos,g);record={'location':loc,'concept':concept,'source':source}
      if concept not in seen[k] and seen[k]:rows.append({'type':'same-gloss-different-concepts-review','word':word,'pos':pos,'gloss':g,'records':list(seen[k].values())+[record]})
      seen[k][concept]=record
  for kind in ['forms','phrases']:
   mapping=o.get(kind,{})
   if isinstance(mapping,dict):
    counts[kind+'Keys']+=len(mapping)
    for w,v in mapping.items():
     if not v:rows.append({'type':'empty-'+kind,'word':w,'location':path.name+':'+kind,'source':str(path)})
 for x in rows:
  x['verifiedError']=False;x['action']='Keep original; source and context review required'
 out=ROOT/'docs/v0315';(out/'structure-candidates.jsonl.gz').write_bytes(gzip.compress('\n'.join(json.dumps(r,ensure_ascii=False)for r in rows).encode(),mtime=0))
 summary={'method':'All accessible built dictionary entries. Presence/shape and shared-gloss concept candidates only; not language accuracy. Different concepts may legitimately share Chinese. No automatic deletions or source rewrites.','files':files,'counts':dict(counts),'candidates':dict(collections.Counter(r['type']for r in rows)),'records':len(rows)}
 (out/'structure-audit.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps(summary,ensure_ascii=False))
if __name__=='__main__':main()
