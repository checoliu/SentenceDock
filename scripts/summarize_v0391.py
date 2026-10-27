"""Reproducible summary of this task's raw local measurements; no invented values."""
import json, hashlib
from pathlib import Path
from summarize_subtitles import browser, load_summary, stats, quality
ROOT=Path(__file__).resolve().parents[1]
def read(name):return json.loads((ROOT/'docs'/name).read_text())
def digest(path):return hashlib.sha256((ROOT/path).read_bytes()).hexdigest()
report={'method':'Own isolated headless Chrome 156, self-authored Canvas 1280x720; real Tesseract and existing Kokoro files; not physical video permission or acoustic measurement. Percentiles nearest-rank. Background tab visibility remains visible in headless; CDP lifecycle separately labeled.',
        'before':browser(read('V0391-browser-before.json')),'after':browser(read('V0391-browser-after.json')),
        'concurrent':load_summary(read('V0391-load.json'))}
for stage in ['before','after']:
 jobs=read('V0391-browser-'+stage+'.json')['data']['jobs']
 report[stage]['workerStages']={k:stats([j['timing'][k] for j in jobs if k in j.get('timing',{})]) for k in ['encodeMs','inferenceMs','transferMs']}
lifecycle=read('V0391-lifecycle.json');report['lifecycle']={'starts':len(lifecycle['rounds']),'clickToReadyMs':stats([r['ms'] for r in lifecycle['rounds']]),'initApiMs':stats([j['ms'] for r in lifecycle['rounds'] for j in r['jobs'] if j['action']=='init']),'hotResumeClickToObservationMs':stats([r['clickToObservationMs'] for r in lifecycle.get('hotResume',[])]),'scenarios':lifecycle['scenarios']}
q=quality(read('V0391-sequences-after.json'));report['sequenceQuality']=q['totals']
old=read('V039-sequences-after.json');new=read('V0391-sequences-after.json')
assert len(old['cases'])==len(new['cases'])
for a,b in zip(old['cases'],new['cases']):
 for key in ['id','kind','frames','expected','pending','finish']:assert a.get(key)==b.get(key),(a['id'],key)
report['controlledPair']={stage:browser(read('V0391-browser-'+stage+'-isolated.json')) for stage in ['before','after']}
report['unchangedProtectedSources']={p:digest(p) for p in ['src/sentence-history.ts','src/subtitle-text.ts'] if (ROOT/p).exists()}
(ROOT/'docs/V0391-PERFORMANCE.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:report[k]['sourceToVisible']['stats'] for k in ['before','after']},indent=2));print(json.dumps(report['sequenceQuality'],ensure_ascii=False))
