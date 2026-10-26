from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT/'dist'),**k)
 def translate_path(self,path):
  if path.startswith('/__test-model/'):
   name=path.removeprefix('/__test-model/')
   if name in ('config.json','tokenizer.json','tokenizer_config.json','onnx/model_quantized.onnx'):return str(ROOT/'.test-tools/models'/name)
  return super().translate_path(path)
 def end_headers(self):
  self.send_header('Cross-Origin-Opener-Policy','same-origin');self.send_header('Cross-Origin-Embedder-Policy','require-corp')
  if self.path.endswith('.json.gz'):self.send_header('Content-Encoding','gzip')
  self.send_header('Access-Control-Allow-Origin','*');super().end_headers()
 def log_message(self,*a):pass
ThreadingHTTPServer(('127.0.0.1',4176),Handler).serve_forever()
