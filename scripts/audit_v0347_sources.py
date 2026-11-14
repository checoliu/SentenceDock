"""Offline asset metadata census, not linguistic or license certification."""
import gzip,json,re,hashlib
from pathlib import Path
from collections import Counter,defaultdict
root=Path(__file__).resolve().parents[1]
counts=defaultdict(Counter);seen=defaultdict(set);headwords=defaultdict(set);files=[];glosses=defaultdict(set);ids=defaultdict(set)
cn=lambda x:isinstance(x,str) and bool(re.search('[\u3400-\u9fff]',x))
def load(p):return json.loads(gzip.decompress(p.read_bytes()) if p.suffix=='.gz' else p.read_bytes())
def family(e,p):
 s=str(e.get('sourceUrl') or e.get('source') or '')
 if 'omwn.org' in s or 'Chinese Open WordNet' in s:return 'cow-pwn3'
 if 'cedict' in s.lower():return 'cc-cedict'
 if 'koreader' in s:return 'koreader-compilation'
 if '/dictionary/English/' in s or 'English Wiktionary' in s:return 'en-wiktionary'
 if s=='ewn':return 'ewn'
 if s=='simple':return 'simple-wiktionary'
 if 'zh.wiktionary' in s or not s and p.parent.name=='dictionary':return 'zh-wiktionary-legacy'
 return 'other-or-unspecified:'+s
for folder in ['dictionary','word-details']:
 for p in sorted((root/'public'/folder).iterdir()):
  selected=(folder=='dictionary' and re.fullmatch(r'(?:(?:v03|v0311)-)?[a-z]\.json|v031[34]-[a-z]\.json\.gz|reliable-zh-v0353\.json',p.name)) or(folder=='word-details' and re.fullmatch(r'[a-z]\.json\.gz',p.name))
  if not selected:continue
  data=load(p);entries=data.get('entries',data)
  if isinstance(entries,list):entries={str(i):[e] for i,e in enumerate(entries)}
  n=0
  for k,rows in entries.items():
   if not isinstance(rows,list):continue
   for e in rows:
    if not isinstance(e,dict) or 'word' not in e:continue
    f=family(e,p);c=counts[f];c['entries']+=1;n+=1;headwords[f].add(e['word'])
    for ipa in e.get('pronunciations',e.get('phonetics',[])):c['ipaRecords']+=1
    for s in e.get('senses',[{'gloss':e['gloss'],'sourceRecord':e.get('sourceId')}] if 'gloss' in e else []):
     c['senses']+=1;gloss=s.get('gloss','');definition=s.get('sourceSense') or s.get('definition');record=s.get('sourceRecord') or s.get('id');syn=s.get('sourceSynset') or s.get('semanticGroup')
     c['chineseSenses']+=cn(gloss);c['englishDefinitions']+=bool(definition and re.search('[a-zA-Z]',definition))
     c['sourceRecordOrExtractedId']+=bool(record);c['explicitConceptId']+=bool(syn);c['noConceptId']+=not bool(syn);c['noIndependentRecordId']+=not bool(record)
     key=json.dumps([e['word'],e.get('pos'),gloss,definition,record,syn,s.get('tags'),s.get('topics')],ensure_ascii=False,sort_keys=True)
     c['exactStorageDuplicates']+=key in seen[f];seen[f].add(key)
     if gloss:glosses[(e['word'].lower(),e.get('pos'),gloss)].add(str(syn or definition or record or 'unresolved'))
     if syn:ids[(e['word'].lower(),e.get('pos'),str(syn))].add(str(definition))
  files.append({'file':str(p.relative_to(root)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'entriesInspected':n})
# Standalone IPA inventories are counted separately from embedded sounds.
ipa=[]
for p in sorted((root/'public'/'word-details').glob('v0314-*.json.gz')):
 d=load(p);ipa.append({'bySource':dict(Counter(str(r.get('source','unknown')) for rows in d.values() if isinstance(rows,list) for r in rows if isinstance(r,dict))),'file':str(p.relative_to(root)),'shape':type(d).__name__,'records':sum(len(x) if isinstance(x,list) else 1 for x in d.values()) if isinstance(d,dict) else len(d),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
report={'method':'Physical canonical asset census, excludes derived lexicon-v0315 duplicate index; counts are records, not correctness/unique senses/runtime usage. Explicit concept ID is not validation. Duplicate count includes repeated supplement storage. Chinese text collisions and conflicting English strings are suspicion counts only.','families':{f:{**dict(c),'uniqueHeadwordSpellings':len(headwords[f])} for f,c in sorted(counts.items())},'sameChineseMultipleIdentityBuckets':sum(len(v)>1 for v in glosses.values()),'sameConceptMultipleDefinitionBuckets':sum(len(v)>1 for v in ids.values()),'files':files,'standaloneIPA':ipa,'sourceRights':'Existing notices/manifest and official external-source status reviewed separately in V0347-SOURCE-AUDIT.md'}
(root/'docs/v0347/source-census.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items() if k not in ['files','standaloneIPA']},ensure_ascii=False,indent=2))
