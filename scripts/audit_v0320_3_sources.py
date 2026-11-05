"""Read only pinned local sources; emit the nine-field developer audit, never new translations."""
import gzip, hashlib, json
from pathlib import Path
out=Path('docs/v0320-3')
before=json.load(gzip.open(out/'before-targets.json.gz','rt'))
after=json.load(gzip.open(out/'after-targets.json.gz','rt'))
pending=json.loads(Path('docs/v0320-2/quality-summary.json').read_text())['pending']
changes={
 'I':('scoped','原英文定义是单个单位/数值义，移至数值用法（非代词），保留原adj词性。',[]),
 'we':('scoped','原Chinese翻译明确带Hokkien标签；两条均收纳至闽南语表达，保留包容/排除语义。',[]),
 'he':('quarantined-pending','旧noun记录与有明确pron来源的中文相同，但缺独立名词语义对应；只隔离这一精确记录，不改写原词性。',['旧noun记录的独立名词化语义仍未确认；并非否认英语he存在名词用法。']),
 'him':('pending','不改。现有默认pron强/弱读已有原UK/US明示证据；旧构建复制到noun的弱读仍缺独立词性对应。',pending['him']),
}
def raw_sources(word):
 rows=[]
 for version in ['v0313','v0314']:
  p=Path('.test-tools')/version/'kaikki'/(word+'.jsonl')
  if not p.exists(): continue
  data=p.read_bytes(); records=[json.loads(x) for x in data.splitlines() if x.strip()]
  excerpt=[{k:r[k] for k in ['word','lang','lang_code','pos','sounds'] if k in r} for r in records if r.get('word','').lower()==word.lower() and r.get('lang_code')=='en']
  if word=='we':
   for r,e in zip([r for r in records if r.get('word','').lower()==word.lower() and r.get('lang_code')=='en'],excerpt):
    e['hokkienTranslations']=[{'glosses':s.get('glosses',[]),'translations':[t for t in s.get('translations',[]) if t.get('word') in ['阮','咱人']]} for s in r.get('senses',[]) if any(t.get('word') in ['阮','咱人'] for t in s.get('translations',[]))]
  rows.append({'file':str(p),'sha256':hashlib.sha256(data).hexdigest(),'license':'CC-BY-SA-4.0','attribution':'English Wiktionary contributors / Kaikki; pinned source records, see docs/v0314/SOURCES.md','entries':excerpt})
 return rows
report=[]
for w,old in pending.items():
 b,a=before[w],after[w]
 state,decision,left=changes.get(w,('pending','不改。现有通用IPA没有足够的标准UK地区证据；地区方言与强弱读另列，不复制US。',old))
 report.append({'word':w,'previousPending':old,'status':state,'decision':decision,'remaining':left,'originalSourceRecords':a['sourceRecords'],'rawSoundWitnesses':raw_sources(w),'beforeCore':[{'pos':g['pos'],'text':[c['text'] for c in g['concepts']]} for g in b['precision']['core']],'afterCore':[{'pos':g['pos'],'text':[c['text'] for c in g['concepts']]} for g in a['precision']['core']],'us':a['us'],'gb':a['gb'],'unscopedIPA':[p for p in a['readings'] if p['accent']=='unknown'],'IPAChanged':b['readings']!=a['readings'],'originalRecordsChanged':b['sourceRecords']!=a['sourceRecords'],'manualChanged':b['manual']!=a['manual']})
# The newer Chinese subset verifies the pronoun wording, not the unsupported legacy nominal identity.
p=Path('.test-tools/v0314/sources/zh-en-traditional.jsonl');h=hashlib.sha256();he=[]
with p.open('rb') as f:
 for line in f:
  h.update(line)
  if b'"he"' in line:
   r=json.loads(line)
   if r.get('word')=='he' and r.get('lang_code')=='en':he.append(r)
legacy=Path('public/dictionary/h.json')
result={'baseline':'0ccd98e2e76665f6021ae902d9cc9fd1f1382164','words':len(report),'reviewLevel':'Developer source comparison and automated regression; independent human/expert review = 0','newTranslations':0,'newIPA':0,'originalSourceRecordsLost':0,'coreScopeCorrectedWords':['I','we'],'legacyPOSQuarantined':['he'],'remainingWords':[r['word'] for r in report if r['remaining']],'heEvidence':{'legacyFile':str(legacy),'legacySHA256':hashlib.sha256(legacy.read_bytes()).hexdigest(),'newerSubsetFile':str(p),'newerSubsetSHA256':h.hexdigest(),'newerSubsetMatchingRecords':he,'limitation':'Newer explicit pronoun data does not prove the older nominal record was a valid nominal translation; no raw POS correction performed.'},'rows':report}
(out/'quality-audit.json.gz').write_bytes(gzip.compress(json.dumps(result,ensure_ascii=False).encode()))
(out/'quality-summary.json').write_text(json.dumps({k:v for k,v in result.items() if k not in ['rows','heEvidence']},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k not in ['rows','heEvidence']},ensure_ascii=False))
# Compare the frozen 500 against this exact formal HEAD, never an experimental baseline.
old=json.load(gzip.open('.test-tools/v0320-3/before.json.gz','rt'))
new=json.load(gzip.open('.test-tools/v0320-3/after.json.gz','rt'))
fixed=[r['word'] for r in json.loads(Path('docs/v0318/sample-words.json').read_text())]
def first(r):
 groups=r['precision']['core']
 return (groups[0]['pos'],groups[0]['concepts'][0]['text']) if groups else None
fields=['result','details','sourceRecords','semanticAssociations','manual','readings','us','gb']
comparison={'baseline':result['baseline'],'fixedWords':len(fixed),'withSourceRecords':sum(bool(old[w]['sourceRecords']) for w in fixed),'withoutSourceRecords':sum(not old[w]['sourceRecords'] for w in fixed),'sourceAuditNotSemanticAccuracy':True,'firstMeaningChanges':[w for w in fixed if first(old[w])!=first(new[w])],'coreChanges':[w for w in fixed if old[w]['precision']['core']!=new[w]['precision']['core']],'otherTierChanges':[w for w in fixed if any(old[w]['precision'][t]!=new[w]['precision'][t] for t in ['common','special','review'])],'immutableFields':{k:sum(old[w][k]!=new[w][k] for w in old) for k in fields},'allQueries':len(old)}
assert not comparison['firstMeaningChanges'] and not comparison['coreChanges'] and not comparison['otherTierChanges']
assert all(n==0 for n in comparison['immutableFields'].values())
(out/'500-comparison.json').write_text(json.dumps(comparison,ensure_ascii=False,indent=2)+'\n')
