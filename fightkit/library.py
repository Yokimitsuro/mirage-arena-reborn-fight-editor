"""What Library.lua tells of each boss: what a script can ask of him."""
import pathlib
import re

from arena import SAME_SCRIPT

LIBRARY = pathlib.Path(__file__).resolve().parent / "Library.lua"
KINDS = ("attacks", "answers", "shots", "motions")
NO_MOVES = {kind: [] for kind in KINDS}


def profile_of(code):
    """What it says of him. Nothing, if it does not know him."""
    text, code = LIBRARY.read_text(encoding="utf-8"), SAME_SCRIPT.get(code, code)
    found = re.search(rf"(?ms)^Fight\.bosses\.{code} = \{{(.*?)^\}}", text)
    return found[1] if found else ""


def moves_of(code):
    """{"attacks": [...], "answers": [...], "shots": [...], "motions": [...]}, by its names."""
    profile, found = profile_of(code), {}
    for kind in KINDS:
        block = re.search(rf"(?ms)^    {kind} = \{{(.*?)\}},?$(?=\n    \w+ = |\n?\Z)", profile)
        pattern = r"(?m)^        (\w+) = \{" if kind == "shots" else r"(\w+) = \""
        found[kind] = re.findall(pattern, block[1]) if block else []
    return found


def first_script(name, code):
    """A script to start from, with moves that he has."""
    moves = moves_of(code)
    attacks = moves["attacks"]
    strike = ('    me:play_and_wait("combo")\n' if "combo" in moves["motions"] else
              f'    me:then_do("{attacks[0]}")\n' if attacks else "")     # (Of one it does not know, neither.)
    return (f"-- How {name} fights. Library.lua, in FightKit, tells all that can be said here.\n\n"
            "boss.health = 2000\n"
            "boss.rest = 2          -- seconds between his moves\n\n"
            "-- From full health: how often each move, next to the others.\n"
            "boss.phase(100, { " + ", ".join(f"{attack} = 1" for attack in attacks[:3]) + " })\n\n"
            "-- From half of it: more of them, and one of our own.\n"
            "boss.phase(50, { " + ", ".join(f"{attack} = 1" for attack in attacks) + ", Ambush = 2 })\n\n"
            'boss.move("Ambush", function(me)\n'
            "    me:vanish()\n"
            "    me:wait(1)\n"
            "    me:appear_behind_player()\n"
            + strike + "end)\n")
