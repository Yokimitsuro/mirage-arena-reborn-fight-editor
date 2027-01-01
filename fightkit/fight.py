"""The text of a fight, and whether it is right: the client would say the same in its log."""
import difflib
import re

import arena
import effects
import gamefiles as files
import pictures
import scenes
import walls
from arena import (MOST_EFFECTS, MOST_GROUPS, MOST_KINDS, MOST_LETTERS, MOST_NAME, MOST_OWN_BOSSES, MOST_ROUNDS,
                   MOST_SCRIPT, MOST_TOGETHER)
from gamefiles import Wrong, need
from library import moves_of
from mod import OWN_MAPS, PREFIX, Mod, own_boss
from texts import NAME_LANGUAGES, file_beside, key_and_value, letter_known, lookup, named, plain, text_of

ADDED = ("files", "pictures", "effect files")   # The lines that finish writes.
NEEDED = {"name": "the name is missing", "map": "the map is missing", "level": "the enemies' level is missing",
          "round": "there are no rounds"}


class Fight:
    """Wrong says what is wrong with it and in which line, so that nobody has to look for it in the game."""

    def __init__(self, mod, path):
        self.path, self.text = path, text_of(path)
        self.lines = self.text.replace("\r\n", "\n").rstrip("\n").split("\n")
        self.names = Mod(mod.folder)     # The mod's, and the ones that this text gives.
        self.used = {}                   # Those of them that it uses: {"boss dark eraqus": "b21ex00"}.
        self.map, self.bosses = 0, []    # Of its own, the bosses.
        self.rounds, self.played = 0, []     # How many it says; of the right ones, the line and the groups of (whose, how many).
        self.scripts, self.scenes = [], []   # (whose, its file)
        self.effects, self.walls = [], None
        self.presents = True             # Whether the boss comes in with his scene.
        self.shown, self.drawn = set(), {}   # Which pictures it says, and those of its own: {which: file}.
        self.said, self.whose = {}, {}   # In which line each thing is.
        self.line = 0                    # The one that is being read.
        self.read_all()
        self.check_all(mod)

    def at(self, number, action):
        """Does something about a line, for what is wrong to say which."""
        try:
            action()
        except Wrong as wrong:
            raise Wrong(f"{self.path.name}" + (f", line {number}" if number else "") + f": {wrong}") from None

    @property
    def fighters(self):
        return {kind for _, waves in self.played for wave in waves for kind, _ in wave}

    @property
    def first(self):
        """Who the last round starts with."""
        return [kind for kind, _ in self.played[-1][1][0]] if self.played else []

    # ---- its lines

    def read_all(self):
        for number, line in enumerate(self.lines, 1):
            self.at(number, lambda: self.names.learn(*key_and_value(line)))
        self.at(0, lambda: need(len(self.path.read_bytes()) <= MOST_LETTERS, "the file is too long"))
        for number, line in enumerate(self.lines, 1):
            self.at(number, lambda: self.note(number, line))
            self.at(number, lambda: self.read(line))

    def note(self, number, line):
        """Where each thing is said, and only once."""
        key, value = key_and_value(line)
        if key:
            need(value, f'nothing after "{key}:"')
            need(key == "round" or key not in self.said, f'"{key}" is there twice')
            self.said[key] = self.line = number

    def read(self, line):
        key, value = key_and_value(line)
        if key is None:
            need(not line.split("#")[0].strip(), 'a line is "word: value"')
            return
        word, _, rest = key.partition(" ")
        if key == "map":
            self.map = self.find(value, arena.every_map(), self.names.maps, "map")
        elif key == "round":
            self.read_round(value)
        elif key in arena.NUMBERS:
            low, high = arena.NUMBERS[key]
            need(re.fullmatch(r"\d{1,5}", value, re.A) and low <= int(value) <= high, f"{key} goes from {low} to {high}")
        elif key in ("music", "boss music"):
            self.read_song(key, value)
        elif key == "scene":
            need(value in ("yes", "no"), '"scene" is yes or no; one of yours is "scene Name: file.scene"')
            self.presents = value == "yes"
        elif word == "name":
            self.read_name(rest, value)
        elif key in (pictures.FACE, pictures.PLACE):
            self.read_picture(key, value)
        elif key == "effects":
            self.read_effects(value)
        elif key == "walls":
            need(file_beside(value, ".walls"), "the walls are a file beside this one, like room.walls")
            need((self.path.parent / value).is_file(), f"{value} is not beside the text")
            self.walls = value
        elif word == "script" and rest:
            need(file_beside(value, ".lua"), "the script is a file beside this one, like my_boss.lua")
            self.read_beside("script", rest, value, self.scripts)
        elif word == "scene" and rest:
            need(file_beside(value, ".scene"), "the scene is a file beside this one, like my_boss.scene")
            self.read_beside("scene", rest, value, self.scenes)
        else:
            need(key in ADDED or named(key)[1], f'"{key}" means nothing here')

    def read_round(self, value):
        """"Flood x4, Bruiser then Scrapper x2": its groups, one after another."""
        waves = [[self.enemies(group) for group in wave.split(",")]
                 for wave in re.split(r"\s+then\s+|/", value, flags=re.I)]
        self.rounds += 1
        need(self.rounds <= MOST_ROUNDS, f"at most {MOST_ROUNDS} rounds")
        need(all(sum(count for _, count in wave) <= MOST_TOGETHER for wave in waves),
             f'at most {MOST_TOGETHER} enemies at once; "then" leaves some for later')
        need(len(waves) <= MOST_GROUPS, f"at most {MOST_GROUPS} groups in a round")
        need(len({kind for wave in waves for kind, _ in wave}) <= MOST_KINDS,
             f"at most {MOST_KINDS} different enemies in a round")
        self.played.append((self.line, waves))

    def enemies(self, group):
        """(whose, how many) of "Flood x4"."""
        need(group.strip(), "an enemy is missing")
        times = re.search(r"\s+x\s*(\d+)\s*$", group, re.I | re.A)
        count = int(times[1]) if times else 1
        need(1 <= count <= MOST_TOGETHER, f"it is from x1 to x{MOST_TOGETHER}")
        return self.boss(group[:times.start()] if times else group), count

    def read_song(self, key, value):
        bosses = {**arena.ARENA_BOSSES, **arena.STORY_BOSSES}
        is_number = re.fullmatch(r"\d{1,5}", value, re.A) and 1 <= int(value) <= arena.LAST_SONG
        need(is_number or plain(value) in lookup({name: bosses[name] for name in arena.SONGS_OF})
             or (key, value) == ("boss music", "map"),
             f"the song is a number from 1 to {arena.LAST_SONG}, or the name of a boss: {', '.join(arena.SONGS_OF)}"
             + ('; or "map", for the map\'s own' if key == "boss music" else ""))

    @staticmethod
    def read_name(language, value):
        need(not language or language in NAME_LANGUAGES, f"the languages are {', '.join(NAME_LANGUAGES)}")
        need(len(value.encode()) <= MOST_NAME, "the name is too long")
        strange = [letter for letter in value if not letter_known(letter)]
        need(not strange, f'the game has not got some letter of the name: {"".join(strange)}')

    def read_picture(self, key, value):
        self.shown.add(key)
        if value.lower().endswith(".png"):
            need((self.path.parent / value).is_file(), f"{value} is not beside the text")
            self.drawn[key] = value
            return
        name = plain(value)
        if key == pictures.PLACE:
            code = lookup(arena.every_map()).get(name, int(name) if name.isdigit() else 0)
            need(code in arena.MAP_PICTURES, f'there is no picture of "{value}": it is a map of the Arena or a PNG of yours')
        elif not (name.isdigit() and int(name) in arena.FACE_NUMBERS):
            self.find(value, {**arena.everybody(), **arena.OTHER_FACES}, {}, "picture of")

    def read_effects(self, value):
        self.effects = [name.strip().lower() for name in value.split(",")]
        need(all(map(effects.NAME.match, self.effects)) and len(set(self.effects)) == len(self.effects) <= MOST_EFFECTS,
             'it is "effects: dark_flame, ring", the names of files beside this one without their ending, .effect: '
             "small letters, digits and _, 8 at most")

    def read_beside(self, what, name, file, files):
        """A script or a scene, and whose it is."""
        need((self.path.parent / file).is_file(), f"{file} is not beside the text")
        boss = self.boss(name)
        need((what, boss) not in self.whose, f'"{name}" has two {what}s')
        self.whose[what, boss] = self.line
        files.append((boss, file))

    # ---- who it names

    def boss(self, name):
        code = self.find(name, arena.everybody(), self.names.bosses, "enemy")
        if own_boss(str(code)) and code not in self.bosses:
            need(len(self.bosses) < MOST_OWN_BOSSES, f"at most {MOST_OWN_BOSSES} bosses of its own")
            need(all(code[:PREFIX] != other[:PREFIX] for other in self.bosses), f"{code} starts as another one of the fight's")
            self.bosses.append(code)
        return code

    def find(self, name, games, own, what):
        """The code of a name of the game's or of the mod's. The mod's is noted, for the text."""
        name = plain(name)
        code = lookup(games).get(name)
        if code is not None:
            return code
        if name in own:
            self.used[f"{'map' if what == 'map' else 'boss'} {name}"] = own[name]
            return own[name]
        if what == "enemy" and own_boss(name):
            return name
        if what == "map" and name.isdigit() and int(name) in OWN_MAPS:
            return int(name)
        close = difflib.get_close_matches(name, [*lookup(games), *own], 1)
        raise Wrong(f'there is no {what} "{name}"' + (f'; is it "{close[0]}"?' if close else ""))

    # ---- all of it together

    def check_all(self, mod):
        for boss, file in self.scripts:
            self.at(self.whose["script", boss], lambda: self.check_script(boss, file))
        for boss, file in self.scenes:
            line = self.whose["scene", boss]
            self.at(line, lambda: need(len(self.scenes) < 2, "a fight has one scene, and this one has more"))
            self.at(line, lambda: need(boss in self.first, f"{file}: a scene is of who comes first in the last round"))
            self.at(line, lambda: self.check_scene(mod.assets / f"arc/boss/{boss}.arc", boss, file))
        for name in self.effects if "effects" in self.said else ():
            self.at(self.said["effects"], lambda: need(
                (self.path.parent / f"{name}.effect").is_file() or self.of_the_mods(mod, name),
                f"{name}.effect is not beside the text; the online mod has {', '.join(sorted(arena.MOD_EFFECTS))}"))
        if self.walls:
            self.at(self.said["walls"], lambda: self.check_walls(mod))
        self.check_company()
        for key, what in NEEDED.items():
            names = {"name", "name ja", "name en"} if key == "name" else {key}
            self.at(0, lambda: need(names & {*self.said}, what))

    def check_script(self, boss, file):
        need(boss in self.bosses or boss in arena.STORY_BOSSES.values(),
             f"{file}: only a boss of the story, or of your own, can have a script")
        need(boss in self.fighters, f"{file}: no round has whose it is")
        data = (self.path.parent / file).read_bytes().replace(b"\r", b"")
        need(data, f"{file} is empty")
        need(len(data) <= MOST_SCRIPT, f"{file} is too long")

    def check_scene(self, path, boss, file):
        """path: his archive, if he is of the mod's."""
        scene = self.read_other(file, scenes.Scene)
        for name in scene.effects:
            self.check_effect(self.names, file, name)
        is_own, of_the_story = boss in self.bosses, boss in arena.STORY_BOSSES.values()
        for word, used in (("plays", scene.plays), ("hidden", scene.hidden)):
            need(is_own or of_the_story or not used, f'{file}: "{word}" is for the bosses of the story and your own; the '
                                                     "others come in as they always do")
        if not scene.cameras:
            need(is_own, f"{file}: it has no cameras; only a boss of your own may have them in his files")
            need(path.exists() and any(entry.name == f"ex{boss[1:3]}_ms000s.exa"
                                       for entry in files.read_archive(path.read_bytes(), path)),
                 f"{file}: {boss} has no scene in his files, and this one no cameras. fightkit.py scene writes one "
                 "with them")
        elif of_the_story:
            known = moves_of(boss)["motions"]
            script = "".join((self.path.parent / name).read_text("utf-8-sig") for who, name in self.scripts if who == boss)
            for frame, name in scene.plays:
                need(name in known or name.isdigit() or name in script,
                     f'{file}: frame {frame}: there is no animation "{name}"; there are {", ".join([*known, "numbers"])}')

    def check_walls(self, mod):
        self.check_effect(mod, self.walls, self.read_other(self.walls, walls.Walls).effect)

    def read_other(self, file, kind):
        """A text beside this one. What is wrong in it says its line, and not one of this."""
        try:
            return kind(text_of(self.path.parent / file))
        except Wrong as wrong:
            raise Wrong(f"{file}, {wrong}" if str(wrong).startswith("line") else f"{file}: {wrong}") from None

    def check_effect(self, mod, file, name):
        need(name in self.effects or self.of_the_mods(mod, name),
             f'{file}: there is no effect "{name}": the "effects:" line of the fight says which it has')

    @staticmethod
    def of_the_mods(mod, name):
        """Whether it is a file of kh1fx: the online mod's, or one that this mod has."""
        return name in arena.MOD_EFFECTS or (mod.assets / f"kh1fx/{name}.fx").is_file()

    def check_company(self):
        """Who fills his round, or has a room of his own; and the two that have one script between them."""
        names = {code: name for name, code in arena.everybody().items()}
        room_called = {number: name for name, number in arena.ROOMS.items()}
        room = room_called.get(self.map)
        for line, waves in self.played:
            for kind, count in (one for wave in waves for one in wave):
                own, name = arena.ROOM_OF.get(kind), names.get(kind, kind)
                is_alone = (count, len(waves), len(waves[0])) == (1, 1, 1)
                self.at(line, lambda: need(is_alone or not (own or kind in arena.GROUPS),
                                           f'"{name}" needs a round for himself, and goes once'))
                self.at(line, lambda: need(not own or (own == self.map and len(self.played) == 1),
                                           f'"{name}" fights only on the map "{room_called.get(own)}", and in the only round'))
                self.at(line, lambda: need(own or not room, f'on the map "{room}" there is only room for its own boss'))
        for one, other in arena.SAME_SCRIPT.items():
            self.at(0, lambda: need(not {one, other} <= self.fighters, f'"{names[one]}" and "{names[other]}" have the same '
                                                                      "script in the game: one in each fight"))
        if room:
            self.at(0, lambda: need(self.presents, "the boss of that map always comes in with his scene"))
            for boss, _ in self.scenes:
                self.at(self.whose["scene", boss], lambda: need(False, "the boss of that map has a scene of his own there"))
