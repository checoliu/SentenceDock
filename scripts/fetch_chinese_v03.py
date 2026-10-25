"""Explicit maintenance command: selected expanded Chinese Wiktionary definitions only.
No commercial dictionary, audio, quotations or runtime network. CC BY-SA 4.0.
"""
import sys,concurrent.futures,urllib.error,hashlib,json,re,time,urllib.parse,urllib.request
from html.parser import HTMLParser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
POS={'名詞':'noun','名词':'noun','專有名詞':'name','专有名词':'name','專有名詞':'name','動詞':'verb','动词':'verb','形容詞':'adj','形容词':'adj','副詞':'adv','副词':'adv','冠詞':'article','冠词':'article','限定詞':'det','限定词':'det','代詞':'pron','代词':'pron','介詞':'prep','介词':'prep','連詞':'conj','连词':'conj','縮約形式':'contraction','缩约形式':'contraction','縮寫':'abbrev','缩写':'abbrev','短語':'phrase','短语':'phrase','感嘆詞':'intj','感叹词':'intj'}
class Definitions(HTMLParser):
 def __init__(self):
  super().__init__();self.heading=None;self.headtext='';self.english=False;self.pos=None;self.lists=0;self.item=None;self.skip=0;self.rows=[]
 def handle_starttag(self,tag,attrs):
  if re.fullmatch('h[2-6]',tag):self.heading=tag;self.headtext='';self.pos=None
  if tag in ('ul','ol'):self.lists+=1
  if tag=='li' and self.lists==1 and self.english and self.pos:self.item=''
  if tag in ('dl','table','sup'):self.skip+=1
 def handle_endtag(self,tag):
  if tag==self.heading:
   if tag=='h2':self.english=self.headtext.strip() in ('英語','英语','English')
   label=self.headtext.strip();self.pos=POS.get(label);self.heading=None
  if tag=='li' and self.lists==1 and self.item is not None:
   text=re.sub(r'\s+',' ',self.item).strip();self.item=None
   if re.search('[\u3400-\u9fff]',text) and not re.search('Template:|模板:|\{\{|引用|參見|参见',text) and len(text)<1200:
    self.rows.append((self.pos,text))
  if tag in ('ul','ol'):self.lists=max(0,self.lists-1)
  if tag in ('dl','table','sup'):self.skip=max(0,self.skip-1)
 def handle_data(self,text):
  if self.heading:self.headtext+=text
  if self.item is not None and self.lists==1 and not self.skip:self.item+=text

def fetch(word):
 url='https://zh.wiktionary.org/w/api.php?'+urllib.parse.urlencode({'action':'parse','page':word,'prop':'text|revid','format':'json','formatversion':2,'redirects':1})
 req=urllib.request.Request(url,headers={'User-Agent':'SentenceDock/0.3 (selected offline CC BY-SA dictionary maintenance)'})
 for attempt in range(3):
  try:
   raw=urllib.request.urlopen(req,timeout=45).read();data=json.loads(raw)
   if 'parse' not in data:return word,[],{'error':data.get('error',{}).get('code','missing')}
   page=data['parse'];parser=Definitions();parser.feed(page['text']);groups={}
   for pos,text in parser.rows:
    sense={'gloss':text,'tags':[],'topics':[]}
    if sense not in groups.setdefault(pos,[]):groups[pos].append(sense)
   return word,[{'word':word,'pos':pos,'phonetics':[],'senses':senses} for pos,senses in groups.items()],{'title':page['title'],'revision':page['revid'],'url':'https://zh.wiktionary.org/w/index.php?title='+urllib.parse.quote(page['title'])+'&oldid='+str(page['revid']),'responseSha256':hashlib.sha256(raw).hexdigest()}
  except Exception as error:
   if attempt==2:raise
   if isinstance(error,urllib.error.HTTPError) and error.code==429:time.sleep(min(60,max(30,int(error.headers.get('Retry-After','60')))))
   else:time.sleep(attempt+1)

