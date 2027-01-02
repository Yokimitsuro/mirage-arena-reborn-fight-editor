"""What a boss's script is written with, Library.lua and its parts, and what it tells of each boss: what a script can
ask of him."""
import functools
import pathlib
import re

from arena import SAME_SCRIPT

FOLDER = pathlib.Path(__file__).resolve().parent
PART = re.compile(r"(?m)^--@part (\S+)$")      # A file of the folder lua, in that place.
KINDS = ("attacks", "answers", "shots", "motions")
NO_MOVES = {kind: [] for kind in KINDS}


@functools.lru_cache(maxsize=None)
def whole():
    """All of it in one text, as the game runs it."""
    def read(part):
        return (FOLDER / "lua" / f"{part[1]}.lua").read_text(encoding="utf-8").rstrip("\n")
    return PART.sub(read, (FOLDER / "Library.lua").read_text(encoding="utf-8"))


def profile_of(code):
    """What it says of him. Nothing, if it does not know him."""
    found = re.search(rf"(?ms)^Fight\.bosses\.{SAME_SCRIPT.get(code, code)} = \{{(.*?)^\}}", whole())
    return found[1] if found else ""


def block_of(profile, kind):
    return re.search(rf"(?ms)^    {kind} = \{{(.*?)\}},?$(?=\n    \w+ = |\n?\Z)", profile)


def moves_of(code):
    """{"attacks": [...], "answers": [...], "shots": [...], "motions": [...]}, by its names."""
    profile, found = profile_of(code), {}
    for kind in KINDS:
        block = block_of(profile, kind)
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


def blank_script(name, code):
    """The same for one whose own script is empty: there is nothing of him but this."""
    profile = profile_of(code)
    motions = re.findall(r'(\w+) = "(\w+)"', block_of(profile, "motions")[1])
    shots = re.findall(r"(?m)^        (\w+) = (\{.*\}),$", block_of(profile, "shots")[1])
    return BLANK.format(name=name, shot=shots[0][0],
                        motions="".join(f'boss.motions.{word} = "{number}"\n' for word, number in motions),
                        shots="".join(f"boss.shots.{word} = {what}\n" for word, what in shots))


BLANK = """\
-- Who {name} is. His own file, in lua, is empty: all that he does is said here.

-- A name for each of his animations. With "idle" he stands, and with "walk" he comes nearer.
{motions}
-- What he throws: an effect of his files, or one of yours with look = "dark_flame".
{shots}
boss.health = 2000
boss.rest = 1.5          -- seconds between his moves
boss.walk_speed = 3      -- metres a second while he has nothing to do, and how near he comes
boss.keeps_at = 4

boss.phase(100, {{ Strike = 2, Throw = {{ weight = 1, farther_than = 5 }} }})
boss.phase(50, {{ Strike = 2, Throw = 1, Ambush = 1, starts_with = "Ambush" }})

-- An animation goes by its own name too. This one strikes by itself: where and when is in his files.
boss.move("Strike", function(me)
    me:walk_to_player{{ speed = 5, stop_at = 2, seconds = 2 }}
    me:play_and_wait("300")
end)

boss.move("Throw", function(me)
    me:face_player()
    me:play("idle")
    for i = -1, 1 do
        me:shoot("{shot}", {{ angle = 20 * i, speed = 10, homing = 1 }})
    end
    me:wait(1)
end)

boss.move("Ambush", function(me)
    me:vanish()
    me:wait(0.8)
    me:appear_behind_player()
    me:then_do("Strike")
end)
"""
