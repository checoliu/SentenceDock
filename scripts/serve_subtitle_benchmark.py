"""Only dist + four pre-existing authorized model files, loopback only. No proxy/upload."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import argparse
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--baseline-v0310',action='store_true');options=parser.parse_args()
APP=ROOT/('.test-tools/v0310/baseline-dist' if options.baseline_v0310 else 'dist')
PORT=4183 if options.baseline_v0310 else 4181
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(APP),**kw)
 def translate_path(self,path):
  name=path.removeprefix('/__test-model/')
  if path.startswith('/__test-model/') and name in ('config.json','tokenizer.json','tokenizer_config.json','onnx/model_quantized.onnx'):return str(ROOT/'.test-tools/models'/name)
  return super().translate_path(path)
 def end_headers(self):
  if self.path.startswith('/__test-model/'):self.send_header('Access-Control-Allow-Origin','*')
  self.send_header('Cross-Origin-Opener-Policy','same-origin');self.send_header('Cross-Origin-Embedder-Policy','require-corp')
  if self.path.endswith('.json.gz'):self.send_header('Content-Encoding','gzip')
  super().end_headers()
 def log_message(self,*args):pass
ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
