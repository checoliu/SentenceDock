"""Offline, stdlib-only lexical enrichment builder. No networking, no TTS-generated IPA.
Usage: python3 scripts/build_word_details.py simple.jsonl.gz ewn.xml.gz
The original Chinese dictionary and all learning data are untouched.
"""
import gzip, hashlib, json, re, sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

POS={'n':'noun','v':'verb','a':'adj','s':'adj','r':'adv'}
US={'US','General-American','General American','GA'}
GB={'UK','GB','British','Received-Pronunciation','Received Pronunciation','RP'}
def key(s): return s.strip().replace('’',"'").lower()
def valid(s): return isinstance(s,str) and bool(re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",s))
def sounds(rows,source,pos):
 out=[]
 for row in rows:
  if not isinstance(row.get('ipa'),str): continue
  if row.get('poses') and pos not in row['poses']:continue
  source_tags=list(dict.fromkeys(t for t in row.get('tags',[])+row.get('raw_tags',[]) if isinstance(t,str)))
  tags=set(source_tags)
  accents=(['us'] if tags&US else [])+(['gb'] if tags&GB else [])
  for accent in accents or ['unknown']:
   p={'ipa':row['ipa'],'accent':accent,'source':source,'tags':source_tags}
   if p not in out:out.append(p)
 return out

def canonical_form(entry):
 explicit=next((f['word'] for f in entry['forms'] if 'canonical' in f['tags']),None)
 if explicit:return explicit
 if entry.get('pos')=='noun':
  singular=next((f['word'] for f in entry['forms'] if any(t.lower()=='singular' for t in f['tags'])),None)
  if singular:return singular
 return entry['word']

def simple_entry(raw):
 if raw.get('lang_code')!='en' or not valid(raw.get('word')):return None
 word=raw['word'];pos=raw.get('pos','unknown');senses=[]
 for i,s in enumerate(raw.get('senses',[])):
  glosses=[g for g in s.get('glosses',[]) if isinstance(g,str) and g.strip()]
  if not glosses:continue
  tags=list(dict.fromkeys(s.get('tags',[])+s.get('raw_tags',[])))
  examples=[{'text':e['text'],**({'translation':e['translation']} if isinstance(e.get('translation'),str) else {})} for e in s.get('examples',[]) if isinstance(e.get('text'),str) and not e.get('ref') and e.get('type') not in ('quotation','quote')]
  senses.append({'id':f'simple:{word}:{pos}:{i}','definition':' / '.join(glosses),'tags':tags,'examples':examples,'synonyms':[e['word'] for e in s.get('synonyms',[]) if valid(e.get('word'))],'antonyms':[e['word'] for e in s.get('antonyms',[]) if valid(e.get('word'))],'derived':[],'frames':[]})
 if not senses:return None
 forms=[{'word':f['form'],'tags':f.get('tags',[])+f.get('raw_tags',[])} for f in raw.get('forms',[]) if valid(f.get('form'))]
 # Etymological relationships are source links, never guessed by spelling.
 related=[x[1] for x in raw.get('etymology_links',[]) if isinstance(x,list) and len(x)>1 and valid(x[1]) and key(x[1])!=key(word)]
 return {'word':word,'pos':pos,'source':'simple','pronunciations':sounds(raw.get('sounds',[]),'simple',pos),'forms':forms,'related':list(dict.fromkeys(related)),'senses':senses}

def build(simple,ewn,out):
 buckets=defaultdict(lambda:defaultdict(list));index=defaultdict(set)
 def add(entry):
  w=key(entry['word']);bucket=w[0] if w[0] in 'abcdefghijklmnopqrstuvwxyz' else '_'
  buckets[bucket][w].append(entry)
 with gzip.open(simple,'rt') as f:
  for line in f:
   entry=simple_entry(json.loads(line))
   if not entry:continue
   add(entry)
   canonical=canonical_form(entry)
   for form in entry['forms']:
    if key(form['word'])!=key(canonical):index[key(form['word'])].add(canonical)
 root=ET.parse(gzip.open(ewn)).getroot().find('Lexicon')
 entries=root.findall('LexicalEntry');synsets={s.get('id'):s for s in root.findall('Synset')}
 lemmata={e.get('id'):e.find('Lemma').get('writtenForm') for e in entries}
 sense_map={s.get('id'):(lemmata[e.get('id')],s.get('synset')) for e in entries for s in e.findall('Sense')}
 frames={s.get('id'):s.get('subcategorizationFrame') for s in root.findall('SyntacticBehaviour')}
 for e in entries:
  lemma=e.find('Lemma');word=lemma.get('writtenForm')
  if not valid(word):continue
  senses=[]
  for s in e.findall('Sense'):
   syn=synsets.get(s.get('synset'))
   if syn is None:continue
   definition=syn.findtext('Definition')
   if not definition:continue
   rel=defaultdict(list)
   for r in s.findall('SenseRelation'):
    kind=r.get('relType');target=sense_map.get(r.get('target'))
    if target and valid(target[0]) and key(target[0])!=key(word) and kind in ['antonym','derivation']:
     rel[kind].append(target[0])
   synonyms=[lemmata.get(m,'') for m in syn.get('members','').split() if valid(lemmata.get(m,'')) and key(lemmata.get(m,''))!=key(word)]
   subcats=s.get('subcat','').split()
   senses.append({'id':s.get('id'),'definition':definition,'tags':['transitive'] if subcats and all(x.startswith(('vt','ditransitive')) for x in subcats) else ['intransitive'] if subcats and all(x.startswith('vi') for x in subcats) else [],'examples':[{'text':x.text} for x in syn.findall('Example') if x.text and not x.attrib and re.search(r'\b'+re.escape(word)+r'\b',x.text,re.I)],'synonyms':list(dict.fromkeys(synonyms)),'antonyms':list(dict.fromkeys(rel['antonym'])),'derived':list(dict.fromkeys(rel['derivation'])),'frames':[frames[x] for x in subcats if x in frames]})
  if senses:
   pron=[{'ipa':p.text,'tags':[p.get('variety')]} for p in lemma.findall('Pronunciation') if p.text]
   add({'word':word,'pos':POS.get(lemma.get('partOfSpeech'),'unknown'),'source':'ewn','pronunciations':sounds(pron,'ewn',POS.get(lemma.get('partOfSpeech'),'unknown')),'forms':[],'related':[],'senses':senses})
 phrase_index=defaultdict(list)
 for shard in buckets.values():
  for word,items in shard.items():
   if 2<=len(word.split())<=5:
    entry=items[0]
    phrase={'word':entry['word'],'definition':entry['senses'][0]['definition'],'source':entry['source']}
    for token in set(word.split()):
     if token in buckets.get(token[0],{}):phrase_index[token].append(phrase)
 for shard in buckets.values():
  for word,items in shard.items():
   if word in phrase_index:items[0]['phrases']=sorted(phrase_index[word],key=lambda p:(len(p['word']),p['word']))[:8]
 supplement=json.loads(Path(__file__).with_name('word-detail-ipa-supplement.json').read_text())
 for raw in supplement['entries']:
  w=key(raw['word']);bucket=w[0]
  # Pronunciations are attached to the exact spelling and POS only.
  rows=[e for e in buckets[bucket][w] if e['pos']==raw['pos']]
  if rows: rows[0]['pronunciations']+=sounds(raw['sounds'],'en-wikt',raw['pos'])
 out.mkdir(exist_ok=True,parents=True)
 def write(name,data):
  payload=(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n').encode()
  if name=='manifest.json':(out/name).write_bytes(payload)
  else:(out/(name+'.gz')).write_bytes(gzip.compress(payload,mtime=0))
 for bucket,data in sorted(buckets.items()):write(bucket+'.json',dict(sorted(data.items())))
 write('forms.json',{k:sorted(v) for k,v in sorted(index.items())})
 files={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(out.glob('*.json.gz')) if p.name!='manifest.json'}
 write('manifest.json',{'version':1,'built':'2026-10-24','sources':[{'id':'simple','url':'https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz','dump':'2026-10-02','extracted':'2026-10-21','sha256':hashlib.sha256(simple.read_bytes()).hexdigest(),'license':'CC-BY-SA-4.0'},{'id':'ewn','url':'https://en-word.net/static/english-wordnet-2025.xml.gz','version':'2025 core','sha256':hashlib.sha256(ewn.read_bytes()).hexdigest(),'license':'CC-BY-4.0 + WordNet attribution'}],'ipaSupplement':supplement['sources'],'files':files,'headwords':sum(len(v) for v in buckets.values()),'entries':sum(len(es) for v in buckets.values() for es in v.values())})
 print(json.dumps({'headwords':sum(len(v) for v in buckets.values()),'bytes':sum(p.stat().st_size for p in out.glob('*.json.gz'))}))
if __name__=='__main__':build(Path(sys.argv[1]),Path(sys.argv[2]),Path(__file__).resolve().parents[1]/'public'/'word-details')
