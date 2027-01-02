"""The mod that is open: its texts and pictures, and the ones to start from that FightKit makes."""
import contextlib
import io
import pathlib
import re
import threading

import arena
import songs
from bosses import new_boss, new_enemy
from gamefiles import Wrong, need
from library import first_script
from maps import new_map
from mod import Mod
from starters import new_effect, new_scene, new_walls
from texts import file_name, lookup, plain

from .head import read_head, write_head
from .tables import moves_of_script

TEXTS = (".txt", ".scene", ".effect", ".walls", ".lua")
PICTURE = ".png"
ENDINGS = "|".join(ending[1:] for ending in (*TEXTS, PICTURE, *songs.ENDINGS))
NAME = re.compile(r"[^\\/:*?\"<>|\x00-\x1f]{1,50}\.(?:" + ENDINGS + ")$", re.I)
PNG = b"\x89PNG\r\n\x1a\n"
LARGEST_PICTURE = 32 << 20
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
        return Mod(self.folder)

    @property
    def fights(self):
        return self.folder / "assets/fights"

    @property
    def yml(self):
        return self.folder / "mod.yml"

    def files(self):
        """Those beside the fights, and the fights."""
        return sorted(self.fights.iterdir()) if self.fights.is_dir() else []

    def path(self, name):
        need(NAME.fullmatch(name) and not name.startswith("."), f"{name}: a file cannot be called like that")
        return self.fights / name

    # ---- what it has

    def contents(self):
        """All that the page needs of it."""
        texts, pictures, heard, odd = {}, {}, {}, []
        for path in self.files():
            if path.suffix.lower() in TEXTS:
                try:
                    texts[path.name] = path.read_bytes().decode("utf-8-sig")
                except UnicodeDecodeError:
                    odd.append(path.name)
            elif path.suffix.lower() == PICTURE:
                pictures[path.name] = path.stat().st_mtime_ns
            elif path.suffix.lower() in songs.ENDINGS:
                heard[path.name] = path.stat().st_mtime_ns
        mod = self.mod
        return {"folder": str(self.folder), "head": self.head(), "texts": texts, "pictures": pictures, "songs": heard, "odd": odd,
                "bosses": self.called("boss", mod.bosses), "enemies": self.called("enemy", mod.enemies),
                "maps": self.called("map", mod.maps),
                "moves": {code: self.moves(code) for code in mod.bosses.values()}}

    def moves(self, code):
        script = self.folder / f"assets/lua/{code}.lub"
        return moves_of_script(script.read_bytes() if script.is_file() else b"")

    def called(self, kind, names):
        """{name with its capitals: files} of names.txt."""
        keys = [line.partition(":")[0].split(None, 1) for line in self.mod.name_lines()]
        written = {plain(" ".join(key)): key[1].strip() for key in keys if len(key) == 2}
        return {written.get(f"{kind} {name}", name): code for name, code in names.items()}

    def head(self):
        return read_head(self.yml)

    # ---- what changes

    def write_head(self, given):
        write_head(self.yml, given)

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

    def save_song(self, name, data):
        path = self.path(name)
        need(path.suffix.lower() in songs.ENDINGS, f"{name} is not a song")
        songs.converted(data, name)      # Wrong, if it cannot be made one of the game's.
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

    # ---- what there is to start from. Each gives its file, if it is one.

    def new_scene(self, name):
        told(new_scene, self.mod, name)
        return file_name(name, ".scene")

    def new_effect(self, name):
        told(new_effect, self.mod, name)
        return f"{name}.effect"

    def new_walls(self, name, effect, game):
        told(new_walls, self.mod, name, effect, game.of_the_kit)
        return file_name(name, ".walls")

    def new_script(self, name, like=None):
        """like: the code of whom a boss of the mod's was copied from, for the moves of the example."""
        code = {**lookup(arena.STORY_BOSSES), **self.mod.bosses}.get(plain(name))
        need(code, f"{name} takes no script")
        file = file_name(name, ".lua")
        need(not self.path(file).exists(), f"{file} is there already")
        self.save(file, first_script(name, like or code))
        return file

    def new_boss(self, name, like, game, source=None):
        """source: the assets of another mod, with his scene and his plate."""
        told(new_boss, self.mod, name, like, game.of_the_kit(source), None, None, bool(source), bool(source))

    def new_enemy(self, name, like, game, source=None):
        told(new_enemy, self.mod, name, like, game.of_the_kit(source))

    def new_map(self, name, like, game, center=None, radius=9.0, height=0.0):
        told(new_map, self.mod, name, like, game.of_the_kit(), center, radius, height)

    def new(self, kind, name, game, **more):
        makers = {"scene": self.new_scene, "effect": self.new_effect, "script": self.new_script,
                  "walls": self.new_walls, "boss": self.new_boss, "enemy": self.new_enemy, "map": self.new_map}
        if kind not in makers:
            raise Wrong(f"there is nothing called {kind}")
        if kind in ("walls", "boss", "enemy", "map"):
            more["game"] = game
        return makers[kind](name, **more)
