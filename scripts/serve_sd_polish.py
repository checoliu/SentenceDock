"""Loopback-only design review. Serves candidate files and the existing app build."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit,unquote
ROOT=Path(__file__).resolve().parents[1]
PREVIEW=ROOT/'design/v0392-sd-polish'
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  raw=unquote(urlsplit(path).path)
  if raw.startswith('/originals/'): base=ROOT/'design/v0392-sd';rel=raw.removeprefix('/originals/')
  elif raw in ['/app','/app/']:base=ROOT/'dist';rel='index.html'
  elif raw.startswith(('/assets/','/dictionary/','/word-details/','/ocr/','/speech/')) or raw=='/favicon.svg':base=ROOT/'dist';rel=raw.lstrip('/')
  else:base=PREVIEW;rel=raw.lstrip('/') or 'index.html'
  target=(base/rel).resolve()
  return str(target if target.is_relative_to(base.resolve()) else PREVIEW/'__forbidden__')
 def end_headers(self):
  self.send_header('Cross-Origin-Opener-Policy','same-origin');self.send_header('Cross-Origin-Embedder-Policy','require-corp')
  if self.path.endswith('.json.gz'):self.send_header('Content-Encoding','gzip')
  super().end_headers()
 def log_message(self,*args):pass
ThreadingHTTPServer(('127.0.0.1',4185),Handler).serve_forever()
