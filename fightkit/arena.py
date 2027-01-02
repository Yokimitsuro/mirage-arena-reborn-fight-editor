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
    "The Unknown": "b01ex00", "Vanitas": "b10ex00", "Final Vanitas": "b11ex00", "Vanitas-Ventus": "b63ex00",
    "Terra-Xehanort": "b50ex00", "Terra-Xehanort II": "b51ex00", "Terra-Xehanort III": "b52ex00",
    "Braig": "b30ex00", "Dark Hide": "b02ex00", "Hades": "b01he00", "Dark Zack": "b30he00", "Zack": "b40he00",
    "Maleficent": "b01sb00", "Captain Hook": "b01pp00", "Peter Pan": "b20pp00", "Captain Gantu": "b10ls00",
    "Metamorphosis": "b01ls00", "Mad Treant": "b01sw00", "Symphony Master": "b01cd00",
    "Dragon": "b03sb00", "Spirit of the Magic Mirror": "b10sw00", "Lucifer": "b20cd00", "Experiment 221": "b20ls00",
    "The Crocodile": "b02pp00",
}
# It is in the file of the other one, or says the same.
SAME_SCRIPT = {"b30he00": "b40he00", "b51ex00": "b50ex00"}
# Those whose script keeps what it knows of its own copies in one place for all of them.
COPY_THEMSELVES = {"b01ex00", "b02ex00"}
# And those that the story has alone in their rooms, who take all of it.
ONCE_IN_A_ROUND = {*COPY_THEMSELVES, "b03sb00", "b10sw00", "b20cd00", "b20ls00", "b02pp00"}
# It swims round its captain and bites whoever falls to the water: nobody has to beat it, or can.
CROCODILE, ITS_CAPTAIN = "b02pp00", "b01pp00"
# What a new name can copy: all of the boss is in its files. The game has code of its own for
# the others, by their name, and a copy would stand still.
COPIED = ("Master Eraqus", "Master Xehanort")
# The first three are made by the game's program, and a copy of theirs would be nobody. The Prize Pod is of a form that
# only the Arena asks for.
NOT_COPIED = ("Flood", "Archraven", "Sonic Blaster", "Prize Pod")
COPIED_ENEMIES = {name: f"{code[:3]}ex00" for name, code in ENEMIES.items() if name not in NOT_COPIED}
FLYING = {"Red Hot Chili", "Vile Phial", "Blue Sea Salt", "Yellow Mustard", "Axe Flapper", "Jellyshade"}

MAPS = {
    "Coliseum": 2, "Arena": 3, "Pinball": 5, "Forest": 8, "Skull Rock": 9, "Audience Chamber": 10,
    "Summit": 12, "Launch Deck": 13, "Ship Exterior": 14,
}
# Where the story has the fights of those who know their walls or their furniture, and can be nowhere else. A fight
# has them as the others: with its rounds, and with more enemies.
STORY_ROOMS = {"Forbidden Mountain": 101, "Inside the Mirror": 102, "Wardrobe Room": 103, "Containment Pod": 104,
    "Cove": 105}
STORY_ROOM_FILES = {101: "sb10", 102: "sw09", 103: "cd13", 104: "ls06", 105: "pp01"}
# Those that only have the fight of their boss, who has no other: played as the game has it.
ROOMS = {"Throne Room": 16, "Open Sea": 18, "Stormy Summit": 20}
# The only map where each of these can be.
ROOM_OF = {"b82": 16, "b83": 18, "b81": 20, "b03sb00": 101, "b10sw00": 102, "b20cd00": 103, "b20ls00": 104,
    "b02pp00": 105}

