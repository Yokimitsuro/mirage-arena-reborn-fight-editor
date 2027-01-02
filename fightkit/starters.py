"""A scene, an effect and the walls of a map to start from, each a text with all that it can say."""
import arena
import effects
import scenes
import story
import walls
from gamefiles import need
from mod import own_boss
from texts import file_name, lookup, plain


def new_scene(mod, name):
    """A scene to start from, for an enemy of the game's or of the mod's: the story's, if it has one."""
    code = {**lookup(arena.everybody()), **mod.fighters}.get(plain(name))
    need(code, f'there is no enemy "{name}"')
    need(arena.ROOM_OF.get(code) not in arena.ROOMS.values(), f"{name} has a scene of his own in his room")
    path = mod.fights / file_name(name, ".scene")
    need(not path.exists(), f"{path} is there already")
    acts = own_boss(code) or code in arena.STORY_BOSSES.values()
    start = f"\n{story.SCENES[code]}" if code in story.SCENES else scenes.EXAMPLE
    mod.write(f"fights/{path.name}", (scenes.OWN_HELP.format(name=name, acts=scenes.ACTS if acts else "")
                                      + start).encode())
    print(f"\nIn a fight that has {name} in its last round:\n   scene {name}: {path.name}")


def new_effect(mod, name):
    """An effect to start from."""
    need(effects.NAME.match(name), f"{name}: small letters, digits and _, up to 24, and a letter first")
    path = mod.fights / f"{name}.effect"
    need(not path.exists(), f"{path} is there already")
    text = effects.HELP.format(name=name) + effects.EXAMPLE
    mod.write(f"fights/{path.name}", text.encode())
    print(f"\nIt moves these pictures, PNGs of yours that go beside it: {', '.join(effects.Effect(text, name).files())}"
          f"\n\nIn a fight:\n   effects: {name}\n\nIn the script of its boss, or in his scene:\n"
          f'   me:own_effect("{name}", {{ on = "center" }})\n   60 spawn {name} 0 1 0')


def new_walls(mod, name, effect, find):
    """The walls of a map, for the ones that somebody runs into to show an effect."""
    number = {**lookup(arena.every_map()), **mod.maps}.get(plain(name))
    need(number, f'there is no map "{name}"')
    path, own = f"arc/map/{arena.map_file(number)}.arc", mod.fights / file_name(name, ".walls")
    need(not own.exists(), f"{own} is there already")
    data = (mod.assets / path).read_bytes() if (mod.assets / path).is_file() else find().read(path)
    found = walls.of_map(data, path)
    mod.write(f"fights/{own.name}", walls.text_of(name, effect, found).encode())
    unseen = sum(not wall[-1] for wall in found)
    print(f"\n{unseen} walls that nobody sees, and {len(found) - unseen} others, which say nothing until you take "
          f"their # away.\n\nIn a fight:\n   effects: {effect.split()[0]}\n   walls: {own.name}")
