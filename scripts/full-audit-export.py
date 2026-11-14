import json,csv,pathlib,hashlib,collections,statistics,time,sys,resource
csv.field_size_limit(64*1024*1024)
R=pathlib.Path(sys.argv[1]);english_index=json.load(open(R/'english-definition-index.json'));counts=collections.Counter();unique=collections.defaultdict(set);times=[];sentence_counts=collections.Counter();coverage=collections.Counter();goldcoverage=set();started=time.monotonic()
def csvout(name,fields):
 f=open(R/name,'w');w=csv.DictWriter(f,fields,extrasaction='ignore');w.writeheader();return f,w
def line(w,r):w.writerow({k:json.dumps(v,ensure_ascii=False)if isinstance(v,(dict,list))else v for k,v in r.items()})
fields='word lemma surfaceForm queryStatus partOfSpeech posCount senseCount englishDefinitionCount chineseDefinitionCount sourceCount sourceStatus ipaUS ipaUK ipaStatus defaultMeaning defaultMeaningStatus ambiguityCount sentenceTestCount errorCount warningCount reviewStatus'.split();f,w=csvout('02-words.csv',fields)
fs,sw=csvout('05-failures.csv',['errorType','word','source','actual','expected','reproduction','certain','testFile']);fu,uw=csvout('06-suspected-meanings.csv',['word','source','reason','actual','reviewStatus']);fg,gw=csvout('07-source-gaps.csv',['word','source','license','status']);fi,iw=csvout('08-ipa-issues.csv',['word','ipa','issue','certain']);fh,hw=csvout('14-high-risk-words.csv',fields);fq,qw=csvout('15-human-review-queue.csv',['word','source','reason','reviewStatus']);senses=open(R/'03-senses.jsonl','w')
if (R/'sentences.jsonl').exists():
 sf,so=csvout('04-sentences.csv',['caseId','datasets','sentence','targetWord','lemma','gold','actualPOS','actualSense','actualChinese','actualIPA','matchingStatus','firstMeaningStatus','error'])
 for l in open(R/'sentences.jsonl'):
  x=json.loads(l);line(so,x);sentence_counts[x.get('firstMeaningStatus','FAIL_STRUCTURE')]+=1;sentence_counts['status:'+x.get('matchingStatus','UNKNOWN')]+=1;coverage[x['targetWord'].lower()]+=1;counts['sentences']+=1
  if x.get('gold'):goldcoverage.add(x['targetWord'].lower())
  if x.get('firstMeaningStatus')=='FIRST_MEANING_UNSUITABLE':line(sw,{'errorType':'CONTEXT_FIRST_UNSUITABLE','word':x['targetWord'],'actual':x.get('actualChinese'),'expected':x.get('gold'),'reproduction':x['sentence'],'certain':'existing-developer-reference-not-expert','testFile':x['datasets']})
  if x.get('error'):line(sw,{'errorType':'SENTENCE_QUERY_EXCEPTION','word':x['targetWord'],'actual':x['error'],'reproduction':x['sentence'],'certain':True})
 sf.close()
