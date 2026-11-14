from pathlib import Path
import json,gzip,sys,collections
R=Path(sys.argv[1]);defs=collections.defaultdict(set);n=0
with open(R/'03-raw-english-senses.jsonl','w')as out:
 for p in sorted(Path('public/lexicon-v0315').glob('*.json.gz')):
  b=json.loads(gzip.decompress(p.read_bytes()))
  for name,data in b['details'].items():
   for word,entries in data.items():
    if not isinstance(entries,list):continue
    for ei,e in enumerate(entries):
     if not isinstance(e,dict):continue
     for si,s in enumerate(e.get('senses',[])):
      if not s.get('definition'):continue
      defs[word].add(s['definition']);n+=1;out.write(json.dumps({'word':word,'asset':str(p),'namespaceAsset':name,'entryOrdinal':ei,'senseOrdinal':si,'entryWord':e.get('word'),'pos':e.get('pos'),'source':e.get('source'),'sense':s,'reviewStatus':'NOT_SEMANTICALLY_VERIFIED'},ensure_ascii=False)+'\n')
(R/'english-definition-index.json').write_text(json.dumps({w:sorted(s)for w,s in defs.items()},ensure_ascii=False));print({'englishSourceSenses':n})
