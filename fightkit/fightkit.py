"""FightKit: fights for Mirage Arena Reborn.

A fight is a text file, assets/fights/<any name>.txt, in a mod of yours. With the enemies and
the bosses of the game, the story's too, it needs nothing else: no files of the game's.

    name: The Other Master
    map: Skull Rock
    level: 16
    round: Flood x4, Bruiser x2
    round: Master Eraqus
    script Master Eraqus: my_eraqus.lua      (how he fights, in your words: see Library.lua)

The boss of the last round comes as in the game's own fights: with the scene that presents him
and with his song. If you want something else, say it in the text:

    music: Master Eraqus                     one song for the whole fight, or its number
    boss music: The Unknown                  only in the rounds with a boss ("map": the map's)
    scene: no                                he is there from the start
    scene Flood: my_flood.scene              a scene of yours, with its cameras, for anybody

Who can play it, and how the list of missions shows it:

    arena level: 10                          the Arena Level it asks for, up to 30 (none)
    boss picture: dark.png                   a cut out figure, a PNG beside the text
    map picture: ruins.png                   the place; the game's round window is put round it

Without those pictures it shows the ones of its boss (or of its enemies) and of its map. They
can be somebody else's too: "boss picture: The Unknown", "map picture: Forest".

What the game has not got, seen: effects made of pictures of yours, for any boss.

    effects: dark_flame, ring                dark_flame.effect and ring.effect, beside the text
    walls: ruins.walls                       walls that show one where a player runs into them

A script starts them (me:own_effect, and the look of me:shoot and me:blast), or a scene of
yours ("60 spawn dark_flame 0 1 0").

    python fightkit.py list                  what enemies, bosses, moves and maps there are
    python fightkit.py scene <mod> Flood     a scene to start from, with all it can say in it
    python fightkit.py effect <mod> ring     an effect to start from, and all it can say too
    python fightkit.py finish <mod>          checks your fights and writes the mod's list

Two more, for what the game has not got: a boss with other looks, or the Arena in another
place. They copy the game's files under new names, for you to change, so they need them:

    python fightkit.py setup --data <bbs> --game <Image/dt>            once
    python fightkit.py boss <mod> "Dark Eraqus" --like "Master Eraqus"
    python fightkit.py map  <mod> "Old Ruins" --like "Skull Rock"
    python fightkit.py map  <mod> "Old Ruins" --like dp16 --center -25 0 -5 --radius 9

And the walls that a map has, the ones that nobody sees and the others, for its effect:

    python fightkit.py walls <mod> "Skull Rock" --effect ring

The scene of a boss of yours is one that you write, or the one of whom he copies, from the
assets of Mirage Arena Reborn. --plate brings the plate with the name too:

    python fightkit.py boss <mod> "Dark Eraqus" --like "Master Eraqus" --from <assets> --entrance

What goes along with it is then a text of yours, dark_eraqus.scene: when the music starts, the
sounds, the light. The lines it can have are in it.

<mod>   the folder of your mod
<bbs>   Birth by Sleep's files, extracted from the game (the folder that has arc and lua)
<dt>    the game's Image/dt folder; only the list of HD textures is read from it

Run finish after every change: it writes the number that tells whether two players have the
same fight. Python 3.8 or later and nothing else.
"""
import argparse
import difflib
import hashlib
import json
import math
import pathlib
import re
import sys

import effects
import gamefiles as files
import pictures
import scenes
import walls
from gamefiles import Wrong, need

HERE = pathlib.Path(__file__).resolve().parent
SETTINGS = HERE / "fightkit.json"

# The client has the same names, in FightPack.h, and the same limits.
ENEMIES = {
    "Flood": "m01", "Scrapper": "m02", "Bruiser": "m03", "Red Hot Chili": "m04", "Monotrucker": "m05",
    "Thornbite": "m06", "Shoegazer": "m07", "Spiderchest": "m08", "Archraven": "m09", "Hareraiser": "m10",
    "Tank Toppler": "m12", "Vile Phial": "m13", "Sonic Blaster": "m14", "Triple Wrecker": "m15",
    "Wild Bruiser": "m16", "Blue Sea Salt": "m17", "Yellow Mustard": "m18", "Mandrake": "m19",
    "Buckle Bruiser": "m20", "Chrono Twister": "m21", "Axe Flapper": "m22", "Jellyshade": "m11ex00",
    "Prize Pod": "m23", "Blobmob": "m25", "Shadow": "m40ex00", "Neoshadow": "m41ex00", "Darkball": "m42ex00",
}
ARENA_BOSSES = {
    "Mimic Master": "b01", "Iron Imprisoner I": "b10", "Iron Imprisoner II": "b11",
    "Iron Imprisoner III": "b12", "Iron Imprisoner IV": "b13", "Cursed Coach": "b40", "Wheel Master": "b50",
    "Trinity Armor": "b71", "Hades and Zack": "b80", "Armor of Eraqus": "b81", "No Heart": "b82", "Monstro": "b83",
    "Ice Colossus": "b90",
}
GROUPS = {"b71", "b80"}   # They are more than one, and fill their round.
STORY_BOSSES = {   # They take a script.
    "Master Eraqus": "b20ex00", "Master Xehanort": "b40ex00", "Vanitas Remnant": "b12ex00",
    "The Unknown": "b01ex00", "Vanitas": "b10ex00", "Vanitas-Ventus": "b63ex00", "Terra-Xehanort": "b50ex00",
    "Braig": "b30ex00", "Dark Hide": "b02ex00", "Hades": "b01he00", "Dark Zack": "b30he00", "Zack": "b40he00",
    "Maleficent": "b01sb00", "Captain Hook": "b01pp00", "Peter Pan": "b20pp00", "Captain Gantu": "b10ls00",
    "Metamorphosis": "b01ls00", "Mad Treant": "b01sw00", "Symphony Master": "b01cd00",
}
SAME_SCRIPT = {"b30he00": "b40he00"}   # It is in the file of the other one.
SONGS_OF = ("Mimic Master", "Iron Imprisoner I", "Iron Imprisoner II", "Iron Imprisoner III", "Iron Imprisoner IV",
            "Cursed Coach", "Wheel Master", "Trinity Armor", "Hades and Zack", "Armor of Eraqus", "No Heart", "Monstro",
            "Ice Colossus", "Master Eraqus", "Vanitas Remnant", "The Unknown", "Vanitas", "Braig", "Hades", "Dark Zack")
