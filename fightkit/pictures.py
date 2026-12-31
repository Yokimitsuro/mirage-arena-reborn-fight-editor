"""The pictures of a fight in the list of missions: PNG files of yours, turned into the game's
own kind. Nobody who makes a fight needs to look in here.

The place is seen through a round window, dark at its edge, like the game's; a PNG that already
has transparent parts is left as it is. Whoever waits there is over it, so that picture is a cut
out figure. The game draws both 704 pixels wide and 672 high.
"""
import collections
import hashlib
import math
import struct
import zlib

from gamefiles import need

WIDTH, HEIGHT = 704, 672            # In HD.
SMALL_WIDTH, SMALL_HEIGHT = 176, 168    # On PSP: what the game uses if there is no HD.
COLORS = 256
VERSION = b"1"                      # Another one makes every picture again.


# ---- PNG

PNG_MARK = b"\x89PNG\r\n\x1a\n"
CHANNELS = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}   # Of each kind: gray, color, palette, gray and color with alpha.
MOST = 4096


def read_png(data, name):
    """(width, height, [red, green, blue, alpha]), each a list of rows."""
    need(data[:8] == PNG_MARK, f"{name} is not a PNG")
    at, packed, palette, clear = 8, b"", b"", b""
    while at + 8 <= len(data):
        size, kind = struct.unpack_from(">I4s", data, at)
        body = data[at + 8:at + 8 + size]
        if kind == b"IHDR":
            width, height, depth, color, _, _, interlaced = struct.unpack(">IIBBBBB", body)
        elif kind == b"PLTE":
            palette = body
        elif kind == b"tRNS":
            clear = body
        elif kind == b"IDAT":
            packed += body
        at += size + 12
    need(not interlaced and (depth in (8, 16) or color == 3),
         f"{name}: save it as a PNG of 8 bits, not interlaced")
    need(0 < width <= MOST and 0 < height <= MOST, f"{name} is {width}x{height}, and the most is {MOST}x{MOST}")
    rows = unfilter(zlib.decompress(packed), width, height, depth, CHANNELS[color])
    if color == 3:
        if depth < 8:
            mask, per = (1 << depth) - 1, 8 // depth
            rows = [[row[x // per] >> (8 - depth - depth * (x % per)) & mask for x in range(width)] for row in rows]
        alpha = clear + b"\xFF" * (256 - len(clear))
        tables = [palette[channel::3].ljust(256, b"\0") for channel in range(3)] + [alpha]
        return width, height, [[bytes(row).translate(table) for row in rows] for table in tables]
    if depth == 16:
        need(not clear, f"{name}: save it with a transparency of its own, or as 8 bits")
        rows = [row[::2] for row in rows]
    count = CHANNELS[color]
    planes = [[bytes(row[channel::count]) for row in rows] for channel in range(count)]
    if count < 3:
        planes = [planes[0]] * 3 + planes[1:]
    if len(planes) == 3:
        planes.append([b"\xFF" * width] * height)
        if clear:   # One color that is not seen.
            seen = clear[1::2] * (3 if color == 0 else 1)
            planes[3] = [bytes(0 if color == tuple(seen) else 255 for color in zip(*row)) for row in zip(*planes[:3])]
    return width, height, planes


def unfilter(data, width, height, depth, channels):
    """The rows of a PNG, each of which is told by what changes from its neighbours."""
    size, step = (width * channels * depth + 7) // 8, max(1, channels * depth // 8)
    need(len(data) >= (size + 1) * height, "the PNG is cut short")
    rows, above = [], bytearray(size)
    for y in range(height):
        at = y * (size + 1)
        how, row = data[at], bytearray(data[at + 1:at + 1 + size])
        if how == 1:
            for x in range(step, size):
                row[x] = row[x] + row[x - step] & 255
        elif how == 2:
            row = bytearray([a + b & 255 for a, b in zip(row, above)])
        elif how == 3:
            for x in range(size):
                row[x] = row[x] + ((row[x - step] if x >= step else 0) + above[x] >> 1) & 255
        elif how == 4:
            for x in range(min(step, size)):
                row[x] = row[x] + above[x] & 255
            for x in range(step, size):
                left, up, corner = row[x - step], above[x], above[x - step]
                a, b, c = abs(up - corner), abs(left - corner), abs(left + up - 2 * corner)
                row[x] = row[x] + (left if a <= b and a <= c else up if b <= c else corner) & 255
        rows.append(row)
        above = row
    return rows


# ---- its size

def resize(rows, count):
    """The rows of a channel, made so many: each is the mean of those it covers."""
    if len(rows) == count:
        return rows
    scale, result = len(rows) / count, []
    reach = max(scale, 1.0)
    for y in range(count):
        middle = (y + 0.5) * scale - 0.5
        parts = [(i, 1 - abs(i - middle) / reach) for i in range(math.ceil(middle - reach), math.floor(middle + reach) + 1)]
        parts = [(min(max(i, 0), len(rows) - 1), share) for i, share in parts if share > 0]
        whole = sum(share for _, share in parts)
        row = [0.0] * len(rows[0])
        for i, share in parts:
            share /= whole
            row = [value + more * share for value, more in zip(row, rows[i])]
        result.append(row)
    return result


def turned(rows):
    return list(zip(*rows))


def scaled(planes, width, height):
    """The four channels at another size. The color of what is not seen does not count."""
    if len(planes[0]) == height and len(planes[0][0]) == width:
        return planes
    alpha = planes[3]
    planes = [[[a * b / 255 for a, b in zip(row, seen)] for row, seen in zip(plane, alpha)]
              for plane in planes[:3]] + [alpha]
    planes = [turned(resize(turned(resize(plane, height)), width)) for plane in planes]
    return [[[min(255.0, a * 255 / b) if b else 0 for a, b in zip(row, seen)]
             for row, seen in zip(plane, planes[3])] for plane in planes[:3]] + [planes[3]]


def smooth(start, end, value):
    part = min(max((value - start) / (end - start), 0.0), 1.0)
    return part * part * (3 - 2 * part)


def through_window(planes):
    """The place, through the round window of the game's: dark at its edge, with nothing past it."""
    shades = {}

    def at(x, y):
        away = math.hypot(x + 0.5 - WIDTH / 2, y + 0.5 - HEIGHT / 2)
        key = int(away * 4)
        if key not in shades:
            shades[key] = 1 - smooth(190, 312, away), 255 * (1 - smooth(314, 328, away))
        return shades[key]
    window = [[at(x, y) for x in range(WIDTH)] for y in range(HEIGHT)]
    return [[[value * shade for value, (shade, _) in zip(row, edge)] for row, edge in zip(plane, window)]
            for plane in planes[:3]] + [[[seen for _, seen in edge] for edge in window]]


def fitted(width, height, planes, fill):
    """The whole picture inside the game's size, or the middle of it over all of that size."""
    choose = max if fill else min
    scale = choose(WIDTH / width, HEIGHT / height)
    wide, high = max(1, round(width * scale)), max(1, round(height * scale))
    planes = scaled(planes, wide, high)
    left, top = (wide - WIDTH) // 2, (high - HEIGHT) // 2
    if fill:
        return [[row[left:left + WIDTH] for row in plane[top:top + HEIGHT]] for plane in planes]
    empty = [0] * WIDTH
    before, after = [0] * -left, [0] * (WIDTH - wide + left)
    return [[empty] * -top + [before + list(row) + after for row in plane] + [empty] * (HEIGHT - high + top)
            for plane in planes]


# ---- the game's kinds

# The game on PC has pictures with this head, and all of the mod's on Switch have it.
DDS_HEAD = struct.pack("<4s7I44x9I16x", b"DDS ", 124, 0x1007, HEIGHT, WIDTH, WIDTH * 4, 0, 0,
                       32, 0x41, 0, 32, 0xFF0000, 0xFF00, 0xFF, 0xFF000000, 0x1000)


def write_dds(planes):
    red, green, blue, alpha = ([byte for row in plane for byte in row] for plane in planes)
    pixels = bytearray(WIDTH * HEIGHT * 4)
    for first, channel in enumerate((blue, green, red, alpha)):
        pixels[first::4] = bytes([int(value + 0.5) for value in channel])
    return DDS_HEAD + bytes(pixels)


def write_tm2(planes):
    """176x168 with 256 colors, each the mean of a box of alike ones."""
    pixels = [tuple(int(value + 0.5) for value in pixel)
              for rows in zip(*scaled(planes, SMALL_WIDTH, SMALL_HEIGHT)) for pixel in zip(*rows)]

    def widest(box):
        spreads = [max(channel) - min(channel) for channel in zip(*box)]
        return max(spreads), spreads.index(max(spreads))
    many = collections.Counter(pixels)
    boxes = [sorted(many)]
    spreads = [widest(boxes[0])]
    while len(boxes) < COLORS:
        at = max(range(len(boxes)), key=lambda i: spreads[i][0])
        wide, channel = spreads[at]
        if not wide:
            break
        box = sorted(boxes[at], key=lambda pixel: pixel[channel])
        halves = [box[:len(box) // 2], box[len(box) // 2:]]
        boxes[at:at + 1], spreads[at:at + 1] = halves, [widest(half) for half in halves]
    numbers = {pixel: number for number, box in enumerate(boxes) for pixel in box}
    palette = bytearray(COLORS * 4)
    for number, box in enumerate(boxes):
        # The two middle eights of every thirty-two go the other way about.
        stored = number & ~0x18 | (number & 8) << 1 | (number & 16) >> 1
        whole = sum(many[pixel] for pixel in box)
        palette[stored * 4:stored * 4 + 4] = bytes(
            (sum(pixel[channel] * many[pixel] for pixel in box) + whole // 2) // whole for channel in range(4))
    size = SMALL_WIDTH * SMALL_HEIGHT
    head = struct.pack("<4sBBH8x", b"TIM2", 4, 0, 1)
    picture = struct.pack("<IIIHH4BHH", 48 + size + len(palette), len(palette), size, 48, COLORS, 0, 1, 3, 5,
                          SMALL_WIDTH, SMALL_HEIGHT) + bytes.fromhex("0000312102000000" "6002000000000000" "0000000000000000")
    return head + picture + bytes(numbers[pixel] for pixel in pixels) + bytes(palette)


# ---- what finish asks for

FACE, PLACE = "boss picture", "map picture"


def number_of(images):
    """images: {FACE or PLACE: the PNG's bytes}. The same number for the same pictures."""
    digest = hashlib.md5(VERSION)
    for what in sorted(images):
        digest.update(what.encode() + struct.pack("<I", len(images[what])) + images[what])
    return digest.hexdigest()[:8]


def converted(data, what, name):
    """(the small one, the HD one)."""
    width, height, planes = read_png(data, name)
    whole = all(min(row) == 255 for row in planes[3])
    if what == FACE:
        need(not whole, f"{name} has no transparent part, and would cover the place: cut out the figure")
        planes = fitted(width, height, planes, fill=False)
    elif whole:
        planes = through_window(fitted(width, height, planes, fill=True))
    else:
        planes = fitted(width, height, planes, fill=False)
    return write_tm2(planes), write_dds(planes)
