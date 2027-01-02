"""The page and what it asks for. It answers only to this computer, and only to a page that has
the key of this run: it can write files, so no other page may use it."""
import hmac
import http.server
import json
import mimetypes
import secrets
import traceback
import urllib.parse

from gamefiles import Wrong, need

from . import ROOT
from .desk import Desk

HOST, FIRST_PORT, PORTS = "127.0.0.1", 8355, 20
WEB = ROOT / "web"
MOST_BYTES, LARGEST_SONG = 40 << 20, 300 << 20
JSON, BYTES = "application/json", "application/octet-stream"
# (What Windows has written for some of them may be anything.)
TYPES = {".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml"}
HEADERS = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                               "img-src 'self' blob: data:; media-src blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; "
                               "frame-ancestors 'none'",
}


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    desk = key = None                # Those of each run: serve gives them.

    def log_message(self, *_):
        pass

    def answer(self, code, data=b"", kind=JSON):
        self.send_response(code)
        for name, value in {"Content-Type": kind, "Content-Length": str(len(data)), **HEADERS}.items():
            self.send_header(name, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def allowed(self, keyed=True):
        host = self.headers.get("Host", "")
        right = host == f"{HOST}:{self.server.server_port}" and self.headers.get("Origin") in (None, f"http://{host}")
        return right and (not keyed or hmac.compare_digest(self.headers.get("X-Key", ""), self.key))

    # ---- what it gives

    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        path, given = urllib.parse.unquote(url.path), dict(urllib.parse.parse_qsl(url.query))
        if path in ("/file", "/picture", "/song"):
            return self.send_asset(path, given.get("name", "")) if self.allowed() else self.answer(403)
        file = (WEB / (path.lstrip("/") or "index.html")).resolve()
        if not self.allowed(keyed=False) or WEB.resolve() not in file.parents or not file.is_file():
            return self.answer(404)
        self.answer(200, file.read_bytes(), TYPES.get(file.suffix) or mimetypes.guess_type(file.name)[0] or BYTES)

    def send_asset(self, path, name):
        """A file of the game's, or a picture or a song of the mod's. Those of the game's go by their numbers."""
        if path == "/song" and name.isdecimal():
            song = self.desk.game.song(int(name))
            return self.answer(200, song, BYTES) if song else self.answer(404)
        try:
            file = self.desk.game.file(name, self.desk.assets) if path == "/file" else self.desk.open_one().path(name)
        except Wrong:
            file = None
        if not file or not file.is_file():
            return self.answer(404)
        self.answer(200, file.read_bytes(), "image/png" if path == "/picture" else BYTES)

    # ---- what it does

    def do_POST(self):
        size = int(self.headers.get("Content-Length") or 0)
        most = LARGEST_SONG if urllib.parse.urlsplit(self.path).path == "/song" else MOST_BYTES
        if not self.allowed() or not 0 <= size <= most:
            self.close_connection = True
            return self.answer(403)
        body = self.rfile.read(size)
        try:
            code, result = 200, self.do(urllib.parse.urlsplit(self.path), body)
        except Wrong as wrong:
            code, result = 409, {"wrong": str(wrong)}
        except OSError as wrong:
            code, result = 409, {"wrong": f"{wrong.strerror}: {wrong.filename}"}
        except Exception as wrong:      # A flaw of ours: the page says it, and here is where.
            traceback.print_exc()
            code, result = 500, {"wrong": f"{type(wrong).__name__}: {wrong}"}
        self.answer(code, json.dumps(result, ensure_ascii=False).encode())

    def do(self, url, body):
        if url.path in ("/picture", "/song"):
            project, name = self.desk.open_one(), dict(urllib.parse.parse_qsl(url.query)).get("name", "")
            return project.save_picture(name, body) if url.path == "/picture" else project.save_song(name, body)
        _, start, name = url.path.rpartition("/do/")
        action = getattr(Desk, name, None)
        need(start and url.path == start + name and callable(action) and not name.startswith("_"), f"{name} is nothing it can do")
        return action(self.desk, **json.loads(body or b"{}"))


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = False


def serve(desk=None, port=None):
    """(the server, its address with the key)"""
    handler = type("Handler", (Handler,), {"desk": desk or Desk(), "key": secrets.token_urlsafe(24)})
    for candidate in [port] if port is not None else [*range(FIRST_PORT, FIRST_PORT + PORTS), 0]:
        try:
            server = Server((HOST, candidate), handler)
            break
        except OSError:
            if port is not None:
                raise
    return server, f"http://{HOST}:{server.server_port}/#{handler.key}"