MAPS = {
    "Coliseum": 2, "Arena": 3, "Pinball": 5, "Forest": 8, "Skull Rock": 9, "Audience Chamber": 10,
    "Summit": 12, "Launch Deck": 13, "Ship Exterior": 14,
}
# Those that only have the fight of their boss, who has no other: played as the game has it.
ROOMS = {"Throne Room": 16, "Open Sea": 18, "Stormy Summit": 20}
ROOM_OF = {"b82": 16, "b83": 18, "b81": 20}
# Whose pictures the list of missions has, besides those above: the ones of the online mod's
# fights, and those of the game's missions by their numbers. FightPack.h has the same.
OTHER_FACES = {"Mirror Aqua": "b80ex01", "Sephiroth": "b80ex02"}
FACE_NUMBERS = range(1, 22)
MAP_PICTURES = {2, 3, 5, 8, 9, 10, 12, 13, 14, 16, 17, 18, *range(20, 26)}
# The effects that the online mod brings, KH1's, with many each.
MOD_EFFECTS = {"he00_05", "he00_05b", "he_007", "xa_ex_3000"}
MOST_EFFECTS = 8
MOST_ROUNDS, MOST_GROUPS, MOST_TOGETHER, MOST_KINDS, MOST_OWN_BOSSES = 9, 4, 10, 4, 4
MOST_LETTERS, MOST_NAME, MOST_SCRIPT, MOST_FILE_NAME = 16384, 53, 65536, 60   # In bytes.
NUMBERS = {"stars": (1, 5), "level": (1, 40), "arena level": (0, 30)}
LAST_SONG = 0x1FF
NAME_LANGUAGES = ("ja", "en", "fr", "it", "de", "es")
# The letters of the game's texts besides ASCII and the Japanese ones, and what is written as another.
LETTERS = set("ÀÁÂÄÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖŒÙÚÛÜßàáâäæçèéêëìíîïñòóôõöùúûüœ¿¡‚„—«»" "‘’“”–…")
MADE_EFFECT = re.compile(r"e[0-9a-f]{8}$")   # The file of one that finish makes.
# What a new name can copy: all of the boss is in its files. The game has code of its own for
# the others, by their name, and a copy would stand still.
COPIED = ("Master Eraqus", "Master Xehanort")

OWN_BOSS = re.compile(r"b(\d\d)ex\d\d$")
# The numbers of the game's own bosses, and of the online mod's.
TAKEN = {1, 2, 10, 11, 12, 20, 30, 31, 32, 40, 41, 42, 50, 51, 52, 53, 54, 55, 56, 60, 61, 62, 63,
         64, 66, 68, 69, 70, 71, 72, 73, 78, 79, 80, 81, 82, 83, 88, 89, 90, 91, 92, 93, 94, 95,
         96, 97, 98, 99}
PREFIX = 5            # A boss's motions go by the first five letters of its name.
OWN_MAPS = range(27, 100)
# The scene that presents a boss and the plate with his name, by the number of the boss.
SCENE, PLATE = re.compile(r"ex(\d\d)_ms000s\.exa$"), re.compile(r"b(\d\d)vs00m\.tm2$")
SCENE_NUMBERS = set(range(21, 26))   # The online mod's.
SCENE_PLACES = {"b20ex00": "0 0 -3.5"}   # Where each stands in his, facing +Z.
LANGUAGES = ("arc", "arc_en", "arc_fr", "arc_it", "arc_de", "arc_es")
COPIED_TEXTS = (".txt", ".lua", ".scene", ".walls")
CONSOLES = ("atmosphere/contents/010090C022978004", "kaihen/contents/0400b08022a58000")


def plain(name):
    return " ".join(name.lower().split())


def file_name(name, ending):
    return plain(name).replace(" ", "_") + ending


def letter_known(letter):
    """Whether the game can write it."""
    if letter < "\x7F" or letter in LETTERS:
        return True
    try:
        return len(letter.encode("cp932")) == 2
    except UnicodeEncodeError:
        return False


def text_of(path):
    try:
        return path.read_bytes().decode("utf-8-sig")
    except UnicodeDecodeError:
        raise Wrong(f"{path.name}: it has letters that are not UTF-8: save it again in that way") from None


def file_beside(name, ending):
    return name.lower().endswith(ending) and len(ending) < len(name.encode()) <= MOST_FILE_NAME and not re.search(
        r'[/\\:*?"<>|]', name)


def lookup(table):
    """{name or code, in small letters: code}"""
    return {**{plain(name): code for name, code in table.items()}, **{str(code): code for code in table.values()}}


# ---- the mod

class Mod:
    """Your mod. names.txt, in its folder, tells which files each name of yours has."""

    def __init__(self, folder):
        self.folder = pathlib.Path(folder)
        self.assets = self.folder / "assets"
        self.fights = self.assets / "fights"
        self.names = self.folder / "names.txt"
        self.bosses, self.maps = {}, {}
        if self.names.exists():
            for line in self.names.read_text(encoding="utf-8").splitlines():
                self.learn(*key_and_value(line))

    def learn(self, key, value):
        """Whether the line gives a name to files of the mod's: "boss Dark Eraqus: b21ex00"."""
        kind, name = named(key)
        if not name:
            return False
        if kind == "boss":
            need(own_boss(value.lower()), f'"{key}: {value}": a boss of a mod\'s is like b21ex00')
            self.bosses[name] = value.lower()
        else:
            need(value.isdigit() and int(value) in OWN_MAPS, f'"{key}: {value}": a map of a mod\'s goes from 27 to 99')
            self.maps[name] = int(value)
        return True

    def add(self, kind, name, code):
        lines = self.names.read_text(encoding="utf-8").splitlines() if self.names.exists() else []
        lines = [line for line in lines if key_and_value(line)[0] != f"{kind} {plain(name)}"]
        self.folder.mkdir(parents=True, exist_ok=True)
        self.names.write_text("\n".join(lines + [f"{kind} {name}: {code}"]) + "\n", encoding="utf-8", newline="\n")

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


def key_and_value(line):
    """A line of a text: its words before the colon, in small letters, and what goes after."""
    key, colon, value = line.split("#")[0].partition(":")
    return (plain(key), value.strip()) if colon else (None, None)


def named(key):
    """("boss", "dark eraqus") of a line that gives a name to files of the mod's."""
    kind, _, name = (key or "").partition(" ")
    about = ("boss music", pictures.FACE, pictures.PLACE)
    return (kind, name) if kind in ("boss", "map") and name and key not in about else (None, None)


# ---- a boss

def own_boss(code):
    match = OWN_BOSS.match(code)
    return bool(match and int(match[1]) and int(match[1]) not in TAKEN)


def free_number(name, numbers, used):
    """One that the mod does not use. Which one depends on the name: two mods with the same
    number cannot be together, and so they seldom are."""
    free = [number for number in numbers if number not in used]
    need(free, "there are no numbers left for another one in this mod")
    return free[int(hashlib.md5(plain(name).encode()).hexdigest(), 16) % len(free)]


