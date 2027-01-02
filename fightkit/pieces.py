"""What a boss, an enemy or a map of yours is made of, taken apart for you to put your own in its place, and back
together: fightkit.py unpack and pack. That is how somebody whom the game has not got comes into a fight.

They go to pieces/<name>, beside names.txt: a folder for each of its archives, with its pieces, their HD textures (a .dds
each, or a .png of yours with the same name, which goes before it) and contents.txt, which HELP explains."""
import pathlib
import re
import struct

import effect_files
import gamefiles as files
import pictures
from gamefiles import Wrong, need
from mod import PREFIX, archive_of, own
from texts import file_name, plain

CONTENTS = "contents.txt"
HELP = """\
# What {path} has, in its order. Each line is one of:
#   b21ex00.pmo                  a piece, which is a file beside this text
#   b21ex00.fep at 337952        the same, and where the picture of each of its HD textures is in it: -0, -1...
#   sound: se0234                a file that the game loads with it. Besides sound there are
#                                {words}
# Take a line away and it goes without that; add one and put the file here, and it has it.
"""
# What another file of the game's is, by its kind, and where it is.
LOADS = {
    "files": (0x53534F42, "arc/boss/{}.arc"), "enemy files": (0x4D454E45, "arc/enemy/{}.arc"),
    "effect files": (0x45464645, "arc/effect/{}.arc"), "script": (files.SCRIPT, "lua/{}.lub"),
    "enemy sound": (0x93000000, "sound/win/se/enemy/{}.win32.scd"),
    "weapon sound": (0x94000000, "sound/win/se/weapon/{}.win32.scd"),
    "sound": (0x95000000, "sound/win/se/act/{}.win32.scd"),
    "voice": (0xAA000000, "sound/win/voice/en/battle/{}.win32.scd"),
}
CALLED = {kind: word for word, (kind, _) in LOADS.items()}
ENDINGS = {"script": ".lub", "enemy sound": ".scd", "weapon sound": ".scd", "sound": ".scd", "voice": ".scd"}
OTHER = re.compile(r"load ([0-9a-f]{8})$")          # One that has no word here.
# How some of them start: a model of another program with its name changed would close the game.
MARKS = {".pmo": b"PMO\0", ".pmp": b"PMP\0", ".pam": b"PAM\0", ".bcd": b"@bcd", ".epd": b"@EPD", ".aac": b"@AAC",
         ".abc": b"@ABC", ".seb": b"@SEB", ".ead": b"EAD\0", ".fep": b"FEP", ".tm2": b"TIM2", ".exa": b"exa\0"}
PICTURED = (".pmo", ".pmp", ".tm2", ".l2d")         # Those whose pictures are found by looking for them.
PICTURE, PICTURE_HEAD = b"TIM2", 16
MOST_NAME, MOST_BONES = 16, 110
LARGEST = 1024                  # Pixels of a side: what the game's own have in HD.


def pictures_of(data):
    """Where the pixels of each picture that a piece has are in it."""
    found, at = [], data.find(PICTURE)
    while 0 <= at <= len(data) - 2 * PICTURE_HEAD:
        found.append(at + PICTURE_HEAD + struct.unpack_from("<H", data, at + PICTURE_HEAD + 12)[0])
        at = data.find(PICTURE, at + len(PICTURE))
    return found


def archives_of(mod, name):
    """The archives of one of the mod's own, {path: what goes before the names of its files}."""
    name = plain(name)
    if name in mod.maps:
        number = mod.maps[name]
        return [f"arc/map/vs{number}.arc", f"arc/preset/vs/vs{number}ex.arc"]
    code = mod.fighters.get(name) or (name if own(name) else None)
    need(code, f'the mod has no boss, enemy or map called "{name}": fightkit.py boss, enemy or map makes one')
    found = [archive_of(code)]
    for path in found:          # It grows as it goes.
        need((mod.assets / path).is_file(), f"{path} is not in the mod")
        for entry in files.read_archive((mod.assets / path).read_bytes(), path):
            inside = entry.names_a_file
            if inside and inside.endswith(".arc") and entry.name.startswith(code[:PREFIX]) and inside not in found:
                found.append(inside)
    return found


def in_each_language(mod, path):
    """Whether the game has another one for each language: what it takes is that."""
    return any((mod.assets / path.replace("arc/", f"{folder}/", 1)).is_file() for folder in files.LANGUAGES[1:])


def folder_of(mod, name):
    return mod.folder / "pieces" / file_name(name, "")


# ---- apart

def unpack(mod, name):
    target = folder_of(mod, name)
    need(not target.exists(), f"{target} is there already")
    for path in archives_of(mod, name):
        if in_each_language(mod, path):
            print(f"   {path} stays as it is: there is one for each language, with the plate of the name")
            continue
        take_apart(mod, path, target / pathlib.PurePosixPath(path).stem)
    print(f"\nChange what you like in {target}, and then:\n   fightkit.py pack <mod> \"{name}\"")


