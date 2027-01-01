"""What makes a mod ready: its fights checked, their pictures and effects made for the game, the
copies that each console reads, and the list of files for the mod manager."""
import re

import effects
import gamefiles as files
import pictures
from fight import ADDED, Fight
from gamefiles import need
from mod import CONSOLES, OWN_MAPS, PREFIX
from texts import key_and_value, named, text_of

MADE_EFFECT = re.compile(r"e[0-9a-f]{8}$")      # The names of what is made here.
MADE_PICTURES = re.compile(r"f[0-9a-f]{8}$")
COPIED_TEXTS = (".txt", ".lua", ".scene", ".walls")
SOURCES = (".png", ".effect")    # The game has the pictures from their archives, and the effects from what they became.
HEAD = ("title: My fight for Mirage Arena Reborn\noriginalAuthor: Your name\n"
        "description: A fight for the online Mirage Arena. It needs Mirage Arena Reborn.\ngame: bbs\n")


def finish(mod):
    texts = sorted(mod.fights.glob("*.txt")) if mod.fights.is_dir() else []
    need(texts, f"there are no fights in {mod.fights}")
    for path in mod.assets.glob("lua/*.lub"):   # Yours may be plain text.
        data = path.read_bytes()
        if files.pad_script(data) != data:
            path.write_bytes(files.pad_script(data))
    needed, drawn, made = [], set(), set()
    for path in texts:
        fight = Fight(mod, path)
        picture, own = finish_fight(mod, fight)
        drawn.add(picture)
        made.update(own)
        beside = [file for _, file in fight.scripts + fight.scenes] + ([fight.walls] if fight.walls else [])
        needed += [path] + [path.parent / file for file in beside]
    remove_effects(mod.assets / "kh1fx", made)
    remove_pictures(mod.assets, drawn)
    for console in CONSOLES:
        copy_to_console(mod, mod.folder / console / "romfs", needed, made)
    write_list(mod)


# ---- each fight

def finish_fight(mod, fight):
    """Makes what it needs and writes in its text what FightKit adds: whose files the names are, and
    their number. It gives the name of its archive of pictures, if there is one, and those of its effects."""
    drawn, made = draw(mod, fight) if fight.drawn else None, make_effects(mod, fight)
    kept = [line for line in fight.lines if not is_added(key_and_value(line)[0])]
    kept += [f"{spelled(fight.text, key)}: {code}" for key, code in fight.used.items()]
    own_map = fight.map if fight.map in OWN_MAPS else 0
    for boss in fight.bosses:
        fight.at(0, lambda: check_boss(mod.assets, boss))
    if own_map or fight.bosses:
        kept.append(f"files: {files.hash_files(mod.assets, own_map, fight.bosses, PREFIX):016X}")
    if drawn:
        kept.append(f"pictures: {drawn[1:]}")
    if made:
        kept.append("effect files: " + ", ".join(map(" ".join, made.items())))
    newline = "\r\n" if "\r\n" in fight.text else "\n"
    result = newline.join(kept) + newline
    if result != fight.text:
        fight.path.write_bytes(result.encode("utf-8"))
    tell(fight, own_map)
    return drawn, made.values()


def is_added(key):
    return key in ADDED or bool(named(key)[1])


def spelled(text, key):
    """"boss dark eraqus" with the capitals of the round or the map that has it."""
    kind, _, name = key.partition(" ")
    found = re.search(r"\s+".join(map(re.escape, name.split())), text, re.I)
    return f"{kind} {' '.join(found[0].split()) if found else name}"


def check_boss(assets, boss):
    """The game takes him from the archive of its language: without his script he stands still."""
    for path in (f"{folder}/boss/{boss}.arc" for folder in files.LANGUAGES):
        if (assets / path).is_file():
            need(any(entry.names_a_file == f"lua/{boss}.lub" for entry in files.read_archive((assets / path).read_bytes(), path)),
                 f"{path} does not name his script, lua/{boss}.lub, and he would stand still: "
                 f"make him again with fightkit.py boss")


def tell(fight, own_map):
    said = ([f"map {own_map}"] if own_map else []) + fight.bosses + [file for _, file in fight.scripts + fight.scenes]
    said += [*fight.drawn.values(), *fight.effects] + ([fight.walls] if fight.walls else [])
    print(f"   {fight.path.name}: " + (", ".join(said) or "only what the Arena has"))
    for what, own in ((pictures.FACE, fight.bosses), (pictures.PLACE, own_map)):
        if own and what not in fight.shown:
            print(f'      the list of missions shows another one: say whose with "{what}: ..."')