def free_code(mod, name, like):
    used = TAKEN | SCENE_NUMBERS | {int(code[1:3]) for code in mod.bosses.values()}
    return f"b{free_number(name, range(1, 100), used):02d}{like[3:]}"


def find_entrance(game, boss):
    """The scene that presents a boss of another mod's, and what goes along with it."""
    places = [f"arc/boss/{boss}.arc"] + sorted(
        path.relative_to(game.mod).as_posix() for path in (game.mod / "arc/preset/vs").glob("*.arc"))
    for path in places:
        for entry in files.read_archive(game.read(path), path) if (game.mod / path).exists() else []:
            number = SCENE.match(entry.name)
            if not number or boss.encode() not in entry.data:
                continue
            text = game.mod / f"kh1fx/ex{number[1]}.cue"
            if text.exists():
                return entry.data, text.read_text(encoding="utf-8")
            need(boss in SCENE_PLACES, f"where {boss} is in his scene is not known")
            return entry.data, f"scene {files.scene_frames(entry.data)}\nstands {SCENE_PLACES[boss]}\n"
    raise Wrong(f"{game.mod} has no scene of {boss}")


def new_boss(mod, name, like, game, code=None, script=None, entrance=False, plate=False):
    """Every file of a boss under another name: the archives that start as it does, and its
    script. The names have the same length, so nothing in them moves."""
    known = lookup({boss: STORY_BOSSES[boss] for boss in COPIED})
    source = known.get(plain(like)) or (like.lower() if game.mod else None)
    need(source, f'"{like}": the ones that can be copied are {", ".join(COPIED)}')
    need(plain(name) not in {**lookup(ENEMIES), **lookup(ARENA_BOSSES), **lookup(STORY_BOSSES)},
         f'the game has "{name}" already: it needs another name')
    code = code or mod.bosses.get(plain(name)) or free_code(mod, name, source)
    need(own_boss(code) and code[PREFIX:] == source[PREFIX:],
         f"{code}: it is b, two digits, ex and {source[PREFIX:]}. Free: "
         + ", ".join(f"b{n:02d}" for n in range(1, 100) if n not in TAKEN))
    old, new = source[:PREFIX], code[:PREFIX]
    main = f"arc/boss/{source}.arc"
    pending, done, own_script, shared_in = [main], set(), None, None
    need(game.mod or not (entrance or plate), "--entrance and --plate need --from: the assets of Mirage Arena Reborn")
    scene, scene_text = find_entrance(game, source) if entrance else (b"", "")

    def present(path, data, textures):
        """His archive, with the scene and the plate that he has now."""
        more = [files.Entry(f"ex{code[1:3]}_ms000s.exa", scene)] if scene else []
        for entry in files.read_archive(data, path) if plate else []:
            if PLATE.match(entry.name):
                more.append(files.Entry(f"b{code[1:3]}vs00m.tm2", entry.data))
        return files.change_entries(data, path, textures,
                                    lambda entry: SCENE.match(entry.name) or PLATE.match(entry.name), more)

    def write_boss(path, data, textures):
        data = files.rename_entries(data, path, rename).replace(old.encode(), new.encode())
        textures = [(texture, texture.replace(old, new), pixels) for texture, pixels in textures]
        mod.write_archive(path.replace(old, new), data, textures, path, game)

    def write_plate(path):
        """In a language, his archive is only another plate. In HD too, if there is one."""
        data, textures = present(path, *files.split_hd_list(game.read(path)))
        entry = next(entry for entry in files.read_archive(data, path) if PLATE.match(entry.name))
        pictures = sorted((game.mod / "remastered" / path).glob("*.dds"))
        if len(pictures) == 1 and not textures:
            new_path, picture = path.replace(old, new), entry.name.replace(".", "-") + "-0.dds"
            mod.write(f"remastered/{new_path}/{picture}", pictures[0].read_bytes())
            data = files.rename_entries(data, path, rename).replace(old.encode(), new.encode())
            mod.write(new_path, data + files.hd_list([(picture, files.picture_pixels(entry))]))
        else:
            write_boss(path, data, textures)

    def rename(entry):
        nonlocal own_script, shared_in
        path = entry.names_a_file
        if path == f"lua/{source}.lub":
            own_script = path
        elif path and entry.name.startswith(old):
            if entry.kind != files.SCRIPT and game.find(path):
                pending.append(path)
        elif path and entry.kind != files.SCRIPT and (path == shared_in or not own_script):
            # A script that it shares, in an archive with nothing else: here, one of its own. The
            # same in each language, as the game takes his archive from the one it is in.
            shared = [inside.names_a_file for inside in files.read_archive(game.read(path), path)] \
                if game.find(path) else []
            if len(shared) == 1 and (shared[0] or "").startswith("lua/"):
                own_script, shared_in = shared[0], path
                return f"{code}.lub", files.SCRIPT
        return entry.name.replace(old, new), entry.kind

    while pending:
        path = pending.pop()
        if path in done:
            continue
        done.add(path)
        data, textures = game.read_with_textures(path)
        if path == main and game.mod:
            data, textures = present(path, data, textures)
        write_boss(path, data, textures)
    for folder in LANGUAGES if plate else ():
        path = f"{folder}/boss/{source}.arc"
        need((game.mod / path).exists() and any(PLATE.match(entry.name) for entry in
                                                files.read_archive(game.read(path), path)),
             f"{game.mod / path} has no plate")
        write_plate(path)
    need(own_script, f"{like} has no script of its own")
    data = pathlib.Path(script).read_bytes() if script else game.read(own_script).replace(old.encode(), new.encode())
    mod.write(f"lua/{code}.lub", files.pad_script(data))
    mod.add("boss", name, code)
    example, shown = mod.fights / file_name(name, ".lua"), mod.fights / file_name(name, ".scene")
    if scene and not shown.exists():
        mod.write(f"fights/{shown.name}", (scenes.FILE_HELP.format(name=name) + scene_text).encode())
    if not script and not example.exists():
        mod.write(f"fights/{example.name}", first_script(name, source).encode())
    face = {code: boss for boss, code in {**STORY_BOSSES, **OTHER_FACES}.items()}.get(source)
    print(f'\nIn a fight:\n   round: {name}' + ("" if script else f"\n   script {name}: {example.name}")
          + (f"\n   boss picture: {face}    (or a PNG of yours)" if face else "")
          + (f"\n   scene {name}: {shown.name}" if scene else ""))


def new_scene(mod, name):
    """A scene to start from, for an enemy of the game's or a boss of the mod's."""
    code = {**lookup({**ENEMIES, **ARENA_BOSSES, **STORY_BOSSES}), **mod.bosses}.get(plain(name))
    need(code, f'there is no enemy "{name}"')
    need(code not in ROOM_OF, f"{name} has a scene of his own in his room")
    path = mod.fights / file_name(name, ".scene")
    need(not path.exists(), f"{path} is there already")
    acts = own_boss(code) or code in STORY_BOSSES.values()
    mod.write(f"fights/{path.name}", (scenes.OWN_HELP.format(name=name, acts=scenes.ACTS if acts else "")
                                      + scenes.EXAMPLE).encode())
    print(f"\nIn a fight that has {name} in its last round:\n   scene {name}: {path.name}")


