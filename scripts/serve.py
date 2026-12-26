from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class GameRequestHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # During development, every game module should come from the current source.
        path = self.path.split("?", 1)[0]
        if path == "/" or path.endswith((".html", ".js", ".css")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(GameRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 8000), handler) as server:
        print("Ruwei is running at http://localhost:8000/", flush=True)
        server.serve_forever()
