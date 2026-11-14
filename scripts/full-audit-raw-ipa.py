from pathlib import Path
import json,gzip,sys,hashlib,collections
R=Path(sys.argv[1]);n=0;issues=collections.Counter();unique=set();h=hashlib.sha256()
with open(R/'08-raw-ipa.jsonl','wb')as f:
 def emit(word,obj,asset,path):
  global n
  if isinstance(obj,str):obj={'ipa':obj}
  if not isinstance(obj,dict)or not obj.get('ipa'):return
  value=obj['ipa'];flags=[]
  if any(ord(c)<32 for c in value)or '\ufffd'in value:flags.append('CONTROL_OR_REPLACEMENT')
  if ':'in value or "'"in value:flags.append('ASCII_NOTATION_NEEDS_REVIEW')
  row={'word':word,'asset':asset,'path':path,'record':obj,'flags':flags,'status':'NOT_PHONETICALLY_VERIFIED'};b=(json.dumps(row,ensure_ascii=False)+'\n').encode();f.write(b);h.update(b);n+=1;unique.add((word,value,json.dumps(obj.get('tags',[]),ensure_ascii=False)));issues.update(flags)
 for p in sorted(Path('public/lexicon-v0315').glob('*.json.gz')):
  b=json.loads(gzip.decompress(p.read_bytes()))
  for ns in ['dictionary','details']:
   for name,data in b[ns].items():
    for key,v in data.items():
     mappings=v.items()if isinstance(v,dict)else[(key,v)]
     for word,entries in mappings:
      if not isinstance(entries,list):continue
      for i,e in enumerate(entries):
       if not isinstance(e,dict):continue
       if 'ipa'in e:emit(word,e,str(p),f'{ns}/{name}/{key}/{i}')
       for field in ['phonetics','pronunciations']:
        for j,ipa in enumerate(e.get(field,[])):emit(word,ipa,str(p),f'{ns}/{name}/{key}/{i}/{field}/{j}')
  for word,rows in b.get('reviewIPA',{}).items():
   for i,r in enumerate(rows):emit(word,r,str(p),f'reviewIPA/{i}')
(R/'raw-ipa-summary.json').write_text(json.dumps({'rawDeclarations':n,'distinctWordIPATags':len(unique),'flags':dict(issues),'sha256':h.hexdigest(),'scope':'All actual indexed IPA source declarations; duplicate source copies retained, no inferred accent or phoneme correctness.'},indent=2));print(n)
