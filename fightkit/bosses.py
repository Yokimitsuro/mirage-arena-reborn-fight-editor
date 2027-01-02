"""A boss or an enemy with a name of its own: a copy of one of the game's, or of another mod's, under new files."""
import pathlib
import re

import arena
import gamefiles as files
import scenes
from gamefiles import Wrong, need
from library import blank_script, first_script
from mod import PREFIX, TAKEN, TAKEN_ENEMIES, archive_of, free_number, need_name, own, own_boss
from texts import file_name, lookup, plain

# The scene that presents a boss and the plate with his name, by the number of the boss.
SCENE, PLATE = re.compile(r"ex(\d\d)_ms000s\.exa$"), re.compile(r"b(\d\d)vs00m\.tm2$")
SCENE_NUMBERS = set(range(21, 26))   # The online mod's.
SCENE_PLACES = {"b20ex00": "0 0 -3.5"}   # Where each stands in his, facing +Z.
BLANK = b"-- All there is of him is in the script of the fight.\n"


def new_boss(mod, name, like, game, code=None, script=None, entrance=False, plate=False, blank=False):
    """Every file of a boss under another name, and a script to start from. blank: with nothing of how the other fights."""
    need_name("boss", name)
    known = lookup({boss: arena.STORY_BOSSES[boss] for boss in arena.COPIED})
    source = known.get(plain(like)) or (like.lower() if game.mod else None)
    need(source, f'"{like}": the ones that can be copied are {", ".join(arena.COPIED)}')
    need(plain(name) not in lookup(arena.everybody()), f'the game has "{name}" already: it needs another name')
    code = code or mod.bosses.get(plain(name)) or free_code(mod, name, source)
    need(own_boss(code) and code[PREFIX:] == source[PREFIX:],
         f"{code}: it is b, two digits, ex and {source[PREFIX:]}. Free: "
         + ", ".join(f"b{n:02d}" for n in range(1, 100) if n not in TAKEN))
    need(not blank or known.get(plain(like)), f"--blank goes with {', '.join(arena.COPIED)}: what there is in the files of "
                                              "the others is not known")
    need(game.mod or not (entrance or plate), "--entrance and --plate need --from: the assets of Mirage Arena Reborn")
    copy = Copy(mod, game, source, code)
    if entrance:
        copy.scene, scene_text = find_entrance(game, source)
    copy.write_all(plate)
    need(copy.script, f"{like} has no script of its own")
    copy.write_script(script, blank)
    mod.add("boss", name, code)

    example, shown = mod.fights / file_name(name, ".lua"), mod.fights / file_name(name, ".scene")
    if entrance and not shown.exists():
        mod.write(f"fights/{shown.name}", (scenes.FILE_HELP.format(name=name) + scene_text).encode())
    if not script and not example.exists():
        mod.write(f"fights/{example.name}", (blank_script if blank else first_script)(name, source).encode())
    face = {code: boss for boss, code in {**arena.STORY_BOSSES, **arena.OTHER_FACES}.items()}.get(source)
    print(f'\nIn a fight:\n   round: {name}' + ("" if script else f"\n   script {name}: {example.name}")
          + (f"\n   boss picture: {face}    (or a PNG of yours)" if face else "")
          + (f"\n   scene {name}: {shown.name}" if entrance else ""))


def new_enemy(mod, name, like, game, code=None, script=None):
    """The same for a normal enemy. In the Arena they are not as strong as in the story: the copy is as there."""
    need_name("enemy", name)
    source = lookup(arena.COPIED_ENEMIES).get(plain(like)) or (like.lower() if game.mod else None)
    need(source, f'"{like}": the ones that can be copied are {", ".join(arena.COPIED_ENEMIES)}')
    need(plain(name) not in lookup(arena.everybody()), f'the game has "{name}" already: it needs another name')
    need(plain(name) not in mod.bosses, f'there is a boss of yours called "{name}": it needs another name')
    used = TAKEN_ENEMIES | {int(other[1:3]) for other in mod.enemies.values()}
    code = code or mod.enemies.get(plain(name)) or f"m{free_number(name, range(1, 100), used):02d}ex00"
    need(own(code) == "enemy" and code[PREFIX:] == source[PREFIX:],
         f"{code}: it is m, two digits, ex and {source[PREFIX:]}. Free: "
         + ", ".join(f"m{n:02d}" for n in range(1, 100) if n not in TAKEN_ENEMIES))
    copy = Copy(mod, game, source, code)
    copy.write_all(False)
    need(copy.script, f"{like} has no script of its own")
    copy.write_script(script)
    known = {copied: enemy for enemy, copied in arena.COPIED_ENEMIES.items()}.get(source)
    if known in arena.FLYING:
        mod.fliers.add(code)
    mod.add("enemy", name, code)
    print(f"\nIn a fight:\n   round: {name} x3" + (f"\n   boss picture: {known}    (or a PNG of yours)" if known else ""))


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


