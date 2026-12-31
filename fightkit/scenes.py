"""The text of a scene, a .scene beside a fight's: what it can say, and what is wrong with one.
The client reads it in the same way (BossScene.h)."""
import re

from gamefiles import Wrong

MOST_FRAMES, SCENES_END = 9000, 15
MOST_LINES, MOST_CAMERAS, MOST_MOVES, MOST_ANIMATIONS, MOST_EFFECTS = 400, 60, 60, 60, 4

# What goes along with a scene, whoever has its cameras.
ALONG = """\
#   60 music                         the song of his round, silent until then
#   60 sound 504881                  a sound of any bank that is loaded: bank * 1024 + sound
#   60 white 20                      all white, and back in 20 frames
#   60 spawn dark_flame 0 1 0        an effect of the fight's "effects:" line, so far from the boss:
#                                    to his left, up and in front of him. It turns with him
#   90 end dark_flame                no more of it comes, and what there is goes out; "90 drop
#                                    dark_flame" takes it away at once
#   60 over dark_flame 0.35          nobody within the last 0.65 of its distance covers it
#   60 room dark_flame 0 0 5         one that stays for the fight
#   effects he_007 he00_05b          files of kh1fx with many effects. Then those five say the number
#                                    of one instead of a name: "room", of the second file; the rest,
#                                    of the first
"""

# Of a boss with a scene in his files.
FILE_HELP = """\
# The scene that presents {name}: how long it is and where he stands in it, then what goes
# along with it, by frame, 30 a second. All that a line can be:
#   hidden                           he is not seen until it starts
#   faces players                    which way he looks, and all of it with him: at the players,
#                                    or 90, that way: 0 is the map's z, 90 its x. Without it, at
#                                    the players; but as it was made if he is where it was made
""" + ALONG + """\
# With cameras of your own ("0 camera boss ...") the scene of his files is not used, and
# "stands" goes away: fightkit.py scene writes one like that.
"""

# Of anybody else.
OWN_HELP = """\
# The scene that presents {name}. A line starts with its frame, 30 a second.
#
#   scene 240                        how long it is
#   faces 90                         which way the boss looks: 0 is the map's z, 90 its x.
#                                    Without it he looks at the players, wherever they are
#   0 camera boss 0 1.2 4 sees 0 1.4 0 angle 45 tilt 0
#                                    a camera: where it is and what it sees, until the next
#                                    one. In metres from the boss: x to the left (his), y up,
#                                    z in front of him. The angle is how much it takes in, from
#                                    top to bottom; the tilt, how much it leans
#   0 camera player ...              the same from the player: each one sees their own
#   0 camera map ...                 a place of the map
#   90 moves 1 1.2 3                 the same camera, which has gone on to there by that frame;
#                                    "sees", "angle" and "tilt" may follow, or stay as they were
{acts}\
""" + ALONG + """\
#
# The first camera is at frame 0. After the scene the game goes back to the player by itself.
"""
ACTS = """\
#   hidden                           nobody sees him before the scene
#   hidden 60                        nor in it until that frame: all of him at once, which a
#                                    "60 white 20" covers
#   60 plays combo                   he does it: a name of his motions, or a number like 300. He
#                                    stays in his place; "60 plays combo moving" lets him go
#                                    where it takes him, the players too
"""
EXAMPLE = """
scene 240
  0 camera boss 1.5 0.3 2.5 sees 0 1.5 0 angle 40    # From below, up to his face.
 90 moves 0.8 1.6 1.8 sees 0 1.6 0
 91 camera boss -4 2 5 sees 0 1.2 0 angle 45         # From afar, coming nearer.
180 moves -2 1.4 3.5 sees 0 1.3 0
181 camera player 0.8 1.8 -2.5 sees 0 1 6 angle 55   # Over each player's shoulder.
 91 music
"""

NOT_KNOWN = "it is not something a scene has"
CAMERA = 'it is "camera boss x y z sees x y z" (or player, or map), and after that "angle 45", "tilt 0"'
MOVES = 'it is "moves x y z", and after that "sees x y z", "angle 45", "tilt 0"'
PLAYS = ('it is "plays" and the name of an animation, or its number; and "moving" after it, if he goes '
         'where it takes him')
NAMED = ("spawn", "room", "over", "end", "drop")   # An effect by its name, or by its number in a file.
# How many numbers follow the first, and how many files of effects the scene has to have for it.
CUES = {"spawn": (3, 1), "room": (3, 2), "show": (3, 1), "over": (1, 1), "end": (0, 1), "drop": (0, 1),
        "hide": (0, 1), "white": (0, 0), "sound": (0, 0), "music": (0, 0)}


def is_number(word):
    return re.fullmatch(r"-?(\d+\.?\d*|\.\d+)", word, re.A) is not None and len(word.lstrip("-")) <= 12


def whole(word, most):
    """The number, or None."""
    return int(word) if re.fullmatch(r"\d+", word, re.A) and int(word) <= most else None


