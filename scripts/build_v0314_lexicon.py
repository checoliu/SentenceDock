"""Build independent, reproducible semantic/IPA shards from licensed static sources.
No networking, examples/quotes/audio scraping, model calls or inferred inflections.
CMU conversion uses whole phoneme tokens, stress and syllable onsets; no spelling G2P.
"""
import collections,gzip,hashlib,json,re,tarfile,xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];CACHE=ROOT/'.test-tools/v0314/kaikki';OLD=ROOT/'.test-tools/v0313/kaikki';SOURCES=ROOT/'.test-tools/v0314/sources'
PHONES=dict(zip('AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(),'ɑ æ ʌ ɔ aʊ aɪ b tʃ d ð ɛ ɝ eɪ f ɡ h ɪ i dʒ k l m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ u v w j z ʒ'.split()))
VOWELS=set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
# Standard English syllable onsets. The source provides phonemes/stress, not
# syllable breaks; this is a documented broad transcription convention, not a
# phonetic recording or dialect/tense inference. All ARPAbet remains in the asset.
ONSETS={tuple(x.split())for x in ['P R','B R','T R','D R','K R','G R','F R','TH R','SH R','P L','B L','K L','G L','F L','S L','S M','S N','S P','S T','S K','S W','T W','D W','K W','G W','P Y','B Y','T Y','D Y','K Y','G Y','F Y','V Y','TH Y','M Y','N Y','H Y','S P R','S T R','S K R','S P L','S K W','S K L','S P Y','S T Y','S K Y']};ONSETS|={(x,)for x in PHONES if x not in VOWELS and x!='NG'};ONSETS.add(())
def cmu_to_ipa(tokens):
 parsed=[]
 for token in tokens:
  m=re.fullmatch(r'([A-Z]+)([012])?',token)
  if not m or m[1]not in PHONES or (m[1]in VOWELS)!=(m[2]is not None):raise ValueError('unknown/stress-invalid CMU phoneme '+token)
  parsed.append((m[1],m[2]))
 nuclei=[i for i,(p,_)in enumerate(parsed)if p in VOWELS]
 if not nuclei:raise ValueError('no vowel nucleus')
 marks={}
 for n,i in enumerate(nuclei):
  if len(nuclei)==1:continue
  left=0 if n==0 else nuclei[n-1]+1;cluster=tuple(p for p,_ in parsed[left:i]);cut=0
  if n:
   for size in range(len(cluster),-1,-1):
    if cluster[len(cluster)-size:]in ONSETS:cut=size;break
  else:cut=i
  stress=parsed[i][1]
  if stress in('1','2'):marks[i-cut]='ˈ'if stress=='1'else'ˌ'
 text=''
 for i,(phone,stress)in enumerate(parsed):text+=marks.get(i,'')+('ə'if phone=='AH'and stress=='0'else'ɚ'if phone=='ER'and stress=='0'else PHONES[phone])
 return '/'+text+'/'

def stable(text):return hashlib.sha256(text.encode()).hexdigest()[:20]
def valid(w):return bool(isinstance(w,str)and re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",w))
US={'US','General-American','General American','GA','Southern-US'};GB={'UK','GB','British','Received-Pronunciation','Received Pronunciation','RP','England','Scotland','Wales','Northern-England','Northern-Ireland','Northumbria','Midlands','Southern-England'};EXCLUDED={'Cantonese','Hakka','Min-Nan','Wu','Hokkien','Southern-Min','Classical-Chinese'}
def explicit_note_tags(note):
 # Some upstream sounds put a region-only list into note, not tags. Accept
 # only complete known region tokens, never audio filenames or prose/negation.
 if not isinstance(note,str):return []
 names={'Received Pronunciation':'Received-Pronunciation','General American':'General-American','RP':'Received-Pronunciation','GA':'General-American','UK':'UK','US':'US','British':'British','American':'General-American','CA':'Canada','Canada':'Canada','Australia':'Australia','New Zealand':'New-Zealand','Ireland':'Ireland'}
 tokens=[t.strip()for t in note.strip(' []()').split(',')]
 return [names[t]for t in tokens]if tokens and all(t in names for t in tokens)else []
def extract_wiktionary(raws,url,quarantine=None):
 entries=[];pron=[]
 for ei,e in enumerate(raws):
  word=e.get('word','');pos=e.get('pos','unknown')
  if e.get('lang_code')!='en'or not valid(word):continue
  senses=[]
  translations=[(t,None)for t in e.get('translations',[])]+[(t,s)for s in e.get('senses',[])for t in s.get('translations',[])]
  for j,(t,parent) in enumerate(translations):
   gloss=t.get('word','');tags=t.get('tags',[])
   if t.get('code')not in('zh','cmn')or not isinstance(gloss,str)or not re.search('[\u3400-\u9fff]',gloss)or EXCLUDED.intersection(tags)or re.search(r'\{\{|Template:|&\(',gloss):continue
   definition=(t.get('sense')or(' / '.join(parent.get('glosses',[]))if parent else '')).strip();identity=f'{url}|{ei}|{pos}|'+(definition or 'unlinked-translation-'+str(j))
   senses.append({'gloss':gloss,'tags':tags,'topics':[],'semanticGroup':'wikt:'+stable(identity),'sourceSense':definition,'sourceRecord':stable(identity+'|'+gloss),'sourceOrder':j,'rankingBasis':'English Wiktionary source translation-table order; no generated frequency','reviewStatus':'source-linked-not-independently-reviewed','isPhrase':' 'in word})
  if senses:entries.append({'word':word,'pos':pos,'phonetics':[],'source':'English Wiktionary contributors via Kaikki','sourceUrl':url,'license':'CC-BY-SA-4.0','senses':senses})
  reading='; '.join(dict.fromkeys(' / '.join(s.get('glosses',[]))for s in e.get('senses',[])[:2]))[:250]
  for j,sound in enumerate(e.get('sounds',[])):
   if not isinstance(sound.get('ipa'),str)or sound.get('poses')and pos not in sound['poses']:continue
   ipa=sound['ipa'].strip();tags=list(dict.fromkeys(sound.get('tags',[])+sound.get('raw_tags',[])+explicit_note_tags(sound.get('note'))));regions=(['us']if US.intersection(tags)else[])+(['gb']if GB.intersection(tags)else[])
   if not ipa or len(ipa)>180 or re.search(r'[0-9<>:{}]|https?:',ipa):continue
   if re.search(r'^[-–—]|[-–—]$',ipa.strip('/[] ')):
    if quarantine is not None:quarantine.append({'word':word,'pos':pos,'ipa':ipa,'sourceUrl':url,'reason':'Source prefix/suffix transcription is not a complete word pronunciation; not expanded.'})
    continue
   for accent in regions or ['unknown']:
    pron.append({'word':word,'pos':pos,'ipa':ipa,'accent':accent,'source':'en-wikt','sourceUrl':url,'license':'CC-BY-SA-4.0','tags':tags,'sourceRecord':stable(f'{url}|{ei}|{j}|{accent}'),**({'reading':reading}if reading else{}),**({'sourceNote':sound['note']}if isinstance(sound.get('note'),str)else{})})
 return entries,pron

def extract_chinese_wiktionary(raw,url):
 if raw.get('lang_code')!='en' or not valid(raw.get('word')):return [],[]
 word=raw['word'];pos=raw.get('pos','unknown');senses=[]
 for i,s in enumerate(raw.get('senses',[])):
  glosses=[g.strip()for g in s.get('glosses',[])if isinstance(g,str)and re.search('[\u3400-\u9fff]',g)and not re.search(r'\{\{|Template:|模板:|====',g)]
  if not glosses:continue
  identity=s.get('id')or stable(word+'|'+pos+'|'+' / '.join(glosses))
  senses.append({'gloss':' — '.join(glosses),'tags':list(dict.fromkeys(s.get('tags',[])+s.get('raw_tags',[]))),'topics':s.get('topics',[]),'semanticGroup':'zh-wikt:'+identity,'sourceRecord':identity,'sourceOrder':i,'sourceSensePath':glosses,'rankingBasis':'Chinese Wiktionary explicit sense order; no generated frequency','reviewStatus':'source-linked-not-independent-language-certification','isPhrase':' 'in word})
 _,pron=extract_wiktionary([raw],url)
 for p in pron:p['source']='zh-wikt'
 return ([{'word':word,'pos':pos,'phonetics':[],'source':'Chinese Wiktionary contributors / Kaikki English subset','sourceUrl':url,'license':'CC-BY-SA-4.0','senses':senses}]if senses else[]),pron

def verify_pos_scope(pron,reference):
 key=(pron['word'].lower(),pron['accent'],pron['pos']);right=reference.get(key,set())
 if not right:return pron
 other=reference.get((key[0],key[1],'*'),set())-right if (key[0],key[1],'*')in reference else set().union(*(v for (w,a,p),v in reference.items()if w==key[0]and a==key[1]and p!=key[2]))
 fingerprint=lambda x:re.sub(r'[.\s/\[\]]','',x)
 if right and fingerprint(pron['ipa'])not in {fingerprint(x)for x in right} and fingerprint(pron['ipa'])in {fingerprint(x)for x in other}:
  return {**pron,'sourcePosOriginal':pron['pos'],'pos':'unknown','tags':pron['tags']+['POS-uncertain'],'reading':pron.get('reading','')+' · 来源词性与另一独立词典记录冲突，保留为未定词性候选'}
 return pron

def cedict_rows():
 out=[]
 for number,line in enumerate((ROOT/'.test-tools/v0313/sources/cedict.txt').read_text().splitlines(),1):
  m=re.fullmatch(r'(\S+) (\S+) \[[^]]+\] /(.*)/',line)
  if m:out.append({'traditional':m[1],'chinese':m[2],'units':m[3].split('/'),'line':line,'number':number})
 return out

def align_concept(record,definitions,cedict):
 sid=record['synset'];d=definitions.get(sid)
 if not d or d['definition']!=record['definition']:raise ValueError('changed or missing PWN concept '+sid)
 proof=next((r for r in cedict if r['chinese']==record['chinese']and record['cedictGloss']in r['units']),None)
 if not proof:raise ValueError('missing exact bilingual evidence '+record['chinese'])
 return {'gloss':proof['chinese'],'tags':[],'topics':[],'semanticGroup':'pwn3:'+sid,'sourceSynset':sid,'sourceSense':d['definition'],'sourceBilingualGloss':record['cedictGloss'],'sourceChineseVariant':'zh-Hans','sourceRecord':stable(proof['line'])+':'+sid,'sourceLine':proof['number'],'reviewStatus':'developer-reviewed-bilingual-alignment-not-independent-language-certification','isPhrase':False,'rankingBasis':'PWN3 lexical sense order and original Count; exact CC-CEDICT concept alignment'}

def build():
 dictionary={c:{'entries':{},'forms':{},'phrases':{},'annotations':{},'senseExclusions':{},'senseLinks':{}}for c in 'abcdefghijklmnopqrstuvwxyz'};ipa={c:{}for c in dictionary};concepts={};lexemes=[];noun_forms={};noun_synsets=collections.defaultdict(list);synset_nouns=collections.defaultdict(list)
 with tarfile.open(ROOT/'.test-tools/v0313/sources/omw-en.tar.xz')as ar:
  for _,e in ET.iterparse(ar.extractfile('omw-en/omw-en.xml'),events=['end']):
   if e.tag=='LexicalEntry':
    l=e.find('Lemma');word=l.get('writtenForm','');pos={'n':'noun','v':'verb','a':'adj','s':'adj','r':'adv'}.get(l.get('partOfSpeech'))
    if valid(word)and pos:
     lexical=[(s.get('synset').removeprefix('omw-en-'),int(s.get('n','0')),int(s.findtext('Count','0')))for s in e.findall('Sense')];lexemes.append((word,pos,lexical))
     if pos=='noun':
      for sid,_,_ in lexical:noun_synsets[word.lower()].append(sid);synset_nouns[sid].append(word.lower())
      for f in e.findall('Form'):
       form=f.get('writtenForm','').lower()
       if valid(form):noun_forms.setdefault(form,[]).append(word.lower())
    e.clear()
   elif e.tag=='Synset':concepts[e.get('id').removeprefix('omw-en-')]={'definition':e.findtext('Definition','')};e.clear()
 # Argument cues are source noun words/co-lemmas from the PWN definition,
 # not generated Chinese, hand-written test-sentence answers or unique WSD.
 fixed=json.loads((ROOT/'docs/v0313/wordlists.json').read_text())['lists'];wanted={w.lower()for v in fixed.values()for w in v};stop=set('something someone thing person time act state way manner one part form sense kind use place case result number position point process'.split())
 for word,pos,senses in lexemes:
  if word.lower()not in wanted or pos!='verb':continue
  notes=[]
  for sid,_,_ in senses:
   cues=set()
   for token in re.findall('[a-z]+',concepts.get(sid,{}).get('definition','').lower()):
    if token in stop or len(token)<3 or token in set('the and but or for from with without this that these those are was were been being have has had not any can may must will would should could some into onto than then its only usually'.split()):continue
    roots=noun_forms.get(token,[token]);valid_roots=[r for r in roots if r in noun_synsets]
    if not valid_roots:continue
    cues.add(token)
    # Do not expand ambiguous noun co-lemmas (or -> Oregon/surgery).
    # The cue must literally occur in the source definition.
   if cues:notes.append({'sourceSynset':sid,'contextCues':sorted(cues),'evidence':'PWN3 literal definition noun tokens and explicit noun forms; function words excluded, candidate evidence only'})
  if notes:dictionary[word[0].lower()]['annotations'][word.lower()]=notes
 # Exact matching definitions are source identities, not fuzzy semantic guesses.
 for word,pos,senses in lexemes:
  if word.lower()not in wanted:continue
  for sid,_,_ in senses:
   definition=concepts.get(sid,{}).get('definition','')
   if definition:dictionary[word[0].lower()]['senseLinks'].setdefault(word.lower(),[]).append({'pos':pos,'sourceSense':definition,'semanticGroup':'pwn3:'+sid,'evidence':'exact PWN3 definition for this same English lemma and POS'})
 negative=json.loads((ROOT/'public/dictionary/v0313-review.json').read_text())['excludedAliases']
 for word,pos,senses in lexemes:
  for sid,_,_ in senses:
   for note in negative:
    if sid==note['sourceSynset']:dictionary[word[0].lower()]['senseExclusions'].setdefault(word.lower(),[]).append({**note,'definition':concepts[sid]['definition']})
 evidence=cedict_rows();alignments=json.loads((ROOT/'scripts/v0314-sense-alignments.json').read_text())['rows'];byid=collections.defaultdict(list)
 for r in alignments:byid[r['synset']].append(align_concept(r,concepts,evidence))
 cm=json.loads((ROOT/'.test-tools/v0313/sources/cedict-source.json').read_text());cedict_url='https://github.com/rhcarvalho/cedict/blob/'+cm['commit']+'/cedict_1_0_ts_utf-8_mdbg.txt'
 for word,pos,senses in lexemes:
  rows=[]
  for sid,order,count in senses:
   for s in byid.get(sid,[]):rows.append({**s,'sourceOrder':order,'taggedCount':count})
  if rows:dictionary[word[0].lower()]['entries'].setdefault(word.lower(),[]).append({'word':word,'pos':pos,'phonetics':[],'source':'CC-CEDICT / PWN3 · reviewed concept alignment','sourceUrl':cedict_url,'license':'CC-BY-SA-4.0 + WordNet-PWN3','senses':rows})
 lexical_ids=collections.defaultdict(set)
 for w,p,senses in lexemes:
  for sid,_,_ in senses:lexical_ids[(w.lower(),p)].add(sid)
 snapshots=json.loads((ROOT/'docs/v0314/wiktionary-snapshots.json').read_text());skipped=[];used={};partial_pronunciations=[];qualified_links=[];
 for word,meta in snapshots['records'].items():
  if 'error'in meta:continue
  name=meta.get('cacheKey')or __import__('urllib.parse',fromlist=['quote']).quote(word,safe='')+'.jsonl';path=(ROOT/'.test-tools/v0314/kaikki-exact'/name)if meta.get('cacheKey')else CACHE/name
  if not path.exists():path=OLD/name
  raw=path.read_bytes()
  if hashlib.sha256(raw).hexdigest()!=meta['sha256']:raise ValueError('snapshot hash mismatch '+word)
  parsed=[json.loads(l)for l in raw.splitlines()]
  # A source gloss that is exactly 'To <linked lemma>.' can use a UNIQUE
  # shared PWN synset. Preserve source qualifier text and word-specific tags;
  # a restriction on learn=teach must never make teach itself nonstandard.
  for entry in parsed:
   if entry.get('lang_code')!='en' or not valid(entry.get('word')):continue
   w=entry['word'].lower();pos=entry.get('pos');bucket=dictionary[w[0]]
   for sense in entry.get('senses',[]):
    for gloss in sense.get('glosses',[]):
     match=re.fullmatch(r'To ([a-z][a-z -]+)\.',gloss)
     if not match or not any(isinstance(link,list)and link and link[0].split('#')[0]==match[1] for link in sense.get('links',[])):continue
     shared=lexical_ids[(w,pos)]&lexical_ids[(match[1],pos)]
     if len(shared)!=1:continue
     sid=next(iter(shared));bucket['senseLinks'].setdefault(w,[]).append({'pos':pos,'sourceSense':gloss,'semanticGroup':'pwn3:'+sid,'evidence':'Exact source linked-lemma gloss and unique shared PWN3 concept'})
     qualifier=sense.get('qualifier','');tags=[tag for token,tag in [('non-standard','nonstandard'),('nonstandard','nonstandard'),('dialects','dialectal'),('archaic','archaic'),('obsolete','obsolete')]if token in qualifier.lower()]
     if tags:
      notes=bucket['annotations'].setdefault(w,[]);note=next((n for n in notes if n['sourceSynset']==sid),None)
      if note is None:note={'sourceSynset':sid,'contextCues':[]};notes.append(note)
      note.update(sourceTags=list(dict.fromkeys(tags)),sourceQualifier=qualifier,qualifierSource=meta['url']);qualified_links.append({'word':w,'pos':pos,'synset':sid,'qualifier':qualifier,'sourceUrl':meta['url']})
  rows,prons=extract_wiktionary(parsed,meta['url'],partial_pronunciations);used[word]={'chineseEntries':len(rows),'pronunciations':len(prons),'sha256':meta['sha256'],'url':meta['url']}
  for e in rows:dictionary[e['word'][0].lower()]['entries'].setdefault(e['word'].lower(),[]).append(e)
  for p in prons:ipa[p['word'][0].lower()].setdefault(p['word'].lower(),[]).append(p)
 # Both Chinese language labels denote English, but are separate upstream
 # subsets. Keep the old Chinese assets intact; extract literal glosses and IPA.
 reference=collections.defaultdict(set)
 for shard in ipa.values():
  for rows in shard.values():
   for p in rows:reference[(p['word'].lower(),p['accent'],p['pos'])].add(p['ipa'])
 for (w,a,p),values in list(reference.items()):reference[(w,a,'*')].update(values)
 pos_conflicts=[];zh_meta=json.loads((ROOT/'docs/v0314/chinese-english-sources.json').read_text());zh_stats=[]
 for meta in zh_meta['sources']:
  if meta.get('error'):continue
  file=SOURCES/meta['file'];h=hashlib.sha256();n=0;chinese_rows=0;ipa_rows=0
  with file.open('rb')as f:
   for line in f:
    h.update(line);raw=json.loads(line);n+=1
    if raw.get('lang_code')!='en' or not valid(raw.get('word')):continue
    url='https://zh.wiktionary.org/wiki/'+__import__('urllib.parse',fromlist=['quote']).quote(raw['word'],safe='');es,ps=extract_chinese_wiktionary(raw,url)
    for e in es:dictionary[e['word'][0].lower()]['entries'].setdefault(e['word'].lower(),[]).append(e);chinese_rows+=1
    for p in ps:
     v=verify_pos_scope(p,reference)
     if v['pos']!=p['pos']:pos_conflicts.append({'word':p['word'],'ipa':p['ipa'],'accent':p['accent'],'originalPOS':p['pos'],'sourceUrl':url})
     ipa[v['word'][0].lower()].setdefault(v['word'].lower(),[]).append(v);ipa_rows+=1
  if h.hexdigest()!=meta['sha256']:raise ValueError('Chinese subset hash mismatch '+meta['file'])
  zh_stats.append({**meta,'englishEntries':n,'chineseRows':chinese_rows,'ipaRows':ipa_rows})
 # Source-authored phrases stay separate. Exact CC-CEDICT units with an
 # explicit infinitival marker require a licensed PWN verb head; no substring
 # translation, no phrase meaning copied onto the base word.
 from build_v0313_cedict import reverse_line
 verb_heads={w.lower()for w,p,_ in lexemes if p=='verb'};all_phrases=set()
 for number,line in enumerate((ROOT/'.test-tools/v0313/sources/cedict.txt').read_text().splitlines(),1):
  for r in reverse_line(line,number):
   word=r['word'];tokens=word.lower().split()
   if not(2<=len(tokens)<=6)or r['pos']!='verb'or tokens[0]not in verb_heads:continue
   e={'word':word,'pos':'verb','phonetics':[],'source':'CC-CEDICT contributors / MDBG · literal phrase gloss','sourceUrl':cedict_url,'license':'CC-BY-SA-4.0','senses':[{'gloss':r['gloss'],'tags':r['tags'],'topics':[],'sourceSense':r['sourceSense'],'semanticGroup':'cedict-phrase:'+r['sourceRecord'],'sourceRecord':r['sourceRecord'],'sourceOrder':r['sourceOrder'],'sourceLine':r['line'],'isPhrase':True,'reviewStatus':'source-literal-phrase-not-independent-language-certification','rankingBasis':'CC-CEDICT original gloss unit order'}]};dictionary[tokens[0][0]]['entries'].setdefault(word.lower(),[]).append(e);all_phrases.add(word.lower())
 for c in dictionary:
  old=json.loads(gzip.decompress((ROOT/f'public/dictionary/v0313-{c}.json.gz').read_bytes()))
  all_phrases.update(w for w in old['entries']if 2<=len(w.split())<=6)
 stop_phrase={'a','an','the','to','of','in','on','at','by','and','or','as','with','for','one','sth','sb','be','is'}
 for phrase in sorted(all_phrases,key=lambda w:(len(w.split()),w)):
  for token in set(phrase.split())-stop_phrase:
   if valid(token):dictionary[token[0]]['phrases'].setdefault(token,[]).append(phrase)
 cmu=(SOURCES/'cmudict.txt').read_bytes();cmuhash=hashlib.sha256(cmu).hexdigest();url='https://github.com/cmusphinx/cmudict/blob/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict';cmu_count=0
 for number,line in enumerate(cmu.decode().splitlines(),1):
  text=line.split('#',1)[0].strip();parts=text.split()
  if len(parts)<2:continue
  word=re.sub(r'\(\d+\)$','',parts[0])
  if not valid(word):continue
  try:transcription=cmu_to_ipa(parts[1:])
  except ValueError as error:skipped.append({'line':number,'word':word,'error':str(error)});continue
  p={'word':word,'pos':'unknown','ipa':transcription,'accent':'us','source':'cmudict','sourceUrl':url,'license':'CMU-BSD-style','tags':['General-American'],'raw':' '.join(parts[1:]),'conversion':'sd-cmu-broad-ipa-v1','sourceRecord':cmuhash+':'+str(number)};ipa[word[0].lower()].setdefault(word.lower(),[]).append(p);cmu_count+=1
 def write_shards(path,payloads):
  result={}
  for c,data in payloads.items():
   raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode();b=gzip.compress(raw,mtime=0);name='v0314-'+c+'.json.gz';(path/name).write_bytes(b);result[name]={'bytes':len(b),'decodedBytes':len(raw),'sha256':hashlib.sha256(b).hexdigest()}
  return result
 manifest={'version':'0.3.14','method':'Exact English Wiktionary Chinese translation concepts and explicit regional sounds; developer-reviewed bilingual/PWN concept alignments; source CMU phonemes converted to broad General American IPA with stress and documented onset boundaries. No IPA generated from spelling, no UK cloning, no inferred inflected readings, no external audio.','sources':{'wiktionary':{'license':'CC-BY-SA-4.0','snapshotIndex':'/docs/v0314/wiktionary-snapshots.json','used':used,'excludedPartialPronunciations':partial_pronunciations,'qualifiedSenseLinks':qualified_links},'zh-wiktionary':{'sources':zh_stats,'posConflicts':pos_conflicts,'method':'English-only Chinese edition subsets; explicit glosses/regions, POS conflicts preserved as unknown rather than a false specific POS'},'cmudict':{'url':'https://github.com/cmusphinx/cmudict/blob/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict','commit':'74790861f652b15e4ac49015a90074ad62a27690','bytes':len(cmu),'sha256':cmuhash,'license':'CMU BSD-style, source license retained','convertedRows':cmu_count,'excluded':skipped},'alignments':{'file':'scripts/v0314-sense-alignments.json','records':len(alignments),'concepts':len(byid),'review':'developer, not independent human'}},'dictionary':write_shards(ROOT/'public/dictionary',dictionary),'ipa':write_shards(ROOT/'public/word-details',ipa)}
 (ROOT/'public/dictionary/v0314-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');(ROOT/'docs/v0314/build-summary.json').write_text(json.dumps({'cmuRows':cmu_count,'excludedCMU':skipped,'bilingualConcepts':len(byid),'linkedHeadwords':sum(len(p['entries'])for p in dictionary.values()),'ipaSpellings':sum(len(p)for p in ipa.values()),'dictionaryBytes':sum(x['bytes']for x in manifest['dictionary'].values()),'ipaBytes':sum(x['bytes']for x in manifest['ipa'].values())},ensure_ascii=False,indent=2)+'\n')
 licenses=ROOT/'public/dictionary/licenses-v0314';licenses.mkdir(exist_ok=True);(licenses/'CMU-LICENSE.txt').write_text('\n'.join(l.rstrip()for l in (SOURCES/'cmu-license.txt').read_text().splitlines())+'\n')
 print(json.dumps(json.loads((ROOT/'docs/v0314/build-summary.json').read_text()),ensure_ascii=False))
if __name__=='__main__':build()
