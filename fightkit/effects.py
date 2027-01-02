"""An effect of yours, one that the game has not got: a .effect beside the fight's text, with
the pictures that it moves. A script starts it with me:own_effect (Library.lua), a scene with
its "effects" line, and the walls of a fight with theirs.

HELP is all that its text can say; here it is read. effect_files.py makes of it what the game draws."""
import re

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

NAME = re.compile(r"[a-z][a-z0-9_]{0,23}$")
STEPS = 30                # Of an effect, a second.
MOST_LAYERS, MOST_SEEN, MOST_FRAMES = 8, 300, 64
LONGEST = 255             # Steps of each one of many, and of a fade.
FULL = 128                # Of a color.
LIGHTS = ("glow", "solid", "shadow")
WAYS = {"out": 180, "up": 0, "down": 0, "front": 0, "flat": 180}      # How much each strays without a number.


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


def steps(seconds):
    return max(1, round(seconds * STEPS))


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
            self.goes, self.strays = words[0], WAYS[words[0]]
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