def literal_definitions(wiki,word):
 # Only literal Chinese definitions. Templates that require semantic expansion are not invented.
 match=re.search(r'^==\s*(?:英語|英语|\{\{en\}\})\s*==\s*$(.*?)(?=^==[^=]|\Z)',wiki,re.M|re.S)
 if not match:return []
 section=match.group(1)
 if '{{CC-CEDICT' in section:return []
 categories=set(re.findall(r'\[\[(?:Category|分类):英语(名词|动词|形容词|副词)',section,re.I))
 fallback=POS.get(next(iter(categories))) if len(categories)==1 else None
 pos=fallback;groups={}
 for line in section.splitlines():
  heading=re.match(r'^={3,6}\s*(.*?)\s*={3,6}\s*$',line)
  if heading:pos=POS.get(heading.group(1),fallback);continue
  old=re.fullmatch(r'\{\{-(n|v|vt|vi|adj|a|adv|prep|pron|conj|art|phrase)-\}\}',line.strip())
  if old:pos={'n':'noun','v':'verb','vt':'verb','vi':'verb','a':'adj','adj':'adj','adv':'adv','prep':'prep','pron':'pron','conj':'conj','art':'article','phrase':'phrase'}[old[1]];continue
  definition=re.match(r'^[#*]+\s*([^#:*].*)$',line)
  if definition and pos:text=definition[1]
  elif pos and re.fullmatch(r'[\u3400-\u9fff;；，、。 ]+',line.strip()):text=line.strip()
  else:continue
  text=re.sub(r'\{\{(?:lb|label|q|qualifier)\|[^{}]+\}\}','',text)
  if '{{' in text or '}}' in text:continue
  text=re.sub(r'\[\[([^\[\]]+)\]\]',lambda m:m[1].split('|')[-1].split('#')[0],text)
  text=re.sub(r"'{2,5}",'',text);text=re.sub(r'<[^>]+>','',text).strip()
  if '-{' in text or '}-' in text:continue
  if re.search('[\u3400-\u9fff]',text) and not re.search('Template:|模板:|^同音[词詞]',text) and len(text)<1200:
   row={'gloss':text,'tags':[],'topics':[]}
   if row not in groups.setdefault(pos,[]):groups[pos].append(row)
 return [{'word':word,'pos':pos,'phonetics':[],'senses':senses} for pos,senses in groups.items()]

def english_translations(word):
 cache=Path('/private/tmp/sd-v03-en-selected');cache.mkdir(exist_ok=True)
 path=cache/(urllib.parse.quote(word,safe='')+'.jsonl');u='https://kaikki.org/dictionary/English/meaning/'+word[0]+'/'+word[:2]+'/'+urllib.parse.quote(word,safe='')+'.jsonl'
 try:
  if path.exists():raw=path.read_bytes()
  else:
   if '--cached' in sys.argv:return word,[],{'url':u,'error':'not in maintenance cache'}
   with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'SentenceDock/0.3 selected offline dictionary audit'}),timeout=45) as response:raw=response.read(6*1024*1024+1)
   if len(raw)>6*1024*1024:return word,[],{'url':u,'error':'word resource exceeds cap'}
   path.write_bytes(raw);time.sleep(.2)
  rows=[]
  for line in raw.splitlines():
   entry=json.loads(line)
   if entry.get('lang_code')!='en' or entry.get('word','').lower()!=word.lower():continue
   senses=[]
   for t in entry.get('translations',[]):
    if t.get('code') not in ('zh','cmn') or not re.search('[\u3400-\u9fff]',t.get('word','')):continue
    if any(tag in t.get('tags',[]) for tag in ['Cantonese','Hakka','Min-Nan','Wu','archaic','obsolete']):continue
    sense={'gloss':t['word'],'tags':t.get('tags',[]),'topics':[],'sourceSense':t.get('sense','')}
    if sense not in senses:senses.append(sense)
   if senses:rows.append({'word':entry['word'],'pos':entry.get('pos','unknown'),'phonetics':[],'senses':senses,'source':'English Wiktionary Chinese translations','sourceUrl':u})
  return word,rows,{'url':u,'sha256':hashlib.sha256(raw).hexdigest(),'entries':len(rows),'license':'CC-BY-SA-4.0'}
 except Exception as error:return word,[],{'url':u,'error':str(error)}

