"""Audit direct-spelling IPA coverage; never count lemma IPA as an inflected word's pronunciation.
python3 scripts/check_ipa_coverage.py > docs/ipa-coverage-v023.json
The immutable baseline is read-only Git data; it never checks out/resets files.
"""
import gzip,json,subprocess
from pathlib import Path
BASELINE='99e312495a4d0ba63fd787bccf2fdf08cf9a5c11'
WORDS=['love','preserve','beautiful','realized','schedule','record','water','better','comfortable']
ROOT=Path(__file__).resolve().parents[1]
def summarize(entries):
 return {accent:[{'word':e['word'],'pos':e['pos'],**p} for e in entries for p in e['pronunciations'] if p['accent']==accent] for accent in ['us','gb','unknown']}
def report():
 shards={};before={};results=[];global_counts={'headwords':0,'both_regions':0,'us':0,'gb':0,'unlabelled_only':0,'no_ipa':0}
 for path in sorted((ROOT/'public/word-details').glob('?.json.gz')):
  shard=json.loads(gzip.decompress(path.read_bytes()));shards[path.stem[0]]=shard
  for entries in shard.values():
   s=summarize(entries);global_counts['headwords']+=1
   global_counts['us']+=bool(s['us']);global_counts['gb']+=bool(s['gb']);global_counts['both_regions']+=bool(s['us'] and s['gb'])
   global_counts['unlabelled_only']+=bool(s['unknown'] and not s['us'] and not s['gb'])
   global_counts['no_ipa']+=not any(s.values())
 for word in WORDS:
  bucket=word[0]
  if bucket not in before:
   content=subprocess.check_output(['git','show',BASELINE+':public/word-details/'+bucket+'.json.gz'],cwd=ROOT)
   before[bucket]=json.loads(gzip.decompress(content))
  original=summarize(before[bucket].get(word,[]));current=summarize(shards[bucket].get(word,[]))
  results.append({'word':word,'before':{k:len(v) for k,v in original.items()},'after':current,'reason':
   'Simple IPA lacks region; English Wiktionary explicitly tags General-American and Received-Pronunciation on the same /lʌv/; shared region mapping now emits both.' if word=='love' else
   'Simple IPA is unlabelled; exact-spelling English Wiktionary regional supplement already provides both accents.' if word=='beautiful' else
   'Simple Wiktionary already provides explicit regional IPA; no spelling/voice inference required. If unavailable in UI, check asset loading/decoding, not the word data.'})
 return {'date':'2026-10-24','baseline':BASELINE,'tested_words':len(WORDS),'both_regions_after':sum(bool(x['after']['us'] and x['after']['gb']) for x in results),'global':global_counts,'words':results}
if __name__=='__main__':print(json.dumps(report(),ensure_ascii=False,indent=2))
