"""The game's files, for the page to show what a fight has: only read, and only from here."""
import json
import pathlib
import re

import fightkit as kit
import gamefiles as files
from gamefiles import Wrong, need

from . import ROOT

SETTINGS = ROOT / "settings.json"
SHOWN = re.compile(r"(?:arc|remastered/arc)/[A-Za-z0-9_./-]+\.(?:arc|dds)$")
MOST_RECENT = 12
PLACES_OF = ("e04", "b01")       # The players' of a map, and the enemies'.
PLACE_GROUPS = files.PLACES_HEAD.size + 4 * 10     # How many groups it has and where they are.


class Settings:
    """What the editor remembers: where the game's files are and the last mods."""

    def __init__(self, path=SETTINGS):
        self.path = path
        try:
            self.kept = json.loads(path.read_text("utf-8"))
        except (OSError, ValueError):
            self.kept = {}

    def get(self, key, other=None):
        return self.kept.get(key, other)

    def set(self, **given):
        self.kept.update(given)
        self.path.write_text(json.dumps(self.kept, indent=2, ensure_ascii=False), encoding="utf-8", newline="\n")

    def opened(self, folder):
        recent = [folder] + [one for one in self.get("recent", []) if one != folder]
        self.set(recent=recent[:MOST_RECENT])


class Game:
    def __init__(self, settings):
        self.settings = settings

    @property
    def data(self):
        """The game's files, extracted with OpenKH, or None."""
        folder = self.settings.get("data")
        return pathlib.Path(folder) if folder and (pathlib.Path(folder) / "arc/boss").is_dir() else None

    def of_the_kit(self, source=None):
        """The same for FightKit, which reads the packages too. source: another mod's assets."""
        need(self.settings.get("data") and self.settings.get("game"),
             "this needs the game's files: say where they are in the settings")
        return files.Game(self.settings.get("data"), self.settings.get("game"), source)

    def set(self, data, game):
        """Says where they are, once they are seen to be there."""
        if data or game:
            files.Game(data, game)
        self.settings.set(data=data, game=game)

    def file(self, path, assets=None):
        """One of the game's, or of the mod that is open, which goes first."""
        need(SHOWN.fullmatch(path) and ".." not in path, f"{path} is not a file of the game's")
        for folder in (assets, self.data):
            if folder and (folder / path).is_file():
                return folder / path
        return None

    def archives(self, names, assets=None):
        """[the archives of names that are there]"""
        return [name for name in names if self.file(name, assets)]

    def maps(self):
        """Those that can be copied, by the letters of their world."""
        return sorted(path.stem for path in (self.data / "arc/map").glob("*.arc") if re.fullmatch(r"[a-z]{2}\d\d", path.stem)
                      and not re.fullmatch(r"vs2\d", path.stem)) if self.data else []

    def places(self, map_name, assets=None):
        """Where the players and the enemies start in a map of the Arena: {"players": [[x, y, z, turn]], ...}."""
        path = f"arc/preset/vs/{map_name}ex.arc"
        file, found = self.file(path, assets), {"players": [], "enemies": []}
        for entry in files.read_archive(file.read_bytes(), path) if file else []:
            for what, group in zip(found, PLACES_OF):
                if entry.name == f"{map_name}-{group}_.olo":
                    found[what] = read_places(entry.data)
        return found


def read_places(data):
    """[[x, y, z, turn]] of a list of the game (.olo), all its groups."""
    count, at = (int.from_bytes(data[PLACE_GROUPS + 4 * i:PLACE_GROUPS + 4 * i + 4], "little") for i in range(2))
    places = []
    for i in range(count):
        *_, many, first = files.PLACES_GROUP.unpack_from(data, at + files.PLACES_GROUP.size * i)
        for k in range(many):
            row = files.PLACE.unpack_from(data, first + files.PLACE_SIZE * k)
            places.append([round(value, 3) for value in (*row[1:4], row[5])])
    floor = max((place[1] for place in places), default=0)
    return [place for place in places if place[1] >= floor - 2]     # Some wait far below it.


def moves_of(code):
    """FightKit's list of what a script can say of a boss, and the number of each of his named animations."""
    library = (kit.HERE / "Library.lua").read_text("utf-8")
    profile = re.search(rf"(?ms)^Fight\.bosses\.{code} = \{{(.*?)^\}}", library)
    named = re.search(r"(?ms)^    motions = \{(.*?)\}", profile[1]) if profile else None
    return {**kit.moves_of(code), "numbers": dict(re.findall(r'(\w+) = "(\w+)"', named[1])) if named else {}}


def tables():
    """What FightKit knows by its name."""
    return {
        "enemies": kit.ENEMIES, "arenaBosses": kit.ARENA_BOSSES, "storyBosses": kit.STORY_BOSSES, "maps": kit.MAPS,
        "otherFaces": kit.OTHER_FACES, "songs": list(kit.SONGS_OF), "copied": list(kit.COPIED),
        "modEffects": sorted(kit.MOD_EFFECTS), "mapPictures": sorted(kit.MAP_PICTURES),
        "moves": {code: moves_of(code) for code in kit.STORY_BOSSES.values()},
        "limits": {"rounds": kit.MOST_ROUNDS, "groups": kit.MOST_GROUPS, "together": kit.MOST_TOGETHER, "kinds": kit.MOST_KINDS,
                   "effects": kit.MOST_EFFECTS, "name": kit.MOST_NAME, "song": kit.LAST_SONG, **kit.NUMBERS},
    }