def main():
 lists=json.loads((ROOT/'scripts/quality-wordlists.json').read_text());requested=sorted(set(w for group in lists['groups'].values() for w in group['words']))
 base={}
 for b in 'abcdefghijklmnopqrstuvwxyz':base.update(json.loads((ROOT/f'public/dictionary/{b}.json').read_text()))
 priority=set(lists['groups']['priority']['words'])
 words=[w for w in requested if w in priority or not any(re.search('[\u3400-\u9fff]',s['gloss']) and not re.search('Template:|模板:',s['gloss']) for e in base.get(w.lower(),[]) for s in e['senses'])]
 shards={};sources={};rawcache=Path('/private/tmp/sd-v03-zh-selected');rawcache.mkdir(exist_ok=True)
 for offset in range(0,len(words),35):
  batch=words[offset:offset+35];cache=rawcache/(hashlib.sha256('|'.join(batch).encode()).hexdigest()[:16]+'.json')
  legacy=rawcache/(str(offset)+'.json')
  if not cache.exists() and legacy.exists():
   old=json.loads(legacy.read_text());titles={p['title'].lower() for p in old.get('query',{}).get('pages',{}).values()}
   if titles and titles.issubset({w.lower() for w in batch}):cache.write_text(json.dumps(old,ensure_ascii=False))
  if cache.exists():data=json.loads(cache.read_text())
  else:
   # A batched revisions query avoids a parse request per word. Respect Wikimedia throttling.
   url='https://zh.wiktionary.org/w/api.php?'+urllib.parse.urlencode({'action':'query','prop':'revisions','rvprop':'ids|content','rvslots':'main','format':'json','titles':'|'.join(batch)})
   req=urllib.request.Request(url,headers={'User-Agent':'SentenceDock/0.3 (limited offline dictionary build)'})
   for attempt in range(4):
    try:data=json.load(urllib.request.urlopen(req,timeout=60));break
    except urllib.error.HTTPError as error:
     if error.code!=429 or attempt==3:raise
     time.sleep(min(60,max(30,int(error.headers.get('Retry-After','60')))))
   cache.write_text(json.dumps(data,ensure_ascii=False))
   time.sleep(3)
  for page in data.get('query',{}).get('pages',{}).values():
   revision=page.get('revisions',[{}])[0];wiki=revision.get('slots',{}).get('main',{}).get('*','');word=page['title']
   rows=literal_definitions(wiki,word)
   # beautiful is an already obtained official expanded response, with its own revision.
   if word=='beautiful':
    expanded_path=Path('/private/tmp/sd-v03-beautiful.json')
    if expanded_path.exists():
     expanded=json.loads(expanded_path.read_text())['parse'];parser=Definitions();parser.feed(expanded['text'])
     rows=[{'word':word,'pos':pos,'phonetics':[],'senses':[{'gloss':text,'tags':[],'topics':[]}]} for pos,text in parser.rows];revision={'revid':expanded['revid']};wiki=expanded['text']
    elif '--cached' not in sys.argv:
     _,rows,expanded_source=fetch(word);revision={'revid':expanded_source.get('revision')};wiki=json.dumps(rows,ensure_ascii=False)
   sources[word]={'revision':revision.get('revid'),'url':'https://zh.wiktionary.org/w/index.php?title='+urllib.parse.quote(word)+'&oldid='+str(revision.get('revid')),'contentSha256':hashlib.sha256(wiki.encode()).hexdigest(),'entries':len(rows)}
   if rows:shards.setdefault(word[0].lower(),{})[word.lower()]=rows
  print('processed',min(offset+35,len(words)),len(words),flush=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
  for word,rows,source in pool.map(english_translations,words):
   sources['en:'+word]=source
   if rows:shards.setdefault(word[0].lower(),{}).setdefault(word.lower(),[]).extend(rows)
   print('en',word,len(rows),flush=True)
 for bucket in 'abcdefghijklmnopqrstuvwxyz':
  (ROOT/f'public/dictionary/v03-{bucket}.json').write_text(json.dumps(shards.get(bucket,{}),ensure_ascii=False,separators=(',',':'))+'\n')
 manifest={'date':'2026-10-24','source':'Chinese Wiktionary contributors official revisions API + English Wiktionary Chinese translations through per-word Kaikki JSONL; beautiful official expanded parse API','license':'CC-BY-SA-4.0','scope':'Selected missing/common/CET-oriented audit sample, not a complete exam syllabus','entries':sum(len(rows) for shard in shards.values() for rows in shard.values()),'pages':sources,'sha256':{b:hashlib.sha256((ROOT/f'public/dictionary/v03-{b}.json').read_bytes()).hexdigest() for b in 'abcdefghijklmnopqrstuvwxyz'}}
 (ROOT/'public/dictionary/v03-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':
 main()
 from apply_lexical_v033 import apply
 apply()
