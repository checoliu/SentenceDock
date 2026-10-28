"""Reverse ONLY complete, literal CC-CEDICT English gloss units. No substring translations.
English infinitival marker 'to' supports verb POS; otherwise POS remains unknown.
Original Chinese/English fields, line SHA and license stay attached. No pinyin/IPA imported.
"""
import argparse,gzip,hashlib,json,re,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def reverse_line(line,number):
 m=re.fullmatch(r'(\S+) (\S+) \[[^\]]+\] /(.+)/',line.strip())
 if not m or not re.search('[\u3400-\u9fff]',m[2]):return []
 out=[]
 for order,original in enumerate(m[3].split('/'),1):
  unit=original.strip();tags=[]
  # Only explicit qualifier labels, never remove arbitrary semantic words.
  q=re.match(r'^\((coll\.|slang|idiom|archaic|literary|formal|dialect)\)\s*',unit)
  if q:tags.append(q[1]);unit=unit[q.end():]
  verb=re.fullmatch(r"to ([a-z][a-z .'’-]{0,79}?)(?: (\((?:of|about|that|sth|sb)[^()]{0,80}\)))?",unit)
  if verb:word=verb[1];pos='verb';tags+=([verb[2]] if verb[2] else [])
  else:word=unit;pos='unknown'
  if not re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,79}",word):continue
  # Refer/variant notes and classifiers are not standalone English headwords.
  if re.match(r'(?:CL|abbr|variant|see|surname|classifier|also written|used in|old variant|a kind of|a type of)\b',word,re.I):continue
  out.append({'word':word,'pos':pos,'gloss':m[2],'sourceGloss':m[1]+' '+m[2],'sourceSense':original,'sourceOrder':order,'sourceRecord':hashlib.sha256(line.encode()).hexdigest()+':'+str(order),'line':number,'tags':tags})
 return out

def build(source,meta):
 provenance=json.loads(meta.read_text());raw=source.read_bytes();assert hashlib.sha256(raw).hexdigest()==provenance['sha256']
 shards={c:json.loads(gzip.decompress((ROOT/f'public/dictionary/v0313-{c}.json.gz').read_bytes())) for c in 'abcdefghijklmnopqrstuvwxyz'};count=0;records=0;excluded=collections.Counter()
 licensed_heads=set();verb_heads=set()
 for c in 'abcdefghijklmnopqrstuvwxyz':
  details=json.loads(gzip.decompress((ROOT/f'public/word-details/{c}.json.gz').read_bytes()))
  licensed_heads.update(details)
  verb_heads.update(w for w,es in details.items()if any(e['pos']=='verb' for e in es))
  for prefix in ['', 'v03-', 'v0311-']:
   licensed_heads.update(json.loads((ROOT/f'public/dictionary/{prefix}{c}.json').read_text()))
 for payload in shards.values():
  licensed_heads.update(w for w,es in payload['entries'].items()if any(not e.get('source','').startswith('CC-CEDICT')for e in es))
 # Idempotent overlay, not duplicate source rows on a cached rebuild.
 for p in shards.values():
  for word,rows in list(p['entries'].items()):
   p['entries'][word]=[r for r in rows if not r.get('source','').startswith('CC-CEDICT')]
   if not p['entries'][word]:del p['entries'][word]
 for number,line in enumerate(raw.decode().splitlines(),1):
  for row in reverse_line(line,number):
   word=row.pop('word');pos=row.pop('pos');number=row.pop('line');key=word.lower().replace('’',"'")
   if key not in licensed_heads:excluded['not-an-independent-licensed-English-headword']+=1;continue
   if pos=='verb' and key.split()[0] not in verb_heads:excluded['infinitive-marker-without-independent-verb-evidence']+=1;continue
   target=shards[key[0]]['entries'].setdefault(key,[])
   entry=next((e for e in target if e.get('source')=='CC-CEDICT contributors / MDBG (exact English-gloss reverse index)' and e['pos']==pos and e['word']==word),None)
   if entry is None:
    entry={'word':word,'pos':pos,'phonetics':[],'source':'CC-CEDICT contributors / MDBG (exact English-gloss reverse index)','sourceUrl':'https://github.com/rhcarvalho/cedict/blob/'+provenance['commit']+'/cedict_1_0_ts_utf-8_mdbg.txt','license':'CC-BY-SA-4.0','senses':[]};target.append(entry)
   row.update(topics=[],rankingBasis='CC-CEDICT source line / gloss unit order, not English usage frequency',reviewStatus='source-reversed-explicit-gloss-not-independently-reviewed',isPhrase=' 'in word,sourceLine=number)
   if not any(s['sourceRecord']==row['sourceRecord']for s in entry['senses']):entry['senses'].append(row);count+=1
   if ' 'in word:
    first=key.split()[0];phrases=shards[first[0]]['phrases'].setdefault(first,[])
    if key not in phrases:phrases.append(key)
  records+=1
 # Rebuild phrase navigation from retained lexical entries, so an earlier candidate pass cannot leave stale links.
 for payload in shards.values():payload['phrases']={}
 for payload in shards.values():
  for word in payload['entries']:
   if ' 'in word:
    first=word.split()[0];shards[first[0]]['phrases'].setdefault(first,[]).append(word)
 manifest_path=ROOT/'public/dictionary/v0313-manifest.json';manifest=json.loads(manifest_path.read_text());manifest['sources']=[s for s in manifest['sources']if s['id']!='cc-cedict'];manifest['sources'].append({'id':'cc-cedict',**provenance,'version':'1.0; MDBG header 2026-10-28T00:15:09Z','attribution':'MDBG, CC-CEDICT editors and contributors; CEDICT Copyright 1997,1998 Paul Andrew Denisowski','method':'Complete English gloss units reversed, infinitival to => verb; otherwise unknown POS; optional explicit argument parentheses retained as qualifiers. No substring matching, English stemming, pinyin or IPA.'})
 for c,p in shards.items():
  name=f'v0313-{c}.json.gz';text=json.dumps(p,ensure_ascii=False,separators=(',',':')).encode();b=gzip.compress(text,mtime=0);(ROOT/'public/dictionary'/name).write_bytes(b);manifest['shards'][name]={'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'decodedBytes':len(text),'headwords':len(p['entries'])}
 manifest['headwords']=sum(len(p['entries'])for p in shards.values());manifest['entries']=sum(len(rows)for p in shards.values()for rows in p['entries'].values());manifest['senses']=sum(len(e['senses'])for p in shards.values()for rows in p['entries'].values()for e in rows);manifest['cedictExtraction']={'sourceLines':records,'literalGlossSenses':count,'excluded':dict(excluded),'headwordGuard':'Every accepted English headword/phrase also occurs in independent licensed English/Wiktionary assets; to+verb requires independent verb POS evidence.'};manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 (ROOT/'public/dictionary/licenses-v0313/CC-CEDICT-NOTICE.txt').write_text('\n'.join(l.rstrip() for l in raw.decode().splitlines()if l.startswith('#'))+'\n\nModification: exact-English-gloss reverse index; no program copied; Chinese headwords retained; POS only from explicit infinitival to, otherwise unknown. See v0313-manifest.json and original CC-BY-SA-4.0.txt.\n')
 print(json.dumps({'senses':count,'headwords':manifest['headwords'],'compressedBytes':sum(m['bytes']for m in manifest['shards'].values())}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('metadata',type=Path);a=p.parse_args();build(a.source,a.metadata)
