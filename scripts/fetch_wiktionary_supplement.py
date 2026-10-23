import json,re,urllib.request,urllib.parse
from pathlib import Path
words='news bored hated ties not the a an of in to for on with as at by from or but if because this that it I you he she we they bank go make read know can will word come say find give tell become leave feel put mean keep let begin seem help talk turn start show hear play move live believe bring happen must provide sit stand lose pay meet include continue set learn change lead understand watch follow stop create speak allow add spend grow open walk win offer remember love consider appear buy wait serve die send expect build stay fall cut reach remain am is are was were been being has had did done went gone made saw seen ran read wrote written took taken got gotten came knew known thought bought brought caught taught told gave given said found felt left kept met paid held hold heard won lost ate eat eaten drink drank drunk sleep slept drive drove driven fly flew flown choose chose chosen break broke broken wear wore worn child man woman person mouse foot tooth goose ox study stop box discover discovery hello curiosity sentence English don\'t I\'m she\'s he\'s it\'s they\'re we\'re I\'ve we\'ve can\'t won\'t USA US UK e.g. i.e. Mr. Dr.'.split()
def clean(text):
 text=re.sub(r'\[\[([^\[\]]+)\]\]',lambda m:m.group(1).split('|')[-1].split('#')[0],text)
 text=re.sub(r"'{2,5}",'',text)
 text=re.sub(r'<[^>]*>','',text)
 return text.strip(' ;；')
pos_names={'名词':'noun','名詞':'noun','动词':'verb','動詞':'verb','形容词':'adj','形容詞':'adj','副词':'adv','副詞':'adv','介词':'prep','介詞':'prep','代词':'pron','代詞':'pron','连词':'conj','連詞':'conj','缩写':'abbrev','縮寫':'abbrev','感叹词':'intj','感嘆詞':'intj','限定詞':'det','限定词':'det'}
rows=[];revisions={}
for offset in range(0,len(words),40):
 query=urllib.parse.urlencode({'action':'query','prop':'revisions','rvprop':'ids|content','rvslots':'main','format':'json','titles':'|'.join(words[offset:offset+40])})
 req=urllib.request.Request('https://zh.wiktionary.org/w/api.php?'+query,headers={'User-Agent':'SentenceDock/0.1.1 (offline educational dictionary build)'})
 data=json.load(urllib.request.urlopen(req,timeout=60))
 for page in data.get('query',{}).get('pages',{}).values():
  rev=page.get('revisions',[{}])[0]
  wiki=rev.get('slots',{}).get('main',{}).get('*','')
  match=re.search(r'^==\s*(?:英語|英语)\s*==\s*$(.*?)(?=^==[^=]|\Z)',wiki,re.M|re.S)
  if not match:continue
  section=match.group(1);word=page['title'];ipa=[]
  for m in re.finditer(r'\{\{IPA\|en\|([^{}]+)\}\}',section):
   ipa.extend(s.strip() for s in m.group(1).split('|') if s.strip().startswith(('/','[')))
  by_pos={};pos='unknown'
  for line in section.splitlines():
   heading=re.match(r'^={3,6}\s*(.*?)\s*={3,6}\s*$',line)
   if heading:
    label=heading.group(1);pos=next((v for k,v in pos_names.items() if k in label),'verb' if re.search(r'\bv[ti]?\.',label) else 'unknown');continue
   if line.strip()=='{{-n-}}':pos='noun';continue
   definition=re.match(r'^#+\s*([^#:*].*)$',line)
   if not definition and pos!='unknown' and '[[' in line:definition=re.match(r'^\*\s*([^*].*)$',line)
   if not definition and re.fullmatch(r'[\u3400-\u9fff、，；]+',line.strip()) and any(c in line for c in '、，；'):definition=re.match(r'^(.*)$',line.strip())
   if not definition:continue
   text=definition.group(1)
   # Keep literal definitions only; no quotation templates, unexpanded grammar or invented template values.
   text=re.sub(r'\{\{(?:lb|label|qualifier|q)\|[^{}]+\}\}','',text)
   if '{{' in text or '}}' in text:continue
   text=clean(text)
   if not re.search(r'[\u3400-\u9fff]',text):continue
   if len(text)>1500:continue
   sense={'gloss':text,'tags':[],'topics':[]}
   if sense not in by_pos.setdefault(pos,[]):by_pos[pos].append(sense)
  if by_pos:
   revisions[word]=rev.get('revid')
   for pos,senses in by_pos.items():rows.append({'word':word,'pos':pos,'phonetics':list(dict.fromkeys(ipa)),'senses':senses})
 print('fetched',min(offset+40,len(words)),flush=True)
output=Path(__file__).with_name('wiktionary-supplement.json')
output.write_text(json.dumps({'license':'CC-BY-SA-4.0','source':'https://zh.wiktionary.org','revisions':revisions,'entries':rows},ensure_ascii=False,indent=2)+'\n')
print('supplement entries',len(rows))
