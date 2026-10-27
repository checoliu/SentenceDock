"""Task-only loopback fixtures; no proxy or upload. Private browser data is never served."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
import argparse,time
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--baseline',action='store_true');args=p.parse_args()
APP=ROOT/('.test-tools/v03101/before-dist' if args.baseline else 'dist')
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(APP),**kw)
 def translate_path(self,path):
  raw=urlsplit(path).path
  if raw in ('/__reference/word-card.html','/__reference/word-card.png'):return str(ROOT/'design/v03101-reference'/raw.rsplit('/',1)[1])
  name=raw.removeprefix('/__test-model/')
  if raw.startswith('/__test-model/') and name in ('config.json','tokenizer.json','tokenizer_config.json','onnx/model_quantized.onnx'):return str(ROOT/'.test-tools/models'/name)
  return super().translate_path(path)
 def copyfile(self,source,outputfile):
  if self.path.startswith('/__test-model/') and 'paced=1' in self.path:
   while chunk:=source.read(262144):
    outputfile.write(chunk);time.sleep(.01)
  else:super().copyfile(source,outputfile)
 def end_headers(self):
  self.send_header('Cross-Origin-Opener-Policy','same-origin');self.send_header('Cross-Origin-Embedder-Policy','require-corp')
  if self.path.endswith('.json.gz'):self.send_header('Content-Encoding','gzip')
  if self.path.startswith('/__test-model/'):self.send_header('Access-Control-Allow-Origin','*')
  super().end_headers()
 def log_message(self,*a):pass
ThreadingHTTPServer(('127.0.0.1',4187 if args.baseline else 4186),Handler).serve_forever()
