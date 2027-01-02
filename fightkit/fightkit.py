"""FightKit: fights for Mirage Arena Reborn.

A fight is a text file, assets/fights/<any name>.txt, in a mod of yours. With the enemies and
the bosses of the game, the story's too, it needs nothing else: no files of the game's.

    name: The Other Master
    map: Skull Rock
    level: 16
    round: Flood x4, Bruiser x2
    round: Master Eraqus
    script Master Eraqus: my_eraqus.lua      (how he fights, in your words: see Library.lua)

The boss of the last round comes as in the game's own fights: with the scene that presents him
and with his song. Those of the story, as they do there. If you want something else, say it in
the text:

    music: Vim and Vigor                     one song of the game for the whole fight
    boss music: The Unknown                  only in the rounds with a boss ("map": the map's)
    music: night.ogg                         or a song of yours, a file beside the text
    scene: no                                he is there from the start
    scene Flood: my_flood.scene              a scene of yours, with its cameras, for anybody

A round can have a place and a song of its own, under its line. The next one is back in the map
of the fight, unless it says another thing:

    round: Flood x4, Bruiser x2
    round map: Summit
    round music: Black Powder

A song of yours is an Ogg Vorbis file, stereo. Another kind (.wav, .mp3, .flac) is turned into
one if ffmpeg is installed. It goes back to its start when it ends, or to where its LOOPSTART
and LOOPLENGTH say. "song Night Battle: night.ogg" gives it a name to use in the other lines.

Who can play it, and how the list of missions shows it:

    arena level: 10                          the Arena Level it asks for, up to 30 (none)
    boss picture: dark.png                   a cut out figure, a PNG beside the text
    map picture: ruins.png                   the place; the game's round window is put round it

Without those pictures it shows the ones of its boss (or of its enemies) and of its map. They
can be somebody else's too: "boss picture: The Unknown", "map picture: Forest".

What the game has not got, seen: effects made of pictures of yours, for any boss.

    effects: dark_flame, ring                dark_flame.effect and ring.effect, beside the text
    walls: ruins.walls                       walls that show one where a player runs into them

A script starts them (me:own_effect, and the look of me:shoot and me:blast), or a scene of
yours ("60 spawn dark_flame 0 1 0").

    python fightkit.py list                  what enemies, bosses, moves, maps and songs there are
    python fightkit.py scene <mod> Flood     a scene to start from, with all it can say in it; of
                                             a boss of the story, the one he has there
    python fightkit.py effect <mod> ring     an effect to start from, and all it can say too
    python fightkit.py finish <mod>          checks your fights and writes the mod's list

Three more, for what the game has not got: a boss or an enemy with other looks, or the Arena in
another place. They copy the game's files under new names, for you to change, so they need them:

    python fightkit.py setup --data <bbs> --game <Image/dt>            once
    python fightkit.py boss <mod> "Dark Eraqus" --like "Master Eraqus"
    python fightkit.py enemy <mod> "Dark Bruiser" --like Bruiser
    python fightkit.py map  <mod> "Old Ruins" --like "Skull Rock"
    python fightkit.py map  <mod> "Old Ruins" --like dp16 --center -25 0 -5 --radius 9

And the walls that a map has, the ones that nobody sees and the others, for its effect:

    python fightkit.py walls <mod> "Skull Rock" --effect ring

The scene of a boss of yours is one that you write, or the one of whom he copies, from the
assets of Mirage Arena Reborn. --plate brings the plate with the name too:

    python fightkit.py boss <mod> "Dark Eraqus" --like "Master Eraqus" --from <assets> --entrance

What goes along with it is then a text of yours, dark_eraqus.scene: when the music starts, the
sounds, the light. The lines it can have are in it.

Somebody whom the game has not got: a boss with nothing of how the other fights, and his model,
his animations and his sounds taken apart, for you to put others in their place:

    python fightkit.py boss   <mod> "Void Knight" --like "Master Eraqus" --blank
    python fightkit.py unpack <mod> "Void Knight"      to pieces/void_knight, in your mod
    python fightkit.py pack   <mod> "Void Knight"      back into it, and it says what does not fit

Those two work on an enemy or a map of yours too. docs/guide.md, in the editor, tells it all.

<mod>   the folder of your mod
<bbs>   Birth by Sleep's files, extracted from the game (the folder that has arc and lua)
<dt>    the game's Image/dt folder; only the list of HD textures is read from it

Run finish after every change: it writes the number that tells whether two players have the
same fight. Python 3.8 or later and nothing else.
"""
import argparse
import json
import pathlib
import sys

import arena
from bosses import new_boss, new_enemy
from finish import finish
from gamefiles import Game, Wrong, need
from library import moves_of
from maps import new_map
from mod import Mod
from pieces import pack, unpack
from starters import new_effect, new_scene, new_walls

SETTINGS = pathlib.Path(__file__).resolve().parent / "fightkit.json"


def show_names():
    def row(title, names):
        print(f"{title}\n   " + ", ".join(names) + "\n")

    row("Enemies", arena.ENEMIES)
    row("Bosses of the Arena", arena.ARENA_BOSSES)
    print("Bosses of the story, and what a script can ask of each")
    for name, code in arena.STORY_BOSSES.items():
        moves = moves_of(code)
        print(f"   {name}")
        for title, kind in (("moves", "attacks"), ("answers", "answers"), ("shots", "shots"), ("motions", "motions")):
            if moves[kind]:
                print(f"      {title + ':':<8} {', '.join(moves[kind])}")
    print()
    row("Maps", arena.MAPS)
    bosses = {code: name for name, code in arena.everybody().items()}
    for title, rooms in (("Maps of the story, and who fights only there", arena.STORY_ROOMS),
                         ("Maps with the fight of their boss only", arena.ROOMS)):
        row(title, [f"{name} ({bosses[code]})" for name, number in rooms.items()
                    for code, room in arena.ROOM_OF.items() if room == number])
    for where, songs in arena.SONGS.items():
        row(f"Songs: {where.lower()}", songs)


