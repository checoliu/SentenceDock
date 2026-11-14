from pathlib import Path
import json,gzip,hashlib,subprocess,re,math,shutil
R=Path('.');out=R/'docs/v0352';out.mkdir(exist_ok=True)
def j(p):
 b=Path(p).read_bytes();return json.loads(gzip.decompress(b) if str(p).endswith('.gz') else b)
def sha(b):return hashlib.sha256(b).hexdigest()
base='d73b9ac4c1808d2af1aad3971bff9e83a8dd6526'
blobs=subprocess.check_output(['git','ls-tree','-r',base,'src'],text=True).splitlines()
for line in blobs:
 meta,path=line.split('\t');assert subprocess.check_output(['git','hash-object','.test-tools/v0347/baseline/'+path],text=True).strip()==meta.split()[2],path
assert not subprocess.check_output(['git','diff',base,'--name-only','--','public'],text=True).strip()
original=json.loads(subprocess.check_output(['git','show',base+':package.json']));current=j('package.json')
for key in ['dependencies','devDependencies','overrides']:assert original[key]==current[key],key
before=j('docs/v0346/browser.json.gz');audio=j('.test-tools/v0352/audio-browser/after-audio.json');assert audio['pass']
b={(s['id'],s['voice']):s['digest'] for s in before['samples']};a={(s['id'],s['voice']):s['digest'] for s in audio['samples']};assert len(b)==len(a)==44 and b==a
assert all(not audio[k] for k in ['errors','external','consoleErrors','resourceErrors'])
assert all(not r['newJobs'] for r in audio['memoryReplays']) and not audio['replay']['newJobs'] and not audio['reload']['newJobs']
perf=j('.test-tools/v0352/performance.json');stability=j('.test-tools/v0352/stability/after/stability.json');sources=j('.test-tools/v0351/browser/report.json');experience=j('.test-tools/v0352/browser/after-audio.json');assert all(x['pass'] for x in [perf,stability,sources,experience])
log=Path('.test-tools/v0352/tests.log').read_text();assert re.search(r'Tests\s+1356 passed \(1356\)',log) and 'FAIL ' not in log
assert 'error TS' not in Path('.test-tools/v0352/typecheck.log').read_text();assert 'built in' in Path('.test-tools/v0352/build.log').read_text()
lex=j('.test-tools/v0347/lexicon/comparison.json');assert lex['universe']==10890 and lex['fixed']==500 and lex['projected']==645 and not lex['changed']
freeze=j('docs/v0351/code-freeze.json');allowed={'src/context-selection.ts','src/components/SourcesSettings.tsx','src/dictionary-references.ts'};changed=[p for p,h in freeze.items() if sha(Path(p).read_bytes())!=h];assert set(changed)==allowed
for name in ['check','blind']:
 old=j('.test-tools/v0350/check-output.json.gz' if name=='check' else '.test-tools/v0352/blind-output.json.gz');new=j('.test-tools/v0352/'+name+'-final-output.json.gz')
 for phase in ['before','after']:
  for o,n in zip(old['sets'][phase],new['sets'][phase]):
   for field in ['first','concepts','ipa','routes','invariants','match','candidatePOS','id','word','sentence']:assert o[field]==n[field],(name,phase,n['id'],field)
assert sha(Path('docs/v0352/independent-gold.json').read_bytes())=='517734a3b488866517843a1028af0b7c79c0101c07f18a9f415ee1a4c6f40f68'
for name in ['tests','typecheck','build','review-red','review-green','blind','check-final','blind-final','audio-browser','stability','sources-final','sources-citation']:
 p=Path('.test-tools/v0352')/(name+'.log')
 if p.exists():(out/(name+'.log')).write_text(p.read_text().rstrip()+'\n')
for source,name in [('.test-tools/v0352/audio-browser/after-audio.json','browser.json.gz'),('.test-tools/v0352/browser/after-audio.json','experience.json.gz'),('.test-tools/v0351/browser/report.json','sources.json.gz'),('.test-tools/v0352/check-final-output.json.gz','check-final-output.json.gz'),('.test-tools/v0352/blind-final-output.json.gz','blind-final-output.json.gz')]:
 p=Path(source);(out/name).write_bytes(p.read_bytes() if str(p).endswith('.gz') else gzip.compress(p.read_bytes()))
shutil.copy2('.test-tools/v0352/stability/after/stability.json',out/'stability.json');shutil.copy2('.test-tools/v0352/performance.json',out/'performance.json');shutil.copy2('.test-tools/v0347/lexicon/comparison.json',out/'neutral-comparison.json')
shots=out/'screenshots';shots.mkdir(exist_ok=True)
for name in ['full-320.png','full-390.png','full-1440.png','native-pip.png','subtitle.png','zoom200.png']:
 p=Path('.test-tools/v0352/audio-browser/screenshots')/name
 assert p.exists(),p;shutil.copy2(p,shots/name)
for p,name in [('.test-tools/v0349/browser/before-flat.png','before-flat-1440.png'),('.test-tools/v0349/browser/after-flat.png','after-flat-1440.png'),('.test-tools/v0351/browser/sources-390.png','sources-390.png'),('.test-tools/v0351/browser/hold-citation-320.png','hold-citation-320.png'),('.test-tools/v0351/browser/card-390.png','atmosphere-390.png')]:shutil.copy2(p,shots/name)
verification=dict(baseline=base,archiveSourceBlobsVerified=len(blobs),rawQueries=10890,fixedWords=500,historicWords=517,neutralProjections=645,rawAndNeutralChanged=0,pcmCompared=44,pcmChanged=0,unitTests=1356,unitFailures=0,originalAssetsChanged=False,dependenciesChanged=False,semanticQualityPassed=False,newHoldoutFirstImproved=False,postFreezeMetadataFixes=changed,finalSourceHashes={p:sha(Path(p).read_bytes()) for p in freeze},headBeforeFinalCommit=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),screenshotCount=len(list(shots.glob('*.png'))))
(out/'verification.json').write_text(json.dumps(verification,ensure_ascii=False,indent=2)+'\n');print(json.dumps(verification,ensure_ascii=False,indent=2))
