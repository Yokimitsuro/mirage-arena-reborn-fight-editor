"""What is wrong with a mod: all of it at once, and not only the first mistake."""
import re

import effect_files
import effects
import scenes
import walls
from fight import Fight
from gamefiles import Wrong, need
from texts import text_of

from .project import ENDINGS

WHERE = re.compile(r"([^\s:,/\\][^:,/\\]*\.(?:" + ENDINGS + r"))(?:, line (\d+))?(?:: |, (?=line))", re.I)
LINE = re.compile(r"line (\d+): ")


def problem(text, file=None, line=0):
    """The file and the line that a mistake of FightKit's is about: the last ones that it names."""
    text = str(text)
    found = WHERE.match(text)
    while found:
        file, line, text = found[1], int(found[2] or 0), text[found.end():]
        found = WHERE.match(text)
    found = LINE.match(text)
    if found:
        line, text = int(found[1]), text[found.end():]
    return {"file": file, "line": line, "text": text}


class Checked(Fight):
    """A fight whose mistakes are kept."""

    def __init__(self, mod, path):
        self.wrong = []
        super().__init__(mod, path)

    def at(self, number, action):
        try:
            action()
        except Wrong as wrong:
            self.wrong.append(problem(wrong, self.path.name, number))


def read_effect(path):
    """An effect as finish would make it, but for its pictures, which take their time."""
    effect = effects.Effect(text_of(path), path.name)
    for name in effect.files():
        need((path.parent / name).is_file(), f"{path.name}: {name} is not beside it")
    for layer in effect.layers:
        made = (effect_files.particles, 0, -1) if layer.faces == "camera" else (effect_files.flat, 0)
        effect.at(layer.line, lambda: made[0](layer, *made[1:]))


READERS = {".scene": lambda path: scenes.Scene(text_of(path)), ".effect": read_effect,
           ".walls": lambda path: walls.Walls(text_of(path))}


def check(project):
    """[{file, line, text}] of every text of the mod's, those of no fight too. Each is said once."""
    found, mod = [], project.mod
    for path in project.files():
        ending = path.suffix.lower()
        try:
            if ending == ".txt":
                found += Checked(mod, path).wrong
            elif ending in READERS:
                READERS[ending](path)
        except Wrong as wrong:
            found.append(problem(wrong, path.name))
    return list({(one["file"], one["line"], one["text"]): one for one in found}.values())
