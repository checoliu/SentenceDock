"""Bounded per-headword Mandarin translation extraction; no whole corpus, AI or examples.
Run with --cache PATH [--fetch] (explicit network opt-in). Raw source stays out of Git.
Wiktionary contributors, CC BY-SA 4.0. See public/dictionary/NOTICE.md.
"""
import argparse,concurrent.futures,datetime,gzip,hashlib,json,re,urllib.parse,urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--cache',type=Path,required=True);p.add_argument('--fetch',action='store_true');args=p.parse_args();args.cache.mkdir(parents=True,exist_ok=True)
rows=json.loads((ROOT/'tests/fixtures/v0311-meaning-quality.json').read_text())['rows']
exclusions=json.loads((ROOT/'scripts/v0311-chinese-exclusions.json').read_text())['records']
words={r['word'] for r in rows if r['expectedPos']!='none'}
for word in list(words):
 f=ROOT/'public/word-details'/f'{word[0].lower()}.json.gz'
 if f.is_file():
  for e in json.loads(gzip.decompress(f.read_bytes())).get(word.lower(),[]):
   for form in e['forms']:
    if any(t.lower() in ('canonical','positive','singular') for t in form['tags']) and re.fullmatch('[A-Za-z]+',form['word']):words.add(form['word'])
assert len(words)<=200,'Bounded maintenance selection only'
excluded={'Cantonese','Hakka','Min-Nan','Wu','Hokkien','Southern-Min','Classical-Chinese'}
def extract(word):
 url='https://kaikki.org/dictionary/English/meaning/'+word[0]+'/'+word[:2]+'/'+urllib.parse.quote(word,safe='')+'.jsonl';file=args.cache/(urllib.parse.quote(word,safe='')+'.jsonl')
 try:
  if file.exists():raw=file.read_bytes()
  elif args.fetch:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'SentenceDock offline dictionary maintenance/0.3.11'}),timeout=35) as r:raw=r.read(6*1024*1024+1)
   if len(raw)>6*1024*1024:raise ValueError('per-word source size cap exceeded')
   file.write_bytes(raw)
  else:raise ValueError('not cached; no network without --fetch')
  out=[];quarantined=[];sha=hashlib.sha256(raw).hexdigest()
  for line in raw.splitlines():
   e=json.loads(line)
   if e.get('lang_code')!='en' or e.get('word','').lower()!=word.lower():continue
   senses=[]
   for t in e.get('translations',[]):
    if t.get('code') not in ('zh','cmn') or not re.search('[\u3400-\u9fff]',t.get('word','')):continue
    invalid=re.search(r'(?<![a-z])(?:place|person|thing)[12](?![a-z0-9])|&\([a-z-]+\)',t['word'],re.I)
    audit_exclusion=next((x for x in exclusions if x['word']==word and x['pos']==e.get('pos') and x['gloss']==t['word'] and x['sourceSha256']==sha),None)
    if invalid or audit_exclusion:
     quarantined.append({'pos':e.get('pos'),'gloss':t['word'],'reason':audit_exclusion['reason'] if audit_exclusion else 'Unexpanded formatting/argument placeholder; not a standalone Chinese definition'});continue
    tags=t.get('tags',[])
    if excluded.intersection(tags):continue
    source=t.get('sense','');matching=[s for s in e.get('senses',[]) if source and source.lower().rstrip('.') in [g.lower().rstrip('.') for g in s.get('glosses',[])]]
    sense={'gloss':t['word'],'tags':sorted(set(tags+[v for s in matching for v in s.get('tags',[])])),'topics':sorted({v for s in matching for v in s.get('topics',[])}),'sourceSense':source}
    if sense not in senses:senses.append(sense)
   if senses:out.append({'word':e['word'],'pos':e.get('pos','unknown'),'phonetics':[],'senses':senses,'source':'English Wiktionary contributors; CC BY-SA 4.0','sourceUrl':url})
  return word,out,{'url':url,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'entries':len(out),'license':'CC-BY-SA-4.0','quarantined':quarantined}
 except Exception as e:return word,[],{'url':url,'error':str(e)}
shards={chr(i):{} for i in range(97,123)};sources={}
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 for word,entries,source in pool.map(extract,sorted(words)):
  sources[word]=source
  if entries:
   target=shards[word[0].lower()].setdefault(word.lower(),[])
   target.extend(e for e in entries if e not in target)
errors={word:s['error'] for word,s in sources.items() if 'error' in s}
if errors:raise SystemExit('Extraction failed; existing output kept: '+json.dumps(errors,ensure_ascii=False))
for bucket,data in shards.items():(ROOT/f'public/dictionary/v0311-{bucket}.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
manifest={'date':str(datetime.date.today()),'license':'CC-BY-SA-4.0','attribution':'Wiktionary contributors; extracted by Kaikki/Wiktextract; selection/transformation by SentenceDock. No quotations/audio/etymology copied.','licenseUrl':'https://en.wiktionary.org/wiki/Wiktionary:Copyrights','scope':'Bounded 150-sample maintenance + source-declared canonical forms; not complete common vocabulary','sources':sources,'shards':{b:hashlib.sha256((ROOT/f'public/dictionary/v0311-{b}.json').read_bytes()).hexdigest() for b in shards}}
(ROOT/'public/dictionary/v0311-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'requested':len(words),'withMandarin':sum(bool(x.get('entries')) for x in sources.values()),'failures':{w:s['error'] for w,s in sources.items() if 'error'in s},'shardBytes':sum((ROOT/f'public/dictionary/v0311-{b}.json').stat().st_size for b in shards)},ensure_ascii=False))
