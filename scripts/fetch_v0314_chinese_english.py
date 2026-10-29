"""Only the two explicitly English-language Chinese-Wiktionary subsets.
No multi-language full dump, user content, API keys or executable downloads.
Bounded 96 MiB combined, streaming IO, source SHA and fixed subset index retained.
"""
import argparse,hashlib,json,re,urllib.request,urllib.parse,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'.test-tools/v0314/sources'
def run(fetch=False):
 OUT.mkdir(parents=True,exist_ok=True);records=[];network=0;cap=96*1024*1024
 for label,name in [('英語','zh-en-traditional'),('英语','zh-en-simplified')]:
  index='https://kaikki.org/zhwiktionary/'+urllib.parse.quote(label)+'/index.html';file=OUT/(name+'.jsonl');record={'language':label,'index':index,'file':file.name,'license':'CC-BY-SA-4.0','edition':'Chinese Wiktionary 2026-10-01 dump, Kaikki extraction 2026-10-27'}
  try:
   if not file.exists():
    if not fetch:raise ValueError('--fetch required; source not cached')
    with urllib.request.urlopen(index,timeout=30)as r:html=r.read(500000).decode()
    links=re.findall(r'href="([^"]+\.jsonl)"',html);url=next(urllib.parse.urljoin(index,l)for l in links if 'dictionary-'in l)
    if urllib.parse.urlsplit(url).hostname!='kaikki.org':raise ValueError('unexpected source host')
    part=file.with_suffix('.part');total=0
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'SentenceDock licensed English-only dictionary audit/0.3.14','Accept-Encoding':'identity'}),timeout=60)as r,part.open('wb')as f:
     while True:
      chunk=r.read(262144)
      if not chunk:break
      total+=len(chunk);network+=len(chunk)
      if network>cap:raise ValueError('96 MiB English-only source budget reached')
      f.write(chunk)
    part.replace(file);record['url']=url
   else:record['url']='https://kaikki.org/zhwiktionary/'+urllib.parse.quote(label)+'/kaikki.org-dictionary-'+urllib.parse.quote(label)+'.jsonl'
   h=hashlib.sha256();n=0;examples=[]
   with file.open('rb')as f:
    for line in f:
     h.update(line);e=json.loads(line);n+=1
     if e.get('word')in('learn','run','record','nor'):examples.append(e)
   record.update(sha256=h.hexdigest(),bytes=file.stat().st_size,rows=n);print(json.dumps({**record,'sample':examples[:4]},ensure_ascii=False),flush=True)
  except Exception as e:record['error']=str(e);print(record,flush=True)
  records.append(record)
 (ROOT/'docs/v0314/chinese-english-sources.json').write_text(json.dumps({'method':'English-only subsets, traditional and simplified language labels both considered; no full multilingual dump fetched','networkBytes':network,'sources':records},ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--fetch',action='store_true');run(p.parse_args().fetch)
