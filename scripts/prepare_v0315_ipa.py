"""Reopen only prior excluded, fixed-hash source records; no network/G2P."""
import json,hashlib
from pathlib import Path
from build_v0314_lexicon import extract_wiktionary
ROOT=Path(__file__).resolve().parents[1];meta=json.loads((ROOT/'docs/v0314/wiktionary-snapshots.json').read_text())['records'];excluded=json.loads((ROOT/'docs/v0314/ipa-data-exclusions.json').read_text())['rejected'];out=[]
for r in excluded:
 m=meta.get(r['word'])
 if not m or m.get('error'):continue
 path=ROOT/'.test-tools/v0314/kaikki-exact'/m['cacheKey'];raw=path.read_bytes();assert hashlib.sha256(raw).hexdigest()==m['sha256'];_,prons=extract_wiktionary([json.loads(l)for l in raw.splitlines()],m['url'])
 for p in prons:
  if p['sourceRecord']==r['sourceRecord']and p['ipa']==r['ipa']:out.append({**p,'snapshotSHA256':m['sha256']})
(ROOT/'.test-tools/v0315/ipa-raw.json').write_text(json.dumps(out,ensure_ascii=False))
