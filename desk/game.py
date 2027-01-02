"""The game's files, for the page to show what a fight has: only read, and only from here."""
import pathlib
import re
import struct

import gamefiles as files
import rooms
from gamefiles import need

SHOWN = re.compile(r"(?:arc|remastered/arc)/[A-Za-z0-9_./-]+\.(?:arc|dds)$")
CAN_BE_COPIED = re.compile(r"(?!vs2\d)[a-z]{2}\d\d")       # Of the maps: not the online mod's.
PLACES_OF = {"players": "e04", "enemies": "b01"}           # In a map of the Arena, the list of each.
PLACE_GROUPS = files.PLACES_HEAD.size + 4 * 10             # How many groups it has and where they are.
# Where a song's file (.scd) says where its sound starts, and what there is there: its size and, after five numbers, the
# size of what goes before it, which is some marks, another head and the first pages of an Ogg file.
SOUND_AT, SOUND, MARK, SOUND_HEAD = 0x3C, struct.Struct("<I20x2I"), struct.Struct("<4xI"), struct.Struct("<2xB13xII8x")
FAR_BELOW = 2                                              # Metres. Some wait under the floor.


class Game:
    def __init__(self, settings):
        self.settings = settings

    @property
    def data(self):
        """The files extracted from the game, or None."""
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

    def song(self, number):
        """A song of the game's as a file that a browser plays, or None."""
        found = sorted((self.data / "sound/win/bgm").glob(f"{number:03d}*.win32.scd")) if self.data else []
        return ogg_of(found[0].read_bytes()) if found else None

    def maps(self):
        """Those that can be copied, by the letters of their world."""
        names = (path.stem for path in (self.data / "arc/map").glob("*.arc")) if self.data else ()
        return sorted(name for name in names if CAN_BE_COPIED.fullmatch(name))

    def places(self, map_name, assets=None):
        """Where the players and the enemies start in a map of the Arena: {"players": [[x, y, z, turn]], ...}."""
        if rooms.places_of(map_name):
            return rooms.places_of(map_name)
        path = f"arc/preset/vs/{map_name}ex.arc"
        file = self.file(path, assets)
        entries = files.read_archive(file.read_bytes(), path) if file else []
        lists = {entry.name: entry.data for entry in entries}
        named = {what: lists.get(f"{map_name}-{group}_.olo") for what, group in PLACES_OF.items()}
        return {what: read_places(data) if data else [] for what, data in named.items()}


def ogg_of(data):
    """The Ogg Vorbis file that there is inside one of the game's."""
    at, = struct.unpack_from("<I", data, *struct.unpack_from("<I", data, SOUND_AT))
    size, before, marks = SOUND.unpack_from(data, at)
    first, rest = at + SOUND.size, at + SOUND.size + before
    for _ in range(marks):
        first += MARK.unpack_from(data, first)[0]
    key, skipped, pages = SOUND_HEAD.unpack_from(data, first)
    first += SOUND_HEAD.size + skipped
    return bytes(byte ^ key for byte in data[first:first + pages]) + data[rest:rest + size]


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
    return [place for place in places if place[1] >= floor - FAR_BELOW]
