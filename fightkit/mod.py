"""The folder of a mod, and the numbers that its own bosses and maps have."""
import hashlib
import pathlib
import re

import gamefiles as files
from gamefiles import need
from texts import key_and_value, named, plain

OWN = re.compile(r"([bm])(\d\d)ex\d\d$")
# The numbers of the game's own bosses, and of the online mod's. And those of its enemies.
TAKEN = {1, 2, 10, 11, 12, 20, 30, 31, 32, 40, 41, 42, 50, 51, 52, 53, 54, 55, 56, 60, 61, 62, 63,
         64, 66, 68, 69, 70, 71, 72, 73, 78, 79, 80, 81, 82, 83, 88, 89, 90, 91, 92, 93, 94, 95,
         96, 97, 98, 99}
TAKEN_ENEMIES = {*range(1, 31), 32, 40, 41, 42, *range(50, 61), *range(90, 96)}
FLIES = "flies"       # What goes after the code of an enemy that does.
PREFIX = 5            # Their motions go by the first five letters of the name.
OWN_MAPS = range(27, 100)
# What stands between two things in a line of a fight, or after a name.
NOT_IN_A_NAME = re.compile(r"[:#,/\r\n]|\sthen\s|\sx\s*\d+\s*$", re.I)
# On each console the mod manager takes what there is in a folder of its own.
CONSOLES = ("atmosphere/contents/010090C022978004", "kaihen/contents/0400b08022a58000")


def own(code):
    """"boss" or "enemy", if it can be the code of one of a mod's."""
    match = OWN.match(code)
    if not match or not int(match[2]) or int(match[2]) in (TAKEN if match[1] == "b" else TAKEN_ENEMIES):
        return None
    return "boss" if match[1] == "b" else "enemy"


def own_boss(code):
    return own(code) == "boss"


def archive_of(fighter):
    """Where the files of one of them are."""
    return f"arc/{own(fighter)}/{fighter}.arc"


def free_number(name, numbers, used):
    """One that the mod does not use. Which one depends on the name: two mods with the same
    number cannot be together, and so they seldom are."""
    free = [number for number in numbers if number not in used]
    need(free, "there are no numbers left for another one in this mod")
    return free[int(hashlib.md5(plain(name).encode()).hexdigest(), 16) % len(free)]


def need_name(kind, name):
    """A new one has to be read back from names.txt and from the rounds of a fight."""
    need(plain(name), "it needs a name")
    need(named(f"{kind} {plain(name)}")[1] and not NOT_IN_A_NAME.search(name),
         f'"{plain(name)}" cannot be a name: those go without : # , / and "then", and do not end like x4')


class Mod:
    """Your mod. names.txt, in its folder, tells which files each name of yours has."""

    def __init__(self, folder):
        self.folder = pathlib.Path(folder)
        self.assets = self.folder / "assets"
        self.fights = self.assets / "fights"
        self.names = self.folder / "names.txt"
        self.bosses, self.enemies, self.maps = {}, {}, {}
        self.fliers = set()              # Those of its enemies that appear over the floor.
        for line in self.name_lines():
            self.learn(*key_and_value(line))

    def name_lines(self):
        return self.names.read_text(encoding="utf-8").splitlines() if self.names.exists() else []

    def learn(self, key, value):
        """Whether the line gives a name to files of the mod's: "boss Dark Eraqus: b21ex00"."""
        kind, name = named(key)
        if not name:
            return False
        if kind == "boss":
            need(own_boss(value.lower()), f'"{key}: {value}": a boss of a mod\'s is like b21ex00')
            self.bosses[name] = value.lower()
        elif kind == "enemy":
            code, _, flies = value.lower().partition(" ")
            need(own(code) == "enemy" and flies.strip() in ("", FLIES),
                 f'"{key}: {value}": an enemy of a mod\'s is like m61ex00, or "m61ex00 {FLIES}"')
            self.enemies[name] = code
            if flies:
                self.fliers.add(code)
        else:
            need(value.isdigit() and int(value) in OWN_MAPS, f'"{key}: {value}": a map of a mod\'s goes from 27 to 99')
            self.maps[name] = int(value)
        return True

    @property
    def fighters(self):
        return {**self.enemies, **self.bosses}

    def line_of(self, kind_and_name, code):
        """How a text says which files a name has."""
        return f"{kind_and_name}: {code}" + (f" {FLIES}" if code in self.fliers else "")

    def add(self, kind, name, code):
        kept = [line for line in self.name_lines() if key_and_value(line)[0] != f"{kind} {plain(name)}"]
        self.folder.mkdir(parents=True, exist_ok=True)
        self.names.write_text("\n".join(kept + [self.line_of(f"{kind} {name}", code)]) + "\n", encoding="utf-8", newline="\n")

    def write(self, path, data):
        file = self.assets / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(data)
        print("  ", path)

    def write_archive(self, path, data, textures, source, game):
        """A new archive and its HD textures, whose list goes at its end: the online mod reads it
        from there, and so does the mod manager of the console."""
        for old, new, _ in textures:
            need(len(new) < 32, f"{new}: the name is too long")
            picture = f"remastered/{source}/{old}"
            need(game.find(picture), f"{game.data / picture} is missing: extract the HD textures too")
            self.write(f"remastered/{path}/{new}", game.read(picture))
        self.write(path, data + files.hd_list([(new, pixels) for _, new, pixels in textures]))
