"""What FightKit knows by its name, for the page: who can come, where, and how much of each."""
import re

import arena
from library import NO_MOVES, moves_of, profile_of


def tables():
    return {
        "enemies": arena.ENEMIES, "arenaBosses": arena.ARENA_BOSSES, "storyBosses": arena.STORY_BOSSES,
        "fillRound": sorted({*arena.GROUPS, *arena.ROOM_OF}), "otherFaces": arena.OTHER_FACES, "copied": list(arena.COPIED),
        "maps": arena.MAPS, "rooms": arena.ROOMS, "roomOf": arena.ROOM_OF, "mapPictures": sorted(arena.MAP_PICTURES),
        "songs": list(arena.SONGS_OF), "modEffects": sorted(arena.MOD_EFFECTS),
        "moves": {code: moves(code) for code in arena.STORY_BOSSES.values()},
        "limits": {"rounds": arena.MOST_ROUNDS, "groups": arena.MOST_GROUPS, "together": arena.MOST_TOGETHER,
                   "kinds": arena.MOST_KINDS, "effects": arena.MOST_EFFECTS, "name": arena.MOST_NAME, "song": arena.LAST_SONG,
                   **arena.NUMBERS},
    }


def moves(code):
    """What a script can say of a boss, and the number of each of his named animations."""
    named = re.search(r"(?ms)^    motions = \{(.*?)\}", profile_of(code))
    return {**moves_of(code), "numbers": dict(re.findall(r'(\w+) = "(\w+)"', named[1])) if named else {}}


def moves_of_script(data):
    """The same of a boss of a mod's, by his script: those of whom he was copied from."""
    for known in arena.STORY_BOSSES.values():
        attacks = re.search(r"(?ms)^    attacks = \{(.*?)\}", profile_of(known))
        if attacks and all(state.encode() in data for state in re.findall(r'"(\w+)"', attacks[1])):
            return moves(known)
    return {**NO_MOVES, "numbers": {}}
