"""An effect of yours, one that the game has not got: a .effect beside the fight's text, with
the pictures that it moves. A script starts it with me:own_effect (Library.lua), a scene with
its "effects" line, and the walls of a fight with theirs.

finish turns each one into kh1fx/e<number>.fx and its textures, which is what the game's side
draws: the same file as those of KH1's effects. Nobody who makes one needs to look in here
past HELP, which is all that its text can say."""
import hashlib
import math
import re
import struct

import pictures
from gamefiles import Wrong, need

HELP = """\
# {name}: an effect made of layers. Each is a picture, and how it is born, moves and goes.
# All that a layer can say; only "picture" has to be there:
#
#   layer: flames                any name, for you; what follows is about it. If there is only
#                                one, it needs none
#   picture: flame.png           a PNG beside this text
#   frames: 4 x 2, 15 a second   when the picture has several drawings, by columns and rows
#   light: glow                  glow adds light to what is behind; solid covers it; shadow
#                                takes light away
#   color: 255 120 40            red, green and blue that tint it; "color: 255 120 40 to 90 0 0"
#                                goes from one to the other
#   strength: 80                 how much it is seen, of 100
#   size: 0.5 to 1.5             metres of its longest side, as it is born and as it goes
#   lasts: 0.6                   seconds, each one; or "always": until the effect is stopped
#   fades: 0.1 0.3               seconds it takes to be seen, and to go
#   amount: 40 a second          how many; or "12", so many and all at once (1)
#   during: 2                    for how many seconds they come; without it, until it is stopped
#   after: 0.5                   seconds before the first
#   faces: camera                camera, always; up, lying on the ground; front, standing up,
#                                where the boss looks (or out of the wall)
#   turns: 90                    degrees a second, as a clock does (seen from above, or from
#                                the front); "turns: 90 random" starts each at any angle
#   height: 1                    metres over the place of the effect
#   from: 0.5                    metres from there at which they are born, all round;
#                                "from: 0 to 0.5", anywhere up to there. With "up" or "down",
#                                round it on the ground; with "front", round what it faces
#   goes: out                    which way: out, up, down, front, or flat (out, along the
#                                ground); "goes: up 20" strays as much as 20 degrees
#   speed: 2 to 0                metres a second, that way; under zero, back
#   rises: 1 to -2               metres a second up, besides
#   stays: yes                   each stays where it was born though the effect moves: a trail
#
# The layers are drawn in this order, the last over the others.
"""
EXAMPLE = """
layer: ring
picture: ring.png
faces: up
height: 0.05
color: 120 60 255
size: 0.5 to 4
lasts: 0.6
fades: 0 0.3

layer: sparks
picture: spark.png
color: 200 150 255 to 60 0 160
amount: 60 a second
size: 0.25 to 0.05
lasts: 0.8
fades: 0.1 0.4
from: 0 to 0.8
goes: up 15
speed: 3 to 1
"""

VERSION = b"1"            # Another one makes every effect again.
NAME = re.compile(r"[a-z][a-z0-9_]{0,23}$")
STEPS = 30                # Of an effect, a second.
STEP = 0x1000             # What one is, in the file.
NEVER = 0x70000000
MOST_LAYERS, MOST_SEEN, MOST_FLAT, MOST_FRAMES = 8, 300, 24, 64
LONGEST = 255             # Steps of each one of many, and of a fade.
LARGEST = 512             # Pixels.
FULL = 128                # Of a color.
UNSEEN = 0xFFFF           # A model that is none.
LIGHTS = {"glow": 0x48, "solid": 0x44, "shadow": 0x42}
# In an effect x goes to its left, y down and z to its back.
# (which way; how much it strays without a number; what counts of each axis)
WAYS = {"out": ((0, -1, 0), 180, (1, 1, 1)), "up": ((0, -1, 0), 0, (1, 1, 1)), "down": ((0, 1, 0), 0, (1, 1, 1)),
        "front": ((0, 0, -1), 0, (1, 1, 1)), "flat": ((0, 0, -1), 180, (1, 0, 1))}
