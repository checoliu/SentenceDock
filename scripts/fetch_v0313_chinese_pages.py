"""Bounded official revision snapshots for EVERY remaining audit-list gap.
Literal English-section Chinese only. Unmarked POS stays unknown; no templates guessed.
"""
import argparse,gzip,hashlib,json,re,time,urllib.parse,urllib.request,urllib.error
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];cache=ROOT/'.test-tools/v0313/zh'
POS={'名詞':'noun','名词':'noun','動詞':'verb','动词':'verb','形容詞':'adj','形容词':'adj','副詞':'adv','副词':'adv','代詞':'pron','代词':'pron','限定詞':'det','限定词':'det','介詞':'prep','介词':'prep','連詞':'conj','连词':'conj','冠詞':'article','冠词':'article','專有名詞':'name','专有名词':'name','感嘆詞':'intj','感叹词':'intj','短語':'phrase','短语':'phrase','縮寫':'abbrev','缩写':'abbrev'}
ENPOS={'n':'noun','noun':'noun','v':'verb','verb':'verb','vt':'verb','vi':'verb','a':'adj','adj':'adj','adjective':'adj','adv':'adv','prep':'prep','pron':'pron','conj':'conj','art':'article','det':'det','intj':'intj','proper noun':'name','phrase':'phrase'}
def parse(wiki):
 match=re.search(r'^==\s*(?:英語|英语|\{\{en\}\})\s*==\s*$(.*?)(?=^==[^=]|\Z)',wiki,re.M|re.S)
 if not match:return [],'no English section'
 section=match.group(1)
 if re.search(r'CC-CEDICT|版权侵犯|版權侵犯|copyvio',section,re.I):return [],'third-party or disputed template, not copied'
 pos='unknown';rows=[]
 for line in section.splitlines():
  line=line.strip();heading=re.fullmatch(r'={3,6}\s*(.*?)\s*={3,6}',line)
  if heading:pos=POS.get(heading[1].strip(),'unknown');continue
  head=re.fullmatch(r'\{\{-(\w+)-\}\}',line)
  if head:
   if head[1] not in ENPOS and head[1] not in ('en','eng'):break # Legacy inline language boundary, not English morphology.
   pos=ENPOS.get(head[1],'unknown');continue
  head=re.match(r'\{\{en-(noun|verb|adj|adv|pron|det|prep|conj|interj|proper noun)(?:[|}]|$)',line)
  if head:
   if head[1] not in ENPOS and head[1] not in ('en','eng'):break # Legacy inline language boundary, not English morphology.
   pos=ENPOS.get(head[1],'unknown');continue
  if line.startswith(('#:', '#*',':',';','<!--')):continue
  tagged=re.match(r'^#+\s*([^#:*].*)$',line)
  bare=bool(re.fullmatch(r'[\u3400-\u9fff]+(?:[；，、][\u3400-\u9fff]+)*[。]?',line)) and len(line)<100 and not re.search('参见|參見|发音|發音|词源|詞源|同音|相关|相關|变格|變格',line)
  if not tagged and not bare:continue
  text=tagged[1] if tagged else line;tags=[]
  for labels in re.findall(r'\{\{(?:lb|label|q|qualifier)\|([^{}]+)\}\}',text):tags.extend(t for t in labels.split('|') if t not in ('en','zh'))
  text=re.sub(r'\{\{(?:lb|label|q|qualifier)\|[^{}]+\}\}','',text)
  text=re.sub(r'\{\{(?:l|m)\|zh\|([^{}|]+)(?:\|[^{}]*)?\}\}',r'\1',text)
  if '{{' in text or '}}' in text:continue
  text=re.sub(r'\[\[([^\[\]]+)\]\]',lambda m:m[1].split('|')[-1].split('#')[0],text);text=re.sub(r"'{2,5}",'',text);text=re.sub(r'<[^>]+>','',text).strip()
  if re.search('[\u3400-\u9fff]',text) and not re.search(r'-\{|\}-|Template:|模板:|引用',text) and len(text)<1200:rows.append((pos,text,tags))
 categories={p for label,p in POS.items()if re.search(r'\[\[(?:Category|分类|分類):(?:英語|英语)'+re.escape(label)+r'\]\]',section)}
 observed={p for p,_,_ in rows if p!='unknown'}
 conflict=len(categories)>1 and bool(observed) and not categories.issubset(observed)
 return list(dict.fromkeys(('unknown' if conflict else p,g,tuple(t)) for p,g,t in rows)),('source POS headings conflict with its own categories' if conflict else None)

def source_audit(wiki):
 match=re.search(r'^==\s*(?:英語|英语|\{\{en\}\})\s*==\s*$(.*?)(?=^==[^=]|\Z)',wiki,re.M|re.S)
 if not match:return {'foreignGlosses':[],'conflictingPOS':False}
 section=match[1];foreign=[]
 markers=list(re.finditer(r'\{\{-([a-z]{2,3})-\}\}',section))
 for i,m in enumerate(markers):
  if m[1] in ENPOS or m[1] in ('en','eng'):continue
  tail=section[m.end():markers[i+1].start() if i+1<len(markers) else len(section)]
  rows,_=parse('==英語==\n'+tail)
  foreign.extend({'gloss':g,'language':m[1]}for _,g,_ in rows)
 rows,reason=parse(wiki);english={g for _,g,_ in rows}
 return {'foreignGlosses':[f for f in foreign if f['gloss'] not in english],'conflictingPOS':reason=='source POS headings conflict with its own categories'}

