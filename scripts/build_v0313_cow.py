"""Offline COW/PWN3 exact-synset join. No inference, translation, networking or third-party code.
Chinese Open WordNet: Francis Bond/Shan Wang, WordNet license. English: Princeton WordNet 3.0.
Usage: python3 scripts/build_v0313_cow.py --sources .test-tools/v0313/sources
"""
import argparse,collections,gzip,hashlib,json,re,tarfile,xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];POS={'n':'noun','v':'verb','a':'adj','s':'adj','r':'adv'}
REVIEW=json.loads((ROOT/'public/dictionary/v0313-review.json').read_text())
def key(s):return s.strip().replace('_',' ').replace('’',"'").lower()
def valid(s):return isinstance(s,str) and bool(re.fullmatch(r"[A-Za-z][A-Za-z .'’-]{0,99}",s))
def sid(s):return s.removeprefix('omw-en-').replace('-s','-a')
def read_cow(path):
 out=collections.defaultdict(list)
 for line in path.read_text().splitlines():
  parts=line.split('\t')
  if len(parts)==3 and parts[1]=='cmn:lemma' and re.search('[\u3400-\u9fff]',parts[2]) and parts[2] not in out[parts[0]]:out[parts[0]].append(parts[2])
 return out

def join_entry(word,pos,senses,cow,definitions):
 out=[]
 for number,synset,count in senses:
  synset=sid(synset);original_terms=cow.get(synset,[]);excluded={r['term']for r in REVIEW['excludedAliases']if r['sourceSynset']==synset};terms=[t for t in original_terms if t not in excluded]
  if not terms or synset not in definitions:continue
  # Chinese lemmas are alternatives within this exact, source-declared concept only.
  out.append({'gloss':'；'.join(re.sub(r'(?<=[\u3400-\u9fff])\+(?=[\u3400-\u9fff])','',term) for term in terms),'sourceTerms':original_terms,'excludedAliases':list(excluded),'tags':[],'topics':[], 'sourceSense':definitions[synset], 'sourceSynset':synset,'sourceOrder':number,'taggedCount':count,'rankingBasis':'Princeton WordNet 3.0 lexical sense order and tagged-corpus Count','reviewStatus':'source-linked-not-independently-reviewed','isPhrase':bool(' ' in word)})
 return {'word':word,'pos':POS[pos],'phonetics':[],'source':'Chinese Open WordNet / Princeton WordNet 3.0','sourceUrl':'https://omwn.org/omw1.html','license':'WordNet-COW-and-PWN3','senses':out} if out else None

def build(sources):
 cow=read_cow(sources/'cow.tab');lexemes=[];definitions={};forms=collections.defaultdict(list)
 with tarfile.open(sources/'omw-en.tar.xz') as archive:
  xml=archive.extractfile('omw-en/omw-en.xml')
  for _,e in ET.iterparse(xml,events=['end']):
   if e.tag=='LexicalEntry':
    lemma=e.find('Lemma');word=lemma.get('writtenForm','');pos=lemma.get('partOfSpeech')
    if valid(word) and pos in POS:
     senses=[(int(s.get('n','0')),s.get('synset',''),int(s.findtext('Count','0'))) for s in e.findall('Sense')]
     lexemes.append((word,pos,senses))
     for form in e.findall('Form'):
      w=form.get('writtenForm','')
      relation={'root':key(word),'pos':POS[pos],'evidence':'source-declared inflection; tense not supplied'}
      if valid(w) and key(w)!=key(word) and relation not in forms[key(w)]:forms[key(w)].append(relation)
    e.clear()
   elif e.tag=='Synset':
    definition=e.findtext('Definition','').strip()
    if definition:definitions[sid(e.get('id',''))]=definition
    e.clear()
  license_text=archive.extractfile('omw-en/LICENSE').read()
 buckets={c:{} for c in 'abcdefghijklmnopqrstuvwxyz'};phrases={c:{} for c in buckets};entries=0
 for word,pos,senses in lexemes:
  entry=join_entry(word,pos,senses,cow,definitions)
  if entry:
   buckets[key(word)[0]].setdefault(key(word),[]).append(entry);entries+=1
   # Prefix linkage is a navigation relation, never a claim that this is the only/most common collocation.
   if ' ' in word:
    root=key(word).split(' ')[0];phrases[root[0]].setdefault(root,[]).append(key(word))
 out=ROOT/'public/dictionary';shards={}
 for c in buckets:
  payload={'entries':buckets[c],'phrases':{w:list(dict.fromkeys(v)) for w,v in phrases[c].items()},'forms':{w:r for w,r in forms.items() if w[0]==c}}
  raw=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode();compressed=gzip.compress(raw,mtime=0);name='v0313-'+c+'.json.gz';(out/name).write_bytes(compressed);shards[name]={'sha256':hashlib.sha256(compressed).hexdigest(),'bytes':len(compressed),'decodedBytes':len(raw),'headwords':len(buckets[c])}
 licenses=out/'licenses-v0313';licenses.mkdir(exist_ok=True);(licenses/'COW-LICENSE.txt').write_text('\n'.join(line.rstrip() for line in (sources/'cow-LICENSE.txt').read_text().splitlines())+'\n');(licenses/'PWN3-LICENSE.txt').write_text('\n'.join(line.rstrip() for line in license_text.decode().splitlines())+'\n')
 manifest={'version':'0.3.13','sources':[{'id':'cow','version':'OMW COW tab, retrieved 2026-10-28; original 2013/2014','url':'https://github.com/omwn/omw-data/blob/main/wns/cow/wn-data-cmn.tab','sha256':hashlib.sha256((sources/'cow.tab').read_bytes()).hexdigest(),'license':'WordNet-COW','attribution':'Copyright 2013,2014 Francis Bond and Shan Wang'},{'id':'pwn3','version':'OMW English 2.0 / Princeton WordNet 3.0','url':'https://github.com/omwn/omw-data/releases/download/v2.0/omw-en-2.0.tar.xz','sha256':hashlib.sha256((sources/'omw-en.tar.xz').read_bytes()).hexdigest(),'license':'WordNet-PWN3','attribution':'Copyright 2006 Princeton University; OMW format conversion contributors'}],'method':'Join exact PWN3 synset IDs, normalize adjective satellite IDs s/a, preserve original Chinese terms, lexical POS, original sense order and tagged counts. No English-only definition becomes Chinese, no examples, model translations, WikDict score merging or inferred morphology. Existing dictionary assets untouched.','headwords':sum(len(v) for v in buckets.values()),'entries':entries,'senses':sum(len(e['senses']) for b in buckets.values() for rows in b.values() for e in rows),'shards':shards}
 (out/'v0313-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:manifest[k] for k in ['headwords','entries','senses']}));print('compressedBytes',sum(x['bytes'] for x in shards.values()),'decodedBytes',sum(x['decodedBytes'] for x in shards.values()))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--sources',type=Path,required=True);build(p.parse_args().sources)