def new_effect(mod, name):
    """An effect to start from."""
    need(effects.NAME.match(name), f"{name}: small letters, digits and _, up to 24, and a letter first")
    path = mod.fights / f"{name}.effect"
    need(not path.exists(), f"{path} is there already")
    text = effects.HELP.format(name=name) + effects.EXAMPLE
    mod.write(f"fights/{path.name}", text.encode())
    print(f"\nIt moves these pictures, PNGs of yours that go beside it: {', '.join(effects.Effect(text, name).files())}"
          f"\n\nIn a fight:\n   effects: {name}\n\nIn the script of its boss, or in his scene:\n"
          f'   me:own_effect("{name}", {{ on = "center" }})\n   60 spawn {name} 0 1 0')


def new_walls(mod, name, effect, find):
    """The walls of a map, for the ones that somebody runs into to show an effect."""
    number = {**lookup({**MAPS, **ROOMS}), **mod.maps}.get(plain(name))
    need(number, f'there is no map "{name}"')
    path, own = f"arc/map/vs{number:02d}.arc", mod.fights / file_name(name, ".walls")
    need(not own.exists(), f"{own} is there already")
    data = (mod.assets / path).read_bytes() if (mod.assets / path).is_file() else find().read(path)
    found = walls.of_map(data, path)
    mod.write(f"fights/{own.name}", walls.text_of(name, effect, found).encode())
    unseen = sum(not wall[-1] for wall in found)
    print(f"\n{unseen} walls that nobody sees, and {len(found) - unseen} others, which say nothing until you take "
          f"their # away.\n\nIn a fight:\n   effects: {effect.split()[0]}\n   walls: {own.name}")


# ---- what the scripts can say of each boss: Library.lua tells it

def profile_of(code):
    """What Library.lua says of him. Nothing, if it does not know him."""
    text, code = (HERE / "Library.lua").read_text(encoding="utf-8"), SAME_SCRIPT.get(code, code)
    found = re.search(rf"(?ms)^Fight\.bosses\.{code} = \{{(.*?)^\}}", text)
    return found[1] if found else ""


def moves_of(code):
    """{"attacks": [...], "answers": [...], "shots": [...], "motions": [...]}, by the names of Library.lua."""
    profile, found = profile_of(code), {}
    for kind in ("attacks", "answers", "shots", "motions"):
        block = re.search(rf"(?ms)^    {kind} = \{{(.*?)\}},?$(?=\n    \w+ = |\n?\Z)", profile)
        pattern = r"(?m)^        (\w+) = \{" if kind == "shots" else r"(\w+) = \""
        found[kind] = re.findall(pattern, block[1]) if block else []
    return found


def first_script(name, code):
    moves = moves_of(code)
    attacks = moves["attacks"]
    strike = ('    me:play_and_wait("combo")\n' if "combo" in moves["motions"] else
              f'    me:then_do("{attacks[0]}")\n' if attacks else "")     # (Of one it does not know, neither.)
    return (f"-- How {name} fights. Library.lua, in FightKit, tells all that can be said here.\n\n"
            "boss.health = 2000\n"
            "boss.rest = 2          -- seconds between his moves\n\n"
            "-- From full health: how often each move, next to the others.\n"
            "boss.phase(100, { " + ", ".join(f"{attack} = 1" for attack in attacks[:3]) + " })\n\n"
            "-- From half of it: more of them, and one of our own.\n"
            "boss.phase(50, { " + ", ".join(f"{attack} = 1" for attack in attacks) + ", Ambush = 2 })\n\n"
            'boss.move("Ambush", function(me)\n'
            "    me:vanish()\n"
            "    me:wait(1)\n"
            "    me:appear_behind_player()\n"
            + strike + "end)\n")


# ---- a map

def new_map(mod, name, like, game, center, radius, height, number=None):
    """A map of the game with a number of its own, and what the Arena reads of one: where the
    players start and where the enemies of each round may be."""
    arena = lookup(MAPS).get(plain(like))
    source = f"vs{arena:02d}" if arena else like.lower()
    need(re.fullmatch(r"[a-z]{2}\d\d", source),
         f'"{like}": a map is one of the Arena\'s ({", ".join(MAPS)}) or like dp16')
    need(plain(name) not in lookup({**MAPS, **ROOMS}), f'the Arena has "{name}" already: it needs another name')
    number = number or mod.maps.get(plain(name)) or free_number(name, OWN_MAPS, mod.maps.values())
    need(number in OWN_MAPS, f"{number}: a map of a mod's goes from 27 to 99")
    target, path = f"vs{number}", f"arc/map/{source}.arc"
    data, textures = game.read_with_textures(path)

    def rename(entry):
        return entry.name.replace(f"{source[:2]}_{source[2:]}", f"vs_{number}").replace(source, target), entry.kind
    mod.write_archive(f"arc/map/{target}.arc", files.rename_entries(data, path, rename),
                      [(texture, texture.replace(source, target), pixels) for texture, pixels in textures], path, game)

    path, target_path = f"arc/preset/vs/{source}ex.arc", f"arc/preset/vs/{target}ex.arc"
    if center:
        mod.write(target_path, new_places(target, game, center, radius, height))
    else:   # The Arena's own places, and what else it puts there.
        rounds = {f"{source}-{group}_.olo" for group in ("e04", "b01", "b02", "b03")}
        need(game.find(path) and rounds <= {entry.name for entry in files.read_archive(game.read(path), path)},
             f"{like} has no places for a fight of the Arena: say where it is with --center x y z (and --radius)")
        mod.write(target_path, game.read(path).replace(source.encode(), target.encode()))
    mod.add("map", name, number)
    picture = next((known for known, code in MAPS.items() if code == arena), f"{file_name(name, '.png')}")
    print(f"\nIn a fight:\n   map: {name}\n   map picture: {picture}"
          + ("    (or a PNG of yours)" if arena else "    (a PNG of yours)"))


