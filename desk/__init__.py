"""What the page of the editor asks for: the files of a mod, the game's, and FightKit's work."""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "fightkit"))     # Its modules are found by their own names, as from its command line.
