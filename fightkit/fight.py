"""The text of a fight, and whether it is right: the client would say the same in its log."""
import difflib
import re

import arena
import effects
import gamefiles as files
import pictures
import scenes
import songs
import walls
from arena import (MOST_EFFECTS, MOST_GROUPS, MOST_KINDS, MOST_LETTERS, MOST_NAME, MOST_OWN_FIGHTERS, MOST_OWN_SONGS,
                   MOST_ROUNDS, MOST_SCRIPT, MOST_TOGETHER)
from gamefiles import Wrong, need
from library import moves_of
from mod import OWN_MAPS, PREFIX, Mod, own, own_boss
from texts import NAME_LANGUAGES, file_beside, key_and_value, letter_known, lookup, named, plain, text_of

ADDED = ("files", "pictures", "effect files", "song files")   # The lines that finish writes.
OF_A_ROUND = ("round map", "round music")                      # Those that go under the round they are of.
NEEDED = {"name": "the name is missing", "map": "the map is missing", "level": "the enemies' level is missing",
          "round": "there are no rounds"}


class Fight:
    """Wrong says what is wrong with it and in which line, so that nobody has to look for it in the game."""

    def __init__(self, mod, path):
        self.path, self.text = path, text_of(path)
        self.lines = self.text.replace("\r\n", "\n").rstrip("\n").split("\n")
        self.names = Mod(mod.folder)     # The mod's, and the ones that this text gives.
        self.used = {}                   # Those of them that it uses: {"boss dark eraqus": "b21ex00"}.
        self.map, self.round_maps = 0, {}    # Where it is, and the rounds that are in another place: {which: map}.
        self.songs = {}                  # Its own, {as it is called: its file}.
        self.rounds, self.played = 0, []     # How many it says; of the right ones, the line and the groups of (whose, how many).
        self.scripts, self.scenes = [], []   # (whose, its file)
        self.effects, self.walls = [], None
        self.presents = True             # Whether the boss comes in with his scene.
        self.shown, self.drawn = set(), {}   # Which pictures it says, and those of its own: {which: file}.
        self.said, self.whose = {}, {}   # In which line each thing is.
        self.noted = []                  # Its own bosses and enemies, as its lines name them.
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
    def maps(self):
        """Every map that it has, its first one and each of them once."""
        return list(dict.fromkeys([self.map, *self.round_maps.values()]))

    @property
    def brought(self):
        """Its own bosses and enemies, as they come."""
        found = [kind for _, waves in self.played for wave in waves for kind, _ in wave if own(str(kind))]
        return list(dict.fromkeys(found))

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
            self.at(number, lambda: self.learn(*key_and_value(line)))
        self.at(0, lambda: need(len(self.path.read_bytes()) <= MOST_LETTERS, "the file is too long"))
        for number, line in enumerate(self.lines, 1):
            self.at(number, lambda: self.note(number, line))
            self.at(number, lambda: self.read(line))

    def learn(self, key, value):
        """What the text gives a name to, which any of its lines can use."""
        self.names.learn(key, value)
        word, _, name = (key or "").partition(" ")
        if word == "song" and name and key not in ADDED:
            self.own_song(name, value)

    def note(self, number, line):
        """Where each thing is said, and only once."""
        key, value = key_and_value(line)
        if key:
            need(value, f'nothing after "{key}:"')
            need(key == "round" or key in OF_A_ROUND or key not in self.said, f'"{key}" is there twice')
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
        elif key in OF_A_ROUND:
            self.read_of_a_round(key, value)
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
            need(key in ADDED or named(key)[1] or word == "song" and rest, f'"{key}" means nothing here')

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

    def read_of_a_round(self, key, value):
        """What the round above has of its own."""
        need(self.rounds, f'"{key}" goes under the round that it is of')
        need((key, self.rounds) not in self.whose, f'the round above has "{key}" twice')
        self.whose[key, self.rounds] = self.line
        if key == "round music":
            self.read_song(key, value)
            return
        number = self.find(value, arena.every_map(), self.names.maps, "map")
        need(number not in arena.ROOMS.values(), f'on the map "{value}" there is only the fight of its own boss')
        self.round_maps[self.rounds] = number

    def enemies(self, group):
        """(whose, how many) of "Flood x4"."""
        need(group.strip(), "an enemy is missing")
        times = re.search(r"\s+x\s*(\d+)\s*$", group, re.I | re.A)
        count = int(times[1]) if times else 1
        need(1 <= count <= MOST_TOGETHER, f"it is from x1 to x{MOST_TOGETHER}")
        return self.boss(group[:times.start()] if times else group), count

    def read_song(self, key, value):
        """One of the game's by its title, its number or the boss whose it is, or one of its own."""
        name, bosses = plain(value), {**arena.ARENA_BOSSES, **arena.STORY_BOSSES}
        known = lookup(arena.every_song()).keys() | bosses.values() | {plain(boss) for boss in bosses}
        if name in known or name in self.songs or value == "map" and key != "music":
            return
        if value.lower().endswith(songs.ENDINGS):
            self.own_song(name, value)
            return
        if not re.fullmatch(r"\d{1,5}", value, re.A) or not 1 <= int(value) <= arena.LAST_SONG:
            close = difflib.get_close_matches(name, [*map(plain, arena.every_song()), *self.songs], 1)
            raise Wrong(f'there is no song "{value}"' + (f'; is it "{close[0]}"?' if close else
                        "; it is one of the game's (fightkit.py list has them), the name of a boss, a file beside this one, "
                        "like night.ogg" + (', or "map", for the map\'s own' if key != "music" else "")))

    def own_song(self, name, file):
        need(any(file_beside(file, ending) for ending in songs.ENDINGS) and "," not in file,
             f"the song is a file beside this one, like night.ogg ({', '.join(songs.ENDINGS)})")
        need((self.path.parent / file).is_file(), f"{file} is not beside the text")
        need(name in self.songs or len(self.songs) < MOST_OWN_SONGS, f"at most {MOST_OWN_SONGS} songs of its own")
        self.songs[name] = file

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
        code = self.find(name, arena.everybody(), self.names.fighters, "enemy")
        if own(str(code)) and code not in self.noted:
            need(len(self.noted) < MOST_OWN_FIGHTERS, f"at most {MOST_OWN_FIGHTERS} bosses and enemies of its own")
            need(all(code[:PREFIX] != other[:PREFIX] for other in self.noted), f"{code} starts as another one of the fight's")
            self.noted.append(code)
        return code

    def find(self, name, games, owns, what):
        """The code of a name of the game's or of the mod's. The mod's is noted, for the text."""
        name = plain(name)
        code = lookup(games).get(name)
        if code is not None:
            return code
        if name in owns:
            self.used[f"{'map' if what == 'map' else own(owns[name])} {name}"] = owns[name]
            return owns[name]
        if what == "enemy" and own(name):
            return name
        if what == "map" and name.isdigit() and int(name) in OWN_MAPS:
            return int(name)
        close = difflib.get_close_matches(name, [*lookup(games), *owns], 1)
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
        need(own_boss(boss) or boss in arena.STORY_BOSSES.values(),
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
        is_own, of_the_story = own_boss(boss), boss in arena.STORY_BOSSES.values()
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
        """Who fills his round, has a room of his own or makes copies of himself; and the two that have one script
        between them."""
        names = {code: name for name, code in arena.everybody().items()}
        room_called = {number: name for name, number in arena.ROOMS.items()}
        story_called = {number: name for name, number in arena.STORY_ROOMS.items()}
        room = room_called.get(self.map)
        for number, (line, waves) in enumerate(self.played, 1):
            here = self.round_maps.get(number, self.map)
            for kind, count in (one for wave in waves for one in wave):
                own, name = arena.ROOM_OF.get(kind), names.get(kind, kind)
                if own in story_called:
                    self.at(line, lambda: need(own == here, f'"{name}" fights only on the map "{story_called[own]}"'))
                    own = None
                is_alone = (count, len(waves), len(waves[0])) == (1, 1, 1)
                self.at(line, lambda: need(is_alone or not (own or kind in arena.GROUPS),
                                           f'"{name}" needs a round for himself, and goes once'))
                self.at(line, lambda: need(not own or (own == self.map and len(self.played) == 1),
                                           f'"{name}" fights only on the map "{room_called.get(own)}", and in the only round'))
                self.at(line, lambda: need(own or not room, f'on the map "{room}" there is only room for its own boss'))
            fighters = {kind for wave in waves for kind, _ in wave}
            for one in sorted(arena.ONCE_IN_A_ROUND & fighters):
                times = sum(count for wave in waves for kind, count in wave if kind == one)
                why = "makes copies of himself, and goes" if one in arena.COPY_THEMSELVES else "goes"
                self.at(line, lambda: need(times == 1, f'"{names[one]}" {why} once in each round'))
            if arena.CROCODILE in fighters:
                last = {kind for kind, _ in waves[-1]}
                self.at(line, lambda: need(
                    {arena.CROCODILE, arena.ITS_CAPTAIN} <= last,
                    f'"{names[arena.CROCODILE]}" goes with Captain Hook, in the last group of the round'))
            for one, other in arena.SAME_SCRIPT.items():
                self.at(line, lambda: need(not {one, other} <= fighters, f'"{names[one]}" and "{names[other]}" have the '
                                                                         "same script in the game: one in each round"))
        if room:
            self.at(0, lambda: need({*self.maps} == {self.map}, f'on the map "{room}" the whole fight is there'))
            self.at(0, lambda: need(self.presents, "the boss of that map always comes in with his scene"))
            for boss, _ in self.scenes:
                self.at(self.whose["scene", boss], lambda: need(False, "the boss of that map has a scene of his own there"))
