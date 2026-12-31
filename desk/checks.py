"""What is wrong with a mod, all of it at once, and whether it is ready for each platform."""
import re
import zipfile

import effects
import fightkit as kit
import scenes
import walls
from gamefiles import Wrong

WHERE = re.compile(r"([^\s:,/\\][^:,/\\]*\.(?:txt|scene|effect|walls|lua|png))(?:, line (\d+))?(?:: |, (?=line))", re.I)
LINE = re.compile(r"line (\d+): ")
PLAIN_NAME = re.compile(r"[a-z0-9_-]+(\.[a-z0-9_-]+)*$")
COMPUTERS, CONSOLES = ("steam", "epic"), dict(zip(("switch", "switch2"), kit.CONSOLES))
SOURCES = (".png", ".effect")          # The game has them from what finish made of them.
FOLDERS = ("assets", *kit.CONSOLES)    # What goes in the package, besides mod.yml.
FRONT = ("mod.yml", "icon.png", "preview.png")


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


class Checked(kit.Fight):
    """A fight whose mistakes are kept, and not only the first one told."""

    def __init__(self, mod, path):
        self.wrong = []
        super().__init__(mod, path)

    def at(self, number, action):
        try:
            action()
        except Wrong as wrong:
            self.wrong.append(problem(wrong, self.path.name, number))


def of_effect(path):
    """An effect as finish would make it, but for its pictures, which take their time."""
    effect = effects.Effect(kit.text_of(path), path.name)
    for name in effect.files():
        if not (path.parent / name).is_file():
            raise Wrong(f"{path.name}: {name} is not beside it")
    for layer in effect.layers:
        effect.at(layer.line, lambda: effects.flat(layer, 0) if layer.faces != "camera" else effects.particles(layer, 0, -1))


READERS = {".scene": lambda path: scenes.Scene(kit.text_of(path)), ".effect": of_effect,
           ".walls": lambda path: walls.Walls(kit.text_of(path))}


def check(project):
    """[{file, line, text}] of every text of the mod's, those of no fight too."""
    found = []
    for path in sorted(project.fights.glob("*")) if project.fights.is_dir() else []:
        ending = path.suffix.lower()
        try:
            if ending == ".txt":
                found += Checked(project.mod, path).wrong
            elif ending in READERS:
                READERS[ending](path)
        except Wrong as wrong:
            found.append(problem(wrong, path.name))
    different = {(one["file"], one["line"], one["text"]): one for one in found}
    return list(different.values())


# ---- the four platforms

def files_of(folder):
    return {path.relative_to(folder).as_posix(): path for path in folder.rglob("*") if path.is_file()} if folder.is_dir() else {}


def in_use(project):
    """The files beside the fights that some fight names. Nobody misses the others."""
    names = set()
    for path in project.fights.glob("*.txt") if project.fights.is_dir() else []:
        fight = Checked(project.mod, path)
        names |= {path.name, *(file for _, file in fight.scripts + fight.scenes), *([fight.walls] if fight.walls else [])}
    return names


def platforms(project):
    """For each one whether the mod is whole there, what is missing if it is not, and what
    somebody who installs it needs."""
    assets = {name: path for name, path in files_of(project.folder / "assets").items()
              if not (name.startswith("fights/") and name.lower().endswith(SOURCES))}
    yml = project.folder / "mod.yml"
    listed = set(re.findall(r"(?m)^  - name: assets/(.+?)\r?$", yml.read_text("utf-8") if yml.exists() else ""))
    game = sorted(name for name in assets if name.startswith(("arc/", "lua/", "remastered/")))
    odd = sorted(name for name in assets if not PLAIN_NAME.match(name.rpartition("/")[2].lower()))
    twins = sorted(name for name in assets if sum(name.lower() == other.lower() for other in assets) > 1)
    result, used = {}, in_use(project)
    for name in COMPUTERS:
        missing = sorted({*assets} ^ listed)
        result[name] = {"missing": missing, "needs": "manager"}
    for name, folder in CONSOLES.items():
        there, missing = files_of(project.folder / folder / "romfs"), []
        for asset, path in assets.items():
            if asset.startswith("fights/") and asset[len("fights/"):] not in used:
                continue
            for start, place in (("fights/", "bbsonline/fights/"), ("kh1fx/", "kh1fx/")):
                copy = there.get(place + asset[len(start):]) if asset.startswith(start) else None
                if asset.startswith(start) and (not copy or copy.read_bytes() != path.read_bytes()):
                    missing.append(asset)
        # The game's own files get there through the mod manager.
        result[name] = {"missing": missing, "needs": "console_manager" if game else "copy"}
    for one in result.values():
        one["ready"] = not one["missing"] and bool(assets)
        one["warnings"] = [{"kind": "names", "files": odd}] * bool(odd) + [{"kind": "twins", "files": twins}] * bool(twins)
    return result


def finish(project):
    """finish, the four platforms and what each file is. Wrong if FightKit refuses something."""
    from . import project as projects
    said = projects.told(kit.finish, project.mod)
    return {"said": said, "platforms": platforms(project)}


def pack(project):
    """The mod as one file, the same for every platform."""
    title = re.sub(r"[^A-Za-z0-9]+", "-", project.head()["title"] or project.folder.name).strip("-") or "Fight"
    target = project.folder / f"{title}.zip"
    half = target.with_suffix(".half")
    with zipfile.ZipFile(half, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as package:
        for name in FRONT:
            if (project.folder / name).is_file():
                package.write(project.folder / name, name)
        for folder in FOLDERS:
            for name, path in sorted(files_of(project.folder / folder).items()):
                if not (name.startswith("fights/") and name.lower().endswith(SOURCES)):
                    package.write(path, f"{folder}/{name}")
    half.replace(target)
    return {"file": str(target), "bytes": target.stat().st_size}