high=set('current plant spring flat train lead hold run record read wind present object live close catch sharp atmosphere use make learn can need journey English American she him whom'.lower().split())
for p in sorted((R/'batches').glob('*.jsonl')):
 for l in open(p):
  x=json.loads(l);word=x['word'];assert word not in unique['words'],word;unique['words'].add(word);counts['processed']+=1;times.append(x['elapsedMs']);counts['query:'+x['queryStatus']]+=1
  if x['queryStatus']=='ERROR':line(sw,{'errorType':'QUERY_EXCEPTION','word':word,'actual':x['error'],'certain':True,'reproduction':word,'testFile':'scripts/full-dictionary-audit.mjs'});line(w,x);continue
  ipa=x.get('ipa',[]);us=[v for v in ipa if v.get('accent')=='us'];uk=[v for v in ipa if v.get('accent')=='gb']
  # Actual dictionaryPronunciations returns an accent-keyed object; preserve all raw metadata.
  for a in ['us','gb']:
   if any(v.get('accent')==a for v in ipa):counts['IPA:'+a]+=1
  counts['IPA:both']+=bool(us and uk);counts['IPA:none']+=not(us or uk);counts['withChinese']+=x['chineseDefinitionCount']>0;counts['withoutChinese']+=x['chineseDefinitionCount']==0
  pos=x['partOfSpeech'];counts['multiPOS']+=len(pos)>1
  english=set(r.get('sourceSense')for r in x['records']if r.get('sourceSense'))
  for root in {word.lower(),*(r['word'].lower()for r in x['records'])}:english.update(english_index.get(root,[]))
  x['englishDefinitionCount']=len(english)
  for definition in english:unique['englishDefinitionWordPairs'].add((word,definition))
  perpos=collections.Counter()
  for rec,e in zip(x['records'],x['evidence']):
   identity=rec['identity'];rid=hashlib.sha256(identity.encode()).hexdigest();unique['sourceRecords'].add(rid);unique['lemmas'].add(rec['word']);unique['posLinks'].add((rec['word'],rec['pos']));perpos[rec['pos']]+=1
   if rec.get('sourceSense'):unique['englishDefinitions'].add((rec['word'],rec['pos'],rec['sourceSense']))
   if rec.get('gloss'):unique['chineseSenses'].add((rec['word'],rec['pos'],rec['gloss'],rid))
   if rec.get('semanticGroup'):unique['semanticGroups'].add((rec['word'],rec['pos'],rec['semanticGroup']))
   counts['sourceRecordOccurrences']+=1;counts['unresolvedOccurrences']+=e['verificationStatus']['identity']=='unresolved'
   if e['verificationStatus']['identity']=='unresolved':unique['unresolvedSourceRecords'].add(rid)
   if rec.get('sourceId'):unique['withSourceId'].add(rid)
   senses.write(json.dumps({'query':word,'sourceIdentity':rid,'raw':rec,'provenance':e,'semanticAudit':'NOT_SEMANTICALLY_VERIFIED'},ensure_ascii=False)+'\n')
   if e['licenseStatus']!='licensed':line(gw,{'word':word,'source':rid,'license':e['contentProvenance']['license'],'status':e['licenseStatus']})
  counts['samePOSMultipleSenses']+=any(n>1 for n in perpos.values())
  seen=collections.Counter((r['pos'],r['gloss'])for r in x['records'])
  for (pos,text),n in seen.items():
   if n>1:counts['sameTextMultipleRecords']+=1;line(uw,{'word':word,'source':pos,'reason':'same Chinese text across distinct records; not proof of equivalent senses','actual':text,'reviewStatus':'NEEDS_HUMAN_REVIEW'})
  for rel in x.get('inflections',[]):unique['forms'].add(json.dumps([word,rel],sort_keys=True));counts['formOccurrences']+=1
  for issue in x['issues']:
   counts[issue['type']]+=1
   if issue['type']=='FAIL_STRUCTURE':line(sw,{'word':word,'errorType':issue['type'],'actual':issue.get('actual'),'source':issue['id'],'certain':True,'reproduction':word})
   else:line(uw,{'word':word,'source':issue['id'],'reason':issue['type'],'actual':issue.get('actual'),'reviewStatus':'NEEDS_HUMAN_REVIEW'})
  counts['slowOver1000ms']+=x['elapsedMs']>1000
  for accent,arr in [('all',ipa)]:
   for item in arr if isinstance(arr,list)else[]:
    unique['ipa'].add(json.dumps(item,sort_keys=True))
    val=item.get('ipa','')if isinstance(item,dict)else str(item)
    if isinstance(item,dict)and not item.get('sourceUrl'):counts['IPA:sourceUnresolved']+=1;line(iw,{'word':word,'ipa':val,'issue':'source URL absent; original record retained','certain':False})
    if isinstance(item,dict)and item.get('accent') not in ['us','gb','unknown']:counts['IPA:badAccent']+=1;line(iw,{'word':word,'ipa':val,'issue':'unexpected accent field','certain':True})
    if ':'in val or "'"in val:counts['IPA:notationReview']+=1;line(iw,{'word':word,'ipa':val,'issue':'ASCII colon/apostrophe; needs provenance-aware notation review, not automatic phoneme error','certain':False})
    if '\ufffd'in val or any(ord(c)<32 for c in val):counts['IPA:invalid']+=1;line(iw,{'word':word,'ipa':val,'issue':'control or replacement character','certain':True})
  row={**x,'posCount':len(pos),'ipaUS':us,'ipaUK':uk,'ipaStatus':'PRESENT'if us or uk else'MISSING','defaultMeaningStatus':'NOT_SEMANTICALLY_VERIFIED','ambiguityCount':len(x['associations']),'sentenceTestCount':coverage[word.lower()],'errorCount':sum(i['type']=='FAIL_STRUCTURE'for i in x['issues']),'warningCount':sum(i['type']!='FAIL_STRUCTURE'for i in x['issues'])}
  line(w,row)
  if word.lower()in high:line(hw,row)
  if word.lower() not in goldcoverage:line(qw,{'word':word,'reason':'NO_GOLD_SENTENCE','reviewStatus':'NOT_SEMANTICALLY_VERIFIED'})
for x in [f,fs,fu,fg,fi,fh,fq,senses]:x.close()
inv=json.load(open(R/'01-inventory.json'));assert counts['processed']==inv['surfaceForms'];assert len(unique['words'])==counts['processed'];times.sort();q=lambda n:times[min(len(times)-1,int(len(times)*n))] if times else None
stats={'counts':dict(counts),'unique':{k:len(v)for k,v in unique.items()},'sentenceStates':dict(sentence_counts),'wordsWithStoredReference':len(goldcoverage),'wordSentenceCoverage':len(set(coverage)&{w.lower()for w in unique['words']}),'meaningTruth':'No full-lexicon semantic gold; structure is not translation correctness.'}
(R/'09-coverage.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2))
(R/'10-performance.json').write_text(json.dumps({'queryMs':{'n':len(times),'mean':statistics.mean(times),'p50':q(.5),'p95':q(.95),'p99':q(.99),'max':max(times)},'scope':'One sequential full traversal, mixed cache state, not full cold audit. Browser work may overlap; no speedup claim.','checkpoint':json.load(open(R/'checkpoint.json')),'exportPeakRSSBytes':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss*(1 if sys.platform=='darwin'else 1024)},indent=2))
print(json.dumps({'processed':counts['processed'],'uniqueSources':len(unique['sourceRecords']),'sentences':counts['sentences'],'elapsedExport':time.monotonic()-started}))
