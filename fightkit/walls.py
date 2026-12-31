"""The walls of a fight that show an effect where somebody runs into them: a .walls beside the
fight's text. The client reads it in the same way (FightWalls.h)."""
import math
import re
import struct

from gamefiles import Wrong, need, read_archive

HELP = """\
# Where a player runs into one of these walls, everybody sees an effect on it, looking out of it.
# All that a line can be:
#   effect: ring                    one of the "effects:" of the fight's text
#   lasts: 0.85                     seconds; whoever goes on pushing then sees another
#   wall: -5 3 to 5 3               from a point of the map to another: x and z, in metres
#   wall: -5 3 to 5 3 height 0 to 4    only from one height to the other
#   circle: 0 0 radius 12           a round one, which can have a height too
#
# They stop nobody: they say where the map does. These are the ones of {name} that nobody
# sees{others}.
effect: {effect}
"""
OTHERS = ", and after them those that are seen, for you to take their # away"

MOST_WALLS, CIRCLE_SIDES, SHORTEST = 400, 32, 0.01
WALL = 'it is "wall: x z to x z", and after that "height 0 to 4" if it has one'
CIRCLE = 'it is "circle: x z radius 12", and after that "height 0 to 4" if it has one'
NUMBER = r"-?(?:\d+\.?\d*|\.\d+)"
HEIGHT = rf"(?: height ({NUMBER}) to ({NUMBER}))?"


class Walls:
    """effect, count: what a text has. Wrong says what is wrong with it."""

    def __init__(self, text):
        self.effect, self.count = None, 0
        for number, line in enumerate(text.split("\n"), 1):
            content = line.split("#")[0]
            if content.strip():
                try:
                    key, colon, value = content.partition(":")
                    need(colon and len(key.split()) == 1, 'a line is "word: value"')
                    self.read(key.strip(), " ".join(value.split()))
                except Wrong as wrong:
                    raise Wrong(f"line {number}: {wrong}") from None
        need(self.effect, "it does not say which effect (effect: ring)")
        need(self.count, "it has no walls")

    def read(self, key, value):
        if key == "effect":
            found = re.fullmatch(r"([a-z0-9_]{1,24})(?: \d{1,3})?", value)
            need(found, 'it is "effect:" and the name of one of the fight\'s')
            self.effect = found[1]
        elif key == "lasts":
            need(re.fullmatch(NUMBER, value) and 0.1 <= float(value) <= 60,
                 'it is "lasts:" and the seconds, from 0.1 to 60')
        elif key == "wall":
            found = re.fullmatch(rf"({NUMBER}) ({NUMBER}) to ({NUMBER}) ({NUMBER}){HEIGHT}", value)
            need(found and self.right_height(found[5], found[6]), WALL)
            x, z, to_x, to_z = map(float, found.groups()[:4])
            need(math.hypot(to_x - x, to_z - z) >= SHORTEST, "a wall goes from one place to another")
            self.count += 1
        elif key == "circle":
            found = re.fullmatch(rf"({NUMBER}) ({NUMBER}) radius ({NUMBER}){HEIGHT}", value)
            need(found and float(found[3]) >= 1 and self.right_height(found[4], found[5]), CIRCLE)
            self.count += CIRCLE_SIDES
        else:
            raise Wrong('the lines are "effect:", "lasts:", "wall:" and "circle:"')
        need(self.count <= MOST_WALLS, "it has too many walls")

    @staticmethod
    def right_height(low, high):
        return low is None or float(high) > float(low)


# ---- those of a map

COLLISION_MARK = b"@bcd"
COUNTS, PLACES = 0x34, 0x38                  # Of its corners and its faces; where each list is.
CORNER = struct.Struct("<4f")
FACE = struct.Struct("<4f4H8xII8x")          # The way it looks at, how far; its corners; zero, what it is.
STOPS_PLAYERS, KIND, IS_WALL, NOT_SEEN = 0x200, 0xF, 2, (0x40602, 0x602)
STEEP = 0.3                                  # The most that a wall leans.


def of_map(data, path):
    """[(x, z, x, z, low, high, whether it is seen)] of a map's archive."""
    entries = [entry.data for entry in read_archive(data, path) if entry.data[:4] == COLLISION_MARK]
    need(entries, f"{path} has no walls")
    found = {}
    for solid in entries:
        corners, faces = struct.unpack_from("<2H", solid, COUNTS)
        corners_at, faces_at = struct.unpack_from("<2I", solid, PLACES)
        for i in range(faces):
            x, y, z, _, *numbers, _, what = FACE.unpack_from(solid, faces_at + i * FACE.size)
            if not what & STOPS_PLAYERS or what & KIND != IS_WALL or abs(y) > STEEP:
                continue
            points = [CORNER.unpack_from(solid, corners_at + CORNER.size * n) for n in numbers if n < corners]
            along = -z, x
            ends = sorted(points, key=lambda point: point[0] * along[0] + point[2] * along[1])
            line = tuple(round(value, 2) + 0.0 for end in (ends[0], ends[-1]) for value in (end[0], end[2]))
            low, high = min(point[1] for point in points), max(point[1] for point in points)
            if math.hypot(line[2] - line[0], line[3] - line[1]) < 0.1:
                continue
            key = min(line, line[2:] + line[:2]), what not in NOT_SEEN
            below, above = found.get(key, (low, high))
            found[key] = min(below, low), max(above, high)      # The two triangles of one, and what is over it.
    return [(*line, *heights, seen) for (line, seen), heights in found.items()]


def text_of(name, effect, walls):
    """The text of a map's walls."""
    def said(wall):
        x, z, to_x, to_z, low, high, seen = wall
        return f"{'# ' if seen else ''}wall: {x:g} {z:g} to {to_x:g} {to_z:g} height {low:.2f} to {high:.2f}\n"
    seen = [wall for wall in walls if wall[-1]]
    unseen = [wall for wall in walls if not wall[-1]]
    return (HELP.format(name=name, effect=effect, others=OTHERS if seen else "")
            + "\n" + "".join(map(said, unseen)) + ("\n" if seen else "") + "".join(map(said, seen)))
