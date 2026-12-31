"""The page and what it asks for. It answers only to this computer, and only to a page that has
the key of this run: it can write files, so no other page may use it."""
import hmac
import http.server
import json
import mimetypes
import pathlib
import secrets
import subprocess
import sys
import traceback
import urllib.parse

from . import ROOT, checks, game
from .project import Project
from gamefiles import Wrong, need

HOST, FIRST_PORT, PORTS = "127.0.0.1", 8355, 20
WEB = ROOT / "web"
MOST_BYTES = 40 << 20
TYPES = {".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml"}
RULES = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; " \
        "connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
ASK_FOLDER = """import sys, tkinter, tkinter.filedialog as dialogs
root = tkinter.Tk(); root.withdraw(); root.attributes("-topmost", True)
sys.stdout.buffer.write((dialogs.askdirectory(parent=root, title=sys.argv[1]) or "").encode("utf-8"))"""


class Desk:
    """What the page can ask for: each public function is one thing, and its arguments are the page's."""

    def __init__(self, settings=None):
        self.settings = settings or game.Settings()
        self.game = game.Game(self.settings)
        self.project = None

    @property
    def assets(self):
        return self.project.folder / "assets" if self.project else None

    def open_one(self):
        need(self.project, "no mod is open")
        return self.project

    # ---- the editor

    def start(self):
        recent = [folder for folder in self.settings.get("recent", []) if pathlib.Path(folder).is_dir()]
        return {"tables": game.tables(), "recent": recent, "language": self.settings.get("language"),
                "data": self.settings.get("data", ""), "game": self.settings.get("game", ""), "hasGame": bool(self.game.data),
                "worlds": self.game.maps()}

    def language(self, code):
        self.settings.set(language=str(code)[:5])

    def set_game(self, data, packages):
        self.game.set(data.strip(), packages.strip())
        return self.start()

    def ask_folder(self, title):
        """The computer's own window for choosing one. Nothing if there is none, or none is chosen."""
        try:
            answer = subprocess.run([sys.executable, "-c", ASK_FOLDER, str(title)[:80]], capture_output=True, timeout=600)
        except (OSError, subprocess.SubprocessError):
            return None
        return answer.stdout.decode("utf-8") or None if not answer.returncode else None

    # ---- the mod

    def open(self, folder):
        project = Project(folder)
        need(project.folder.is_dir(), f"{folder} is not there")
        self.project = project
        self.settings.opened(str(project.folder))
        return self.contents()

    def new_mod(self, folder, title, author, description):
        project = Project(folder)
        need(not (project.folder / "mod.yml").exists(), f"{folder} has a mod already: open it")
        project.fights.mkdir(parents=True, exist_ok=True)
        project.write_head({"title": title, "originalAuthor": author, "description": description})
        return self.open(folder)

    def contents(self):
        return self.open_one().contents()

    def head(self, title, author, description):
        self.open_one().write_head({"title": title, "originalAuthor": author, "description": description})

    def save(self, texts):
        for name, text in texts.items():
            self.open_one().save(name, text)
        return checks.check(self.project)

    def check(self):
        return checks.check(self.open_one())

    def rename(self, old, new):
        self.open_one().rename(old, new)
        return self.contents()

    def remove(self, name):
        self.open_one().remove(name)
        return self.contents()

    def new(self, kind, name, **more):
        if kind in ("walls", "map"):
            more["game"] = lambda *source: self.game.of_the_kit()
        elif kind == "boss":
            more["game"] = self.game.of_the_kit
        made = self.open_one().new(kind, name, **more)
        return {"file": made, "contents": self.contents()}

    def platforms(self):
        return checks.platforms(self.open_one())

    def finish(self):
        """All of it: checked, written for the four platforms and packed."""
        project = self.open_one()
        wrong = checks.check(project)
        if wrong:
            return {"wrong": wrong}
        try:
            result = checks.finish(project)
        except Wrong as why:
            return {"wrong": [checks.problem(why)]}
        return {**result, "package": checks.pack(project), "contents": self.contents()}

    def show_package(self):
        """The folder of the mod, in the computer's own window."""
        folder = str(self.open_one().folder)
        command = {"win32": ["explorer", folder], "darwin": ["open", folder]}.get(sys.platform, ["xdg-open", folder])
        subprocess.Popen(command)

    # ---- the game

    def places(self, map):
        return self.game.places(map, self.assets)


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    desk = key = None

    def log_message(self, *_):
        pass

    def answer(self, code, data=b"", kind="application/json"):
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", RULES)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def allowed(self, keyed=True):
        host = self.headers.get("Host", "")
        right = host == f"{HOST}:{self.server.server_port}" and self.headers.get("Origin") in (None, f"http://{host}")
        return right and (not keyed or hmac.compare_digest(self.headers.get("X-Key", ""), self.key))

    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        path, given = urllib.parse.unquote(url.path), dict(urllib.parse.parse_qsl(url.query))
        if path in ("/file", "/picture"):
            return self.send_asset(path, given.get("name", "")) if self.allowed() else self.answer(403)
        file = (WEB / (path.lstrip("/") or "index.html")).resolve()
        if not self.allowed(keyed=False) or WEB.resolve() not in file.parents or not file.is_file():
            return self.answer(404)
        kind = TYPES.get(file.suffix) or mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        self.answer(200, file.read_bytes(), kind)

    def send_asset(self, path, name):
        try:
            file = self.desk.game.file(name, self.desk.assets) if path == "/file" else self.desk.open_one().path(name)
        except Wrong:
            return self.answer(404)
        if not file or not file.is_file():
            return self.answer(404)
        self.answer(200, file.read_bytes(), "image/png" if path == "/picture" else "application/octet-stream")

    def do_POST(self):
        size = int(self.headers.get("Content-Length") or 0)
        if not self.allowed() or not 0 <= size <= MOST_BYTES:
            self.close_connection = True
            return self.answer(403)
        body, url = self.rfile.read(size), urllib.parse.urlsplit(self.path)
        try:
            result = self.do(url, body)
        except Wrong as wrong:
            return self.answer(409, json.dumps({"wrong": str(wrong)}).encode())
        except OSError as wrong:
            return self.answer(409, json.dumps({"wrong": f"{wrong.strerror}: {wrong.filename}"}).encode())
        except Exception as wrong:      # A flaw of ours: the page says it, and the window tells where.
            traceback.print_exc()
            return self.answer(500, json.dumps({"wrong": f"{type(wrong).__name__}: {wrong}"}).encode())
        self.answer(200, json.dumps(result, ensure_ascii=False).encode())

    def do(self, url, body):
        if url.path == "/picture":
            return self.desk.open_one().save_picture(dict(urllib.parse.parse_qsl(url.query)).get("name", ""), body)
        name = url.path.removeprefix("/do/") if hasattr(str, "removeprefix") else url.path[4:]
        action = getattr(Desk, name, None)
        need(url.path.startswith("/do/") and callable(action) and not name.startswith("_"), f"{name} is nothing it can do")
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