class Copy:
    """The archives that start as his does, and his script, from one code to another. Both are as
    long, so nothing in the files moves."""

    def __init__(self, mod, game, source, code):
        self.mod, self.game, self.source, self.code = mod, game, source, code
        self.old, self.new = source[:PREFIX], code[:PREFIX]
        # The script of an enemy says too who it is in the Arena. That one is the game's.
        self.renames = [(self.old, self.new)] + ([(f"{source[:3]}vs", f"{code[:3]}vs")] if source[0] == "m" else [])
        self.scene = None                # The one that presents him, if he brings it.
        self.script = self.shared_in = None
        self.pending = [archive_of(code).replace(code, source)]

    def write_all(self, plate):
        main, done = self.pending[0], set()
        while self.pending:
            path = self.pending.pop()
            if path in done:
                continue
            done.add(path)
            data, textures = self.game.read_with_textures(path)
            if self.source[0] == "m":
                data, textures = self.as_in_the_arena(path, data, textures)
            elif path == main and self.game.mod:
                data, textures = self.presented(path, data, textures, plate)
            self.write(path, data, textures)
        for folder in files.LANGUAGES if plate else ():
            self.write_plate(f"{folder}/boss/{self.source}.arc")

    def write_script(self, own, blank=False):
        data = BLANK if blank else pathlib.Path(own).read_bytes() if own else self.renamed(self.game.read(self.script))
        self.mod.write(f"lua/{self.code}.lub", files.pad_script(data))

    def renamed(self, data):
        for old, new in self.renames:
            data = data.replace(old.encode(), new.encode())
        return data

    def as_in_the_arena(self, path, data, textures):
        """An enemy's archive with what each of its pieces can do and leaves behind in the Arena (.epd), and not in the
        story: m03vs00.epd for m03ex00.epd."""
        there = f"arc/enemy/{self.source[:3]}vs00.arc"
        if not self.game.find(there):
            return data, textures
        strengths = {entry.name.replace("vs", "ex"): entry.data for entry in files.read_archive(self.game.read(there), there)
                     if entry.name.endswith(".epd")}
        more = [files.Entry(entry.name, strengths[entry.name]) for entry in files.read_archive(data, path)
                if entry.name in strengths]
        return files.change_entries(data, path, textures, lambda entry: entry.name in strengths, more)

    def write(self, path, data, textures):
        data = self.renamed(files.rename_entries(data, path, self.new_name))
        textures = [(texture, texture.replace(self.old, self.new), pixels) for texture, pixels in textures]
        self.mod.write_archive(path.replace(self.old, self.new), data, textures, path, self.game)

    def new_name(self, entry):
        """What an entry is called now, and of what kind it is. What it names has to be copied too."""
        path = entry.names_a_file
        if path == f"lua/{self.source}.lub":
            self.script = path
        elif path and entry.kind != files.SCRIPT:
            if entry.name.startswith(self.old):
                if self.game.find(path):
                    self.pending.append(path)
            elif path == self.shared_in or not self.script:
                # A script that he shares, in an archive with nothing else: here, one of his own. The
                # same in each language, as the game takes his archive from the one it is in.
                shared = [inside.names_a_file for inside in files.read_archive(self.game.read(path), path)] \
                    if self.game.find(path) else []
                if len(shared) == 1 and (shared[0] or "").startswith("lua/"):
                    self.script, self.shared_in = shared[0], path
                    return f"{self.code}.lub", files.SCRIPT
        return entry.name.replace(self.old, self.new), entry.kind

    # ---- what presents him, from another mod's files

    def presented(self, path, data, textures, plate=True):
        """His archive, with the scene and the plate that he has now."""
        number, more = self.code[1:3], []
        if self.scene:
            more.append(files.Entry(f"ex{number}_ms000s.exa", self.scene))
        if plate:
            more += [files.Entry(f"b{number}vs00m.tm2", entry.data) for entry in plates(data, path)]
        return files.change_entries(data, path, textures,
                                    lambda entry: SCENE.match(entry.name) or PLATE.match(entry.name), more)

    def write_plate(self, path):
        """In a language, his archive is only another plate. In HD too, if there is one."""
        folder = self.game.mod
        need((folder / path).exists() and plates(self.game.read(path), path), f"{folder / path} has no plate")
        data, textures = self.presented(path, *files.split_hd_list(self.game.read(path)))
        pictures = sorted((folder / "remastered" / path).glob("*.dds"))
        if len(pictures) != 1 or textures:
            self.write(path, data, textures)
            return
        plate, new_path = plates(data, path)[0], path.replace(self.old, self.new)
        picture = plate.name.replace(".", "-") + "-0.dds"
        self.mod.write(f"remastered/{new_path}/{picture}", pictures[0].read_bytes())
        data = self.renamed(files.rename_entries(data, path, self.new_name))
        self.mod.write(new_path, data + files.hd_list([(picture, files.picture_pixels(plate))]))


def plates(data, path):
    return [entry for entry in files.read_archive(data, path) if PLATE.match(entry.name)]