def take_apart(mod, path, folder):
    data, textures = files.split_hd_list((mod.assets / path).read_bytes())
    entries, lines = files.read_archive(data, path), []
    lost = [texture for texture, pixels in textures
            if not any(entry.start <= pixels < entry.start + len(entry.data) for entry in entries)]
    if lost:                    # Of a map of the game's, seven are: they are for what is after its end.
        print(f"   {folder.name}: without {', '.join(lost)}, which are the HD textures of nothing in {path}")
    folder.mkdir(parents=True)
    for entry in entries:
        if not entry.data:
            lines.append(said(entry))
            continue
        inside = [(texture, pixels - entry.start) for texture, pixels in textures
                  if entry.start <= pixels < entry.start + len(entry.data)]
        where = [pixels for _, pixels in inside]
        lines.append(entry.name + ("" if where == found_in(entry.name, entry.data) else
                                   " at " + " ".join(map(str, where)) if where else " without HD"))
        (folder / entry.name).write_bytes(entry.data)
        for i, (texture, _) in enumerate(inside):
            picture = mod.assets / "remastered" / path / texture
            need(picture.is_file(), f"{picture} is missing")
            (folder / f"{entry.name}-{i}.dds").write_bytes(picture.read_bytes())
    words = ", ".join(word for word in LOADS if word != "sound")
    text = HELP.format(path=path, words=words) + "\n" + "\n".join(lines) + "\n"
    (folder / CONTENTS).write_bytes(text.encode("utf-8"))
    print(f"   {folder.name}: {len(entries)} pieces, {len(textures) - len(lost)} HD textures")


def found_in(name, data):
    return pictures_of(data) if name.lower().endswith(PICTURED) else []


def said(entry):
    """The line of an entry that only names another file."""
    word = CALLED.get(entry.kind)
    if not word:
        return f"load {entry.kind:08x}: {entry.name}"
    return f"{word}: {without(entry.name, ENDINGS[word]) if word in ENDINGS else entry.name}"


def without(text, ending):
    """(str.removesuffix is not in Python 3.8.)"""
    return text[:-len(ending)] if text.endswith(ending) else text


# ---- together

def pack(mod, name, game):
    source = folder_of(mod, name)
    need(source.is_dir(), f"{source} is not there: fightkit.py unpack makes it")
    made = []
    for path in archives_of(mod, name):
        folder = source / pathlib.PurePosixPath(path).stem
        if folder.is_dir():
            made.append((path, *put_together(folder, mod, game)))
    need(made, f"{source} has none of its archives")
    whole = {entry.name: entry.data for _, entries, _ in made for entry in entries if entry.data}
    for line in look_at(whole):
        print(f"   look: {line}")
    for path, entries, shown in made:       # Nothing is written until all of it is right.
        write(mod, path, entries, shown)
    print("\nNow fightkit.py finish, as after any other change.")


def put_together(folder, mod, game):
    """(its entries, [(which of them, where in it, the file of the picture)])."""
    text = folder / CONTENTS
    need(text.is_file(), f"{text} is missing")
    entries, shown, used = [], [], {CONTENTS}
    for number, line in enumerate(text.read_text(encoding="utf-8-sig").splitlines(), 1):
        line = " ".join(line.split("#")[0].split())
        if not line:
            continue
        try:
            entry, where = read_line(line, folder, mod, game)
            need(entry.name not in (other.name for other in entries if bool(other.data) == bool(entry.data)),
                 f"{entry.name} is there twice")
            entries.append(entry)
            used.add(entry.name)
            for i, at in enumerate(where):
                picture = next((file for file in (folder / f"{entry.name}-{i}.png", folder / f"{entry.name}-{i}.dds")
                                if file.is_file()), None)
                need(picture, f"{entry.name} has {len(where)} pictures, and {entry.name}-{i}.png (or .dds), which is the "
                              "HD one, is missing")
                need(at < len(entry.data), f"{entry.name} has nothing at {at}")
                used |= {f"{entry.name}-{i}.png", f"{entry.name}-{i}.dds"}
                shown.append((len(entries) - 1, at, picture))
        except Wrong as wrong:
            raise Wrong(f"{folder.name}/{CONTENTS}, line {number}: {wrong}") from None
    left = sorted(file.name for file in folder.iterdir() if file.name not in used)
    need(not left, f"{folder.name}: {', '.join(left)}: in the folder, and in no line of {CONTENTS}")
    return entries, shown


