"""Reapply the reviewed literal current-form supplement; no network or inferred translations."""
import hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def apply():
 snapshot=json.loads((ROOT/'scripts/lexical-v033-supplement.json').read_text())
 for word,rows in snapshot['entries'].items():
  path=ROOT/f'public/dictionary/v03-{word[0]}.json';data=json.loads(path.read_text());data.setdefault(word,[]).extend(row for row in rows if row not in data.get(word,[]));path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
 path=ROOT/'public/dictionary/v03-manifest.json';manifest=json.loads(path.read_text());manifest['lexicalV033']={'date':'2026-10-25','license':snapshot['license'],'sources':snapshot['sources'],'generator':'scripts/apply_lexical_v033.py'}
 manifest['sha256']={b:hashlib.sha256((ROOT/f'public/dictionary/v03-{b}.json').read_bytes()).hexdigest() for b in 'abcdefghijklmnopqrstuvwxyz'}
 manifest['entries']=sum(len(rows) for b in 'abcdefghijklmnopqrstuvwxyz' for rows in json.loads((ROOT/f'public/dictionary/v03-{b}.json').read_text()).values())
 path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':apply()