def new_places(target, game, center, radius, height):
    """The players at one side, facing the middle, and the enemies in two circles round it."""
    x, y, z = center
    source = "arc/preset/vs/vs20ex.arc"   # Its list of players serves for any map.
    start = next(entry.data for entry in files.read_archive(game.read(source), source)
                 if entry.name == "vs20-e04_.olo")
    players = [(x + aside, y + height, z + radius * 0.8, math.pi) for aside in (0, -3, 3)]
    enemies = [(x + radius * share * math.sin(turn), y + height, z + radius * share * math.cos(turn), turn)
               for share, count in ((0.4, 4), (0.8, 6))
               for turn in (2 * math.pi * i / count + math.pi / 2 for i in range(count))]
    song = (files.LOAD_SONG, b"\x6F\0\xFF\xFF")   # What the text's "music:" takes the place of.
    entries = [
        files.Entry(f"{target}ex-map.ptx", files.write_loads([(0x19, [(files.LOAD_PLACES, b"e04_")])])),
        files.Entry(f"{target}-e04_.olo", files.move_places(start, center, players)),
        files.Entry(f"{target}ex-btl.ptx", files.write_loads(
            [(n, [(files.LOAD_PLACES, b"b0%d_" % n), song]) for n in (3, 2, 1)] + [(0, [song])]))]
    entries += [files.Entry(f"{target}-b0{n}_.olo", files.write_places("m01vs00", enemies)) for n in (1, 2, 3)]
    return files.write_archive(entries)


# ---- the texts

ADDED = ("files", "pictures", "effect files")   # The ones that finish writes.


