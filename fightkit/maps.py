"""A map with a name of its own: one of the game's under another number, with the fight where you say."""
import math
import re

import arena
import gamefiles as files
from gamefiles import need
from mod import OWN_MAPS, free_number, need_name
from texts import file_name, lookup, plain


def new_map(mod, name, like, game, center, radius, height, number=None):
    """A map of the game with a number of its own, and what the Arena reads of one: where the
    players start and where the enemies of each round may be."""
    need_name("map", name)
    known = lookup(arena.MAPS).get(plain(like))
    source = f"vs{known:02d}" if known else like.lower()
    need(re.fullmatch(r"[a-z]{2}\d\d", source),
         f'"{like}": a map is one of the Arena\'s ({", ".join(arena.MAPS)}) or like dp16')
    need(plain(name) not in lookup(arena.every_map()), f'the Arena has "{name}" already: it needs another name')
    number = number or mod.maps.get(plain(name)) or free_number(name, OWN_MAPS, mod.maps.values())
    need(number in OWN_MAPS, f"{number}: a map of a mod's goes from 27 to 99")
    target = f"vs{number}"
    path, target_path = f"arc/preset/vs/{source}ex.arc", f"arc/preset/vs/{target}ex.arc"
    if center:
        places = new_places(target, game, center, radius, height)
    else:   # The Arena's own places, and what else it puts there.
        rounds = {f"{source}-{group}_.olo" for group in ("e04", "b01", "b02", "b03")}
        need(game.find(path) and rounds <= {entry.name for entry in files.read_archive(game.read(path), path)},
             f"{like} has no places for a fight of the Arena: say where it is with --center x y z (and --radius)")
        places = game.read(path).replace(source.encode(), target.encode())
    copy_map(mod, game, source, target)
    mod.write(target_path, places)
    mod.add("map", name, number)
    picture = next((place for place, code in arena.MAPS.items() if code == known), f"{file_name(name, '.png')}")
    print(f"\nIn a fight:\n   map: {name}\n   map picture: {picture}"
          + ("    (or a PNG of yours)" if known else "    (a PNG of yours)"))


def copy_map(mod, game, source, target):
    path, (old, new) = f"arc/map/{source}.arc", (f"{code[:2]}_{code[2:]}" for code in (source, target))
    data, textures = game.read_with_textures(path)

    def new_name(entry):
        return entry.name.replace(old, new).replace(source, target), entry.kind

    mod.write_archive(f"arc/map/{target}.arc", files.rename_entries(data, path, new_name),
                      [(texture, texture.replace(source, target), pixels) for texture, pixels in textures], path, game)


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