PLACES = 64               # Where one can be born, round the effect.
ON_POINTS = 6             # Born on the points of a model, each going its own way.
# What moves an object, by the numbers of KH1's programs.
ADD_FLOATS, ADD_WHOLES, ADD_COLOR = 40, 41, 43
GO_FLOATS, GO_WHOLES, GO_COLOR = 28, 29, 31
PLACE, MATRIX, DRAW, MANY = 93, 87, 137, 201
# Where each thing is in the memory of an object.
COLOR, COLOR_GOES, AT, TURN, TURN_GOES, SIZE, SIZE_GOES, MEMORY = 0, 0x10, 0x20, 0x30, 0x40, 0x50, 0x60, 0x70


# ---- the text

def number(word, low, high, what):
    need(re.fullmatch(r"-?\d+(\.\d*)?", word) and low <= float(word) <= high, f"{what} goes from {low:g} to {high:g}")
    return float(word)


def span(value, low, high, what):
    """"0.5" or "0.5 to 1.5"."""
    first, to, last = value.partition(" to ")
    first = number(first.strip(), low, high, what)
    return first, number(last.strip(), low, high, what) if to else first


def color(value):
    words = value.split()
    need(len(words) == 3, 'a color is red, green and blue: "255 120 40"')
    return tuple(number(word, 0, 255, "each part of a color") * FULL / 255 for word in words)