def draw(mod, fight):
    """The pictures of its own as an archive of the game's, and the name of it."""
    images = {what: (fight.path.parent / file).read_bytes() for what, file in fight.drawn.items()}
    name = f"f{pictures.number_of(images)}"
    path = f"arc/menu/{name}.arc"
    if (mod.assets / path).is_file():
        return name
    made, large = [], []
    for what in (what for what in (pictures.FACE, pictures.PLACE) if what in images):
        def convert():
            small, whole = pictures.converted(images[what], what, fight.drawn[what])
            made.append(files.Entry(f"{name}_{what[0]}.tm2", small))
            large.append(whole)
        fight.at(0, convert)
    data = files.write_archive(made)
    # The game looks for each by the number at the end of its name, which go in a row.
    names = [entry.name.replace(".", "-") + f"-{i}.dds" for i, entry in enumerate(made)]
    for texture, whole in zip(names, large):
        mod.write(f"remastered/{path}/{texture}", whole)
    mod.write(path, data + files.hd_list([(texture, files.picture_pixels(entry)) for texture, entry
                                          in zip(names, files.read_archive(data, path))]))
    return name


def make_effects(mod, fight):
    """{name: its file} of the effects beside the text, made for the game."""
    made, folder = {}, fight.path.parent
    for path in (folder / f"{name}.effect" for name in fight.effects):
        if not path.is_file():
            continue
        text = text_of(path)
        effect = effects.Effect(text, path.name)
        for file in effect.files():
            need((folder / file).is_file(), f"{path.name}: {file} is not beside it")
        images = {file: (folder / file).read_bytes() for file in effect.files()}
        made[path.stem] = name = f"e{effects.number_of(text, images)}"
        if not (mod.assets / f"kh1fx/{name}.fx").is_file():
            data, textures = effects.written(effect, images)
            for ending, texture in textures.items():
                mod.write(f"kh1fx/remastered/{name}.mdls/{ending}", texture)
            mod.write(f"kh1fx/{name}.fx", data)
    return made


# ---- what was made before and no fight has now

def remove_effects(folder, kept):
    for path in folder.glob("e*.fx"):
        if MADE_EFFECT.match(path.stem) and path.stem not in kept:
            path.unlink()
            textures = folder / "remastered" / f"{path.stem}.mdls"
            for texture in textures.glob("-*.dds"):
                texture.unlink()
            if textures.is_dir() and not any(textures.iterdir()):
                textures.rmdir()


def remove_pictures(assets, kept):
    for path in assets.glob("arc/menu/f*.arc"):
        if MADE_PICTURES.match(path.stem) and path.stem not in kept:
            path.unlink()
            for texture in (assets / "remastered/arc/menu" / path.name).glob(f"{path.stem}_*.dds"):
                texture.unlink()


# ---- where each platform looks for it

def copy_to_console(mod, folder, texts, made):
    """There the mod reads the fights from a folder of its own, and the effects from another."""
    copies, shown = folder / "bbsonline/fights", folder / "kh1fx"
    copies.mkdir(parents=True, exist_ok=True)
    for path in copies.iterdir():       # Those of a fight that is not there now.
        if path.suffix in COPIED_TEXTS and path.name not in {one.name for one in texts}:
            path.unlink()
    for path in texts:
        (copies / path.name).write_bytes(path.read_bytes())
    remove_effects(shown, made)
    for path in (mod.assets / "kh1fx").rglob("*"):
        if path.is_file():
            copy = shown / path.relative_to(mod.assets / "kh1fx")
            copy.parent.mkdir(parents=True, exist_ok=True)
            copy.write_bytes(path.read_bytes())


def write_list(mod):
    """mod.yml, with every file. What its author wrote before the list stays."""
    names = sorted(path.relative_to(mod.assets).as_posix() for path in mod.assets.rglob("*")
                   if path.is_file() and (path.parent != mod.fights or path.suffix.lower() not in SOURCES))
    path, head = mod.folder / "mod.yml", HEAD
    if path.exists():
        head = re.split(r"(?m)^assets:", path.read_text(encoding="utf-8"))[0].rstrip("\n") + "\n"
    listing = "".join(f"- name: {name}\n  method: copy\n  source:\n  - name: assets/{name}\n" for name in names)
    path.write_text(f"{head}assets:\n{listing}", encoding="utf-8", newline="\n")
    print(f"   mod.yml: {len(names)} files")