LAST_SONG = 0x1FF
SONGS = {       # By their titles, and by where they are heard.
    "Worlds": {"Bibbidi-Bobbidi-Boo": 1, "Castle Escapade": 2, "The Silent Forest": 3,
        "The Rustling Forest": 4, "The Promised Beginning": 5, "Future Masters": 6, "The Secret Whispers": 7,
        "Risky Romp": 8, "Radiant Garden": 9, "Black Garden": 10, "Mickey Mouse March": 11,
        "Up Down Adventure": 12, "Daydream upon Neverland": 13, "Neverland's Scherzo": 14,
        "Olympus Coliseum": 15, "Olympus Coliseum Battle": 16, "Hau'oli, Hau'oli": 17, "Makaukau?": 18,
        "Magical Mystery": 19, "Working Together": 20, "Keyblade Graveyard Horizon": 21, "Ice Cream Beat": 22,
        "Dearly Dreams": 23},
    "Bosses": {"The Tumbling": 40, "Unforgettable": 41, "Vim and Vigor": 42, "The Encounter": 43,
        "Enter the Darkness": 44, "Black Powder": 45, "Unbreakable Chains": 46, "Dismiss": 47,
        "Extreme Encounters": 48, "Destiny's Force": 49, "Rowdy Rumble": 110, "Shrouding Dark Cloud": 111,
        "Rage Awakened -The Origin-": 112, "Enter the Void": 115, "The Unknown": 122, "No Heart": 127,
        "Armor of Eraqus": 128, "Dark Hide": 129, "Monstro": 130},
    "Characters": {"Terra": 60, "Aqua": 61, "Ventus": 62, "Kairi": 63, "Hero or Heel?": 66,
        "Villains of a Sort": 67, "Xehanort": 68, "Organization XIII": 69},
    "Scenes": {"Innocent Times": 30, "Cheers for the Brave": 31, "Peaceful Hearts": 32, "Shaded Truths": 33,
        "Tears of the Light": 34, "Tension": 35, "Dive into the Heart -Destati-": 36, "Darkness": 37,
        "Eternal Moments": 38, "The Key of Light": 70, "The Key of Darkness": 71, "The Key": 72,
        "Destiny's Union": 73, "A Date with Fate": 74},
    "Other places": {"Dearly Beloved": 50, "The Worlds": 51, "It's a Small World": 100,
        "Dessert Paradise": 101, "Fresh Fruits Balls": 103, "Dice and Shine": 104, "Go! Go! Rumble Racer": 106,
        "Big Race": 114, "Destiny Islands": 119, "Realm of Darkness": 125, "Realm of Darkness Battle": 126},
}
# The bosses of each song, by its number. And the other way round.
BOSSES_OF = {
    40: ("b40", "b50", "b01ls00", "b01cd00"), 41: ("b01", "b10", "b11", "b12", "b13", "b71"),
    42: ("b80", "b20pp00", "b01sw00", "b10sw00", "b20ls00"),
    43: ("b90", "b01sb00", "b01pp00", "b10ls00", "b03sb00"), 44: ("b10ex00",),
    45: ("b40ex00", "b30ex00"), 46: ("b11ex00",), 47: ("b51ex00", "b52ex00"),
    48: ("b30he00", "b40he00"), 49: ("b01he00",), 60: ("b20ex00",), 72: ("b63ex00",), 110: ("b20cd00",),
    112: ("b50ex00",), 115: ("b12ex00",), 122: ("b01ex00",), 127: ("b82",), 128: ("b81",), 129: ("b02ex00",),
    130: ("b83",),
}
SONG_OF = {code: number for number, codes in BOSSES_OF.items() for code in codes}

# The bosses that come in with a scene by themselves: all but Hades and Zack together, and the Crocodile. Three of the story have
# the one of their fight in the online mod; the rest, the story's (story.py), without the plate with the name.
PRESENTED = {*STORY_BOSSES.values(), *ARENA_BOSSES.values()} - {"b80", CROCODILE}

# Whose pictures the list of missions has, besides those above: the ones of the online mod's
# fights, and those of the game's missions by their numbers.
OTHER_FACES = {"Mirror Aqua": "b80ex01", "Sephiroth": "b80ex02"}
FACE_NUMBERS = range(1, 22)
MAP_PICTURES = {2, 3, 5, 8, 9, 10, 12, 13, 14, 16, 17, 18, *range(20, 26), *STORY_ROOM_FILES}

# The effects that the online mod brings, KH1's, with many each.
MOD_EFFECTS = {"he00_05", "he00_05b", "he_007", "xa_ex_3000"}

MOST_ROUNDS, MOST_GROUPS, MOST_TOGETHER, MOST_KINDS = 9, 4, 10, 4
MOST_OWN_FIGHTERS, MOST_EFFECTS, MOST_OWN_SONGS = 4, 8, 8
MOST_LETTERS, MOST_NAME, MOST_SCRIPT, MOST_FILE_NAME = 16384, 53, 65536, 60   # In bytes.
# The game has no enemies stronger than those of level 20.
NUMBERS = {"stars": (1, 5), "level": (1, 20), "arena level": (0, 30)}


def everybody():
    """{name: code} of all that a round can have."""
    return {**ENEMIES, **ARENA_BOSSES, **STORY_BOSSES}


def every_map():
    return {**MAPS, **STORY_ROOMS, **ROOMS}


def map_file(number):
    """What its files start with: vs08, sb10."""
    return STORY_ROOM_FILES.get(number, f"vs{number:02d}")


def every_song():
    return {title: number for songs in SONGS.values() for title, number in songs.items()}