class Layer:
    def __init__(self, name, line):
        self.name, self.line, self.said = name, line, set()
        self.picture, self.sheet, self.pace = None, (1, 1), 15.0
        self.light, self.strength = "glow", FULL
        self.colors = (color("255 255 255"),) * 2
        self.size, self.lasts, self.fades = (1.0, 1.0), 1.0, (0.0, 0.0)
        self.amount, self.stream, self.during, self.after = 1, 0.0, None, 0.0
        self.faces, self.turns, self.random, self.height = "camera", 0.0, False, 0.0
        self.born, self.goes, self.strays = (0.0, 0.0), "out", 180
        self.speed, self.rises, self.stays = (0.0, 0.0), (0.0, 0.0), False

    def read(self, key, value):
        need(key not in self.said, f'"{key}" is there twice in this layer')
        self.said.add(key)
        words = value.lower().split()
        lower = " ".join(words)
        if key == "picture":
            need(value.lower().endswith(".png") and not re.search(r'[/\\:*?"<>|]', value),
                 "the picture is a PNG beside this text")
            self.picture = value
        elif key == "frames":
            found = re.fullmatch(r"(\d+) ?x ?(\d+)(?:,? (\d+(?:\.\d+)?) a second)?", lower)
            need(found and 0 < int(found[1]) * int(found[2]) <= MOST_FRAMES,
                 f'it is "frames: 4 x 2, 15 a second", with {MOST_FRAMES} at most')
            self.sheet = int(found[1]), int(found[2])
            self.pace = number(found[3] or "15", 1, STEPS, "how many frames a second")
        elif key in ("light", "faces"):
            known = LIGHTS if key == "light" else ("camera", "up", "front")
            need(lower in known, f'"{key}" is {", ".join(known)}')
            setattr(self, key, lower)
        elif key == "color":
            first, to, last = lower.partition(" to ")
            self.colors = color(first), color(last if to else first)
        elif key == "strength":
            self.strength = number(lower, 0, 100, "the strength") * FULL / 100
        elif key == "size":
            self.size = span(lower, 0, 100, "a size, in metres,")
        elif key == "lasts":
            self.lasts = None if lower == "always" else number(lower, 1 / STEPS, 600, "how long each one lasts")
        elif key == "fades":
            need(len(words) == 2, 'it is "fades: 0.1 0.3": to be seen, and to go')
            self.fades = tuple(number(word, 0, LONGEST / STEPS, "a fade, in seconds,") for word in words)
        elif key == "amount":
            if lower.endswith(" a second"):
                self.stream = number(lower[:-len(" a second")].strip(), 0.05, 3000, "how many a second")
            else:
                self.amount = number(lower, 1, MOST_SEEN, "how many at once")
                need(self.amount == int(self.amount), 'it is "amount: 12" or "amount: 40 a second"')
        elif key == "during":
            self.during = number(lower, 1 / STEPS, 600, "for how long they come")
        elif key == "after":
            self.after = number(lower, 0, 600, "how long it waits")
        elif key == "turns":
            self.random = "random" in words
            words = [word for word in words if word != "random"] or ["0"]
            need(len(words) == 1, 'it is "turns: 90" or "turns: 90 random"')
            self.turns = number(words[0], -5000, 5000, "how much it turns")
        elif key == "height":
            self.height = number(lower, -100, 100, "the height")
        elif key == "from":
            self.born = span(lower, 0, 100, "from how far")
        elif key == "goes":
            need(words and words[0] in WAYS and len(words) < 3, f'it goes {", ".join(WAYS)}, and after it how much it strays')
            self.goes, self.strays = words[0], WAYS[words[0]][1]
            if len(words) == 2:
                self.strays = number(words[1], 0, 180, "how much it strays, in degrees,")
        elif key in ("speed", "rises"):
            setattr(self, key, span(lower, -200, 200, f"{key}, in metres a second,"))
        elif key == "stays":
            need(lower in ("yes", "no"), '"stays" is yes or no')
            self.stays = lower == "yes"
        else:
            raise Wrong(f'a layer has no "{key}"')

    def check(self):
        need(self.picture, f'the layer "{self.name}" has no picture')
        many = self.stream or self.amount > 1
        if self.lasts is None:
            need(not self.stream, 'with "lasts: always" there are so many at once, not a second')
            changing = [word for word, pair in (("size", self.size), ("color", self.colors), ("speed", self.speed),
                                                ("rises", self.rises)) if pair[0] != pair[1]]
            need(not changing, f'what lasts always does not change: "{(changing or [""])[0]}" is only one')
            need(not self.fades[1], 'what lasts always fades when it is stopped: "fades: 0.3 0"')
        else:
            need(sum(self.fades) <= self.lasts + 1e-6, "it fades for longer than it lasts")
        need(self.stream or self.during is None, '"during" is for so many a second')
        if self.stream:
            need(steps(self.lasts) <= LONGEST, f"each one of many a second lasts {LONGEST / STEPS:g} seconds at most")
        if self.faces != "camera":
            wrong = [word for word in ("from", "goes", "speed", "rises", "stays") if word in self.said]
            need(not wrong, f'what faces {self.faces} stays in its place: no "{(wrong or [""])[0]}"')
            need(self.stream or not many, f"only one at a time faces {self.faces}, or so many a second")
            need(self.sheet == (1, 1), f"what faces {self.faces} has one drawing")
        else:
            need(not (self.born[1] > self.born[0] > 0), '"from" is one distance, or "0 to" the farthest')


class Effect:
    """The text of an effect, by layers. Wrong says what is wrong and in which line."""

    def __init__(self, text, name):
        self.name, self.layers = name, []
        for at, line in enumerate(text.splitlines(), 1):
            content = line.split("#")[0].strip()
            if not content:
                continue
            key, colon, value = content.partition(":")
            key, value = " ".join(key.lower().split()), value.strip()
            self.at(at, lambda: need(colon and value, 'a line is "word: value"'))
            if key == "layer":
                self.at(at, lambda: need(len(self.layers) < MOST_LAYERS, f"at most {MOST_LAYERS} layers"))
                self.layers.append(Layer(value, at))
            else:
                if not self.layers:
                    self.layers.append(Layer("the only one", at))
                self.at(at, lambda: self.layers[-1].read(key, value))
        need(self.layers, f"{name}: it has no layers")
        for layer in self.layers:
            self.at(layer.line, layer.check)

    def at(self, line, action):
        try:
            action()
        except Wrong as wrong:
            raise Wrong(f"{self.name}, line {line}: {wrong}") from None

    def files(self):
        return list(dict.fromkeys(layer.picture for layer in self.layers))


