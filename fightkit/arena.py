"""What the Arena has, by the names that the texts call it, and how much of it a fight may have.
The client has the same names, in FightPack.h, and the same limits."""

ENEMIES = {
    "Flood": "m01", "Scrapper": "m02", "Bruiser": "m03", "Red Hot Chili": "m04", "Monotrucker": "m05",
    "Thornbite": "m06", "Shoegazer": "m07", "Spiderchest": "m08", "Archraven": "m09", "Hareraiser": "m10",
    "Tank Toppler": "m12", "Vile Phial": "m13", "Sonic Blaster": "m14", "Triple Wrecker": "m15",
    "Wild Bruiser": "m16", "Blue Sea Salt": "m17", "Yellow Mustard": "m18", "Mandrake": "m19",
    "Buckle Bruiser": "m20", "Chrono Twister": "m21", "Axe Flapper": "m22", "Jellyshade": "m11ex00",
    "Prize Pod": "m23", "Blobmob": "m25", "Shadow": "m40ex00", "Neoshadow": "m41ex00", "Darkball": "m42ex00",
}
ARENA_BOSSES = {
    "Mimic Master": "b01", "Iron Imprisoner I": "b10", "Iron Imprisoner II": "b11",
    "Iron Imprisoner III": "b12", "Iron Imprisoner IV": "b13", "Cursed Coach": "b40", "Wheel Master": "b50",
    "Trinity Armor": "b71", "Hades and Zack": "b80", "Armor of Eraqus": "b81", "No Heart": "b82", "Monstro": "b83",
    "Ice Colossus": "b90",
}
GROUPS = {"b71", "b80"}   # They are more than one, and fill their round.
STORY_BOSSES = {   # They take a script.
    "Master Eraqus": "b20ex00", "Master Xehanort": "b40ex00", "Vanitas Remnant": "b12ex00",
    "The Unknown": "b01ex00", "Vanitas": "b10ex00", "Vanitas-Ventus": "b63ex00", "Terra-Xehanort": "b50ex00",
    "Braig": "b30ex00", "Dark Hide": "b02ex00", "Hades": "b01he00", "Dark Zack": "b30he00", "Zack": "b40he00",
    "Maleficent": "b01sb00", "Captain Hook": "b01pp00", "Peter Pan": "b20pp00", "Captain Gantu": "b10ls00",
    "Metamorphosis": "b01ls00", "Mad Treant": "b01sw00", "Symphony Master": "b01cd00",
}
SAME_SCRIPT = {"b30he00": "b40he00"}   # It is in the file of the other one.
# What a new name can copy: all of the boss is in its files. The game has code of its own for
# the others, by their name, and a copy would stand still.
COPIED = ("Master Eraqus", "Master Xehanort")

MAPS = {
    "Coliseum": 2, "Arena": 3, "Pinball": 5, "Forest": 8, "Skull Rock": 9, "Audience Chamber": 10,
    "Summit": 12, "Launch Deck": 13, "Ship Exterior": 14,
}
# Those that only have the fight of their boss, who has no other: played as the game has it.
ROOMS = {"Throne Room": 16, "Open Sea": 18, "Stormy Summit": 20}
ROOM_OF = {"b82": 16, "b83": 18, "b81": 20}

SONGS_OF = ("Mimic Master", "Iron Imprisoner I", "Iron Imprisoner II", "Iron Imprisoner III", "Iron Imprisoner IV",
            "Cursed Coach", "Wheel Master", "Trinity Armor", "Hades and Zack", "Armor of Eraqus", "No Heart", "Monstro",
            "Ice Colossus", "Master Eraqus", "Vanitas Remnant", "The Unknown", "Vanitas", "Braig", "Hades", "Dark Zack")
LAST_SONG = 0x1FF

# Whose pictures the list of missions has, besides those above: the ones of the online mod's
# fights, and those of the game's missions by their numbers.
OTHER_FACES = {"Mirror Aqua": "b80ex01", "Sephiroth": "b80ex02"}
FACE_NUMBERS = range(1, 22)
MAP_PICTURES = {2, 3, 5, 8, 9, 10, 12, 13, 14, 16, 17, 18, *range(20, 26)}

# The effects that the online mod brings, KH1's, with many each.
MOD_EFFECTS = {"he00_05", "he00_05b", "he_007", "xa_ex_3000"}

MOST_ROUNDS, MOST_GROUPS, MOST_TOGETHER, MOST_KINDS, MOST_OWN_BOSSES, MOST_EFFECTS = 9, 4, 10, 4, 4, 8
MOST_LETTERS, MOST_NAME, MOST_SCRIPT, MOST_FILE_NAME = 16384, 53, 65536, 60   # In bytes.
# The game has no enemies stronger than those of level 20.
NUMBERS = {"stars": (1, 5), "level": (1, 20), "arena level": (0, 30)}


def everybody():
    """{name: code} of all that a round can have."""
    return {**ENEMIES, **ARENA_BOSSES, **STORY_BOSSES}


def every_map():
    return {**MAPS, **ROOMS}