# ---- the command line

def commands():
    """What can be asked for."""
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    found = parser.add_subparsers(dest="command", required=True)

    def command(name, text, mod=True, game=False):
        made = found.add_parser(name, help=text)
        if mod:
            made.add_argument("mod", help="the folder of your mod")
        if game:
            made.add_argument("--data", help="the files extracted from the game (the folder that has arc and lua)")
            made.add_argument("--game", help="the game's Image/dt folder")
        return made

    command("list", "the names of the enemies, the bosses, their moves and the maps", mod=False)
    command("setup", "keeps where the game's files are", mod=False, game=True)

    boss = command("boss", "a boss of the game with a name of its own, to change it as you like", game=True)
    boss.add_argument("name", help='what your fights call it: "Dark Eraqus"')
    boss.add_argument("--like", required=True, help=" or ".join(arena.COPIED))
    boss.add_argument("--code", help="the name of its files, like b21ex00 (a free one)")
    boss.add_argument("--from", dest="from_mod", metavar="ASSETS",
                      help="another mod's assets, to copy a boss that it has; --like is then b80ex02 or so")
    how = boss.add_mutually_exclusive_group()
    how.add_argument("--script", help="its Lua script, instead of the one that is copied")
    how.add_argument("--blank", action="store_true", help="with no script of its own: yours says all it does")
    boss.add_argument("--entrance", action="store_true", help="with the scene that presents him, from the other mod's")
    boss.add_argument("--plate", action="store_true", help="and with the plate of his name, as it is there")

    enemy = command("enemy", "an enemy of the game with a name of its own, to change it as you like", game=True)
    enemy.add_argument("name", help='what your fights call it: "Dark Bruiser"')
    enemy.add_argument("--like", required=True, help="Bruiser, Shadow... all but " + ", ".join(arena.NOT_COPIED))
    enemy.add_argument("--code", help="the name of its files, like m61ex00 (a free one)")
    enemy.add_argument("--from", dest="from_mod", metavar="ASSETS",
                       help="another mod's assets, to copy an enemy that it has; --like is then m61ex00 or so")
    enemy.add_argument("--script", help="its Lua script, instead of the one that is copied")

    place = command("map", "a map of the game with a name of its own", game=True)
    place.add_argument("name", help='what your fights call it: "Old Ruins"')
    place.add_argument("--like", required=True, help='"Skull Rock", dp16...')
    place.add_argument("--number", type=int, help="the number of its files, from 27 to 99 (a free one)")
    place.add_argument("--from", dest="from_mod", metavar="ASSETS", help="another mod's assets, to copy a map that it has")
    place.add_argument("--center", type=float, nargs=3, metavar=("X", "Y", "Z"), help="where the fight is")
    place.add_argument("--radius", type=float, default=9.0, help="how far from it there is floor (9)")
    place.add_argument("--height", type=float, default=0.0, help="how far over the center they appear")

    apart = command("unpack", "takes apart a boss, an enemy or a map of the mod, for you to change its model and the rest")
    apart.add_argument("name", help='"Dark Eraqus", or the name of its files')
    together = command("pack", "puts it together again", game=True)
    together.add_argument("name", help="the same one")

    scene = command("scene", "a scene that presents an enemy, with its cameras, to change it as you like")
    scene.add_argument("name", help='who it presents: Flood, "Master Eraqus" or a boss of yours')

    effect = command("effect", "an effect that the game has not got, to change it as you like")
    effect.add_argument("name", help="what the scripts call it: dark_flame")

    walled = command("walls", "the walls of a map, for an effect to show where a player runs into them", game=True)
    walled.add_argument("name", help='the map: "Skull Rock", or one of your mod')
    walled.add_argument("--effect", default="ring", help='which one: ring, or "he00_05 0" for the one round Sephiroth')

    command("finish", "checks the fights and writes the mod's list")
    return parser


def game_files(given):
    """The game's folders: the ones given, or the ones that setup kept."""
    kept = json.loads(SETTINGS.read_text(encoding="utf-8")) if SETTINGS.exists() else {}
    data, packages = given.data or kept.get("data"), given.game or kept.get("game")
    need(data and packages, "say where the game's files are: fightkit.py setup --data <bbs> --game <Image/dt>")
    return Game(data, packages, getattr(given, "from_mod", None))


def do(given):
    mod = Mod(given.mod) if "mod" in given else None
    if given.command == "list":
        show_names()
    elif given.command == "setup":
        game_files(given)
        SETTINGS.write_text(json.dumps({"data": given.data, "game": given.game}, indent=2), encoding="utf-8")
    elif given.command == "boss":
        new_boss(mod, given.name, given.like, game_files(given), given.code, given.script, given.entrance, given.plate,
                 given.blank)
    elif given.command == "enemy":
        new_enemy(mod, given.name, given.like, game_files(given), given.code, given.script)
    elif given.command == "map":
        new_map(mod, given.name, given.like, game_files(given), given.center, given.radius, given.height, given.number)
    elif given.command == "unpack":
        unpack(mod, given.name)
    elif given.command == "pack":
        pack(mod, given.name, game_files(given))
    elif given.command == "scene":
        new_scene(mod, given.name)
    elif given.command == "effect":
        new_effect(mod, given.name)
    elif given.command == "walls":
        new_walls(mod, given.name, given.effect, lambda: game_files(given))
    else:
        finish(mod)


def main(arguments=None):
    given = commands().parse_args(arguments)
    try:
        do(given)
    except Wrong as wrong:
        print(f"Not done: {wrong}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
