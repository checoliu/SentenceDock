"""Summarize raw V039 measurements. Percentiles are nearest-rank; no semantic model scoring."""
import json, math, re
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1]
def load(name):return json.loads((ROOT/'docs'/name).read_text())
def save(name,value):(ROOT/'docs'/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def key(s):return re.sub(r'\s+',' ',re.sub(r"[^a-z0-9' ]",' ',s.lower())).strip()
def stats(values):
 s=sorted(values)
 return {'n':len(s),'p50':s[math.ceil(len(s)*.5)-1] if s else None,'p95':s[math.ceil(len(s)*.95)-1] if s else None,'max':s[-1] if s else None}
def quality(d):
 totals=Counter({k:0 for k in ['expectedComplete','restoredComplete','missingComplete','exactDuplicate','spacingVariantDuplicate','correctCompleteInputAlteredByAddedWords','unwantedFragment','staleResult','wrongMerge','wordBoundaryError','otherUnexpected']});cases=[]
 for c in d['cases']:
  expected=Counter(c['expected']);actual=Counter(c['actual']);refs=c['expected']+c.get('pending',[])
  totals['expectedComplete']+=len(c['expected']);totals['restoredComplete']+=sum((expected&actual).values());totals['missingComplete']+=sum((expected-actual).values())
  totals['exactDuplicate']+=sum(max(0,n-expected[t]) for t,n in actual.items() if t in expected)
  compact=lambda items:Counter(key(t).replace(' ','') for t in items)
  totals['spacingVariantDuplicate']+=sum(max(0,n-compact(c['expected'])[t]) for t,n in compact(c['actual']).items() if t in compact(c['expected']))
  unwanted=list((Counter(c['actual']+c['pendingActual'])-Counter(refs)).elements());reasons=[]
  for t in unwanted:
   contained=sum(bool(key(x)) and key(x) in key(t) for x in refs)
   if contained>=2:totals['wrongMerge']+=1
   elif c['kind']=='noise' or any(key(t) in key(x) for x in refs):totals['unwantedFragment']+=1
   elif c['kind']=='out-of-order':totals['staleResult']+=1
   elif c['kind']=='word-split':totals['wordBoundaryError']+=1
   else:totals['otherUnexpected']+=1
  if expected-actual:reasons.append({'missingComplete':list((expected-actual).elements())})
  if actual-expected:reasons.append({'unexpectedComplete':list((actual-expected).elements())})
  if Counter(c['pendingActual'])!=Counter(c.get('pending',[])):reasons.append({'expectedPending':c.get('pending',[]),'actualPending':c['pendingActual']})
  if not c['passed'] and not reasons:reasons.append({'reason':'Chronological output order differs'})
  full_inputs=[ref for ref in c['expected'] if any(ref in f['raw'] for f in c['frames'])]
  totals['correctCompleteInputAlteredByAddedWords']+=sum(ref not in c['actual'] and any(ref in output and output!=ref for output in c['actual']) for ref in set(full_inputs))
  cases.append({**c,'failureReasons':reasons})
 totals['groups']=len(cases);totals['groupsPassed']=sum(c['passed'] for c in cases)
 return {'totals':dict(totals),'cases':cases}
def browser(d):
 jobs=d['data']['jobs'];ocr=[j for j in jobs if j['action']=='recognize'];allocr=[j for j in jobs if j['action']!='init'];data=d['data'];latencies=[]
 expected={'We preserve the forest.','Children are running beside the river.','Small discoveries make learning enjoyable.','We meet again.','A second scene begins.'}
 for sample in data['samples']:
  scenes=[s for s in data['scenes'] if s['text']==sample['text'] and s['at']<=sample['at']]
  if scenes and sample['text'] in expected:latencies.append({'text':sample['text'],'ms':sample['at']-scenes[-1]['at']})
 profiles=[s for rows in data.get('captureProfiles',[]) for s in rows]
 text=[s for h in data.get('textProfiles',[]) for s in h['samples']]
 ui=[]
 for sample in data['samples']:
  earlier=[a for a in data.get('assembly',[]) if a['at']<=sample['at']]
  if earlier:ui.append({'text':sample['text'],'ms':sample['at']-earlier[-1]['at'],'method':'last observation dispatch to new-row rAF; includes assembly, React scheduling and paint opportunity, not isolated render CPU'})
 spans=lambda entries: max(.001,(max(j['at']+j['ms'] for j in entries)-min(j['at'] for j in entries))/1000) if entries else 0
 sample_rate=((len(profiles)-1)/((profiles[-1]['at']-profiles[0]['at'])/1000) if len(profiles)>1 else (len(ocr)-1)/((ocr[-1]['at']-ocr[0]['at'])/1000))
 app_errors=[e for e in d['errors'] if not re.fullmatch(r'Estimating resolution as \d+',e)]
 return {'visibleRows':d['rows'],'referenceUniqueComplete':7,'exactRecoveredUnique':sum(t in d['rows'] for t in expected),'sampleRateHz':sample_rate,'cropOcrCalls':len(ocr),'locateCalls':sum(j['action']=='locate' for j in jobs),'actualOcrCallsPerSecond':len(allocr)/spans(allocr),'cropOcrCallsPerSecond':len(ocr)/spans(ocr),'cropOcrMs':stats([j['ms'] for j in ocr]),'locateMs':stats([j['ms'] for j in jobs if j['action']=='locate']),'initMs':stats([j['ms'] for j in jobs if j['action']=='init']),'captureStages':{k:stats([x[k] for x in profiles]) for k in ['cropMs','locateMs','ocrMs','totalMs']},'pixelReuse':sum(x['reused'] for x in profiles),'frameCount':len(profiles) if profiles else len(ocr),'textStages':{k:stats([s[k] for s in text if s.get(k) is not None]) for k in ['normalizeMs','dedupeMs','assemblyMs','totalMs','stableWaitMs']},'dispatchToRaf':{'stats':stats([x['ms'] for x in ui]),'samples':ui},'sourceToVisible':{'denominator':len(latencies),'stats':stats([x['ms'] for x in latencies]),'samples':latencies,'excludes':'Two cross-screen sentences have OCR I/pipe errors; fragment g is not a valid reference; first display only.'},'longTasksMs':stats(data['longTasks']),'rssMiB':stats([x['rssMiB'] for x in d['resources']]),'cpuPercent':stats([x['cpuPercent'] for x in d['resources']]),'applicationErrors':app_errors,'runtimeDiagnosticCount':len(d.get('runtimeDiagnostics',[]))+len(d['errors'])-len(app_errors),'blocked':d['blocked']}
def load_summary(d):
 stages={}
 for phase in ['kokoro-only','ocr-only','ocr-kokoro','long-run']:
  samples=[x for x in d['resources'] if x['phase']==phase]
  speech=[x for x in d['speech'] if x['phase']==phase]
  stages[phase]={'rssMiB':stats([x['rssMiB'] for x in samples]),'cpuPercent':stats([x['cpuPercent'] for x in samples]),'speech':{kind:{'clickToStartMs':stats([x['clickToStartMs'] for x in speech if x['kind']==kind]),'matchingInferenceJobs':sum(x['newInference'] for x in speech if x['kind']==kind)} for kind in ['new','memory']}}
  if d.get('final'):
   origin=d['final']['timeOrigin'];marks=d['phases'];mark=next((m for m in marks if m['name']==phase),None)
   if mark:
    stop=next((m['at'] for m in marks if m['at']>mark['at']),d['finishedAt']);jobs=[j for j in d['final']['data']['jobs'] if j['action']=='recognize' and mark['at']<=origin+j['at']<=stop]
    stages[phase]['ocrMs']=stats([j['ms'] for j in jobs]);stages[phase]['cropOcrCalls']=len(jobs);stages[phase]['cropOcrCallsPerSecond']=len(jobs)/((stop-mark['at'])/1000)
 return {'stages':stages,'speechSamples':len(d['speech']),'localModelRoutes':d['localModelRoutes'],'blocked':d['blocked'],'errors':d['errors'],'durationMs':d['longDurationMs'],'finalRows':len(d['final']['rows']),'maxCaptureProfile':max(map(len,d['final']['capture'])),'maxTrace':max(len(h['trace']) for h in d['final']['text']),'maxTextProfile':max(len(h['samples']) for h in d['final']['text']),'finalHeapMiB':d['final']['heap']/1048576,'acoustic':{'verified':False,'samples':0,'reason':'No microphone or system audio; only AudioBufferSource.start scheduling.'}}
if __name__=='__main__':
 before=load('V039-sequences-before.json');after=load('V039-sequences-after.json')
 assert [c['id'] for c in before['cases']]==[c['id'] for c in after['cases']], 'Case sets must match'
 for left,right in zip(before['cases'],after['cases']):
  for field in ['kind','frames','expected','pending','finish']:assert left.get(field)==right.get(field),(left['id'],field,'reference changed')
 q={'before':quality(before),'after':quality(after)};save('V039-QUALITY.json',q)
 perf={stage:browser(load('V039-browser-'+stage+'.json')) for stage in ['before','after']};perf['concurrent']=load_summary(load('V039-load.json'));save('V039-PERFORMANCE.json',perf)
 print(json.dumps({stage:q[stage]['totals'] for stage in q},ensure_ascii=False,indent=2));print(json.dumps({s:{k:perf[s][k] for k in ['sampleRateHz','cropOcrCalls','locateCalls','pixelReuse','sourceToVisible']} for s in ['before','after']},ensure_ascii=False,indent=2))
