"""The mod for Steam, Epic, Switch and Switch 2: whether it is ready in each, and all of it in one file."""
import re
import zipfile

from finish import SOURCES, finish as make
from mod import CONSOLES as FOLDERS

from .checks import Checked
from .project import told

COMPUTERS, CONSOLES = ("steam", "epic"), dict(zip(("switch", "switch2"), FOLDERS))
PLAIN_NAME = re.compile(r"[a-z0-9_-]+(\.[a-z0-9_-]+)*$")
OF_THE_GAME = ("arc/", "lua/", "remastered/", "sound/")
ON_CONSOLE = {"fights/": "bbsonline/fights/", "kh1fx/": "kh1fx/"}    # Where the online mod looks for them there.
FRONT = ("mod.yml", "icon.png", "preview.png")


def finish(project):
    """What FightKit's finish says, and how each platform is then. Wrong if it refuses something."""
    return {"said": told(make, project.mod), "platforms": platforms(project)}


def files_of(folder):
    return {path.relative_to(folder).as_posix(): path for path in folder.rglob("*") if path.is_file()} if folder.is_dir() else {}


def is_source(name):
    return name.startswith("fights/") and name.lower().endswith(SOURCES)


def platforms(project):
    """For each one whether the mod is whole there, what is missing if it is not, and what
    somebody who installs it needs."""
    assets = {name: path for name, path in files_of(project.folder / "assets").items() if not is_source(name)}
    listed = set(re.findall(r"(?m)^  - name: assets/(.+?)\r?$", project.yml.read_text("utf-8") if project.yml.exists() else ""))
    result = {name: {"missing": sorted({*assets} ^ listed), "needs": "manager"} for name in COMPUTERS}
    # The game's own files get to a console through the mod manager.
    needs, used = "console_manager" if any(name.startswith(OF_THE_GAME) for name in assets) else "copy", in_use(project)
    for name, folder in CONSOLES.items():
        there = files_of(project.folder / folder / "romfs")
        result[name] = {"missing": missing_on_console(assets, there, used), "needs": needs}
    for one in result.values():
        one["ready"] = not one["missing"] and bool(assets)
        one["warnings"] = warnings(assets)
    return result


def in_use(project):
    """The files beside the fights that some fight names. Nobody misses the others."""
    names = set()
    for path in project.fights.glob("*.txt") if project.fights.is_dir() else []:
        fight = Checked(project.mod, path)
        names |= {path.name, *(file for _, file in fight.scripts + fight.scenes), *([fight.walls] if fight.walls else [])}
    return names


def missing_on_console(assets, there, used):
    """Those that are not there, or are older there."""
    missing = []
    for start, place in ON_CONSOLE.items():
        for name, path in assets.items():
            file = name[len(start):]
            if not name.startswith(start) or start == "fights/" and file not in used:
                continue
            copy = there.get(place + file)
            if not copy or copy.read_bytes() != path.read_bytes():
                missing.append(name)
    return sorted(missing)


def warnings(assets):
    """Names that one platform finds and another may not."""
    found = {"names": [name for name in assets if not PLAIN_NAME.match(name.rpartition("/")[2].lower())],
             "twins": [name for name in assets if sum(name.lower() == other.lower() for other in assets) > 1]}
    return [{"kind": kind, "files": sorted(names)} for kind, names in found.items() if names]


def pack(project):
    """The mod as one file, the same for every platform."""
    title = re.sub(r"[^A-Za-z0-9]+", "-", project.head()["title"] or project.folder.name).strip("-") or "Fight"
    target = project.folder / f"{title}.zip"
    half = target.with_suffix(".half")
    with zipfile.ZipFile(half, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as package:
        for name in FRONT:
            if (project.folder / name).is_file():
                package.write(project.folder / name, name)
        for folder in ("assets", *FOLDERS):
            for name, path in sorted(files_of(project.folder / folder).items()):
                if not is_source(name):
                    package.write(path, f"{folder}/{name}")
    half.replace(target)
    return {"file": str(target), "bytes": target.stat().st_size}
