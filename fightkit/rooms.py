"""The rooms of the story whose bosses fight nowhere else (StoryRooms in BBSPSPNet/arena/FightPack.h), and where
everybody is in them: the game has nothing of this for the Arena, which Tools/Build/StoryArena/story_rooms.py makes.
Metres, and the turn is from the z to the x."""
import math

import arena

LEFT, RIGHT, BACK = math.pi / 2, -math.pi / 2, math.pi   # To the x, against it and against the z.

# {the room's map: (the three players, the one who made the group first; where the enemies may be)}, each (x, z, turn).
PLACES = {
    # A bridge: what stands in it are the walls that nobody sees, eleven metres apart.
    101: ([(0.5, -76, BACK), (-3, -74.5, BACK), (3.5, -74.5, BACK)], [
        (-3.5, -84, 0), (3.5, -84, 0), (0, -87, 0), (-4, -90, 0), (4, -90, 0), (-2, -93, 0), (2.5, -93, 0),
        (-4, -97, 0), (4, -97, 0), (0, -100, 0)]),
    102: ([(0, 7, BACK), (-3, 7.5, BACK), (3, 7.5, BACK)], [
        (0, 0, 0), (-4, 0, 0), (4, 0, 0), (-2, -3.5, 0), (2, -3.5, 0), (-6, -4, 0), (6, -4, 0), (0, -7, 0),
        (-4, -7.5, 0), (4, -7.5, 0)]),
    103: ([(-3.05, 11, LEFT), (-3.05, 7.5, LEFT), (-3.05, 14.5, LEFT)], [
        (8, 11, RIGHT), (8, 7.5, RIGHT), (8, 14.5, RIGHT), (12, 9, RIGHT), (12, 13, RIGHT), (16, 11, RIGHT),
        (16, 7, RIGHT), (16, 15, RIGHT), (4.5, 9, RIGHT), (4.5, 13, RIGHT)]),
    # (Where the story has the enemies of that room, and its player.)
    104: ([(8.12, 4.07, -2.97), (5.7, 4.67, BACK), (10.2, 2.4, -2.4)], [
        (1.18, -5.37, 0), (5.23, -5.85, 0), (2.73, -8.64, 0), (5.99, -9.61, 0), (-0.45, -8.79, 0),
        (1.86, -11.61, 0), (-4.03, -1.36, LEFT), (-7.69, -3.05, LEFT), (-7.69, -7.98, LEFT), (-2.23, 4.29, LEFT)]),
    # An islet, with the water round it.
    105: ([(0.22, 4.34, BACK), (-2.2, 3.4, BACK), (2.6, 3.4, BACK)], [
        (0, 0, 0), (-2.4, -0.6, 0), (2.4, -0.6, 0), (-1.2, -2.6, 0), (1.2, -2.6, 0), (-3.4, -2.4, 0),
        (3.4, -2.4, 0), (0.2, -4.6, 0), (-3.8, 1, 0), (3.8, 1, 0)]),
}
# Where the story has each of them in its room, which is where they are here: {map: {boss: (x, y, z, turn)}}.
HOMES = {
    101: {"b03sb00": (0.4, 0, -95.85, 0)},
    102: {"b10sw00": (0, 0, 0, 0)},
    103: {"b20cd00": (9.48, 0, 11, -1.57)},
    104: {"b20ls00": (4.72, 0, -3.95, 0)},
    105: {"b01pp00": (0.17, 0, -5.42, 0), "b02pp00": (-8.92, -1.5, -9.15, 0)},
}


def places_of(file):
    """Who is where in the map of that file, or None: {"players": [[x, y, z, turn]], "enemies", "homes": {boss: one}}."""
    for number, name in arena.STORY_ROOM_FILES.items():
        if name == file:
            players, enemies = ([[x, 0, z, round(turn, 3)] for x, z, turn in who] for who in PLACES[number])
            return {"players": players, "enemies": enemies,
                    "homes": {boss: list(place) for boss, place in HOMES[number].items()}}
    return None
