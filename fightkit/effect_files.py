"""What the game draws of an effect of yours (effects.py): finish turns each one into kh1fx/e<number>.fx and
its textures, the same file as those of KH1's effects. Nobody who makes one needs to look in here."""
import hashlib
import math
import struct

import pictures
from effects import FULL, LONGEST, MOST_SEEN, STEPS, steps
from gamefiles import need

VERSION = b"1"            # Another one makes every effect again.
STEP = 0x1000             # What one is, in the file.
NEVER = 0x70000000
MOST_FLAT = 24            # Of what stands or lies, at once.
LARGEST = 512             # Pixels.
UNSEEN = 0xFFFF           # A model that is none.
LIGHTS = {"glow": 0x48, "solid": 0x44, "shadow": 0x42}
# In an effect x goes to its left, y down and z to its back. (Which way; what counts of each axis.)
WAYS = {"out": ((0, -1, 0), (1, 1, 1)), "up": ((0, -1, 0), (1, 1, 1)), "down": ((0, 1, 0), (1, 1, 1)),
        "front": ((0, 0, -1), (1, 1, 1)), "flat": ((0, 0, -1), (1, 0, 1))}
PLACES = 64               # Where one can be born, round the effect.
ON_POINTS = 6             # Born on the points of a model, each going its own way.
# What moves an object, by the numbers of KH1's programs.
ADD_FLOATS, ADD_WHOLES, ADD_COLOR = 40, 41, 43
GO_FLOATS, GO_WHOLES, GO_COLOR = 28, 29, 31
PLACE, MATRIX, DRAW, MANY = 93, 87, 137, 201
# Where each thing is in the memory of an object.
COLOR, COLOR_GOES, AT, TURN, TURN_GOES, SIZE, SIZE_GOES, MEMORY = 0, 0x10, 0x20, 0x30, 0x40, 0x50, 0x60, 0x70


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
    way, counts = WAYS[layer.goes]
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


def picture_size(side, most=LARGEST):
    """The console wants powers of two."""
    return min(most, 1 << round(math.log2(max(side, 8))))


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
