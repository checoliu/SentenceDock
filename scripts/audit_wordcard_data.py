"""Read only the packaged, manifest-listed dictionary data; never rebuild it."""
from pathlib import Path
import gzip,json,hashlib
root=Path(__file__).resolve().parents[1]
data_root=root/'public/word-details';manifest=json.loads((data_root/'manifest.json').read_text())
counts={k:0 for k in ['headwords','entries','wordsWithPhrases','wordsWithDerivation','wordsWithEtymologyLinks','wordsWithForms','wordsWithExamples','wordsWithTranslatedExamples']};samples={};wanted=['extinct','contemplative','immediate','preserve','interesting','learning','run','realize']
for name,expected in manifest['files'].items():
 data=(data_root/name).read_bytes();assert hashlib.sha256(data).hexdigest()==expected
 if name=='forms.json.gz':continue
 shard=json.loads(gzip.decompress(data))
 for word,entries in shard.items():
  counts['headwords']+=1;counts['entries']+=len(entries)
  senses=[s for e in entries for s in e['senses']];examples=[x for s in senses for x in s['examples']]
  flags={'Phrases':any(e.get('phrases') for e in entries),'Derivation':any(s['derived'] for s in senses),'EtymologyLinks':any(e['related'] for e in entries),'Forms':any(e['forms'] for e in entries),'Examples':bool(examples),'TranslatedExamples':any(x.get('translation') for x in examples)}
  for key,value in flags.items():counts['wordsWith'+key]+=int(value)
  if word in wanted:samples[word]={'phrases':[p for e in entries for p in e.get('phrases',[])][:4],'derived':list(dict.fromkeys(x for s in senses for x in s['derived']))[:12],'related':list(dict.fromkeys(x for e in entries for x in e['related']))[:12],'forms':[f for e in entries for f in e['forms']][:5],'exampleCount':len(examples),'translatedExampleCount':sum(bool(x.get('translation')) for x in examples)}
report={'baseline':'e5b2eaa7af33936485a324e4004b92a191d6d27e','scope':'All manifest-listed packaged detail headword shards, excluding forms reverse index. Raw nonempty fields are availability, not semantic accuracy or Chinese coverage.','counts':counts,'samples':samples,'roots':'No structured root/prefix/suffix or etymological explanation fields. related contains source etymology hyperlinks only, not root analysis.','sources':manifest['sources']}
(root/'docs/WORDCARD-REFINEMENT-DATA.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'counts':counts,'samples':samples},ensure_ascii=False,indent=2))
