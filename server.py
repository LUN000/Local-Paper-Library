from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
RESEARCH = ROOT / 'Research'

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def do_GET(self):
        if self.path == '/api/research-files':
            items=[]
            if RESEARCH.exists():
                for p in RESEARCH.rglob('*'):
                    if p.is_file() and p.suffix.lower() in {'.pdf','.txt','.md','.markdown','.docx'}:
                        items.append(p.relative_to(ROOT).as_posix())
            payload=json.dumps(items, ensure_ascii=False).encode('utf-8')
            self.send_response(200); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Content-Length',str(len(payload))); self.end_headers(); self.wfile.write(payload); return
        return super().do_GET()


if __name__ == '__main__':
    print('Paper Library is running at http://127.0.0.1:8765')
    print('Put your papers and notes in the Research folder. Press Ctrl+C to stop.')
    ThreadingHTTPServer(('127.0.0.1',8765), Handler).serve_forever()
