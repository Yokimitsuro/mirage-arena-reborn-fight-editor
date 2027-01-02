"""What is behind the page, with a mod of its own in a folder that goes away. No file of the
game's is needed.    python -m unittest discover tests"""
import ast
import http.client
import json
import pathlib
import re
import struct
import subprocess
import sys
import tempfile
import threading
import unittest
import zipfile
import zlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from desk.desk import Desk                     # noqa: E402  (desk says where FightKit is)
from desk.platforms import CONSOLES            # noqa: E402
from desk.server import serve                  # noqa: E402
from desk.settings import Settings             # noqa: E402
from gamefiles import Wrong                    # noqa: E402


def png(width=16, height=16):
    def part(name, data):
        return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))
    rows = b"".join(b"\0" + b"\xff\xff\xff\x80" * width for _ in range(height))
    return b"\x89PNG\r\n\x1a\n" + part(b"IHDR", struct.pack(">2I5B", width, height, 8, 6, 0, 0, 0)) \
        + part(b"IDAT", zlib.compress(rows)) + part(b"IEND", b"")


FIGHT = "name: The first\nmap: Arena\nlevel: 14\nround: Flood x4\nround: Master Eraqus\n"


class WithAMod(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.folder = pathlib.Path(self.temporary.name) / "my mod"
        self.desk = Desk(Settings(self.folder.parent / "settings.json"))
        self.desk.new_mod(str(self.folder), 'It has "quotes": and more', "Somebody", "A fight")

    def texts(self):
        return self.desk.contents()["texts"]


class TheMod(WithAMod):
    def test_what_is_said_of_it_comes_back(self):
        self.assertEqual(self.desk.contents()["head"],
                         {"title": 'It has "quotes": and more', "originalAuthor": "Somebody", "description": "A fight"})
        with self.assertRaises(Wrong):
            self.desk.new_mod(str(self.folder), "Another", "", "")

    def test_every_mistake_has_its_line(self):
        wrong = self.desk.save({"bad.txt": "name: Bad\nlevel: 9\nmap: Moon\nstars: 9\nround: Floood x4\nround: Flood\n",
                                "bad.scene": "scene 100\n0 camera boss 1 2\n"})
        self.assertEqual([(one["file"], one["line"]) for one in wrong],
                         [("bad.scene", 2), ("bad.txt", 3), ("bad.txt", 4), ("bad.txt", 5)])

    def test_a_text_is_kept_as_it_was_written(self):
        text = "# Mine\r\nname: Ñandú 日本\r\n\r\nround: Flood   # four\r\n"
        self.desk.save({"mine.txt": text})
        self.assertEqual(self.texts()["mine.txt"], text)

    def test_names_that_leave_the_folder(self):
        for name in ("../out.txt", "a/b.txt", "a\\b.txt", "c:x.txt", ".txt", ".hidden.txt", "a.exe", "", "a.txt\n", "a.txt/../b.txt"):
            for action in (lambda: self.desk.save({name: "x"}), lambda: self.desk.remove(name),
                           lambda: self.desk.rename("a.txt", name), lambda: self.desk.open_one().save_picture(name, png())):
                with self.assertRaises(Wrong, msg=repr(name)):
                    action()

    def test_a_new_name_goes_into_the_fights(self):
        self.desk.save({"one.txt": FIGHT + "script Master Eraqus: his.lua   # his\n# his.lua\n", "his.lua": "boss.health = 100\n"})
        self.desk.rename("his.lua", "hers.lua")
        self.assertIn("script Master Eraqus: hers.lua   # his\n# his.lua\n", self.texts()["one.txt"])
        self.assertEqual(self.desk.check(), [])

    def test_a_song_of_its_own(self):
        """One that the game could not play is said at once. (What a right one becomes, FightKit's tests see.)"""
        mod = self.desk.open_one()
        for name, data in (("night.ogg", b"OggS and nothing else"), ("night.ogg", b""), ("night.exe", b""), ("../night.ogg", b"")):
            with self.assertRaises(Wrong, msg=name):
                mod.save_song(name, data)
        self.assertEqual(self.desk.contents()["songs"], {})
        mod.fights.joinpath("night.ogg").write_bytes(b"one")
        self.assertEqual([*self.desk.contents()["songs"]], ["night.ogg"])
        self.assertEqual(self.desk.save({"one.txt": FIGHT + "round music: night.ogg\nmusic: Dark Hide\n"}), [])
        self.assertEqual(self.desk.save({"one.txt": FIGHT + "round music: day.ogg\n"}),
                         [{"file": "one.txt", "line": 6, "text": "day.ogg is not beside the text"}])

    def test_names_written_by_hand(self):
        (self.folder / "names.txt").write_text("boss Dark Eraqus: b21ex00\nboss : b22ex00\nmap  Old  Ruins: 30\nboss\n"
                                               "enemy Dark Chili: m62ex00 flies\n", "utf-8")
        contents = self.desk.contents()
        self.assertEqual(contents["enemies"], {"Dark Chili": "m62ex00"})
        self.assertEqual((contents["bosses"], contents["maps"]), ({"Dark Eraqus": "b21ex00"}, {"Old  Ruins": 30}))

    def test_what_is_taken_away_is_kept(self):
        for turn in range(2):
            self.desk.save({"one.txt": f"{FIGHT}# {turn}\n"})
            self.desk.remove("one.txt")
        self.assertEqual(self.texts(), {})
        self.assertEqual(sorted(path.name for path in (self.folder / "removed").iterdir()), ["one 2.txt", "one.txt"])


class TheFourPlatforms(WithAMod):
    def setUp(self):
        super().setUp()
        self.desk.save({"one.txt": FIGHT})
        self.desk.new("script", "Master Eraqus")
        self.desk.new("scene", "Master Eraqus")
        self.desk.new("effect", "dark_flame")
        for name in re.findall(r"(?m)^ *picture: *(\S+)", self.texts()["dark_flame.effect"]):
            self.desk.open_one().save_picture(name, png())
        self.desk.save({"one.txt": FIGHT + "effects: dark_flame\nscript Master Eraqus: master_eraqus.lua\n"
                                           "scene Master Eraqus: master_eraqus.scene\nwalls: arena.walls\n",
                        "arena.walls": "effect: dark_flame\nwall: 5 -10 to 5 10 height -1 to 6\n",
                        "nobody.walls": "effect: dark_flame\nwall: 5 -10 to 5 10 height -1 to 6\n"})

    def finished(self):
        result = self.desk.finish()
        self.assertNotIn("wrong", result, result.get("wrong"))
        return result

    def test_one_finish_is_enough_for_all(self):
        self.assertFalse(any(one["ready"] for one in self.desk.platforms().values()))
        result = self.finished()
        self.assertEqual({name: (one["ready"], one["needs"]) for name, one in result["platforms"].items()},
                         {"steam": (True, "manager"), "epic": (True, "manager"), "switch": (True, "copy"), "switch2": (True, "copy")})
        with zipfile.ZipFile(result["package"]["file"]) as package:
            names = set(package.namelist())
        for start in ("assets/fights", *(f"{folder}/romfs/bbsonline/fights" for folder in CONSOLES.values())):
            for name in ("one.txt", "master_eraqus.lua", "master_eraqus.scene", "arena.walls"):
                self.assertIn(f"{start}/{name}", names)
        for folder in ("assets", *(f"{folder}/romfs" for folder in CONSOLES.values())):
            self.assertTrue(any(re.match(rf"{re.escape(folder)}/kh1fx/e\w+\.fx$", name) for name in names), folder)
        self.assertFalse([name for name in names if name.endswith((".png", ".effect", ".half"))])

    def test_a_change_asks_for_another_finish(self):
        self.finished()
        self.desk.save({"one.txt": self.texts()["one.txt"].replace("level: 14", "level: 15")})
        self.assertEqual([one["ready"] for one in self.desk.platforms().values()], [True, True, False, False])
        self.assertEqual(self.desk.platforms()["switch2"]["missing"], ["fights/one.txt"])
        self.finished()
        self.assertTrue(all(one["ready"] for one in self.desk.platforms().values()))

    def test_a_file_of_the_games_needs_the_mod_manager(self):
        for name in ("arc/boss/b99ex00.arc", "sound/win/se/act/se0495.win32.scd"):
            file = self.folder / "assets" / name
            file.parent.mkdir(parents=True)
            file.write_bytes(b"ARC\0")
            platforms = self.finished()["platforms"]
            self.assertEqual([one["needs"] for one in platforms.values()], ["manager"] * 2 + ["console_manager"] * 2, name)
            file.unlink()

    def test_names_that_a_console_does_not_find(self):
        file = self.folder / "assets/arc/boss/Mi jefe.arc"
        file.parent.mkdir(parents=True)
        file.write_bytes(b"ARC\0")
        for one in self.finished()["platforms"].values():
            self.assertEqual([(warning["kind"], warning["files"]) for warning in one["warnings"]], [("names", ["arc/boss/Mi jefe.arc"])])

    def test_nothing_is_made_of_a_wrong_mod(self):
        self.desk.save({"two.txt": FIGHT + "stars: 6\n"})
        self.assertEqual([one["file"] for one in self.desk.finish()["wrong"]], ["two.txt"])
        self.assertFalse(list(self.folder.glob("*.zip")))


class TheDoor(WithAMod):
    """Another page of the same browser cannot use the editor, nor see what it has."""

    def setUp(self):
        super().setUp()
        self.server, address = serve(self.desk, 0)
        self.key = address.partition("#")[2]
        self.host = f"127.0.0.1:{self.server.server_port}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def ask(self, method, path, body=None, raw=False, **headers):
        connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=10)
        headers = {"Host": self.host, "X-Key": self.key, **{name.replace("_", "-"): value for name, value in headers.items()}}
        if raw:                                # http.client tidies the paths of the others.
            connection.putrequest(method, path, skip_host=True)
            for name, value in headers.items():
                connection.putheader(name, value)
            connection.endheaders()
        else:
            connection.request(method, path, json.dumps(body or {}) if method == "POST" else None, headers)
        answer = connection.getresponse()
        data = answer.read()
        connection.close()
        return answer.status, data

    def test_who_may_ask(self):
        self.assertEqual(self.ask("POST", "/do/check"), (200, b"[]"))
        self.assertEqual(self.ask("POST", "/do/check", Origin=f"http://{self.host}")[0], 200)
        for wrong in ({"X_Key": ""}, {"X_Key": "x" * 32}, {"Origin": "http://evil.example"}, {"Origin": "null"},
                      {"Host": "evil.example"}, {"Host": f"localhost:{self.server.server_port}"}):
            self.assertEqual(self.ask("POST", "/do/save", {"texts": {"evil.txt": "x"}}, **wrong)[0], 403, wrong)
            self.assertEqual(self.ask("GET", "/picture?name=a.png", **wrong)[0], 403, wrong)
        self.assertEqual(self.texts(), {})

    def test_what_it_gives(self):
        self.assertEqual(self.ask("GET", "/")[0], 200)
        self.assertEqual(self.ask("GET", "/pages/fight/index.js")[0], 200)
        self.assertEqual(self.ask("GET", "/", Host="evil.example")[0], 404)
        for path in ("/../editor.py", "/%2e%2e/editor.py", "/..%5Ceditor.py", "/web/../../editor.py", "/C:/Windows/win.ini",
                     "/settings.json"):
            self.assertEqual(self.ask("GET", path, raw=True)[0], 404, path)
        for name in ("arc/../../mod.yml", "mod.yml", "/etc/passwd", "arc/boss/../../../x.arc"):
            self.assertEqual(self.ask("GET", f"/file?name={name}")[0], 404, name)

    def test_what_it_does_not_do(self):
        for name in ("_x", "__init__", "assets", "nothing", "save/../check", ""):
            self.assertEqual(self.ask("POST", f"/do/{name}")[0], 409, name)
        self.assertEqual(self.ask("GET", "/do/check")[0], 404)