class Scene:
    """frames, hidden, cameras, plays: what a text has. Wrong says what it has that it cannot."""

    def __init__(self, text):
        self.frames, self.hidden, self.stands, self.effects = 0, False, False, []
        self.cameras, self.plays, self.cues = [], [], []   # A camera: the frames of its places.
        for number, line in enumerate(text.split("\n"), 1):
            words = [word for word in re.split(r"[ \t\r]+", line.split("#")[0]) if word]
            if words:
                try:
                    self.read(words)
                except Wrong as wrong:
                    raise Wrong(f"line {number}: {wrong}") from None
        for wrong, why in (
                (not self.frames, "it does not say how long it is (scene 300)"),
                (self.plays and not self.cameras, '"plays" goes with cameras of its own'),
                (self.cameras and self.cameras[-1][0] >= self.frames, "its last camera starts after its end"),
                (self.cameras and self.frames + SCENES_END > MOST_FRAMES, "it is too long"),
                (self.cameras and self.stands, '"stands" is for the cameras of a file: in these he is at 0 0 0')):
            if wrong:
                raise Wrong(why)

    def need(self, right, why=NOT_KNOWN):
        if not right:
            raise Wrong(why)

    def read(self, words):
        about = getattr(self, f"about_{words[0]}", None)
        if not "0" <= words[0][0] <= "9":
            self.need(about)
            return about(words[1:])
        frame = whole(words[0], MOST_FRAMES)
        self.need(frame is not None and len(words) > 1)
        timed = getattr(self, f"at_{words[1]}", None)
        return timed(frame, words[2:]) if timed else self.cue(frame, words[1], words[2:])

    def about_scene(self, words):
        self.need(len(words) == 1)
        self.frames = whole(words[0], MOST_FRAMES)
        self.need(self.frames)

    def about_stands(self, words):
        self.need(len(words) in (3, 4) and all(map(is_number, words)))
        self.stands = any(float(word) for word in words[:3])

    def about_faces(self, words):
        self.need(len(words) == 1 and (words[0] == "players" or is_number(words[0])))

    def about_hidden(self, words):
        self.need(not words or (len(words) == 1 and whole(words[0], MOST_FRAMES) is not None))
        self.hidden = True

    def about_effects(self, words):
        self.need(not self.cues, "it goes before the frames")
        self.effects += words
        self.need(words and len(self.effects) <= MOST_EFFECTS and
                  all(re.fullmatch(r"[a-z0-9_]{1,24}", word) for word in words))

    def named(self, word):
        """Whether it is the name of an effect."""
        if not re.fullmatch(r"[a-z][a-z0-9_]{0,23}", word):
            return False
        if word not in self.effects:
            if len(self.effects) == MOST_EFFECTS:
                return False
            self.effects.append(word)
        return True

    def view(self, words, why):
        """x y z sees x y z angle 45 tilt 0."""
        self.need(len(words) >= 3 and all(map(is_number, words[:3])), why)
        words = words[3:]
        while words:
            count = {"sees": 3, "angle": 1, "tilt": 1}.get(words[0])
            self.need(count and len(words) > count and all(map(is_number, words[1:count + 1])), why)
            self.need(words[0] != "angle" or 1 <= float(words[1]) <= 170, why)
            words = words[count + 1:]

    def at_camera(self, frame, words):
        self.need(len(words) >= 5 and words[0] in ("boss", "player", "map") and words[4] == "sees", CAMERA)
        self.view(words[1:], CAMERA)
        self.need(self.cameras or not frame, "the first camera is at frame 0")
        # The one above may arrive where it goes just as this one starts.
        self.need(not self.cameras or (frame > self.cameras[-1][0] and frame >= self.cameras[-1][-1]),
                  "its frame is not after the camera above")
        self.need(len(self.cameras) < MOST_CAMERAS, "it has too many cameras")
        self.cameras.append([frame])

    def at_moves(self, frame, words):
        self.need(self.cameras, "a camera goes before it")
        self.view(words, MOVES)
        self.need(frame > self.cameras[-1][-1], "its frame is not after the camera above")
        self.need(len(self.cameras[-1]) < MOST_MOVES, "its camera has too many moves")
        self.cameras[-1].append(frame)

    def at_plays(self, frame, words):
        self.need(len(words) == 1 + (words[1:] == ["moving"]) and
                  re.fullmatch(r"[A-Za-z0-9_]{1,24}", words[0]), PLAYS)
        self.need(len(self.plays) < MOST_ANIMATIONS, "it has too many animations")
        self.need(not self.plays or frame > self.plays[-1][0], "its frame is not after the animation above")
        self.plays.append((frame, words[0]))

    def cue(self, frame, what, words):
        self.need(what in CUES)
        places, effects = CUES[what]
        if what != "music" or words:
            self.need(len(words) == 1 + places and all(map(is_number, words[1:])))
            if what not in NAMED or not self.named(words[0]):
                self.need(len(self.effects) >= effects and whole(words[0], 1 << 20) is not None)
        self.need(len(self.cues) < MOST_LINES, "it has too many lines")
        self.need(not self.cues or frame >= self.cues[-1], "its frame is before the one above")
        self.cues.append(frame)
