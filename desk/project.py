"""The mod that is open: its texts and pictures, and what FightKit does with them."""
import contextlib
import io
import json
import pathlib
import re
import threading

import fightkit as kit
from gamefiles import Wrong, need

from .game import moves_of

TEXTS = (".txt", ".scene", ".effect", ".walls", ".lua")
PICTURE = ".png"
NAME = re.compile(r"[^\\/:*?\"<>|\x00-\x1f]{1,50}\.(?:txt|scene|effect|walls|lua|png)$", re.I)
PNG = b"\x89PNG\r\n\x1a\n"
LARGEST_PICTURE = 32 << 20
HEAD = ("title", "originalAuthor", "description")
REMOVED = "removed"          # Where what is taken away goes: nothing is deleted here.
ALONE = threading.Lock()     # FightKit says what it does by printing it.


def told(action, *arguments):
    """What an action of FightKit's prints."""
    said = io.StringIO()
    with ALONE, contextlib.redirect_stdout(said):
        action(*arguments)
    return said.getvalue()


class Project:
    def __init__(self, folder):
        self.folder = pathlib.Path(folder)
        need(self.folder.is_absolute(), "say the whole path of the folder")

    @property
    def mod(self):
        return kit.Mod(self.folder)

    @property
    def fights(self):
        return self.folder / "assets/fights"

    def path(self, name):
        need(NAME.fullmatch(name) and not name.startswith("."), f"{name}: a file cannot be called like that")
        return self.fights / name

    # ---- what it has

    def contents(self):
        """All that the page needs of it."""
        texts, pictures, odd = {}, {}, []
        for path in sorted(self.fights.iterdir()) if self.fights.is_dir() else []:
            if path.suffix.lower() in TEXTS:
                try:
                    texts[path.name] = path.read_bytes().decode("utf-8-sig")
                except UnicodeDecodeError:
                    odd.append(path.name)
            elif path.suffix.lower() == PICTURE:
                pictures[path.name] = path.stat().st_mtime_ns
        mod = self.mod
        return {"folder": str(self.folder), "head": self.head(), "texts": texts, "pictures": pictures, "odd": odd,
                "bosses": self.called("boss", mod.bosses), "maps": self.called("map", mod.maps),
                "moves": {code: self.moves(code) for code in mod.bosses.values()}}

    def moves(self, code):
        """What a script can ask of a boss of the mod's: the same as of whom he was copied from."""
        script = self.folder / f"assets/lua/{code}.lub"
        data = script.read_bytes() if script.is_file() else b""
        library = (kit.HERE / "Library.lua").read_text("utf-8")
        for known in kit.STORY_BOSSES.values():
            attacks = re.search(rf"(?ms)^Fight\.bosses\.{known} = .*?^    attacks = \{{(.*?)^    \}}", library)
            if attacks and all(state.encode() in data for state in re.findall(r'"(\w+)"', attacks[1])):
                return moves_of(known)
        return {"attacks": [], "answers": [], "shots": [], "motions": [], "numbers": {}}

    def called(self, kind, names):
        """{name with its capitals: files} of names.txt."""
        lines = self.mod.names.read_text("utf-8").splitlines() if self.mod.names.exists() else []
        written = {kit.plain(line.partition(":")[0]): line.partition(":")[0].split(None, 1)[1].strip()
                   for line in lines if line.lower().startswith(kind + " ") and ":" in line}
        return {written.get(f"{kind} {name}", name): code for name, code in names.items()}

    def head(self):
        """What the mod manager shows."""
        path = self.folder / "mod.yml"
        found = dict.fromkeys(HEAD, "")
        for line in path.read_text("utf-8-sig").splitlines() if path.exists() else []:
            key, colon, value = line.partition(":")
            if colon and key in found:
                value = value.strip()
                try:
                    found[key] = json.loads(value) if value.startswith('"') else value.strip("'")
                except ValueError:
                    found[key] = value.strip('"')
        return found

    # ---- what changes

    def write_head(self, given):
        path = self.folder / "mod.yml"
        old = path.read_text("utf-8-sig") if path.exists() else ""
        before, mark, after = re.split(r"(?m)^(assets:)", old, maxsplit=1) if re.search(r"(?m)^assets:", old) else (old, "", "")
        kept = [line for line in before.splitlines() if line.partition(":")[0] not in (*HEAD, "game") and line.strip()]
        lines = [f"{key}: {json.dumps(' '.join(str(given.get(key, '')).split()), ensure_ascii=False)}" for key in HEAD]
        self.folder.mkdir(parents=True, exist_ok=True)
        path.write_text("\n".join(lines + ["game: bbs"] + kept) + "\n" + mark + after, encoding="utf-8", newline="\n")

    def save(self, name, text):
        path = self.path(name)
        need(path.suffix.lower() in TEXTS, f"{name} is not a text of a fight")
        path.parent.mkdir(parents=True, exist_ok=True)
        # As a whole or not at all, whatever happens meanwhile.
        half = path.with_name(path.name + ".half")
        half.write_bytes(text.encode("utf-8"))
        half.replace(path)

    def save_picture(self, name, data):
        path = self.path(name)
        need(path.suffix.lower() == PICTURE and data[:len(PNG)] == PNG, f"{name} is not a PNG")
        need(len(data) <= LARGEST_PICTURE, f"{name} is too large")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

    def rename(self, old, new):
        """And the fights that name it do so by its new name."""
        source, target = self.path(old), self.path(new)
        need(source.is_file(), f"{old} is not there")
        need(source.suffix.lower() == target.suffix.lower(), "its ending stays")
        need(not target.exists() or target.samefile(source), f"{new} is there already")
        source.rename(target)
        for text in self.fights.glob("*.txt"):
            said = text.read_bytes()
            changed = re.sub(rb"(?m)^([^#:\r\n]*:[ \t]*)" + re.escape(old.encode()) + rb"(?=[ \t]*(?:#|\r?$))",
                             lambda line: line[1] + new.encode(), said)
            if changed != said:
                text.write_bytes(changed)

    def remove(self, name):
        source = self.path(name)
        need(source.is_file(), f"{name} is not there")
        folder = self.folder / REMOVED
        folder.mkdir(exist_ok=True)
        target, number = folder / name, 1
        while target.exists():
            number += 1
            target = folder / f"{source.stem} {number}{source.suffix}"
        source.rename(target)

    # ---- what FightKit makes

    def new(self, kind, name, **more):
        """A scene, an effect, some walls, a boss or a map to start from. It gives its file."""
        mod = self.mod
        if kind == "scene":
            told(kit.new_scene, mod, name)
            return kit.file_name(name, ".scene")
        if kind == "effect":
            told(kit.new_effect, mod, name)
            return f"{name}.effect"
        if kind == "walls":
            told(kit.new_walls, mod, name, more["effect"], more["game"])
            return kit.file_name(name, ".walls")
        if kind == "script":
            code = {**kit.lookup(kit.STORY_BOSSES), **mod.bosses}.get(kit.plain(name))
            need(code, f"{name} takes no script")
            file = kit.file_name(name, ".lua")
            need(not self.path(file).exists(), f"{file} is there already")
            self.save(file, kit.first_script(name, more.get("like") or code))
            return file
        if kind == "boss":
            source = more.get("source")
            told(kit.new_boss, mod, name, more["like"], more["game"](source), None, None, bool(source), bool(source))
        elif kind == "map":
            told(kit.new_map, mod, name, more["like"], more["game"](None), more.get("center"), more.get("radius", 9.0),
                 more.get("height", 0.0))
        else:
            raise Wrong(f"there is nothing called {kind}")
        return None
