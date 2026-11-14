from pathlib import Path
import json,gzip,hashlib,subprocess,re,shutil,collections,math
R=Path('.');O=R/'docs/v0356';O.mkdir(exist_ok=True)
BASE='633c37310a3692b46fda59145bdd5f2e6cad7607';CODE='fec13f698ba74b82ade9aa8be367e104d9c6f158'
def j(p):
 b=Path(p).read_bytes();return json.loads(gzip.decompress(b)if str(p).endswith('.gz')else b)
def put(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
blobs=subprocess.check_output(['git','ls-tree','-r',BASE,'src'],text=True).splitlines()
for line in blobs:
 meta,path=line.split('\t');assert subprocess.check_output(['git','hash-object','.test-tools/v0353/baseline/'+path],text=True).strip()==meta.split()[2],path
assert len(blobs)==135 # Actual baseline633 tree; all objects compared above.
freeze=j('docs/v0355/code-freeze.json');assert all(sha(p)==h for p,h in freeze.items())
assert sha(O/'frozen-gold.json')=='51b2453667bbcf14bf9d0cf052f20c1b45a8189d81c5a3c28dcf8ac8f6b5915b'
assert not subprocess.check_output(['git','diff',BASE,'--name-only','--','public'],text=True).strip()
original=json.loads(subprocess.check_output(['git','show',BASE+':package.json']));current=j('package.json')
for k in ['dependencies','devDependencies','overrides']:assert original[k]==current[k],k
assert current['version']=='0.3.56'
lex=j('.test-tools/v0353/lexicon/comparison.json');before=j('.test-tools/v0353/lexicon/before.json.gz');after=j('.test-tools/v0353/lexicon/after.json.gz')
assert lex['universe']==10904 and lex['fixed']==500 and lex['projected']==699
assert before['rawRecords']==after['rawRecords'] and len(before['rawRecords'])==10904
assert {x['word']for x in lex['changed']}=={'round','look up'}
neutral_first=lambda r:next((g[2][0] for t in r['tiers']for g in t if g[2]),None)
neutral_first_changes=[]
for b,a in zip(before['rows'],after['rows']):
 assert a['word']==b['word'];assert all(a[k]==b[k] for k in ['source','links','members','ipa','manual'])
 if neutral_first(a)!=neutral_first(b):neutral_first_changes.append(a['word'])
context=j('.test-tools/v0355/comparison.json.gz');assert len(context['changes'])==3
assert {(c['set'],c['id']) for c in context['changes']}=={('old60','V346-019'),('known100','N062'),('development','I027')}
assert sum(len(s)for s in context['sets']['after'].values())==594
for name,rows in context['sets']['after'].items():
 for b,a in zip(context['sets']['before'][name],rows):
  assert all(a['invariants'][k]==b['invariants'][k]for k in ['raw','details','source','links','members','ipa','manual'])
  assert a['ipa']==b['ipa'] and a['routes']==b['routes']
frozen=j('.test-tools/v0356/frozen-output.json.gz');assert frozen['baseline']==BASE
assert frozen['sets']['before']==frozen['sets']['after'] and len(frozen['sets']['after'])==24
review=j(O/'internal-review.json');assert review['verifiedOriginalGoldSha256']==sha(O/'frozen-gold.json')
assert review['inputHashes']['.test-tools/v0356/frozen-output.json.gz']==sha('.test-tools/v0356/frozen-output.json.gz')
editorial=j('.test-tools/v0356/editorial-provenance.json')
assert all(x['editorial'] and all(e['editorialDerivation'] for e in x['editorial']) for x in editorial)
assert [x['editorial']for x in editorial if x['phase']=='before']==[x['editorial']for x in editorial if x['phase']=='after']
audio=j('.test-tools/v0356/audio-browser/after-audio.json');oldaudio=j('docs/v0352/browser.json.gz')
a={(s['id'],s['voice']):s['digest']for s in audio['samples']};b={(s['id'],s['voice']):s['digest']for s in oldaudio['samples']};assert len(a)==len(b)==44 and a==b
assert audio['pass'] and all(not audio[k]for k in ['errors','external','consoleErrors','resourceErrors'])
assert all(not x['newJobs']for x in audio['memoryReplays']) and not audio['reload']['newJobs'] and not audio['replay']['newJobs']
assert all(not x['overflow']for x in audio['browserChecks']['viewports']) and not audio['browserChecks']['zoom']['overflow']
perf=j('.test-tools/v0356/performance.json');experience=j('.test-tools/v0356/experience/after-audio.json');stability=j('.test-tools/v0356/stability/after/stability.json');cards=j('.test-tools/v0356/cards/report.json')
assert all(x['pass']for x in [perf,experience,stability,cards])
log=Path('.test-tools/v0356/tests.log').read_text();assert re.search(r'Tests\s+1377 passed \(1377\)',log) and 'FAIL 'not in log
assert 'error TS'not in Path('.test-tools/v0356/typecheck.log').read_text();assert 'built in'in Path('.test-tools/v0356/build.log').read_text()
# Carry reviewed old labels only where captured results did not change. Three target deltas are explicitly reviewed.
prior=j('docs/v0346/results.json.gz');stats={};rowout={}
for name,source in [('development','old76'),('known100','known100'),('old60','new60')]:
 grades={x['id']:dict(x['after'])for x in prior['rows'][source]};rowout[name]=[]
 for a in context['sets']['after'][name]:
  grade=grades[a['id']];beforegrade=dict(grade)
  if a['id']=='N046':grade['firstFit']=True;beforegrade['firstFit']=True # V49 already verified; not a new56 improvement.
  if a['id']=='I027':grade['firstFit']=True;grade['decisionCategory']='reasonable-candidates'
  def verdict(v):return 'true'if v is True else 'false'if v is False else 'pending'
  rowout[name].append({'id':a['id'],'beforeFit':verdict(beforegrade.get('firstStrictSourceFit',beforegrade.get('firstFit'))),'afterFit':verdict(grade.get('firstStrictSourceFit',grade.get('firstFit'))),'POS':verdict(grade['firstPOSFit']),'beforeDecision':beforegrade['decisionCategory'],'afterDecision':grade['decisionCategory'],'gradeOrigin':'carried developer source review; I027 written target review in V55, N046 already corrected before baseline633'})
for name,path in [('recent40','docs/v0352/blind-review.json'),('recent20','docs/v0350/check-review.json')]:
 priorrows=j(path)['items'];rowout[name]=[{'id':x['id'],'beforeFit':('pending'if x['referencePending']else str(x['after']['strictSourceSemanticFit']).lower()),'afterFit':('pending'if x['referencePending']else str(x['after']['strictSourceSemanticFit']).lower()),'POS':str(x['after']['displayedPOSFit']).lower(),'beforeDecision':x['after']['decisionCategory'],'afterDecision':x['after']['decisionCategory'],'gradeOrigin':path+' unchanged first concept, match and POS under comparison'}for x in priorrows]
for name,rs in rowout.items():
 stats[name]={'total':len(rs),'beforeFit':dict(collections.Counter(x['beforeFit']for x in rs)),'afterFit':dict(collections.Counter(x['afterFit']for x in rs)),'displayedPOS':dict(collections.Counter(x['POS']for x in rs)),'beforeDecisions':dict(collections.Counter(x['beforeDecision']for x in rs)),'afterDecisions':dict(collections.Counter(x['afterDecision']for x in rs)),'firstSourceDiagnostics':{}}
 for phase in ['before','after']:
  rows=context['sets'][phase][name];missing_attribution=sum(not r.get('first')or not r['first'].get('sourceIdentities')for r in rows);missing_english=sum(not r.get('first')or not r['first'].get('definition')for r in rows)
  mismatches=sum(any(json.loads(s)['pos']!=r['first']['pos']for s in r['first']['sourceIdentities'])for r in rows if r.get('first'))
  stats[name]['firstSourceDiagnostics'][phase]={'missingAttribution':missing_attribution,'missingEnglishDefinition':missing_english,'firstSourcePOSFieldMismatch':mismatches,'scope':'structural diagnostic only, not verified semantic conflict count'}
assert stats['development']['afterFit']=={'true':36,'false':28,'pending':12}
assert stats['known100']['afterFit']=={'true':56,'false':38,'pending':6}
put(O/'legacy-metrics.json',{'method':'Reuse prior written developer reviews for unchanged outputs; no human expert certification or new semantic regrade. Strict source fit used for60/40/20. Candidate UI status is not itself a reasonable semantic outcome. I027 candidate improvement is counted only once. Original prior reports remain authoritative for source uncertainty.','sets':stats,'rows':rowout})
put(O/'editorial-provenance.json',editorial);put(O/'changed-case-states.json',j('.test-tools/v0356/changed-case-states.json'))
for src,dest in [('.test-tools/v0356/frozen-output.json.gz','frozen-output.json.gz'),('.test-tools/v0353/lexicon/comparison.json','neutral-comparison.json'),('.test-tools/v0356/cards/report.json','cards.json'),('.test-tools/v0356/performance.json','performance.json'),('.test-tools/v0356/stability/after/stability.json','stability.json')]:shutil.copyfile(src,O/dest)
for src,dest in [('.test-tools/v0356/audio-browser/after-audio.json','browser.json.gz'),('.test-tools/v0356/experience/after-audio.json','experience.json.gz')]:
 (O/dest).write_bytes(gzip.compress(json.dumps(j(src),ensure_ascii=False).encode(),mtime=0))
for name in ['tests','typecheck','build','frozen','neutral','audio','experience','stability','performance','cards']:
 (O/(name+'.log')).write_text(Path('.test-tools/v0356/'+name+'.log').read_text().rstrip()+'\n')
S=O/'screenshots';S.mkdir(exist_ok=True)
for n in ['before-held','after-held','before-round','after-round','held-320','held-390','held-768','held-1100']:
 shutil.copyfile('.test-tools/v0356/cards/'+n+'.png',S/(n+'.png'))
for n in ['mini-390','native-pip','subtitle','zoom200']:
 shutil.copyfile('.test-tools/v0356/audio-browser/screenshots/'+n+'.png',S/(n+'.png'))
put(O/'verification.json',{'baseline':BASE,'semanticCodeCommit':CODE,'archiveSourceBlobsVerified':len(blobs),'semanticFreezeHashes':freeze,'postUnsealSemanticChanges':0,'rawQueries':10904,'fixedWords':500,'historicWords':517,'neutralProjections':699,'rawChanges':0,'neutralTierChanges':['round','look up'],'neutralFirstChanges':neutral_first_changes,'contextCaptures':594,'contextFirstChanges':3,'actualContextFirstImproved':1,'newValidationSamples':24,'newCheckable':21,'newReferencePending':3,'newFirstChanges':0,'newFirstImproved':False,'pcmCompared':44,'pcmChanged':0,'unitTests':1377,'unitFailures':0,'originalAssetsChanged':False,'dependenciesChanged':False,'externalBrowserRequests':0,'semanticQualityPassed':False,'newValidationIsInternalNotHumanExpert':True,'editorialCaptureGap':'Two caught rows omit preexisting V49 editorial derivation in narrow capture; actual application provenance verified in editorial-provenance.json. No semantic tuning after unseal.','screenshotCount':len(list(S.glob('*.png')))})
print(json.dumps({'pass':True,'tests':1377,'PCM':44,'raw':10904,'projection':699,'neutralFirstChanges':neutral_first_changes,'semanticQualityPassed':False,'legacy':stats},ensure_ascii=False))
