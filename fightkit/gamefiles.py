"""The formats of the game's files that FightKit reads and writes. Nobody who makes a fight
needs to look in here: fightkit.py is the tool, and Library.lua what the scripts can say.

    archive (.arc)   a table of entries, then what they hold; an entry that holds nothing is
                     the name of another file, which the game loads too
    places (.olo)    who appears and where, in groups
    loads (.ptx)     what each number of the Arena's code loads: a list of places, a song
"""
import hashlib
import pathlib
import struct


class Wrong(Exception):
    """A mistake of the author's, told in words."""


def need(condition, text):
    if not condition:
        raise Wrong(text)


# ---- archives

ARCHIVE_MARK = b"ARC\0"
ARCHIVE_HEAD = struct.Struct("<4sHH8x")      # mark, version, how many entries
ARCHIVE_ENTRY = struct.Struct("<IIII16s")    # kind, where it starts, its size, 0, its name

SCRIPT = 0xC0000000                          # The kinds that name another file.
FOLDERS = {0x53534F42: "arc/boss/", 0x45464645: "arc/effect/", 0x4D454E45: "arc/enemy/"}
LANGUAGES = ("arc", "arc_en", "arc_fr", "arc_it", "arc_de", "arc_es")   # Where the archives of each are.


class Entry:
    def __init__(self, name, data=b"", kind=0, start=0):
        self.name, self.data, self.kind, self.start = name, data, kind, start

    @property
    def names_a_file(self):
        """The path of the file it stands for, or None if it holds its own data."""
        if self.data:
            return None
        if self.kind == SCRIPT:
            return f"lua/{self.name}"
        return f"{FOLDERS[self.kind]}{self.name}.arc" if self.kind in FOLDERS else None


def read_archive(data, path="the file"):
    need(data[:4] == ARCHIVE_MARK, f"{path} is not an archive of the game")
    entries = []
    for i in range(ARCHIVE_HEAD.unpack_from(data)[2]):
        kind, start, size, _, name = ARCHIVE_ENTRY.unpack_from(
            data, ARCHIVE_HEAD.size + i * ARCHIVE_ENTRY.size)
        need(start + size <= len(data), f"{path} is cut short")
        entries.append(Entry(name.split(b"\0")[0].decode("latin-1"), data[start:start + size], kind, start))
    return entries


def write_archive(entries):
    table, body = b"", b""
    start = ARCHIVE_HEAD.size + len(entries) * ARCHIVE_ENTRY.size
    for entry in entries:
        table += ARCHIVE_ENTRY.pack(entry.kind, start + len(body) if entry.data else 0, len(entry.data), 0,
                                    entry.name.encode("latin-1"))
        body += entry.data + bytes(-len(entry.data) % 16)
    return ARCHIVE_HEAD.pack(ARCHIVE_MARK, 1, len(entries)) + table + body


def change_entries(data, path, textures, leaves, more):
    """The archive without the entries that leaves(entry) says and with more, and its textures
    ([(texture, where its pixels are)]) where they are now."""
    kept = [entry for entry in read_archive(data, path) if not leaves(entry)]
    changed = write_archive(kept + more)
    now = {}
    for old, new in zip(kept, read_archive(changed, path)):
        now.update({name: pixels - old.start + new.start for name, pixels in textures
                    if old.start <= pixels < old.start + len(old.data)})
    return changed, [(name, now[name]) for name, _ in textures if name in now]


def rename_entries(data, path, new_name):
    """The archive with other names in its table: nothing else in it moves. new_name(entry)
    gives (name, kind)."""
    changed = bytearray(data)
    for i, entry in enumerate(read_archive(data, path)):
        name, kind = new_name(entry)
        at = ARCHIVE_HEAD.size + i * ARCHIVE_ENTRY.size
        _, start, size, zero, _ = ARCHIVE_ENTRY.unpack_from(data, at)
        need(len(name) <= 16, f"{name} in {path} is too long")
        ARCHIVE_ENTRY.pack_into(changed, at, kind, start, size, zero, name.encode("latin-1"))
    return bytes(changed)