def run(fetch=False,selection_path=None):
 cache.mkdir(parents=True,exist_ok=True)
 selection=selection_path or ROOT/'tests/fixtures/v0313/missing-followup-selection.json'
 words=json.loads(selection.read_text())['words']
 words=[w for w in words if re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",w)]
 shards={c:json.loads(gzip.decompress((ROOT/f'public/dictionary/v0313-{c}.json.gz').read_bytes())) for c in 'abcdefghijklmnopqrstuvwxyz'};sources={};request_errors=[]
 for start in range(0,len(words),35):
  batch=words[start:start+35];name=hashlib.sha256('|'.join(batch).encode()).hexdigest()[:18]+'.json';file=cache/name
  try:
   if file.exists():raw=file.read_bytes()
   elif fetch:
    url='https://zh.wiktionary.org/w/api.php?'+urllib.parse.urlencode({'action':'query','prop':'revisions','rvprop':'ids|content','rvslots':'main','format':'json','formatversion':2,'redirects':1,'titles':'|'.join(batch)})
    for attempt in range(3):
     try:
      with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'SentenceDock licensed offline dictionary quality/0.3.13'}),timeout=40) as r:raw=r.read(3*1024*1024+1)
      break
     except urllib.error.HTTPError as e:
      if e.code==429 or e.code not in (502,503) or attempt==2:raise
      time.sleep(max(3,int(e.headers.get('Retry-After','3'))))
    if len(raw)>3*1024*1024:raise ValueError('batch 3 MiB cap exceeded')
    file.write_bytes(raw);time.sleep(.5)
   else:raise ValueError('not cached; network requires --fetch; previous HTTP failures retained in source manifest')
   data=json.loads(raw);pages=data.get('query',{}).get('pages',[])
   for page in pages:
    title=page['title'];revision=page.get('revisions',[{}])[0];wiki=revision.get('slots',{}).get('main',{}).get('content','');rows,reason=parse(wiki)
    record={'url':'https://zh.wiktionary.org/w/index.php?title='+urllib.parse.quote(title)+'&oldid='+str(revision.get('revid')),'revision':revision.get('revid'),'rawSha256':hashlib.sha256(wiki.encode()).hexdigest(),'batchResponseSha256':hashlib.sha256(raw).hexdigest(),'license':'CC-BY-SA-4.0','entries':len(rows),'reason':reason,'missing':page.get('missing',False)};sources[title]=record
    if not re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",title):continue
    grouped={}
    audit=source_audit(wiki);audit['evidenceRevision']=record['url'];shards[title[0].lower()].setdefault('sourceAudit',{})[title.lower()]=audit
    old=shards[title[0].lower()]['entries'].get(title.lower(),[]);shards[title[0].lower()]['entries'][title.lower()]=[e for e in old if not(e['word']==title and e.get('source','')=='Chinese Wiktionary contributors (official revision)')]
    for pos,gloss,tags in rows:grouped.setdefault(pos,[]).append({'gloss':gloss,'tags':list(tags),'topics':[],'rankingBasis':'Chinese Wiktionary original definition order','reviewStatus':'source-POS-missing' if pos=='unknown' else 'source-linked-not-independently-reviewed','isPhrase':' 'in title})
    target=shards[title[0].lower()]['entries'].setdefault(title.lower(),[]) if grouped else []
    for pos,senses in grouped.items():
     entry={'word':title,'pos':pos,'phonetics':[],'source':'Chinese Wiktionary contributors (official revision)','sourceUrl':record['url'],'license':'CC-BY-SA-4.0','senses':senses}
     if entry not in target:target.append(entry)
   print('batch',min(start+35,len(words)),'/',len(words),flush=True)
  except Exception as e:request_errors.append({'words':batch,'error':str(e)});print('batch failure',start,str(e),flush=True)
 manifest=json.loads((ROOT/'public/dictionary/v0313-manifest.json').read_text());previous=manifest.get('officialChineseFollowup',{});sources={**previous.get('pages',{}),**sources};request_errors=list({json.dumps(r,sort_keys=True):r for r in previous.get('requestErrors',[])+request_errors}.values())
 manifest['officialChineseFollowup']={'method':'All queryable original missing-list entries, official batched revisions, literal English section only. Missing POS explicitly unknown. No model or guessed template expansion.','pages':sources,'requestErrors':request_errors}
 for c,payload in shards.items():
  payload['entries']={word:es for word,es in payload['entries'].items()if es}
  name=f'v0313-{c}.json.gz';raw=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode();compressed=gzip.compress(raw,mtime=0);(ROOT/'public/dictionary'/name).write_bytes(compressed);manifest['shards'][name]={'sha256':hashlib.sha256(compressed).hexdigest(),'bytes':len(compressed),'decodedBytes':len(raw),'headwords':len(payload['entries'])}
 manifest['headwords']=sum(len(p['entries']) for p in shards.values());manifest['entries']=sum(len(es)for p in shards.values()for es in p['entries'].values());manifest['senses']=sum(len(e['senses'])for p in shards.values()for es in p['entries'].values()for e in es);(ROOT/'public/dictionary/v0313-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print('pages',len(sources),'with definitions',sum(bool(s['entries']) for s in sources.values()),'batchErrors',len(request_errors))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--fetch',action='store_true');p.add_argument('--selection',type=Path);a=p.parse_args();run(a.fetch,a.selection)
