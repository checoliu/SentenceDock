# -*- coding: utf-8 -*-
"""Derive bounded grammar metadata from existing licensed offline entries. No gloss/IPA changes."""
import gzip,json,hashlib,re
from pathlib import Path
words={json.loads(line)['word'].lower() for line in gzip.decompress(Path('docs/v0318/all-word-results.jsonl.gz').read_bytes()).decode().splitlines()}
rows={};sources=[];used=0
bits={'noun':1,'verb':2,'adj':4,'adjective':4,'adv':8,'adverb':8}
def add(w,b):
 w=w.lower()
 if re.fullmatch("[a-z]+(?:['-][a-z]+)*",w):rows[w]=rows.get(w,0)|b
for path in sorted(Path('public/word-details').glob('?.json.gz')):
 data=path.read_bytes();items=json.loads(gzip.decompress(data));n=0
 for key,entries in items.items():
  if key.lower() not in words:continue
  for e in entries:
   b=bits.get(e['pos'],0)
   if not b:continue
   n+=1;add(key,b);add(e['word'],b)
   # Base-vs-inflection distinctions use explicit source form tags, never spelling rules.
   if b==2 and e['source']=='ewn' and key.lower()==e['word'].lower():add(e['word'],16)
   for f in e['forms']:
    tags=set(f['tags']);flag=b
    if b==2:
     if 'canonical'in tags:flag|=16
     if 'past'in tags and 'participle'not in tags:flag|=32
     if 'participle'in tags:flag|=64 if 'past'in tags else 128 if 'present'in tags else 0
     if 'third-person'in tags:flag|=256
    if b==1 and 'plural'in tags:flag|=512
    add(f['word'],flag)
 sources.append({'file':str(path),'sha256':hashlib.sha256(data).hexdigest(),'entriesUsed':n});used+=n
manifest={'scope':'Existing fixed10888 vocabulary and source-attested forms only; POS/grammar flags, no meanings or IPA','headwords':len(words),'entryReferences':used,'rows':len(rows),'sources':sources,'licenses':[{'source':'Simple Wiktionary contributors / Kaikki pinned local snapshot','license':'CC BY-SA 4.0','notice':'/word-details/NOTICE.md','url':'https://kaikki.org/simplewiktionary/'},{'source':'Open English WordNet 2025 / Princeton WordNet attribution','license':'CC BY 4.0 + retained WordNet notice','notice':'/word-details/EWN-LICENSE.md','url':'https://github.com/globalwordnet/english-wordnet'}]}
blob=json.dumps(manifest,sort_keys=True,separators=(',',':')).encode()
output={'version':1,'sourceManifestSHA256':hashlib.sha256(blob).hexdigest(),'licenses':manifest['licenses'],'rows':dict(sorted(rows.items()))}
p=Path('src/contextual-lexicon.json');p.write_text(json.dumps(output,ensure_ascii=False,separators=(',',':'))+'\n')
manifest['outputSHA256']=hashlib.sha256(p.read_bytes()).hexdigest();manifest['bytes']=p.stat().st_size;manifest['gzipBytes']=len(gzip.compress(p.read_bytes(),mtime=0))
Path('docs/v0341/LEXICON-SOURCES.json').write_text(json.dumps(manifest,indent=2)+'\n')
print({k:manifest[k] for k in ['headwords','rows','entryReferences','bytes','gzipBytes']})