# ---- HD textures

HD_MARK = b"HDL1"
HD_ROW = struct.Struct("<32sI")              # a texture's name, where its pixels are in the file
HD_END = struct.Struct("<I4s")               # how many rows there are before this, mark


def split_hd_list(data):
    """(the file, [(texture, where its pixels are)]). The game keeps that list in its
    packages; the archives that mods bring have their own at the end."""
    if data[-4:] != HD_MARK:
        return data, []
    count = HD_END.unpack_from(data, len(data) - HD_END.size)[0]
    first = len(data) - HD_END.size - count * HD_ROW.size
    rows = [HD_ROW.unpack_from(data, first + i * HD_ROW.size) for i in range(count)]
    return data[:first], [(name.split(b"\0")[0].decode(), pixels) for name, pixels in rows]


def hd_list(textures):
    if not textures:
        return b""
    return b"".join(HD_ROW.pack(name.encode(), pixels) for name, pixels in textures) + \
        HD_END.pack(len(textures), HD_MARK)


class Game:
    """The files extracted from the game, and its packages, for their lists of HD
    textures. With a mod's assets too, what the mod has goes first."""
    PACKAGES = ("bbs_first", "bbs_second", "bbs_third", "bbs_fourth")
    PACKAGE_FILE = struct.Struct("<16sqii")        # the path's MD5, where it starts...
    PACKED = struct.Struct("<ii8x")                # its size, how many HD textures
    PACKED_TEXTURE = struct.Struct("<32s4xi8x")    # name, where its pixels are

    def __init__(self, data, packages, mod=None):
        self.data, self.packages = pathlib.Path(data), pathlib.Path(packages)
        self.mod = pathlib.Path(mod) if mod else None
        need((self.data / "arc/boss").is_dir(), f"{data} has no arc/boss: is it the bbs folder?")
        self.packed = {}
        for package in self.PACKAGES:
            path = self.packages / f"{package}.hed"
            need(path.exists(), f"{path} is missing: --game is the game's Image/dt folder")
            for digest, start, _, _ in self.PACKAGE_FILE.iter_unpack(path.read_bytes()):
                self.packed.setdefault(digest, (package, start))

    def find(self, path):
        for folder in (self.mod, self.data):
            if folder and (folder / path).exists():
                return folder / path
        return None

    def read(self, path):
        file = self.find(path)
        need(file, f"{self.data / path} is missing")
        return file.read_bytes()

    def read_with_textures(self, path):
        """(the file, [(HD texture, where its pixels are)])."""
        data, textures = split_hd_list(self.read(path))
        if textures or (self.mod and (self.mod / path).exists()):
            return data, textures
        packed = self.packed.get(hashlib.md5(path.encode()).digest())
        if not packed:
            return data, []
        with open(self.packages / f"{packed[0]}.pkg", "rb") as file:
            file.seek(packed[1])
            size, count = self.PACKED.unpack(file.read(self.PACKED.size))
            rows = file.read(self.PACKED_TEXTURE.size * count)
        need(size == len(data), f"{path} is not the one of the game in --game")
        return data, [(name.split(b"\0")[0].decode(), pixels)
                      for name, pixels in self.PACKED_TEXTURE.iter_unpack(rows)]


# ---- what presents a boss

def picture_pixels(entry):
    """Where the pixels of an entry's picture (.tm2) are in its archive."""
    need(entry.data[:4] == b"TIM2", f"{entry.name} is not a picture of the game")
    return entry.start + 16 + struct.unpack_from("<H", entry.data, 16 + 12)[0]


def scene_frames(scene):
    """How long a scene (.exa) is: 30 a second."""
    need(scene[:4] == b"exa\0", "that is not a scene of the game")
    return struct.unpack_from("<I", scene, 8)[0]


# ---- places

PLACES_HEAD = struct.Struct("<4sHH")         # mark, version, 1
PLACES_TABLES = struct.Struct("<12I")        # how many and where: names, four empty ones, groups
PLACES_GROUP = struct.Struct("<3f8xI16xII")  # its middle, its number, how many and where they are
PLACE = struct.Struct("<I6fII")              # where its name is, position, turn, number, number
NAME_SIZE, GROUP_SIZE, PLACE_SIZE = 0x10, 0x30, 0x50
FIRST_NAME = 0x40