class Fight:
    """The text of a fight. Wrong says what is wrong with it and in which line: the same that the
    client would say in its log, so that nobody has to look for it there."""

    def __init__(self, mod, path):
        self.path = path
        self.text = text_of(path)
        self.lines = self.text.replace("\r\n", "\n").rstrip("\n").split("\n")
        self.names = Mod(mod.folder)   # The mod's, and the ones that this text gives.
        self.map, self.bosses, self.scripts, self.scenes, self.used, self.first = 0, [], [], [], {}, []
        self.rounds, self.fighters, self.said, self.whose = 0, set(), {}, {}   # Where each line is.
        self.effects, self.walls = [], None
        self.played, self.presents = [], True   # The groups of each round, with its line.
        self.shown, self.drawn = set(), {}   # Which pictures it says, and those of its own: {which: file}.
        for number, line in enumerate(self.lines, 1):
            self.at(number, lambda: self.names.learn(*key_and_value(line)))
        self.at(0, lambda: need(len(path.read_bytes()) <= MOST_LETTERS, "the file is too long"))
        for number, line in enumerate(self.lines, 1):
            self.at(number, lambda: self.once(number, line))
            self.at(number, lambda: self.read(line))
        for boss, file in self.scripts:
            self.at(self.whose["script", boss], lambda: self.check_script(boss, file))
        for boss, file in self.scenes:
            line = self.whose["scene", boss]
            self.at(line, lambda: need(len(self.scenes) < 2, "a fight has one scene, and this one has more"))
            self.at(line, lambda: need(boss in self.first, f"{file}: a scene is of who comes first in the last round"))
            self.at(line, lambda: self.check_scene(mod.assets / f"arc/boss/{boss}.arc", boss, file))
        for name in self.effects:
            self.at(self.said["effects"], lambda: need(
                (path.parent / f"{name}.effect").is_file() or self.of_the_mods(mod, name),
                f"{name}.effect is not beside the text; the online mod has {', '.join(sorted(MOD_EFFECTS))}"))
        if self.walls:
            self.at(self.said["walls"], lambda: self.check_walls(mod))
        self.check_company()
        for key, what in (("name", "the name is missing"), ("map", "the map is missing"),
                          ("level", "the enemies' level is missing"), ("round", "there are no rounds")):
            self.at(0, lambda: need({key, "name ja", "name en"} & set(self.said) if key == "name" else key in self.said, what))

    @staticmethod
    def of_the_mods(mod, name):
        """Whether it is a file of kh1fx: the online mod's, or one that this mod has."""
        return name in MOD_EFFECTS or (mod.assets / f"kh1fx/{name}.fx").is_file()

    def once(self, number, line):
        """Notes where each thing is said."""
        key, value = key_and_value(line)
        if key:
            need(value, f'nothing after "{key}:"')
            need(key == "round" or key not in self.said, f'"{key}" is there twice')
            self.said[key] = number
            self.line = number

    def check_company(self):
        """Who fills his round, or has a room of his own; and the two that have one script between them."""
        names = {code: name for name, code in {**ENEMIES, **ARENA_BOSSES, **STORY_BOSSES}.items()}
        room = next((name for name, number in ROOMS.items() if number == self.map), None)
        for line, waves in self.played:
            for kind, count in (one for wave in waves for one in wave):
                own, name = ROOM_OF.get(kind), names.get(kind, kind)
                self.at(line, lambda: need(not (own or kind in GROUPS) or (count, len(waves), len(waves[0])) == (1, 1, 1),
                                           f'"{name}" needs a round for himself, and goes once'))
                self.at(line, lambda: need(
                    not own or (own == self.map and len(self.played) == 1), f'"{name}" fights only on the map '
                    f'"{next((place for place, number in ROOMS.items() if number == own), None)}", and in the only round'))
                self.at(line, lambda: need(own or not room, f'on the map "{room}" there is only room for its own boss'))
        for one, other in SAME_SCRIPT.items():
            self.at(0, lambda: need(not {one, other} <= self.fighters, f'"{names[one]}" and "{names[other]}" have the same '
                                                                      "script in the game: one in each fight"))
        if room:
            self.at(0, lambda: need(self.presents, "the boss of that map always comes in with his scene"))
            for boss, _ in self.scenes:
                self.at(self.whose["scene", boss], lambda: need(False, "the boss of that map has a scene of his own there"))

    def check_script(self, boss, file):
        need(boss in self.bosses or boss in STORY_BOSSES.values(),
             f"{file}: only a boss of the story, or of your own, can have a script")
        need(boss in self.fighters, f"{file}: no round has whose it is")
        data = (self.path.parent / file).read_bytes().replace(b"\r", b"")
        need(data, f"{file} is empty")
        need(len(data) <= MOST_SCRIPT, f"{file} is too long")

    def check_effect(self, mod, file, name):
        need(name in self.effects or self.of_the_mods(mod, name),
             f'{file}: there is no effect "{name}": the "effects:" line of the fight says which it has')

    def check_walls(self, mod):
        try:
            found = walls.Walls(text_of(self.path.parent / self.walls))
        except Wrong as wrong:
            raise Wrong(f"{self.walls}, {wrong}" if str(wrong).startswith("line") else f"{self.walls}: {wrong}") from None
        self.check_effect(mod, self.walls, found.effect)

    def check_boss(self, assets, boss):
        """The game takes him from the archive of its language: without his script he stands still."""
        for path in (f"{folder}/boss/{boss}.arc" for folder in LANGUAGES):
            if (assets / path).is_file():
                need(any(entry.names_a_file == f"lua/{boss}.lub"
                         for entry in files.read_archive((assets / path).read_bytes(), path)),
                     f"{path} does not name his script, lua/{boss}.lub, and he would stand still: "
                     f"make him again with fightkit.py boss")

    def check_scene(self, path, boss, file):
        try:
            scene = scenes.Scene(text_of(self.path.parent / file))
        except Wrong as wrong:
            raise Wrong(f"{file}, {wrong}" if str(wrong).startswith("line") else f"{file}: {wrong}") from None
        for name in scene.effects:
            self.check_effect(self.names, file, name)
        acts = boss in self.bosses or boss in STORY_BOSSES.values()
        for word, used in (("plays", scene.plays), ("hidden", scene.hidden)):
            need(acts or not used, f'{file}: "{word}" is for the bosses of the story and your own; the others '
                                   "come in as they always do")
        if not scene.cameras:
            need(boss in self.bosses, f"{file}: it has no cameras; only a boss of your own may have them in his files")
            need(path.exists() and any(entry.name == f"ex{boss[1:3]}_ms000s.exa"
                                       for entry in files.read_archive(path.read_bytes(), path)),
                 f"{file}: {boss} has no scene in his files, and this one no cameras. fightkit.py scene writes one "
                 "with them")
        elif boss in STORY_BOSSES.values():
            known = moves_of(boss)["motions"]
            script = "".join((self.path.parent / name).read_text("utf-8-sig") for who, name in self.scripts if who == boss)
            for frame, name in scene.plays:
                need(name in known or name.isdigit() or name in script,
                     f'{file}: frame {frame}: there is no animation "{name}"; there are {", ".join([*known, "numbers"])}')

    def at(self, number, action):
        try:
            action()
        except Wrong as wrong:
            raise Wrong(f"{self.path.name}" + (f", line {number}" if number else "") + f": {wrong}") from None

    def read(self, line):
        key, value = key_and_value(line)
        if key is None:
            need(not line.split("#")[0].strip(), 'a line is "word: value"')
            return
        word, _, rest = key.partition(" ")
        if key == "map":
            self.map = self.find(value, {**MAPS, **ROOMS}, self.names.maps, "map", OWN_MAPS)
        elif key == "round":
            waves = [[self.enemies(group) for group in wave.split(",")]
                     for wave in re.split(r"\s+then\s+|/", value, flags=re.I)]
            self.rounds += 1
            need(self.rounds <= MOST_ROUNDS, f"at most {MOST_ROUNDS} rounds")
            need(all(sum(count for _, count in wave) <= MOST_TOGETHER for wave in waves),
                 f'at most {MOST_TOGETHER} enemies at once; "then" leaves some for later')
            need(len(waves) <= MOST_GROUPS, f"at most {MOST_GROUPS} groups in a round")
            kinds = {kind for wave in waves for kind, _ in wave}
            need(len(kinds) <= MOST_KINDS, f"at most {MOST_KINDS} different enemies in a round")
            self.fighters |= kinds
            self.played.append((self.line, waves))
            self.first = [kind for kind, _ in waves[0]]   # In the end, who the last round starts with.
        elif key in NUMBERS:
            low, high = NUMBERS[key]
            need(re.fullmatch(r"\d{1,5}", value, re.A) and low <= int(value) <= high, f"{key} goes from {low} to {high}")
        elif key in ("music", "boss music"):
            need((re.fullmatch(r"\d{1,5}", value, re.A) and 1 <= int(value) <= LAST_SONG) or
                 plain(value) in lookup({name: self.game_code(name) for name in SONGS_OF}) or (key, value) == ("boss music", "map"),
                 f"the song is a number from 1 to {LAST_SONG}, or the name of a boss: {', '.join(SONGS_OF)}"
                 + ('; or "map", for the map\'s own' if word == "boss" else ""))
        elif key == "scene":
            need(value in ("yes", "no"), '"scene" is yes or no; one of yours is "scene Name: file.scene"')
            self.presents = value == "yes"
        elif word == "name":
            need(not rest or rest in NAME_LANGUAGES, f"the languages are {', '.join(NAME_LANGUAGES)}")
            need(len(value.encode()) <= MOST_NAME, "the name is too long")
            strange = [letter for letter in value if not letter_known(letter)]
            need(not strange, f'the game has not got some letter of the name: {"".join(strange)}')
        elif key in (pictures.FACE, pictures.PLACE):
            self.picture(key, value)
        elif key == "effects":
            self.effects = [name.strip().lower() for name in value.split(",")]
            need(all(map(effects.NAME.match, self.effects)) and len(set(self.effects)) == len(self.effects) <= MOST_EFFECTS,
                 'it is "effects: dark_flame, ring", the names of files beside this one without their ending, .effect: '
                 "small letters, digits and _, 8 at most")
        elif key == "walls":
            need(file_beside(value, ".walls"), "the walls are a file beside this one, like room.walls")
            need((self.path.parent / value).is_file(), f"{value} is not beside the text")
            self.walls = value
        elif word == "script" and rest:
            need(file_beside(value, ".lua"), "the script is a file beside this one, like my_boss.lua")
            self.beside("script", rest, value, self.scripts)
        elif word == "scene" and rest:
            need(file_beside(value, ".scene"), "the scene is a file beside this one, like my_boss.scene")
            self.beside("scene", rest, value, self.scenes)
        else:
            need(key in ADDED or named(key)[1], f'"{key}" means nothing here')

    def beside(self, what, name, file, files):
        """A script or a scene, and whose it is."""
        need((self.path.parent / file).is_file(), f"{file} is not beside the text")
        boss = self.boss(name)
        need((what, boss) not in self.whose, f'"{name}" has two {what}s')
        self.whose[what, boss] = self.line
        files.append((boss, file))

    @staticmethod
    def game_code(name):
        return {**ARENA_BOSSES, **STORY_BOSSES}[name]

    def picture(self, key, value):
        self.shown.add(key)
        if value.lower().endswith(".png"):
            need((self.path.parent / value).is_file(), f"{value} is not beside the text")
            self.drawn[key] = value
            return
        name = plain(value)
        if key == pictures.PLACE:
            code = lookup({**MAPS, **ROOMS}).get(name, int(name) if name.isdigit() else 0)
            need(code in MAP_PICTURES, f'there is no picture of "{value}": it is a map of the Arena or a PNG of yours')
        elif not (name.isdigit() and int(name) in FACE_NUMBERS):
            self.find(value, {**ENEMIES, **ARENA_BOSSES, **STORY_BOSSES, **OTHER_FACES}, {}, "picture of")

    def draw(self, mod):
        """The pictures of its own as an archive of the game's, and the number of it."""
        images = {what: (self.path.parent / file).read_bytes() for what, file in self.drawn.items()}
        name = f"f{pictures.number_of(images)}"
        path = f"arc/menu/{name}.arc"
        if not (mod.assets / path).is_file():
            entries = []
            for what in (what for what in (pictures.FACE, pictures.PLACE) if what in images):
                self.at(0, lambda: entries.append((what, *pictures.converted(images[what], what, self.drawn[what]))))
            made = [files.Entry(f"{name}_{what[0]}.tm2", small) for what, small, _ in entries]
            data = files.write_archive(made)
            # The game looks for each by the number at the end of its name, which go in a row.
            names = [entry.name.replace(".", "-") + f"-{i}.dds" for i, entry in enumerate(made)]
            for texture, (_, _, large) in zip(names, entries):
                mod.write(f"remastered/{path}/{texture}", large)
            mod.write(path, data + files.hd_list([(texture, files.picture_pixels(entry)) for texture, entry
                                                  in zip(names, files.read_archive(data, path))]))
        return name

    def make_effects(self, mod):
        """{name: its file} of the effects beside the text, made for the game."""
        made = {}
        for name in self.effects:
            path = self.path.parent / f"{name}.effect"
            if not path.is_file():
                continue
            text = text_of(path)
            effect = effects.Effect(text, path.name)
            for file in effect.files():
                need((path.parent / file).is_file(), f"{path.name}: {file} is not beside it")
            images = {file: (path.parent / file).read_bytes() for file in effect.files()}
            made[name] = file = f"e{effects.number_of(text, images)}"
            if not (mod.assets / f"kh1fx/{file}.fx").is_file():
                data, textures = effects.written(effect, images)
                for ending, texture in textures.items():
                    mod.write(f"kh1fx/remastered/{file}.mdls/{ending}", texture)
                mod.write(f"kh1fx/{file}.fx", data)
        return made

    def enemies(self, group):
        """(whose, how many) of "Flood x4"."""
        need(group.strip(), "an enemy is missing")
        times = re.search(r"\s+x\s*(\d+)\s*$", group, re.I | re.A)
        count = int(times[1]) if times else 1
        need(1 <= count <= MOST_TOGETHER, f"it is from x1 to x{MOST_TOGETHER}")
        return self.boss(group[:times.start()] if times else group), count

    def boss(self, name):
        code = self.find(name, {**ENEMIES, **ARENA_BOSSES, **STORY_BOSSES}, self.names.bosses, "enemy")
        if own_boss(str(code)) and code not in self.bosses:
            need(len(self.bosses) < MOST_OWN_BOSSES, f"at most {MOST_OWN_BOSSES} bosses of its own")
            need(all(code[:PREFIX] != other[:PREFIX] for other in self.bosses), f"{code} starts as another one of the fight's")
            self.bosses.append(code)
        return code

    def find(self, name, games, own, what, numbers=()):
        """The code of a name of the game's or of the mod's. The mod's is noted, for the text."""
        name = plain(name)
        code = lookup(games).get(name)
        if code is not None:
            return code
        if name in own:
            self.used[f"{'map' if what == 'map' else 'boss'} {name}"] = own[name]
            return own[name]
        if own_boss(name) if what == "enemy" else name.isdigit() and int(name) in numbers:
            return name if what == "enemy" else int(name)
        close = difflib.get_close_matches(name, [*lookup(games), *own], 1)
        raise Wrong(f'there is no {what} "{name}"' + (f'; is it "{close[0]}"?' if close else ""))

    def write(self, mod):
        """The text with what FightKit adds: whose files the names are, and their number. It
        gives the name of its archive of pictures, if there is one, and those of its effects."""
        assets, drawn, made = mod.assets, self.draw(mod) if self.drawn else None, self.make_effects(mod)
        newline = "\r\n" if "\r\n" in self.text else "\n"
        kept = []
        for line in self.lines:
            key = key_and_value(line)[0]
            if key in ADDED or named(key)[1]:
                continue
            kept.append(line)
        kept += [f"{self.spelled(key)}: {code}" for key, code in self.used.items()]
        own_map = self.map if self.map in OWN_MAPS else 0
        for boss in self.bosses:
            self.at(0, lambda: self.check_boss(assets, boss))
        if own_map or self.bosses:
            kept.append(f"files: {files.hash_files(assets, own_map, self.bosses, PREFIX):016X}")
        if drawn:
            kept.append(f"pictures: {drawn[1:]}")
        if made:
            kept.append("effect files: " + ", ".join(map(" ".join, made.items())))
        result = newline.join(kept) + newline
        if result != self.text:
            self.path.write_bytes(result.encode("utf-8"))
        said = ([f"map {own_map}"] if own_map else []) + self.bosses + [file for _, file in self.scripts + self.scenes]
        said += [*self.drawn.values(), *self.effects] + ([self.walls] if self.walls else [])
        print(f"   {self.path.name}: " + (", ".join(said) or "only what the Arena has"))
        for what, own in ((pictures.FACE, self.bosses), (pictures.PLACE, own_map)):
            if own and what not in self.shown:
                print(f'      the list of missions shows another one: say whose with "{what}: ..."')
        return drawn, made.values()

    def spelled(self, key):
        """"boss dark eraqus" with the capitals of the round or the map that has it."""
        kind, _, name = key.partition(" ")
        found = re.search(r"\s+".join(map(re.escape, name.split())), self.text, re.I)
        return f"{kind} {' '.join(found[0].split()) if found else name}"


