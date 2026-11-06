from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json
import threading

root = Path(__file__).resolve().parents[1] / '.test-tools' / 'v0322'
model = root.parent / 'models'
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
