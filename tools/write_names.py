"""Writes docs/names.md: every name that a fight can use, as FightKit has them. With --check it only says whether
it is up to date."""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE / "fightkit"))

import arena                        # noqa: E402  (after saying where it is)
from library import moves_of        # noqa: E402

FILE = HERE / "docs/names.md"
HEAD = """# Names

[The guide](guide.md) · [La guía](guia.md)

What a fight can have, with the names that its text calls it. Capitals do not matter. *Lo que puede tener un combate, con
los nombres que usa su texto. Da igual escribirlos en mayúsculas o en minúsculas.*

`python fightkit/fightkit.py list` says the same. This file is written by `tools/write_names.py`.
"""
ALONE = "needs a round for itself"
KINDS = (("Moves", "attacks"), ("Answers", "answers"), ("Shots", "shots"), ("Animations", "motions"))


def code(names):
    return ", ".join(f"`{name}`" for name in names)


def table(head, rows):
    return [f"| {' | '.join(head)} |", "|" + "---|" * len(head), *(f"| {' | '.join(row)} |" for row in rows), ""]


def asks(boss):
    """What is particular about where and with whom he can be."""
    rooms = {number: name for name, number in {**arena.ROOMS, **arena.STORY_ROOMS}.items()}
    room, found = arena.ROOM_OF.get(boss), []
    if room:
        found.append(f"only in {rooms[room]}")
    if room in arena.ROOMS.values():
        found.append("in the only round of the fight, alone")
    elif boss in arena.GROUPS:
        found.append(ALONE)
    elif boss in arena.ONCE_IN_A_ROUND:
        found.append("once in a round")
    if boss == arena.CROCODILE:
        found.append("with Captain Hook, in the last group")
    return ", ".join(found)


def text():
    names = {boss: name for name, boss in arena.everybody().items()}
    lines = [HEAD, "## Enemies", "", ", ".join(arena.ENEMIES), "",
             "All but " + ", ".join(arena.NOT_COPIED) + " can be copied under another name.", "", "## Bosses of the Arena", ""]
    lines += table(("Boss", "What he asks for"), [(name, asks(boss)) for name, boss in arena.ARENA_BOSSES.items()])
    lines += ["They fight as always: a script cannot change them.", "", "## Bosses of the story", "",
              "These take a script. What each one already knows how to do:", ""]
    for name, boss in arena.STORY_BOSSES.items():
        moves = moves_of(boss)
        lines += [f"### {name}", ""]
        lines += [asks(boss)[0].upper() + asks(boss)[1:] + ".", ""] if asks(boss) else []
        lines += [f"- {title}: {code(moves[kind])}" for title, kind in KINDS if moves[kind]] + [""]
    pairs = ", nor ".join(f"{names[one]} and {names[other]}" for one, other in arena.SAME_SCRIPT.items())
    lines += [f"The same round cannot have {pairs}: in the game, each pair has only one script.", "",
              "Moves and answers go in `boss.phase`, shots in `me:shoot` and animations in `me:play`. " +
              f"{' and '.join(arena.COPIED)} can be copied under another name.", "", "## Maps", "", ", ".join(arena.MAPS), "",
              "And these, each with the boss who fights only there:", ""]
    lines += table(("Map", "Boss", ""), [
        (name, next(names[boss] for boss, number in arena.ROOM_OF.items() if number == room),
         "Other enemies can be there too" if name in arena.STORY_ROOMS else "Nobody else")
        for name, room in {**arena.STORY_ROOMS, **arena.ROOMS}.items()])
    lines += ["## Songs", ""]
    for where, songs in arena.SONGS.items():
        lines += [f"**{where}**: " + " · ".join(songs), ""]
    return "\n".join(lines).rstrip("\n") + "\n"


if __name__ == "__main__":
    right = FILE.is_file() and FILE.read_text("utf-8") == text()
    if "--check" in sys.argv:
        sys.exit(0 if right else "docs/names.md is old: python tools/write_names.py")
    FILE.write_text(text(), "utf-8", newline="\n")
    print("Written." if not right else "The same.")