def remove_effects(folder, kept):
    """Those that finish made and no fight has now."""
    for path in folder.glob("e*.fx"):
        if MADE_EFFECT.match(path.stem) and path.stem not in kept:
            path.unlink()
            textures = folder / "remastered" / f"{path.stem}.mdls"
            for texture in textures.glob("-*.dds"):
                texture.unlink()
            if textures.is_dir() and not any(textures.iterdir()):
                textures.rmdir()


def finish(mod):
    texts = sorted(mod.fights.glob("*.txt")) if mod.fights.is_dir() else []
    need(texts, f"there are no fights in {mod.fights}")
    for path in mod.assets.glob("lua/*.lub"):   # Yours may be plain text.
        data = path.read_bytes()
        if files.pad_script(data) != data:
            path.write_bytes(files.pad_script(data))
    needed, drawn, made = [], set(), set()
    for path in texts:
        fight = Fight(mod, path)
        picture, own = fight.write(mod)
        drawn.add(picture)
        made.update(own)
        needed += [path] + [path.parent / file for _, file in fight.scripts + fight.scenes]
        needed += [path.parent / fight.walls] if fight.walls else []
    remove_effects(mod.assets / "kh1fx", made)
    for path in mod.assets.glob("arc/menu/f*.arc"):   # Those of pictures that are not there now.
        if re.fullmatch(r"f[0-9a-f]{8}", path.stem) and path.stem not in drawn:
            path.unlink()
            for texture in (mod.assets / "remastered/arc/menu" / path.name).glob(f"{path.stem}_*.dds"):
                texture.unlink()
    # On Switch the mod reads the fights from a folder of its own, and the effects from another.
    drawn_by = [path for path in (mod.assets / "kh1fx").rglob("*") if path.is_file()]
    for console in CONSOLES:
        copies = mod.folder / console / "romfs/bbsonline/fights"
        copies.mkdir(parents=True, exist_ok=True)
        for path in copies.iterdir():       # Those of a fight that is not there now.
            if path.suffix in COPIED_TEXTS and path.name not in {one.name for one in needed}:
                path.unlink()
        for path in needed:
            (copies / path.name).write_bytes(path.read_bytes())
        shown = mod.folder / console / "romfs/kh1fx"
        remove_effects(shown, made)
        for path in drawn_by:
            copy = shown / path.relative_to(mod.assets / "kh1fx")
            copy.parent.mkdir(parents=True, exist_ok=True)
            copy.write_bytes(path.read_bytes())
    # (The game has the pictures from their archives, and the effects from what they became.)
    sources = (".png", ".effect")
    names = sorted(path.relative_to(mod.assets).as_posix() for path in mod.assets.rglob("*")
                   if path.is_file() and (path.parent != mod.fights or path.suffix.lower() not in sources))
    listing = "assets:\n" + "".join(
        f"- name: {name}\n  method: copy\n  source:\n  - name: assets/{name}\n" for name in names)
    path = mod.folder / "mod.yml"
    head = "title: My fight for Mirage Arena Reborn\noriginalAuthor: Your name\n" \
           "description: A fight for the online Mirage Arena. It needs Mirage Arena Reborn.\ngame: bbs\n"
    if path.exists():
        head = re.split(r"(?m)^assets:", path.read_text(encoding="utf-8"))[0].rstrip("\n") + "\n"
    path.write_text(head + listing, encoding="utf-8", newline="\n")
    print(f"   mod.yml: {len(names)} files")


