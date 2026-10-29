"""Independently compare every source record with compiled hash partitions.
Only the explicit sourceChineseVariant annotation may differ, never text/senses.
"""
import json,gzip,hashlib,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def clean(v):
 if isinstance(v,dict):return{k:clean(x)for k,x in v.items()if k!='sourceChineseVariant'}
 if isinstance(v,list):return[clean(x)for x in v]
 return v
def digest(k,v):return hashlib.sha256(json.dumps([k,clean(v)],ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def verify():
 directory=ROOT/'public/lexicon-v0315';m=json.loads((directory/'manifest.json').read_text());actual=collections.defaultdict(list);expected=collections.defaultdict(list)
 for name,meta in m['files'].items():
  b=(directory/name).read_bytes();assert hashlib.sha256(b).hexdigest()==meta['sha256'];data=json.loads(gzip.decompress(b))
  for ns in ['dictionary','details']:
   for name,obj in data[ns].items():
    structured=ns=='dictionary'and name.startswith(('v0313-','v0314-'))
    for field,items in obj.items()if structured else[('__direct__',obj)]:
     for word,value in items.items():actual[(ns,name,field)].append(digest(word,value))
 for source in m['sources']:
  path=ROOT/source['path'];b=path.read_bytes();assert hashlib.sha256(b).hexdigest()==source['sha256'];obj=json.loads(gzip.decompress(b)if path.suffix=='.gz'else b);ns='dictionary'if path.parent.name=='dictionary'else'details';structured=ns=='dictionary'and path.name.startswith(('v0313-','v0314-'))
  for field,items in obj.items()if structured else[('__direct__',obj)]:
   for word,value in items.items():expected[(ns,path.name,field)].append(digest(word,value))
 assert set(expected)==set(actual)
 for k,rows in expected.items():assert sorted(rows)==sorted(actual[k]),k
 report={'sourceFiles':len(m['sources']),'partitions':len(m['files']),'records':sum(map(len,expected.values())),'lostOrChangedRecords':0,'method':'All canonical record SHA256 multisets compared per namespace/source/field; only explicit zh-Hans annotation ignored, no text/sense/IPA pruning.'};(ROOT/'docs/v0315/index-retention.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
if __name__=='__main__':verify()