class TheProgram(unittest.TestCase):
    """As windows/ runs it: they talk by lines."""

    def test_it_says_where_it_is_and_asks_for_a_folder(self):
        with tempfile.TemporaryDirectory() as folder:
            settings = pathlib.Path(folder) / "own/settings.json"
            editor = subprocess.Popen([sys.executable, "-B", ROOT / "editor.py", "--hosted", "--settings", settings],
                                      stdin=subprocess.PIPE, stdout=subprocess.PIPE)
            late = threading.Timer(30, editor.kill)            # Or a flaw would have this waiting for ever.
            late.start()
            self.addCleanup(late.cancel)
            with editor.stdin as hears, editor.stdout as says:
                _, _, host, page = json.loads(says.readline())["address"].split("/")
                given = {}

                def choose():
                    door = http.client.HTTPConnection(host, timeout=20)
                    door.request("POST", "/do/ask_folder", json.dumps({"title": "Una carpeta ñ"}), {"X-Key": page[1:]})
                    given["said"] = json.loads(door.getresponse().read())
                    door.close()
                asks = threading.Thread(target=choose)
                asks.start()
                self.assertEqual(json.loads(says.readline()), {"choose_folder": "Una carpeta ñ"})
                hears.write(json.dumps(folder + "/ñ").encode() + b"\n")
                hears.flush()
                asks.join(20)
                self.assertEqual(given["said"], folder + "/ñ")
            self.assertEqual(editor.wait(20), 0)               # Nobody is there any more.


class TheFiles(unittest.TestCase):
    def test_an_old_python_reads_them(self):
        files = [path for folder in ("desk", "fightkit", "tools") for path in (ROOT / folder).glob("*.py")]
        for path in [ROOT / "editor.py", *files]:
            ast.parse(path.read_text("utf-8"), str(path), feature_version=(3, 8))


if __name__ == "__main__":
    unittest.main()
