"""Reproduce V0392 report from preserved raw measurements; nearest-rank percentiles."""
from summarize_subtitles import load, save, stats, browser, quality, load_summary

def timings(d):
    jobs=d['data']['jobs']
    return {
        'sourcePixelReadMs':stats([j['timing']['transferMs'] for j in jobs if 'transferMs' in j.get('timing',{})]),
        'workerPngEncodeMs':stats([j['timing']['encodeMs'] for j in jobs if 'encodeMs' in j.get('timing',{})]),
        'tesseractCallMs':stats([j['timing']['inferenceMs'] for j in jobs if 'inferenceMs' in j.get('timing',{})]),
        'modelStageMs':{name:stats([j['timing']['stages'][name]['endMs']-j['timing']['stages'][name]['startMs'] for j in jobs if name in j.get('timing',{}).get('stages',{})]) for name in ['loading tesseract core','initializing tesseract','loading language traineddata','initializing api']},
        'unmeasured':['WASM-internal queue wait','Physical display response','Physical acoustic first sound'],
    }

before=load('V0391-sequences-after.json');after=load('V0392-sequences-after.json')
assert [c['id'] for c in before['cases']]==[c['id'] for c in after['cases']]
for left,right in zip(before['cases'],after['cases']):
    for field in ['kind','frames','expected','pending','finish']:
        assert left.get(field)==right.get(field),(left['id'],field)
q={'reference':'Unchanged V0391/V039 input frames, times and reference answers','before':quality(before),'after':quality(after)}
save('V0392-QUALITY.json',q)
p={stage:{**browser(load('V0392-browser-'+stage+'-isolated.json')),'workerBreakdown':timings(load('V0392-browser-'+stage+'-isolated.json'))} for stage in ['before','after']}
p['environment']={'hardware':'Apple M4, 16 GiB unified memory','browser':'Chrome 156.0.8078.48, owned headless contexts','source':'1280x720 original Canvas captureStream(5); real Tesseract 7; serial baseline/final runs','baseline':'016e13d3a51922c6bdc8548953c0344db1ae0525','cpu':'Sum of owned Chrome process tree %CPU; 100% approximately one core, not whole-machine usage','memory':'Summed process RSS, shared pages may be counted more than once; not private unified-memory allocation','percentiles':'Nearest-rank; small samples are not a population guarantee'}
p['concurrent']=load_summary(load('V0392-load.json'))
life=load('V0392-lifecycle.json')
p['lifecycle']={'starts':len(life['rounds']),'clickToReadyMs':stats([x['ms'] for x in life['rounds']]),'firstClickToReadyMs':life['rounds'][0]['ms'],'hotResumeClickToObservationMs':stats([x['clickToObservationMs'] for x in life['hotResume']]),'model503':next(x for x in life['scenarios'] if x['name']=='model 503')}
for stage in ['before','after']:
    data=load('V0392-page-frames-'+stage+'.json')
    p[stage]['wholePageFrames']={'method':data['method'],'expectedText':'She went to the hospital.','layouts':len(data['samples']),'correct':sum(s['states'][0].get('text')=='She went to the hospital.' for s in data['samples']),'samples':[{'size':s['size'],'text':s['states'][0].get('text'),'region':s['states'][0].get('region'),'locked':s['states'][0].get('trackingNotice')} for s in data['samples']]}
save('V0392-PERFORMANCE.json',p)
print('Quality:',q['after']['totals'])
for stage in ['before','after']:
    print(stage,{k:p[stage][k] for k in ['sourceToVisible','sampleRateHz','actualOcrCallsPerSecond','rssMiB','cpuPercent','wholePageFrames']})
print('Lifecycle:',p['lifecycle'])