def show_names():
    def row(title, names):
        print(f"{title}\n   " + ", ".join(names) + "\n")
    row("Enemies", ENEMIES)
    row("Bosses of the Arena", ARENA_BOSSES)
    print("Bosses of the story, and what a script can ask of each")
    for name, code in STORY_BOSSES.items():
        moves = moves_of(code)
        print(f"   {name}")
        for title, kind in (("moves", "attacks"), ("answers", "answers"), ("shots", "shots"), ("motions", "motions")):
            if moves[kind]:
                print(f"      {title + ':':<8} {', '.join(moves[kind])}")
    print()
    row("Maps", MAPS)
    bosses = {code: name for name, code in ARENA_BOSSES.items()}
    row("Maps with the fight of their boss only",
        [f"{name} ({bosses[code]})" for name, number in ROOMS.items() for code in ROOM_OF if ROOM_OF[code] == number])


# ---- the command line

def game_files(given):
    """The game's folders: the ones given, or the ones that setup kept."""
    kept = json.loads(SETTINGS.read_text(encoding="utf-8")) if SETTINGS.exists() else {}
    data, packages = given.data or kept.get("data"), given.game or kept.get("game")
    need(data and packages, "say where the game's files are: fightkit.py setup --data <bbs> --game <Image/dt>")
    return files.Game(data, packages, getattr(given, "from_mod", None))


def main(arguments=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)

    def command(name, text, mod=True, game=False):
        made = commands.add_parser(name, help=text)
        if mod:
            made.add_argument("mod", help="the folder of your mod")
        if game:
            made.add_argument("--data", help="the files extracted from the game (the folder that has arc and lua)")
            made.add_argument("--game", help="the game's Image/dt folder")
        return made
    command("list", "the names of the enemies, the bosses, their moves and the maps", mod=False)
    command("setup", "keeps where the game's files are", mod=False, game=True)
    boss = command("boss", "a boss of the game with a name of its own, to change it as you like", game=True)
    boss.add_argument("name", help='what your fights call it: "Dark Eraqus"')
    boss.add_argument("--like", required=True, help=" or ".join(COPIED))
    boss.add_argument("--code", help="the name of its files, like b21ex00 (a free one)")
    boss.add_argument("--from", dest="from_mod", metavar="ASSETS",
                      help="another mod's assets, to copy a boss that it has; --like is then b80ex02 or so")
    boss.add_argument("--script", help="its Lua script, instead of the one that is copied")
    boss.add_argument("--entrance", action="store_true", help="with the scene that presents him, from the other mod's")
    boss.add_argument("--plate", action="store_true", help="and with the plate of his name, as it is there")
    place = command("map", "a map of the game with a name of its own", game=True)
    place.add_argument("name", help='what your fights call it: "Old Ruins"')
    place.add_argument("--like", required=True, help='"Skull Rock", dp16...')
    place.add_argument("--number", type=int, help="the number of its files, from 27 to 99 (a free one)")
    place.add_argument("--from", dest="from_mod", metavar="ASSETS", help="another mod's assets, to copy a map that it has")
    place.add_argument("--center", type=float, nargs=3, metavar=("X", "Y", "Z"), help="where the fight is")
    place.add_argument("--radius", type=float, default=9.0, help="how far from it there is floor (9)")
    place.add_argument("--height", type=float, default=0.0, help="how far over the center they appear")
    scene = command("scene", "a scene that presents an enemy, with its cameras, to change it as you like")
    scene.add_argument("name", help='who it presents: Flood, "Master Eraqus" or a boss of yours')
    effect = command("effect", "an effect that the game has not got, to change it as you like")
    effect.add_argument("name", help="what the scripts call it: dark_flame")
    walled = command("walls", "the walls of a map, for an effect to show where a player runs into them", game=True)
    walled.add_argument("name", help='the map: "Skull Rock", or one of your mod')
    walled.add_argument("--effect", default="ring", help='which one: ring, or "he00_05 0" for the one round Sephiroth')
    command("finish", "checks the fights and writes the mod's list")
    given = parser.parse_args(arguments)
    try:
        if given.command == "list":
            show_names()
        elif given.command == "setup":
            game_files(given)
            SETTINGS.write_text(json.dumps({"data": given.data, "game": given.game}, indent=2), encoding="utf-8")
        elif given.command == "boss":
            new_boss(Mod(given.mod), given.name, given.like, game_files(given), given.code, given.script,
                     given.entrance, given.plate)
        elif given.command == "scene":
            new_scene(Mod(given.mod), given.name)
        elif given.command == "effect":
            new_effect(Mod(given.mod), given.name)
        elif given.command == "walls":
            new_walls(Mod(given.mod), given.name, given.effect, lambda: game_files(given))
        elif given.command == "map":
            new_map(Mod(given.mod), given.name, given.like, game_files(given), given.center, given.radius,
                    given.height, given.number)
        else:
            finish(Mod(given.mod))
    except Wrong as wrong:
        print(f"Not done: {wrong}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
