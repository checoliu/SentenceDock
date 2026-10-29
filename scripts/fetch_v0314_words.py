"""Bounded, opt-in public Wiktionary audit snapshots; no user text/model requests.
Reuses existing snapshots. No network without --fetch. At most 512 MiB including existing V0314 snapshots, four
persistent connections, 2 MiB per word; stop new network work on HTTP 429.
"""
import argparse,concurrent.futures,gzip,hashlib,http.client,json,re,threading,time,urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];CACHE=ROOT/'.test-tools/v0314/kaikki-exact';LEGACY=ROOT/'.test-tools/v0314/kaikki';OLD=ROOT/'.test-tools/v0313/kaikki';CAP=512*1024*1024

def cache_key(word):return hashlib.sha256(word.encode()).hexdigest()+'.jsonl'

def run(fetch=False):
 CACHE.mkdir(parents=True,exist_ok=True);out=ROOT/'docs/v0314';out.mkdir(exist_ok=True);lists=json.loads((ROOT/'docs/v0313/wordlists.json').read_text())['lists'];words=list(dict.fromkeys(lists['frequency3000']+lists['frequency10000']+lists['ngsl']+lists['nawl']+['learn','run','read','lead','record','present','object','produce','live','close','wind','tear','bow','running','went','gone','children','better','English','preserve']))
 # Exact spellings from already licensed entries, not inferred capitalization/inflections.
 shards={};selected={}
 for word in words:
  if not re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",word):continue
  k=word.lower();c=k[0]
  if c not in shards:shards[c]=json.loads(gzip.decompress((ROOT/f'public/word-details/{c}.json.gz').read_bytes()))
  variants=[word];entries=shards[c].get(k,[])
  for e in entries:
   w=e['word']
   if w.lower()==k and w not in variants:variants.append(w)
  selected[word]=variants[:2]
 previous_file=out/'wiktionary-snapshots.json';previous=json.loads(previous_file.read_text()).get('records',{})if previous_file.exists()else{}
 requested=list(dict.fromkeys(w for variants in selected.values()for w in variants));lock=threading.Lock();local=threading.local();state={'networkBytes':0,'initialSnapshotBytes':sum(p.stat().st_size for p in CACHE.glob('*.jsonl')),'requests':0,'rateLimited':False};started=time.monotonic()
 def read(word):
  slug=urllib.parse.quote(word,safe='');path=f'/dictionary/English/meaning/{word[0]}/{word[:2]}/{slug}.jsonl';url='https://kaikki.org'+path;file=CACHE/cache_key(word);old=OLD/(slug+'.jsonl');legacy=LEGACY/(slug+'.jsonl');expected=previous.get(word,{})
  try:
   reusable=next((p for p in [file,legacy,old]if p.exists()and (p==file or hashlib.sha256(p.read_bytes()).hexdigest()==expected.get('sha256'))),None)
   if reusable:
    raw=reusable.read_bytes();origin='hash-verified exact spelling snapshot'
    if not file.exists():
     # Task-owned immutable snapshots only; a hard link avoids duplicating a
     # large cached file. We never write through legacy or linked paths.
     try:__import__('os').link(reusable,file)
     except OSError:file.write_bytes(raw)
   elif expected.get('error','').startswith('HTTP 404'):return word,expected
   elif not fetch:raise ValueError('not cached or hash conflict; --fetch required')
   else:
    with lock:
     if state['initialSnapshotBytes']+state['networkBytes']>=CAP:raise ValueError('512 MiB snapshot budget reached')
     if state['rateLimited']:raise ValueError('network stopped after HTTP429; no retry')
     state['requests']+=1
    if not hasattr(local,'conn'):local.conn=http.client.HTTPSConnection('kaikki.org',timeout=25)
    try:
     local.conn.request('GET',path,headers={'User-Agent':'SentenceDock licensed dictionary quality/0.3.14','Accept-Encoding':'identity'});r=local.conn.getresponse();raw=r.read(2*1024*1024+1)
    except Exception:
     local.conn.close();del local.conn;raise
    with lock:state['networkBytes']+=len(raw)
    if r.status==429:
     with lock:state['rateLimited']=True
    if r.status!=200:raise ValueError('HTTP '+str(r.status))
    if len(raw)>2*1024*1024:raise ValueError('2 MiB per-word budget reached')
    if state['initialSnapshotBytes']+state['networkBytes']>CAP:raise ValueError('aggregate budget reached')
    file.write_bytes(raw);origin='public dictionary download'
   # Do not save/execute arbitrary scripts; must be JSONL entries.
   for line in raw.splitlines():
    e=json.loads(line)
    if not isinstance(e,dict):raise ValueError('not a dictionary JSON object')
   return word,{'url':url,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'snapshot':origin,'cacheKey':file.name}
  except Exception as e:return word,{'url':url,'error':str(e)}
 records={};done=0
 with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool:
  for word,meta in pool.map(read,requested):
   records[word]=meta;done+=1
   if done%250==0:
    print(done,len(requested),state,round(time.monotonic()-started,1),flush=True);(out/'fetch-progress.json').write_text(json.dumps({'completed':done,'total':len(requested),**state}))
 data={'method':'Fixed prior wordlists + exact spellings from existing lexical assets, bounded static files, cached data reused, no user contents','extractedPage':'https://kaikki.org/dictionary/English/index.html','sourceDump':'English Wiktionary 2026-10-01, extraction 2026-10-25 (page inspected 2026-10-29)','license':'CC-BY-SA-4.0','selected':selected,'records':records,'network':state,'elapsedSeconds':time.monotonic()-started}
 (out/'wiktionary-snapshots.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'completed':done,'errors':sum('error'in r for r in records.values()),**state,'elapsed':data['elapsedSeconds']}),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--fetch',action='store_true');run(p.parse_args().fetch)
