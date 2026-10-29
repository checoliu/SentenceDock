"""Lossless hash partitioning of existing local assets. No networking, no AI.
Source files remain intact. Explicit CC-CEDICT simplified labels are verified
against source line SHA, before adding a non-semantic display annotation.
"""
import json,gzip,hashlib,re,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def bucket(word):
 h=2166136261
 for c in word.lower().replace('’',"'").encode():h=((h^c)*16777619)&0xffffffff
 return f'{h%512:03x}'
def build():
 out=ROOT/'public/lexicon-v0315';out.mkdir(exist_ok=True);parts=[{'version':1,'dictionary':{},'details':{}}for _ in range(512)];sources=[];counts=collections.Counter();annotated=[]
 source=ROOT/'.test-tools/v0313/sources/cedict.txt';proof={}
 for line in source.read_text().splitlines():
  m=re.fullmatch(r'(\S+) (\S+) \[[^]]+\] /(.+)/',line.strip())
  if m:proof[hashlib.sha256(line.encode()).hexdigest()]=(m[2],m[3].split('/'))
 for folder,ns in [('dictionary','dictionary'),('word-details','details')]:
  for path in sorted((ROOT/'public'/folder).glob('*.json*')):
   name=path.name
   allowed=(re.fullmatch(r'(?:v03-|v0311-)?[a-z_]\.json',name)or re.fullmatch(r'v031[34]-[a-z]\.json\.gz',name)or name=='inflections.json')if ns=='dictionary'else(re.fullmatch(r'[a-z_]\.json\.gz',name)or name=='forms.json.gz'or re.fullmatch(r'v0314-[a-z]\.json\.gz',name))
   if not allowed:continue
   data=path.read_bytes();obj=json.loads(gzip.decompress(data)if name.endswith('.gz')else data);sources.append({'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(data).hexdigest()})
   structured=ns=='dictionary'and name.startswith(('v0313-','v0314-'))
   groups=obj.items()if structured else [('__direct__',obj)]
   for field,items in groups:
    if not isinstance(items,dict):continue
    for word,value in items.items():
     if not isinstance(word,str):raise ValueError('Invalid word key')
     if field=='entries':
      for entry in value:
       if not entry.get('source','').startswith('CC-CEDICT'):continue
       for sense in entry.get('senses',[]):
        raw=proof.get(sense.get('sourceRecord','').split(':')[0])
        if raw and sense.get('gloss')==raw[0] and sense.get('sourceSense')in raw[1]:
         sense['sourceChineseVariant']='zh-Hans';counts['verifiedSimplified']+=1
         if sense['gloss']=='行程':annotated.append({'word':word,'gloss':sense['gloss'],'sourceRecord':sense['sourceRecord'],'source':entry['sourceUrl']})
     target=parts[int(bucket(word),16)][ns].setdefault(name,{})
     if structured:target=target.setdefault(field,{})
     target[word]=value;counts[ns+'Keys']+=1
 # Review metadata is separate from all original source records.
 links=json.loads((ROOT/'scripts/v0315-concept-links.json').read_text())['rows']
 for link in links:
  part=parts[int(bucket(link['word']),16)];entries=[]
  for name,asset in part['dictionary'].items():
   rows=asset.get('entries',{}).get(link['word'],[])if name.startswith(('v0313-','v0314-'))else asset.get(link['word'],[])
   if isinstance(rows,list):entries.extend(e for e in rows if isinstance(e,dict)and e.get('pos')==link['pos'])
  assert any(s.get('sourceSense')==link['sourceSense']for e in entries for s in e.get('senses',[])),link
  assert any(s.get('sourceSynset')==link['sourceSynset']and s.get('sourceSense')==link['definition']for e in entries for s in e.get('senses',[])),link
  part.setdefault('reviewLinks',{}).setdefault(link['word'],[]).append({'pos':link['pos'],'sourceSense':link['sourceSense'],'semanticGroup':'pwn3:'+link['sourceSynset'],'evidence':link['sourceUrl']+' / PWN3 '+link['sourceSynset']+' / developer reviewed'})
 # Additional IPA must match an unchanged source row and its exact phonemes.
 recovered=json.loads((ROOT/'scripts/v0315-ipa-verified.json').read_text())['rows']
 from build_v0314_lexicon import extract_wiktionary
 snapshots=json.loads((ROOT/'docs/v0314/wiktionary-snapshots.json').read_text())['records']
 for p in recovered:
  meta=snapshots[p['word']];raw=(ROOT/'.test-tools/v0314/kaikki-exact'/meta['cacheKey']).read_bytes();assert hashlib.sha256(raw).hexdigest()==p['snapshotSHA256']==meta['sha256'];_,original=extract_wiktionary([json.loads(l)for l in raw.splitlines()],meta['url'])
  assert any(r['sourceRecord']==p['sourceRecord']and r['ipa']==p['originalIPA']and r['accent']==p['accent']and r['tags']==p['tags']for r in original)
  assert p['ipa']in p['originalIPA']
  parts[int(bucket(p['word']),16)].setdefault('reviewIPA',{}).setdefault(p['word'].lower(),[]).append(p)
 manifest={'version':1,'partition':'FNV1a UTF8 normalized spelling modulo512','sources':sources,'counts':dict(counts),'files':{}}
 for i,p in enumerate(parts):
  raw=json.dumps(p,ensure_ascii=False,separators=(',',':')).encode();b=gzip.compress(raw,mtime=0);name=f'{i:03x}.json.gz';(out/name).write_bytes(b);manifest['files'][name]={'bytes':len(b),'decodedBytes':len(raw),'sha256':hashlib.sha256(b).hexdigest()}
 (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');(ROOT/'docs/v0315/index-build.json').write_text(json.dumps({'counts':dict(counts),'sourceCount':len(sources),'bytes':sum(x['bytes']for x in manifest['files'].values()),'decodedBytes':sum(x['decodedBytes']for x in manifest['files'].values()),'verifiedItinerary':annotated},ensure_ascii=False,indent=2)+'\n');print(dict(counts))
if __name__=='__main__':build()
