"""Loopback-only frozen SentenceDock build; same isolation/gzip headers as current QA server."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
APP=Path(__file__).resolve().parents[1]/'.test-tools/v03181/before-dist'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(APP),**kw)
 def end_headers(self):
  self.send_header('Cross-Origin-Opener-Policy','same-origin')
  self.send_header('Cross-Origin-Embedder-Policy','require-corp')
  if self.path.endswith('.json.gz'):self.send_header('Content-Encoding','gzip')
  super().end_headers()
 def log_message(self,*a):pass
ThreadingHTTPServer(('127.0.0.1',4188),Handler).serve_forever()
