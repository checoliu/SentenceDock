"""Evidence summaries only. Presence/keyword matching is NOT semantic accuracy."""
import gzip,json,re,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'docs/v0313'
r=json.loads((out/'after-summary.json').read_text());m=json.loads((ROOT/'public/dictionary/v0313-manifest.json').read_text());lists=json.loads((out/'wordlists.json').read_text())['lists']
missing=sorted(set(r['lists']['frequency10000']['missing']+r['lists']['ngsl']['missing']+r['lists']['nawl']['missing']));rows=[]
for word in missing:
 evidence=[];key=word.casefold()
 for title,record in m.get('missingWordFollowup',{}).get('sources',{}).items():
  if title.casefold()==key:evidence.append({'provider':'English Wiktionary/Kaikki',**record})
 for title,record in m.get('officialChineseFollowup',{}).get('pages',{}).items():
  if title.casefold()==key:evidence.append({'provider':'Chinese Wiktionary official revision',**record})
 failed=[e for e in m.get('officialChineseFollowup',{}).get('requestErrors',[])if any(w.casefold()==key for w in e['words'])]
 supported=bool(re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",word))
 reason='Current query/extractor format cannot accept this token (includes clitic fragments AND some legitimate apostrophe abbreviations); retained as a coverage failure, not declared nonexistent English.' if not supported else 'No usable Chinese returned from bundled licensed sources and bounded follow-up; failures/absent Mandarin/unsupported templates are evidence limits, NOT proof no translation exists.'
 rows.append({'word':word,'lists':[name for name,words in lists.items()if word in words],'reason':reason,'sourceEvidence':evidence,'officialBatchFailures':failed})
(out/'remaining-missing.json').write_text(json.dumps({'method':'Every remaining failed token retained; limited resource follow-up, not a universal claim of absence. No user text or model translation.','denominator':len(rows),'rows':rows},ensure_ascii=False,indent=2)+'\n')
full=[json.loads(l)for l in gzip.decompress((out/'after-full.jsonl.gz').read_bytes()).decode().splitlines()];present=[x for x in full if x.get('chinese')]
meta={'queried':len(full),'wordsWithSomeUnknownPOS':sum(x.get('unknownPOS',False)for x in full),'wordsWithOnlyUnknownPOS':sum(x.get('pos')==['unknown']for x in present),'wordsWithKnownPOSCandidate':sum(any(p!='unknown'for p in x.get('pos',[]))for x in present),'explicitSynsetConflicts':r['full'].get('explicitConceptConflicts'),'remainingListTokens':len(rows),'rawListQueryFormat':{name:{'raw':len(v),'supportedByCurrentFormat':sum(bool(re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",w))for w in v),'stillMissing':len(r['lists'][name]['missing'])}for name,v in lists.items()},'notMeasured':['independent human POS correctness','independent human major-sense correctness','exhaustive common-sense completeness','all-corpus semantic merge errors']}
(out/'quality-metrics.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n');print(json.dumps(meta,ensure_ascii=False))
