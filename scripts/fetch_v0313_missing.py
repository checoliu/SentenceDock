"""Bounded extraction of source-authored Mandarin translations/declared forms.
Only public audit wordlists, never user study text. No API keys, models or machine translation.
Default: reuse cached snapshots; --fetch explicitly enables max 100 MiB download, 3 connections.
"""
import argparse,concurrent.futures,gzip,hashlib,json,re,threading,time,urllib.parse,urllib.request,urllib.error
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];p=argparse.ArgumentParser();p.add_argument('--fetch',action='store_true');p.add_argument('--selection',type=Path);args=p.parse_args();cache=ROOT/'.test-tools/v0313/kaikki';cache.mkdir(parents=True,exist_ok=True)
words=set(json.loads((args.selection or ROOT/'tests/fixtures/v0313/missing-followup-selection.json').read_text())['words'])
valid=lambda w:bool(re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",w))
# Source spellings, not guesses: use the exact headwords already declared in licensed English assets.
selected={}
for w in sorted(words):
 if not valid(w):continue
 path=ROOT/'public/word-details'/f'{w[0]}.json.gz';variants=[w]
 if path.exists():
  for e in json.loads(gzip.decompress(path.read_bytes())).get(w,[]):
   if e['word'].lower()==w.lower() and e['word'] not in variants:variants.append(e['word'])
 selected[w]=variants[:3]
requested=sorted({x for v in selected.values() for x in v});assert len(requested)<2200
lock=threading.Lock();downloaded=0;cap=100*1024*1024
excluded={'Cantonese','Hakka','Min-Nan','Wu','Hokkien','Southern-Min','Classical-Chinese'}
def extract(word):
 global downloaded
 url='https://kaikki.org/dictionary/English/meaning/'+word[0]+'/'+word[:2]+'/'+urllib.parse.quote(word,safe='')+'.jsonl';file=cache/(urllib.parse.quote(word,safe='')+'.jsonl')
 try:
  if file.exists():raw=file.read_bytes()
  elif args.fetch:
   with lock:
    if downloaded>=cap:raise ValueError('100 MiB network budget reached; not silently discarded')
   for attempt in range(2):
    try:
     with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'SentenceDock licensed offline dictionary quality/0.3.13 (no user content)'}),timeout=20) as r:raw=r.read(2*1024*1024+1)
     break
    except urllib.error.HTTPError as e:
     if e.code==429 or e.code not in (502,503) or attempt:raise
     time.sleep(max(2,int(e.headers.get('Retry-After','2'))))
   if len(raw)>2*1024*1024:raise ValueError('per-word 2 MiB cap reached')
   with lock:
    downloaded+=len(raw)
    if downloaded>cap:raise ValueError('aggregate download cap reached')
   file.write_bytes(raw)
  else:raise ValueError('not cached; no network without --fetch')
  sha=hashlib.sha256(raw).hexdigest();entries=[];forms={};quarantine=[]
  for line in raw.splitlines():
   e=json.loads(line)
   if e.get('lang_code')!='en' or e.get('word','').lower()!=word.lower():continue
   pos=e.get('pos','unknown');senses=[]
   for t in e.get('translations',[]):
    if t.get('code') not in ('zh','cmn') or not isinstance(t.get('word'),str) or not re.search('[\u3400-\u9fff]',t['word']):continue
    if excluded.intersection(t.get('tags',[])):continue
    if re.search(r'(?<![a-z])(?:place|person|thing)[12](?![a-z0-9])|&\([a-z-]+\)|\{\{|Template:',t['word'],re.I):quarantine.append(t['word']);continue
    candidate={'gloss':t['word'],'tags':t.get('tags',[]),'topics':[],'sourceSense':t.get('sense',''),'rankingBasis':'English Wiktionary translation sense order','reviewStatus':'source-linked-not-independently-reviewed','isPhrase':' ' in word}
    if candidate not in senses:senses.append(candidate)
   for s in e.get('senses',[]):
    for relation in s.get('form_of',[])+s.get('alt_of',[]):
     root=relation.get('word','')
     if valid(root) and root.lower()!=word.lower():
      f={'root':root.lower(),'pos':pos,'evidence':'English Wiktionary source-declared form/alternative','tags':s.get('tags',[])}
      if f not in forms.setdefault(word.lower(),[]):forms[word.lower()].append(f)
   if senses:entries.append({'word':e['word'],'pos':pos,'phonetics':[],'source':'English Wiktionary contributors via Kaikki','sourceUrl':url,'license':'CC-BY-SA-4.0','senses':senses})
  return word,entries,forms,{'url':url,'sha256':sha,'bytes':len(raw),'license':'CC-BY-SA-4.0','entries':len(entries),'forms':sum(map(len,forms.values())),'quarantined':quarantine}
 except Exception as error:return word,[],{}, {'url':url,'error':str(error)}
# Write output only after every selected item has an auditable outcome; existing assets never edited.
shards={c:json.loads(gzip.decompress((ROOT/f'public/dictionary/v0313-{c}.json.gz').read_bytes())) for c in 'abcdefghijklmnopqrstuvwxyz'};sources={};count=0
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 for word,entries,forms,source in pool.map(extract,requested):
  sources[word]=source
  for entry in entries:
   target=shards[word[0].lower()]['entries'].setdefault(word.lower(),[])
   if entry not in target:target.append(entry)
   if ' ' in word:
    base=word.lower().split()[0];ph=shards[base[0]]['phrases'].setdefault(base,[])
    if word.lower() not in ph:ph.append(word.lower())
  for form,relations in forms.items():
   target=shards[form[0]]['forms'].setdefault(form,[])
   target.extend(r for r in relations if r not in target)
  count+=1
  if count%100==0:print('processed',count,'/',len(requested),'downloaded',downloaded,flush=True)
manifest=json.loads((ROOT/'public/dictionary/v0313-manifest.json').read_text());previous=manifest.get('missingWordFollowup',{});sources={**previous.get('sources',{}),**sources}
manifest['missingWordFollowup']={'selection':'Every queryable missing token in fixed frequency top10k + NGSL + NAWL, before this fetch. Case variants only from licensed source declarations. Not test-answer-specific.','requested':len(sources),'downloadedBytes':previous.get('downloadedBytes',0)+downloaded,'sources':sources}
for c,data in shards.items():
 name=f'v0313-{c}.json.gz';raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode();compressed=gzip.compress(raw,mtime=0);(ROOT/'public/dictionary'/name).write_bytes(compressed);manifest['shards'][name]={'sha256':hashlib.sha256(compressed).hexdigest(),'bytes':len(compressed),'decodedBytes':len(raw),'headwords':len(data['entries'])}
manifest['headwords']=sum(len(p['entries']) for p in shards.values());(ROOT/'public/dictionary/v0313-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'requested':len(requested),'withChinese':sum(bool(s.get('entries')) for s in sources.values()),'withForms':sum(bool(s.get('forms')) for s in sources.values()),'failures':sum('error'in s for s in sources.values()),'downloadedBytes':downloaded}))
