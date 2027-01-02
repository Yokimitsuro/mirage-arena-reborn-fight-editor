"""How a text of a fight is written: a line is "word: value", and what goes after a # is for who reads it."""
import re

import pictures
from arena import MOST_FILE_NAME
from gamefiles import Wrong

NAME_LANGUAGES = ("ja", "en", "fr", "it", "de", "es")
# The letters of the game's texts besides ASCII and the Japanese ones, and what is written as another.
LETTERS = set("ÀÁÂÄÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖŒÙÚÛÜßàáâäæçèéêëìíîïñòóôõöùúûüœ¿¡‚„—«»" "‘’“”–…")
KINDS = ("boss", "enemy", "map")      # What has a name of the mod's and files with a code.
NOT_NAMES = ("boss music", pictures.FACE, pictures.PLACE)   # They start as the lines that name somebody.


def text_of(path):
    try:
        return path.read_bytes().decode("utf-8-sig")
    except UnicodeDecodeError:
        raise Wrong(f"{path.name}: it has letters that are not UTF-8: save it again in that way") from None


def key_and_value(line):
    """A line of a text: its words before the colon, in small letters, and what goes after."""
    key, colon, value = line.split("#")[0].partition(":")
    return (plain(key), value.strip()) if colon else (None, None)


def named(key):
    """("boss", "dark eraqus") of a line that gives a name to files of the mod's."""
    kind, _, name = (key or "").partition(" ")
    return (kind, name) if kind in KINDS and name and key not in NOT_NAMES else (None, None)


# ---- names

def plain(name):
    return " ".join(name.lower().split())


def lookup(table):
    """{name or code, in small letters: code}"""
    return {**{plain(name): code for name, code in table.items()}, **{str(code): code for code in table.values()}}


def file_name(name, ending):
    return plain(name).replace(" ", "_") + ending


def file_beside(name, ending):
    """Whether a file beside a text can be called so."""
    return name.lower().endswith(ending) and len(ending) < len(name.encode()) <= MOST_FILE_NAME \
        and not re.search(r'[/\\:*?"<>|]', name)


def letter_known(letter):
    """Whether the game can write it."""
    if letter < "\x7F" or letter in LETTERS:
        return True
    try:
        return len(letter.encode("cp932")) == 2
    except UnicodeEncodeError:
        return False