def write_places(name, places):
    """One group: that name at each (x, y, z, turn)."""
    group = FIRST_NAME + NAME_SIZE
    first = group + GROUP_SIZE
    out = bytearray(first + PLACE_SIZE * len(places))
    PLACES_HEAD.pack_into(out, 0, b"@OLO", 5, 1)
    PLACES_TABLES.pack_into(out, PLACES_HEAD.size, 1, FIRST_NAME, *(0, group) * 4, 1, group)
    PLACES_GROUP.pack_into(out, group, 0, 0, 0, 1 << 24, len(places), first)
    out[FIRST_NAME:FIRST_NAME + len(name)] = name.encode()
    for i, (x, y, z, turn) in enumerate(places):
        PLACE.pack_into(out, first + PLACE_SIZE * i, FIRST_NAME, x, y, z, 0, turn, 0, i + 1 << 3, i + 1)
    return bytes(out)


def move_places(data, middle, places):
    """The same list, of one name and one group, with its places elsewhere."""
    out = bytearray(data)
    group = FIRST_NAME + NAME_SIZE
    struct.pack_into("<3f", out, group, *middle)
    for i, (x, y, z, turn) in enumerate(places):
        at = group + GROUP_SIZE + PLACE_SIZE * i
        struct.pack_into("<3f", out, at + 4, x, y, z)
        struct.pack_into("<f", out, at + 0x14, turn)
    return bytes(out)


# ---- what each number loads

LOAD_PLACES, LOAD_SONG = 1, 7


def write_loads(rows):
    """[(number, [(what, four letters)])]"""
    out = b""
    for number, loads in rows:
        body = b"".join(struct.pack("<HH", what, 1) + value for what, value in loads)
        out += struct.pack("<HH", number, len(body)) + body
    return out + b"\xFF\xFF\0\0"


# ---- the number of a fight's files

class Digest:
    """Digest, in the client's FightPack.h."""

    def __init__(self):
        self.value = 14695981039346656037

    def word(self, word):
        value = (self.value ^ word) * 1099511628211 & 0xFFFFFFFFFFFFFFFF
        self.value = value ^ value >> 32

    def add(self, data):
        self.word(len(data))
        for (word,) in struct.iter_unpack("<Q", data + bytes(-len(data) % 8)):
            self.word(word)


def hash_files(assets, maps, fighters, prefix):
    """HashFiles, in the client's FightPack.h: the same number for the same files, whoever
    has them. From each archive it goes to those it names that start as it does."""
    paths, digest = [], Digest()

    def visit(path, own):
        if path not in (known for known, _ in paths):
            paths.append((path, own))
    for number in maps:
        visit(f"arc/map/vs{number}.arc", f"vs{number}")
        visit(f"arc/preset/vs/vs{number}ex.arc", f"vs{number}")
    for fighter in fighters:
        visit(f"arc/{'boss' if fighter[0] == 'b' else 'enemy'}/{fighter}.arc", fighter[:prefix])
    for path, own in paths:   # It grows as it goes.
        file = assets / path
        need(file.exists(), f"{path} is missing in {assets}")
        data = file.read_bytes()
        digest.add(path.encode())
        if path.startswith("lua/"):
            digest.add(data.rstrip(b" "))
            continue
        for entry in read_archive(data, path):
            digest.add(entry.name.encode("latin-1"))
            digest.word(entry.kind)
            digest.add(entry.data)
            if entry.names_a_file and entry.name.startswith(own):
                visit(entry.names_a_file, own)
    return digest.value or 1


# ---- scripts

SCRIPT_BLOCK = 4096


def pad_script(data):
    """The game reads a script in whole blocks, and what is past its end must be blanks."""
    return data if data[:4] == b"\x1bLua" else data + b" " * (-len(data) % SCRIPT_BLOCK)
