"""What the page can ask for: each public method of Desk is one thing, and its arguments are the page's."""
import pathlib

from gamefiles import Wrong, need

from . import computer, platforms
from .checks import check, problem
from .game import Game
from .project import Project
from .settings import Settings
from .tables import tables


class Desk:
    def __init__(self, settings=None):
        self.settings = settings or Settings()
        self.game = Game(self.settings)
        self.project = None

    @property
    def assets(self):
        return self.project.folder / "assets" if self.project else None

    def open_one(self):
        need(self.project, "no mod is open")
        return self.project

    # ---- the editor

    def start(self):
        recent = [folder for folder in self.settings.get("recent", []) if pathlib.Path(folder).is_dir()]
        return {"tables": tables(), "recent": recent, "language": self.settings.get("language"),
                "data": self.settings.get("data", ""), "game": self.settings.get("game", ""), "hasGame": bool(self.game.data),
                "worlds": self.game.maps()}

    def language(self, code):
        self.settings.set(language=str(code)[:5])

    def set_game(self, data, packages):
        self.game.set(data.strip(), packages.strip())
        return self.start()

    def ask_folder(self, title):
        return computer.choose_folder(title)

    def places(self, map):
        """Where everybody starts in a map."""
        return self.game.places(map, self.assets)

    # ---- the mod

    def open(self, folder):
        project = Project(folder)
        need(project.folder.is_dir(), f"{folder} is not there")
        self.project = project
        self.settings.opened(str(project.folder))
        return self.contents()

    def new_mod(self, folder, title, author, description):
        project = Project(folder)
        need(not project.yml.exists(), f"{folder} has a mod already: open it")
        project.fights.mkdir(parents=True, exist_ok=True)
        project.write_head({"title": title, "originalAuthor": author, "description": description})
        return self.open(folder)

    def contents(self):
        return self.open_one().contents()

    def head(self, title, author, description):
        self.open_one().write_head({"title": title, "originalAuthor": author, "description": description})

    def save(self, texts):
        for name, text in texts.items():
            self.open_one().save(name, text)
        return self.check()

    def check(self):
        return check(self.open_one())

    def rename(self, old, new):
        self.open_one().rename(old, new)
        return self.contents()

    def remove(self, name):
        self.open_one().remove(name)
        return self.contents()

    def new(self, kind, name, **more):
        file = self.open_one().new(kind, name, self.game, **more)
        return {"file": file, "contents": self.contents()}

    # ---- the mod made

    def platforms(self):
        return platforms.platforms(self.open_one())

    def finish(self):
        """All of it: checked, written for the four platforms and packed."""
        project, wrong = self.open_one(), self.check()
        if wrong:
            return {"wrong": wrong}
        try:
            result = platforms.finish(project)
        except Wrong as why:
            return {"wrong": [problem(why)]}
        return {**result, "package": platforms.pack(project), "contents": self.contents()}

    def show_package(self):
        computer.show_folder(self.open_one().folder)
