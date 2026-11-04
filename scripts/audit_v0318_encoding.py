"""Read-only static-source audit; byte faults, Unicode faults, markup and semantic
candidates are separate. Rare Han is never considered corrupt by frequency.
No heuristic re-decoding or replacement writes are performed.
"""
import json,gzip,re,hashlib,collections,zipfile,tarfile,sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PATTERNS={'unicode-replacement':'\ufffd','control-character':r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]','possible-mojibake':r'Ã.|Â.|â[€™œž]|锟斤拷|烫烫烫|屯屯屯','html-entity':r'&(?:[A-Za-z]+|#\d+|#x[0-9A-Fa-f]+);','html-markup':r'</?(?:u|b|i|em|span|strong|br|div|p|small|sup|sub)(?:\s[^>]*)?>'}
def anomalies(text):return[k for k,p in PATTERNS.items()if re.search(p,text)]
def scan():
 out=ROOT/'docs/v0318';out.mkdir(exist_ok=True);rows=[];counts=collections.Counter();files=[];scanned=collections.Counter();skips=[]
 def text(value,word,path,loc,stage,pos='',source=''):
  scanned[stage]+=1
  for kind in anomalies(value):
   if stage=='raw-stardict' and kind in ['html-markup','html-entity']:
    counts['expected-source-format:'+kind]+=1;continue
   counts[stage+':'+kind]+=1;rows.append({'word':word,'pos':pos,'source':source or str(path.relative_to(ROOT)),'location':loc,'stage':stage,'original':value if len(value)<=8192 else value[:2048],'originalLength':len(value),'originalSHA256':hashlib.sha256(value.encode()).hexdigest(),'type':kind,'converted':None,'verified':False,'action':'Compare source bytes; do not guess lost text'if kind in ['unicode-replacement','possible-mojibake']else'Preserve source; validate source-markup transformation separately'})
 def walk(x,path,stage,word='',loc='',pos='',source=''):
  if isinstance(x,dict):
   word=x.get('word',word);pos=x.get('pos',pos);source=x.get('sourceUrl',x.get('source',source))
   for k,v in x.items():
    if k in ['gloss','translation','glosses','raw_glosses']:
     for item in v if isinstance(v,list)else[v]:
      if isinstance(item,str):text(item,word,path,loc+'/'+k,stage,pos,source)
    elif isinstance(v,(dict,list))and k not in ['sourceOriginalGloss','sourceInlineExample']:walk(v,path,stage,word or k,loc+'/'+k,pos,source)
  elif isinstance(x,list):
   for i,v in enumerate(x):walk(v,path,stage,word,loc+'/'+str(i),pos,source)
 def decode(data,path,stage,loc=''):
  try:return data.decode('utf-8','strict')
  except UnicodeDecodeError as e:
   counts[stage+':invalid-utf8']+=1;rows.append({'source':str(path.relative_to(ROOT)),'location':loc,'byteOffset':e.start,'bytesHex':data[max(0,e.start-8):e.end+8].hex(),'type':'invalid-utf8','verified':False,'action':'Re-read original encoding; no lossy decode'});return None
 for folder in ['dictionary','word-details']:
  for path in sorted((ROOT/'public'/folder).glob('*.json*')):
   if 'manifest'in path.name or 'review'in path.name:continue
   data=path.read_bytes();raw=gzip.decompress(data)if path.suffix=='.gz'else data;s=decode(raw,path,'built');files.append({'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'stage':'built'})
   if s is not None:walk(json.loads(s),path,'built')
 # Exact cached snapshots only, not arbitrary personal files.
 paths=list((ROOT/'.test-tools/v0314/kaikki-exact').glob('*.jsonl'))+list((ROOT/'.test-tools/v0314/sources').glob('*.jsonl'))
 for path in paths:
  h=hashlib.sha256()
  with path.open('rb')as stream:
   for number,line in enumerate(stream,1):
    h.update(line);s=decode(line,path,'raw',f'line:{number}')
    if s is not None:walk(json.loads(s),path,'raw',loc=f'line:{number}')
  files.append({'path':str(path.relative_to(ROOT)),'sha256':h.hexdigest(),'stage':'raw'})
 for path in (ROOT/'.test-tools/v0313/sources').iterdir():
  if path.suffix in ['.txt','.tab','.csv']:
   data=path.read_bytes();s=decode(data,path,'raw');files.append({'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(data).hexdigest(),'stage':'raw'})
   if s is not None:
    for i,line in enumerate(s.splitlines(),1):
     if re.search('[\u3400-\u9fff]',line):text(line,'',path,f'line:{i}','raw')
  elif path.suffix=='.zip':
   with zipfile.ZipFile(path)as z:
    for name in z.namelist():
     if name.endswith(('.dict','.dict.dz')):
      raw=z.read(name);raw=gzip.decompress(raw)if name.endswith('.dz')else raw;s=decode(raw,path,'raw',name)
      if s is not None:
       # NUL is a StarDict record delimiter, not text corruption.
       for i,record in enumerate(s.split('\0')):
        if re.search('[\u3400-\u9fff]',record):text(record,'',path,name+':record:'+str(i),'raw-stardict')
  elif path.name.endswith('.tar.xz'):
   with tarfile.open(path)as ar:
    for member in ar.getmembers():
     if member.name.endswith('.xml'):
      s=decode(ar.extractfile(member).read(),path,'raw',member.name)
      if s is not None:scanned['raw-xml-lines']+=len(s.splitlines())
  elif path.suffix=='.sqlite3':skips.append({'path':str(path.relative_to(ROOT)),'reason':'Binary SQLite intermediate; same source StarDict text scanned above. No database opened or modified.'})
 report={'method':'Strict UTF8 bytes + typed Unicode/markup candidates. No rare-character deletion, no AI, no auto semantic repair. Font/tofu, typo and semantic truth require separate browser/source review. Raw archived HTML is source markup, not by itself a damaged translation.','scannedFields':dict(scanned),'counts':dict(counts),'files':files,'skipped':skips,'records':len(rows)}
 (out/'encoding-audit.json.gz').write_bytes(gzip.compress((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode(),mtime=0));(out/'encoding-records.jsonl.gz').write_bytes(gzip.compress('\n'.join(json.dumps(r,ensure_ascii=False)for r in rows).encode(),mtime=0));print(json.dumps({'fields':dict(scanned),'counts':dict(counts),'records':len(rows)}))
if __name__=='__main__':scan()
