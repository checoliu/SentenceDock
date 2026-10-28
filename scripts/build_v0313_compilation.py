"""Read licensed StarDict DATA, never execute third-party code or emit HTML/examples/audio.
Keeps only explicitly bolded Chinese translation fields, their POS, English sense and tags.
"""
import argparse,collections,gzip,hashlib,json,re,struct,zipfile
from html.parser import HTMLParser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
POS={'n.':'noun','v.':'verb','adj.':'adj','adv.':'adv','pron.':'pron','conj.':'conj','det.':'det','prep.':'prep','num.':'num','part.':'particle','intj.':'intj','interj.':'intj','prop.n.':'name','prop. n.':'name','pref.':'prefix','suf.':'suffix','phr.':'phrase','abbrev.':'abbrev'}
class TranslationFields(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.pos=None;self.number=0;self.gloss='';self.definition='';self.tags=[];self.stack=[];self.rows=[]
 def flush(self):
  if self.pos and re.search('[\u3400-\u9fff]',self.gloss):self.rows.append({'pos':self.pos,'number':self.number,'gloss':self.gloss.strip(),'definition':self.definition.strip(),'tags':self.tags[:]})
  self.gloss='';self.definition='';self.tags=[]
 def handle_starttag(self,tag,attrs):
  if tag=='br':return
  self.stack.append([tag,''])
 def handle_data(self,data):
  if self.stack:self.stack[-1][1]+=data
 def handle_endtag(self,tag):
  if not self.stack:return
  # Input is generated, static source HTML. Never render it; malformed fields are not translations.
  found=next((i for i in range(len(self.stack)-1,-1,-1) if self.stack[i][0]==tag),None)
  if found is None:return
  _,text=self.stack[found];self.stack=self.stack[:found]
  if tag=='i' and text.strip() in POS:self.flush();self.pos=POS[text.strip()]
  elif tag=='span' and re.fullmatch(r'\d+\.',text.strip()):self.flush();self.number=int(text.strip()[:-1])
  elif tag=='b':self.gloss+=text
  elif tag=='span' and text.lstrip().startswith('—'):self.definition=text.lstrip()[1:].strip()
  elif tag=='i' and text.startswith('(') and text.endswith(')'):self.tags=[s.strip() for s in text[1:-1].split(',')]
  elif tag=='div':self.flush();self.pos=None
 def finish(self):self.flush();return self.rows

def build(source):
 sha=hashlib.sha256(source.read_bytes()).hexdigest();out=ROOT/'public/dictionary';counts=collections.Counter();provenance=[]
 with zipfile.ZipFile(source) as z:
  idx=z.read('en-zh/en-zh.idx');body=gzip.decompress(z.read('en-zh/en-zh.dict.dz'));i=0;shards={c:json.loads(gzip.decompress((out/('v0313-'+c+'.json.gz')).read_bytes())) for c in 'abcdefghijklmnopqrstuvwxyz'}
  while i<len(idx):
   end=idx.index(b'\0',i);word=idx[i:end].decode();offset,size=struct.unpack('>II',idx[end+1:end+9]);i=end+9;counts['sourceHeadwords']+=1
   if not re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",word):counts['nonqueryable']+=1;continue
   parser=TranslationFields();parser.feed(body[offset:offset+size].decode());rows=parser.finish()
   if not rows:counts['withoutChineseField']+=1;continue
   key=word.lower().replace('’',"'");target=shards[key[0]]['entries'].setdefault(key,[])
   for pos in dict.fromkeys(row['pos'] for row in rows):
    senses=[{'gloss':re.sub(r'(?<=[㐀-鿿])\+(?=[㐀-鿿])','',row['gloss']),'sourceGloss':row['gloss'],'sourceSense':row['definition'],'tags':row['tags'],'topics':[],'sourceOrder':row['number'],'rankingBasis':'licensed compilation source sense order, not a frequency claim','reviewStatus':'source-linked-not-independently-reviewed','isPhrase':' ' in word,'sourceRecord':sha+':'+word+':'+pos+':'+str(row['number'])} for row in rows if row['pos']==pos]
    target.append({'word':word,'pos':pos,'phonetics':[],'source':'koreader-dicts en-zh compilation (Wiktionary/COW/PWN3)','sourceUrl':'https://github.com/DanielGregorini/koreader-dicts/releases','license':'CC-BY-SA-4.0 + WordNet-COW-and-PWN3','senses':senses});counts['entries']+=1;counts['senses']+=len(senses)
   if ' ' in word:
    root=key.split(' ')[0];phrases=shards[root[0]]['phrases'].setdefault(root,[])
    if key not in phrases:phrases.append(key)
   counts['withChineseField']+=1
  for name in ['LICENSE','ATTRIBUTION','README.txt']:(out/'licenses-v0313'/('koreader-'+name)).write_bytes(z.read('en-zh/'+name))
 manifest=json.loads((out/'v0313-manifest.json').read_text());manifest['sources'].append({'id':'koreader-en-zh','url':'https://github.com/DanielGregorini/koreader-dicts/releases/latest/download/en-zh.zip','version':'StarDict ifo date 2026.09.11, content pinned by sha256','sha256':sha,'bytes':source.stat().st_size,'license':'CC-BY-SA-4.0 + per-source WordNet licenses','attribution':'Wiktionary contributors, Francis Bond/Shan Wang, Princeton University, OMW contributors, DanielGregorini/koreader-dicts compilation','extraction':'Only b-tag Chinese translations under a known i-tag POS and numbered sense, with its English definition and qualifiers. No examples, quotations, audio, IPA, source HTML, .syn algorithmic inflections or third-party implementation.'});manifest['compilationExtraction']=dict(counts)
 for c,payload in shards.items():
  name='v0313-'+c+'.json.gz';raw=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode();compressed=gzip.compress(raw,mtime=0);(out/name).write_bytes(compressed);manifest['shards'][name]={'sha256':hashlib.sha256(compressed).hexdigest(),'bytes':len(compressed),'decodedBytes':len(raw),'headwords':len(payload['entries'])}
 manifest['headwords']=sum(len(p['entries']) for p in shards.values());manifest['entries']=sum(len(rows) for p in shards.values() for rows in p['entries'].values());manifest['senses']=sum(len(e['senses']) for p in shards.values() for rows in p['entries'].values() for e in rows);(out/'v0313-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'extraction':dict(counts),'headwords':manifest['headwords'],'senses':manifest['senses'],'compressedBytes':sum(p['bytes'] for p in manifest['shards'].values())}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);build(p.parse_args().source)