def read_line(line, folder, mod, game):
    """(the entry, where each of its pictures is)."""
    word, colon, name = line.partition(": ")
    if colon:
        other = OTHER.match(word)
        need(other or word in LOADS, f'"{word}" means nothing here')
        kind, path = (int(other[1], 16), None) if other else LOADS[word]
        entry = files.Entry(name + ("" if other else ENDINGS.get(word, "")), b"", kind)
        path = path and path.format(name)
        need(not path or (mod.assets / path).is_file() or game.find(path), f"{path} is neither in the mod nor in the game")
        where = []
    else:
        name, at, places = line.partition(" at ")
        name, bare = without(name, " without HD"), name.endswith(" without HD")
        need((folder / name).is_file(), f"{name} is not in the folder")
        entry = files.Entry(name, (folder / name).read_bytes())
        need(entry.data, f"{name} is empty")
        mark = MARKS.get(pathlib.PurePosixPath(name.lower()).suffix, b"")
        need(entry.data.startswith(mark), f"{name} is not what it says: the game's start with {mark.rstrip(bytes(1)).decode()}")
        need(all(place.isdigit() for place in places.split()), 'after "at" go the numbers of its pictures')
        where = [int(place) for place in places.split()] if at else [] if bare else found_in(name, entry.data)
    need(len(entry.name.encode()) <= MOST_NAME, f"{entry.name} is too long: {MOST_NAME} letters at most")
    return entry, where


def write(mod, path, entries, shown):
    """The archive and its HD textures, in place of those that it had."""
    data, folder = files.write_archive(entries), mod.assets / "remastered" / path
    starts, stem, textures = [entry.start for entry in files.read_archive(data, path)], pathlib.PurePosixPath(path).stem, []
    made = {f"{stem}_{i}.dds": dds_of(picture) for i, (_, _, picture) in enumerate(shown)}
    for old, _ in files.split_hd_list((mod.assets / path).read_bytes())[1]:
        (folder / old).unlink(missing_ok=True)
    for name, (which, at, _) in zip(made, shown):
        mod.write(f"remastered/{path}/{name}", made[name])
        textures.append((name, starts[which] + at))
    mod.write(path, data + files.hd_list(textures))


def dds_of(picture):
    data = picture.read_bytes()
    if picture.suffix != ".png":
        need(data[:4] == b"DDS ", f"{picture.name} is not a .dds")
        return data
    width, height, planes = pictures.read_png(data, picture.name)
    wide, high = (effect_files.picture_size(side, LARGEST) for side in (width, height))
    return effect_files.write_dds(pictures.scaled(planes, wide, high), wide, high)


# ---- what would be seen wrong in the game

def look_at(pieces):
    """What does not go together in a model and the rest. He may fight all the same: it is for his author to know."""
    for name, data in pieces.items():
        if not re.search(r"ex\d\d\.pmo$", name):
            continue
        bones = bones_of(data)
        if len(bones) > MOST_BONES:
            yield f"{name} has {len(bones)} bones, and no more than {MOST_BONES} have been seen to work"
        his = {other: moves for other, moves in pieces.items() if other[:PREFIX] == name[:PREFIX]}
        for other, moves in his.items():
            if other.endswith(".pam"):
                wrong = [motion for motion, count in motions_of(moves) if count != len(bones)]
                if wrong:
                    yield f"{other}: {', '.join(wrong)}: not made for the {len(bones)} bones of {name}"
            elif other.endswith((".aac", ".abc")):
                lost = sorted({bone for bone in bones_named(other, moves) if bone and bone not in bones})
                if lost:
                    yield f"{other} looks for {', '.join(lost)}, and {name} has no bone called so"


BONES_AT, FIRST_BONE, BONE_SIZE, BONE_NAME = 12, 16, 160, 16
BODY_SIZE, MOTION_SIZE, BLOW_SIZE, SHAPE_SIZE = 48, 24, 32, 52      # Of the rows of an .abc, and of an .aac.


def bones_of(model):
    """The names of a model's bones."""
    start = struct.unpack_from("<I", model, BONES_AT)[0]
    if not start:
        return []
    count, first = struct.unpack_from("<H", model, start + 8)[0], start + FIRST_BONE
    return [letters(model, first + BONE_SIZE * i + BONE_NAME, 16) for i in range(count)]


def motions_of(data):
    """[(name, how many bones it moves)] of the animations of a .pam."""
    for i in range(struct.unpack_from("<I", data, 4)[0]):
        start = struct.unpack_from("<I", data, 16 + 16 * i)[0]
        if start:
            yield letters(data, 20 + 16 * i, 12), struct.unpack_from("<H", data, start + 6)[0]


def bones_named(name, data):
    """The bones that his body (.abc) or the blows of his animations (.aac) are on. Each shape goes from one to another."""
    shapes, (count, first) = [], struct.unpack_from("<II", data, 8)
    if name.endswith(".abc"):
        shapes = range(first, first + BODY_SIZE * count, BODY_SIZE)
    else:
        for row in range(first, first + MOTION_SIZE * count, MOTION_SIZE):
            blows, at = struct.unpack_from("<II", data, row + 16)
            for blow in range(at, at + BLOW_SIZE * blows, BLOW_SIZE):
                number, start = struct.unpack_from("<HI", data, blow + 26)
                shapes += range(start, start + SHAPE_SIZE * number, SHAPE_SIZE)
    places = {struct.unpack_from("<I", data, shape + end)[0] for shape in shapes for end in (0, 16)}
    return [letters(data, place, 32) for place in places if place]


def letters(data, at, most):
    return data[at:at + most].split(b"\0")[0].decode("latin-1")
