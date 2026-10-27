"""Summarize recorded local fixture evidence; no models, browser or data mutation."""
import json,math
from pathlib import Path

def stats(xs):
 xs=sorted(x for x in xs if isinstance(x,(int,float)))
 return {'n':len(xs),**({k:round(xs[max(0,math.ceil(len(xs)*p)-1)],3) for k,p in [('p50',.5),('p95',.95),('max',1)]} if xs else {})}
refs=['We preserve the forest.','Children are running beside the river.','Small discoveries make learning enjoyable.','I never thought we would meet again.','I really wanted to tell you the truth.','We meet again.','A second scene begins.']
def summarize(stage):
 r=json.loads(Path('docs/V0310-browser-'+stage+'.json').read_text());d=r['data'];prof=sum(d['captureProfiles'],[]);jobs=d['jobs'];duration=(max(j['at']+j['ms'] for j in jobs)-min(j['at'] for j in jobs))/1000
 samples=d['samples'];latencies=[];pip=[]
 for text in refs:
  scene=next((s for s in d['scenes'] if s['text']==text),None)
  if not scene:continue
  sample=next((s for s in samples if s['text']==text and s['at']>=scene['at']),None)
  if sample:latencies.append({'text':text,'ms':sample['at']-scene['at']})
  sample=next((s for s in d.get('pipFrames',[]) if text in (s.get('text')or'') and s['at']>=scene['at']),None)
  if sample:pip.append({'text':text,'ms':sample['at']-scene['at']})
 tp=sum((t['samples'] for t in d['textProfiles']),[])
 return {'visibleRows':r['rows'],'referenceUniqueComplete':len(refs),'exactRecoveredUnique':len(set(r['rows'])&set(refs)),'durationSeconds':round(duration,3),'captureSamples':len(prof),'sampleRateHz':round(len(prof)/duration,3),'cropCalls':len([j for j in jobs if j['action']=='recognize']),'locateCalls':len([j for j in jobs if j['action']=='locate']),'ocrThroughputHz':round(len([j for j in jobs if j['action']!='init'])/duration,3),'modelInitMs':stats([j['ms'] for j in jobs if j['action']=='init']),'cropMs':stats([p['cropMs'] for p in prof]),'cropOcrMs':stats([j['ms'] for j in jobs if j['action']=='recognize']),'locateMs':stats([j['ms'] for j in jobs if j['action']=='locate']),'stableWaitMs':stats([p.get('stableWaitMs') for p in tp]),'assemblyMs':stats([p['assemblyMs'] for p in tp]),'dedupeMs':stats([p['dedupeMs'] for p in tp]),'exactMainUiMs':stats([s['ms'] for s in latencies]),'exactMainUiSamples':latencies,'exactPipDomMs':stats([s['ms'] for s in pip]),'cpuPercent':stats([s['cpuPercent'] for s in r['resources']]),'rssMiB':stats([s['rssMiB'] for s in r['resources']]),'longTasksMs':stats(d['longTasks']),'errors':r['errors'],'blocked':r['blocked']}
out={'method':'Nearest-rank p50/p95. Real local Canvas(5fps) -> browser crop -> Tesseract -> existing assembly -> React MutationObserver+rAF. Main latency uses only 5 exact recoveries; two wrong sentences remain excluded and reported. PiP DOM timing is not native paint or physical display. Process-tree ps/RSS is not exclusive memory. Tests sequential, not exclusive-device lab conditions.','before':summarize('before'),'after':summarize('after')}
f=Path('docs/V0310-load.json')
if f.exists():
 r=json.loads(f.read_text());load={'failure':r.get('failure'),'speech':{},'resources':{},'documentPip':r.get('documentPip'),'blocked':r['blocked'],'errors':r['errors']}
 for phase in ['kokoro-only','ocr-only','model-setup','ocr-kokoro','long-run']:
  res=[s for s in r['resources'] if s['phase']==phase]
  if res:load['resources'][phase]={'cpuPercent':stats([s['cpuPercent'] for s in res]),'rssMiB':stats([s['rssMiB'] for s in res])}
 for phase in ['kokoro-only','ocr-kokoro']:
  for kind in ['new','memory']:
   rows=[s for s in r['speech'] if s['phase']==phase and s['kind']==kind]
   load['speech'][phase+'-'+kind]={'clickToAudioBufferStartMs':stats([s['clickToStartMs'] for s in rows]),'newInferences':sum(s['newInference'] for s in rows),'voices':sorted(set(s['voice'] for s in rows))}
 if 'final' in r:
  final=r['final'];load['longRun']={'durationMs':r['longDurationMs'],'rows':len(final['rows']),'heapMiB':final['heap']/1024/1024,'ocrProfile':list(map(len,final['capture'])),'historyTrace':[len(t['trace']) for t in final['text']],'textProfile':[len(t['samples']) for t in final['text']]}
 out['load']=load
Path('docs/V0310-PERFORMANCE.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:{m:v[m] for m in ['exactRecoveredUnique','exactMainUiMs','exactPipDomMs','sampleRateHz','ocrThroughputHz','cpuPercent','rssMiB']} for k,v in out.items() if k in ['before','after']},ensure_ascii=False,indent=2))
