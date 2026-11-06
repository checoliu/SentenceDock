from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json
import threading
import sys

test_root = Path(__file__).resolve().parents[1] / '.test-tools'
root = (test_root / (sys.argv[1] if len(sys.argv) > 1 else 'v0322')).resolve()
if not root.is_relative_to(test_root):
    raise ValueError('The test build must be under .test-tools')
model = test_root / 'models'
files = {'config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx'}

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path.startswith('/__test-model/'):
            name = path.removeprefix('/__test-model/')
            return str(model / name) if name in files else str(root / 'missing')
        return super().translate_path(path)
    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        super().end_headers()
    def log_message(self, *args):
        pass
    def list_directory(self, path):
        self.send_error(404)
        return None

def serve(phase):
    def handler(*args, **kwargs):
        return Handler(*args, directory=str(root / (phase + '-dist')), **kwargs)
    server = ThreadingHTTPServer(('127.0.0.1',0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server

servers = {phase:serve(phase) for phase in ('before','after')}
ports = {phase:server.server_port for phase,server in servers.items()}
(root / 'ports.json').write_text(json.dumps(ports))
print(ports, flush=True)
threading.Event().wait()
