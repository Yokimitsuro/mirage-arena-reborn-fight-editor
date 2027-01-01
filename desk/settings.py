"""What the editor remembers: the language, where the game's files are and the last mods."""
import json

from . import ROOT

SETTINGS = ROOT / "settings.json"
MOST_RECENT = 12


class Settings:
    def __init__(self, path=SETTINGS):
        self.path = path
        try:
            self.kept = json.loads(path.read_text("utf-8"))
        except (OSError, ValueError):
            self.kept = {}

    def get(self, key, other=None):
        return self.kept.get(key, other)

    def set(self, **given):
        self.kept.update(given)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(self.kept, indent=2, ensure_ascii=False), encoding="utf-8", newline="\n")

    def opened(self, folder):
        recent = [folder] + [one for one in self.get("recent", []) if one != folder]
        self.set(recent=recent[:MOST_RECENT])