# ---- the file

def steps(seconds):
    return max(1, round(seconds * STEPS))


def rate(stream):
    """(how many, every how many steps) for so many a second."""
    each = stream / STEPS
    if each < 1 / STEPS:
        return 1, round(1 / each)
    return min(((max(1, round(each * every)), every) for every in range(1, STEPS + 1)),
               key=lambda pair: (round(abs(pair[0] / pair[1] - each) / each, 2), pair[1]))


class Object:
    """What KH1's engine plays: programs with their rows, by frame, and their places in memory."""

    def __init__(self, start, dead, loop=0):
        self.start, self.dead, self.loop, self.programs = start, dead, loop, []

    def add(self, program, places, rows):
        size = len(rows[0][1]) + 4
        self.programs.append((program, places, size, b"".join(struct.pack("<i", at * STEP) + row for at, row in rows)))

    def move(self, set_first, goes, place, speed, first, change, kind="f"):
        """A place in memory that starts as first and changes each step."""
        self.add(set_first, (place,), [(0, struct.pack(f"<3{kind}", *first))])
        if any(change):
            self.add(goes, (place, speed), [(0, struct.pack(f"<3{kind}", *change))])

    def colored(self, layer, life, whole):
        """whole: the object fades. If not, each of its particles does by itself."""
        first = [round(part * 128) for part in layer.colors[0]] + [round(layer.strength * 128)]
        change = [0, 0, 0, 0]
        rows = {}
        if whole and life:
            change[:3] = [int((round(b * 128) - a) / life) for a, b in zip(first, layer.colors[1])]
        appear, go = (steps(fade) if fade else 0 for fade in layer.fades)
        if whole and appear:
            strength, first[3] = first[3], 0
            change[3] = strength // appear
            rows[appear] = [0, 0, 0, -change[3]]
            first[3] = strength - change[3] * appear     # What does not come out even.
        if any(change):
            rows[0] = change
        if whole and go and life:
            row = rows.setdefault(life - go, [0, 0, 0, 0])
            row[3] -= round(layer.strength * 128) // go
        if rows:
            self.add(GO_COLOR, (COLOR, COLOR_GOES), [(at, struct.pack("<4h", *row)) for at, row in sorted(rows.items())])
        self.add(ADD_COLOR, (COLOR,), [(0, struct.pack("<4h", *first))])

    def data(self, base):
        """base: where it goes, from the start of its effect's own part."""
        head = 40 + 16 * len(self.programs)
        table, body = b"", b""
        for program, places, size, rows in self.programs:
            at = base + head + len(body)
            table += struct.pack("<IHHII", program, size, len(rows) // size, at, at + len(rows))
            body += rows + struct.pack(f"<{len(places)}i", *places)
        end = base + head + len(body)
        return struct.pack("<iii5iihh", 0, end, 0, 0, self.start * STEP, self.dead if self.dead == NEVER else self.dead * STEP,
                           0, self.loop * STEP, MEMORY + 0xA0, 0, len(self.programs)) + table + body


def round_points(layer):
    """Where they are born if they do not go straight out of there: points of a circle, or of all
    that is inside, the same distance from each other. In centimetres."""
    near, far = layer.born
    points = []
    for i in range(PLACES):
        away = far if near else far * math.sqrt((i + 0.5) / PLACES)
        angle = i * math.pi * (3 - math.sqrt(5))
        x, y = round(away * 100 * math.cos(angle)), round(away * 100 * math.sin(angle))
        points.append((x, y, 0) if layer.goes == "front" else (x, 0, y))
    return points


def particles(layer, shape, points):
    """points: the number of its places, or -1."""
    life = steps(layer.lasts) if layer.lasts is not None else 0
    a_second = 100 / STEPS       # Metres a second, in centimetres a step.
    if layer.stream:
        born, every = rate(layer.stream)
        most = math.ceil(born / every * life) + born
    else:
        born, every, most = int(layer.amount), 1, int(layer.amount)
    need(most <= MOST_SEEN, f'the layer "{layer.name}" would have {most} at once, and the most is {MOST_SEEN}')
    way, _, counts = WAYS[layer.goes]
    spread = layer.strays

    def change(pair):
        return (pair[1] - pair[0]) / life if life else 0.0

    def row(many):
        data = bytearray(0xD4)

        def put(kind, at, *values):
            struct.pack_into("<" + kind, data, at, *values)
        put("iH", 4, shape, 0x100)
        data[0xF] = 1             # In its turn, not by how far it is.
        put("4H", 0x1C, most, many, every, life)
        appear, go = (min(LONGEST, steps(fade)) if fade and layer.stream else 0 for fade in layer.fades)
        data[0x24], data[0x25], data[0x26], data[0x27] = appear, go, 0 if points < 0 else ON_POINTS, round(spread)
        tint = [change(pair) for pair in zip(*layer.colors)] if layer.stream else [0, 0, 0]
        put("3f", 0x28, *tint)
        put("2f", 0x4C, layer.size[0], layer.size[0])
        put("2f", 0x58, change(layer.size), change(layer.size))
        put("2f", 0x7C, 0.0, layer.turns / STEPS)
        put("f", 0x88, 180.0 if layer.random else 0.0)
        put("3f", 0x8C, *way)
        put("3f", 0x98, 0.0, -1.0, 0.0)
        put("2f", 0xA4, layer.speed[0] * a_second, change(layer.speed) * a_second)
        put("2f", 0xB0, layer.rises[0] * a_second, change(layer.rises) * a_second)
        put("4f", 0xB8, layer.born[1] * 100 if points < 0 else 0, *counts)
        data[0xC8] = 1 if points >= 0 or layer.born[0] != layer.born[1] else 0
        data[0xC9] = 1 if any(tint) else 0
        data[0xCB] = 7 if layer.random else 0
        data[0xCC] = 1 if layer.stays else 0
        data[0xCE] = 1
        put("h", 0xD0, points)
        return bytes(data[4:])
    start = round(layer.after * STEPS)
    if layer.stream and layer.during is None:
        made, stops = Object(start, 1 + life, loop=1), 1    # Over and over its first step, till it is stopped.
    elif layer.stream:
        stops = steps(layer.during)
        made = Object(start, stops + life)
    else:
        made, stops = Object(start, life or NEVER), 1
    made.colored(layer, life, whole=not layer.stream)
    made.add(ADD_FLOATS, (AT,), [(0, struct.pack("<3f", 0, -100 * layer.height, 0))])
    made.add(PLACE, (AT,), [(0, b"")])
    made.add(MANY, (COLOR,) * 3, [(0, row(born)), (stops, row(0))])
    return [made]


def flat(layer, model):
    """One picture that lies or stands: a model, and one object for each time it is born."""
    life = steps(layer.lasts) if layer.lasts is not None else 0
    first = round(layer.after * STEPS)
    if layer.stream:
        every = max(1, round(STEPS / layer.stream))
        count = math.ceil(life / every) if layer.during is None else math.ceil(steps(layer.during) / every)
        need(count <= MOST_FLAT, f'the layer "{layer.name}" would need {count} of them, and the most is {MOST_FLAT}')
        loop = max(count * every, life + 1) if layer.during is None else 0
    else:
        every, count, loop = 1, 1, 0
    axis = 1 if layer.faces == "up" else 2
    made = []
    for i in range(count):
        one = Object(first + i * every, loop or life or NEVER, loop)
        one.colored(layer, life, whole=True)
        one.move(ADD_FLOATS, None, AT, None, (0, -100 * layer.height, 0), ())
        turn, turns = [0, 0, 0], [0, 0, 0]
        # (Nothing here has luck: each starts a golden angle after the one before.)
        turn[axis] = int(i * 137.5 % 360 / 360 * 65536) if layer.random else 0
        turns[axis] = round(layer.turns / STEPS / 360 * 65536)
        one.move(ADD_WHOLES, GO_WHOLES, TURN, TURN_GOES, turn, turns, "i")
        growth = (layer.size[1] - layer.size[0]) / life if life else 0
        one.move(ADD_FLOATS, GO_FLOATS, SIZE, SIZE_GOES, (layer.size[0] / 10,) * 3, (growth / 10,) * 3)
        one.add(MATRIX, (AT, TURN, SIZE), [(0, b"")])
        rows = [(0, struct.pack("<iB7x", model, 2))]
        if loop:
            rows.append((life, struct.pack("<iB7x", UNSEEN, 2)))
        one.add(DRAW, (COLOR,), rows)
        made.append(one)
    return made


def shape_data(layer, width, height, texture):
    """The drawings of a picture for what faces the camera, each with its corners in sixteenths of
    a centimetre, for a metre of its longest side."""
    columns, rows = layer.sheet
    wide, high = width / columns, height / rows
    x, y = (round(800 * side / max(wide, high)) for side in (wide, high))
    count = columns * rows
    wait = round(0x100 * STEPS / layer.pace)
    head = struct.pack("<4xhh8x", count, count)
    at, table, body = 16 + 8 * count, b"", b""
    edge_x, edge_y = (0.5 / width, 0.5 / height) if count > 1 else (0, 0)
    for i in range(count):
        left, top = i % columns / columns + edge_x, i // columns / rows + edge_y
        uv = [round(4096 * v) for v in (left, top, 1 / columns - 2 * edge_x, 1 / rows - 2 * edge_y)]
        table += struct.pack("<hhB3x", at + len(body), wait, 0x80 if i == count - 1 else 0)
        body += struct.pack("<hh12xQ8x", 0, 1, texture) + struct.pack("<8h", -x, -y, x, y, *uv)
        body += struct.pack("<4BB3x", FULL, FULL, FULL, FULL, LIGHTS[layer.light])
    return bytes(16) + head + table + body


def model_data(layer, width, height, texture):
    """A square that lies or stands, a metre its longest side, in tenths of a centimetre."""
    x, y = (round(500 * side / max(width, height)) for side in (width, height))
    if layer.faces == "up":      # Seen from above, its top to the front.
        points = (x, 0, -y), (-x, 0, -y), (x, 0, y), (-x, 0, y)
    else:                        # Seen by whom it looks at.
        points = (-x, -y, 0), (x, -y, 0), (-x, y, 0), (x, y, 0)
    corners = struct.pack("<16B", *[FULL] * 16) + struct.pack("<4H", 0, 1, 2, 3)
    corners += struct.pack("<8H", 0, 0, 4096, 0, 0, 4096, 4096, 4096)
    part = struct.pack("<BBh4xQ", 0, 6, 1, texture | 8 << 26 | 8 << 30) + corners + struct.pack("<BBh12x", 0xFF, 0xFF, 0)
    return model(part, points, LIGHTS[layer.light])


def model(part, points, light):
    head, seen_through, both_sides = 32, 1, 2
    return bytes(16) + struct.pack("<B3xII6xh2xB9x", seen_through | both_sides, head, head + len(part), len(points),
                                   light) + part + b"".join(struct.pack("<3h", *point) for point in points)


def write_dds(planes, width, height):
    red, green, blue, alpha = (b"".join(bytes(int(value + 0.5) for value in row) for row in plane) for plane in planes)
    pixels = bytearray(width * height * 4)
    for first, channel in enumerate((blue, green, red, alpha)):
        pixels[first::4] = channel
    return struct.pack("<4s7I44x", b"DDS ", 124, 0x100F, height, width, width * 4, 0, 0) + struct.pack(
        "<8I", 32, 0x41, 0, 32, 0xFF0000, 0xFF00, 0xFF, 0xFF000000) + struct.pack("<5I", 0x1000, 0, 0, 0, 0) + bytes(pixels)


def picture_size(side):
    """The console wants powers of two."""
    return min(LARGEST, 1 << round(math.log2(max(side, 8))))


def aligned(data):
    return data + bytes(-len(data) % 16)


def written(effect, images):
    """(the .fx, {the name of each texture: its .dds}) of an effect with its PNG files."""
    texture_of, sizes, textures = {}, {}, []
    for file in effect.files():
        width, height, planes = pictures.read_png(images[file], file)
        wide, high = picture_size(width), picture_size(height)
        if (wide, high) != (width, height):
            planes = pictures.scaled(planes, wide, high)
        texture_of[file], sizes[file] = len(textures) + 1, (width, height)
        textures.append(write_dds(planes, wide, high))
    shapes, models, clouds, objects = [], [], [], []

    def add(layer):
        look = *sizes[layer.picture], texture_of[layer.picture]
        if layer.faces != "camera":
            models.append(model_data(layer, *look))
            objects.extend(flat(layer, len(models) - 1))
            return
        shapes.append(shape_data(layer, *look))
        cloud = -1
        if layer.born[1] and layer.goes in ("up", "down", "front"):
            cloud = len(clouds)
            clouds.append(struct.pack(f"<4xii{PLACES}H", len(models), PLACES, *range(PLACES)))
            models.append(model(struct.pack("<BBh12x", 0xFF, 0xFF, 0), round_points(layer), LIGHTS["glow"]))
        objects.extend(particles(layer, len(shapes) - 1, cloud))
    for layer in effect.layers:
        effect.at(layer.line, lambda: add(layer))

    whole = max(one.start + one.dead for one in objects)
    ends = not any(one.loop or one.dead == NEVER for one in objects)
    own, places = b"", []
    first = 16 + 4 + 4 * len(objects)
    for one in objects:
        places.append(first + len(own))
        own += one.data(first + len(own))
    own = struct.pack("<iiII", whole * STEP if ends else NEVER, 0 if ends else 1, 0, 16) + struct.pack(
        f"<I{len(places)}I", len(places), *places) + own
    head = bytearray(0x110)
    struct.pack_into("<3f", head, 0xA0, 1, 1, 1)
    parts = [[bytes(head) + own], [struct.pack("<H30x", i + 1) for i in range(len(textures))], shapes, models, clouds]
    at = 4 + sum(4 + 4 * len(part) for part in parts)
    at += -at % 16
    lists, body, texture_at = struct.pack("<I", 0x96), b"", []
    for kind, part in enumerate(parts):
        lists += struct.pack("<I", len(part))
        for data in part:
            lists += struct.pack("<I", at + len(body))
            if kind == 1:
                texture_at.append(at + len(body))
            body += aligned(data)
    package = 0x30           # After the list of its one effect: package, effect, number.
    file = b"KH1F" + struct.pack("<3I", 1, 0, package + at + len(body)) + struct.pack("<12xI", 1) + struct.pack(
        "<3I20x", package, 0, 0) + aligned(lists) + body
    return file, {f"-{package + where + 0x20:x}.dds": data for where, data in zip(texture_at, textures)}


def number_of(text, images):
    """The same number for the same effect."""
    digest = hashlib.md5(VERSION)
    lines = [" ".join(line.split("#")[0].split()) for line in text.splitlines()]
    for data in ["\n".join(line for line in lines if line).encode()] + [images[file] for file in sorted(images)]:
        digest.update(struct.pack("<I", len(data)) + data)
    return digest.hexdigest()[:8]
