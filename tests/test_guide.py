"""The guides of docs, in both languages: that they say every word there is, that what they say is so, and that the
examples make a mod."""
import contextlib
import io
import pathlib
import re
import shutil
import sys
import tempfile
import unittest

HERE = pathlib.Path(__file__).resolve().parents[1]
sys.path[:0] = [str(HERE), str(HERE / "fightkit"), str(HERE / "tools")]

import arena                                       # noqa: E402  (after saying where they are)
import effects                                     # noqa: E402
import fight                                       # noqa: E402
import pieces                                      # noqa: E402
import scenes                                      # noqa: E402
import texts                                       # noqa: E402
import walls                                       # noqa: E402
import write_names                                 # noqa: E402
from finish import finish                          # noqa: E402
from fightkit import commands                      # noqa: E402
from mod import Mod                                # noqa: E402

DOCS, EXAMPLES = HERE / "docs", HERE / "examples"
IN_BOTH = (("guide.md", "guia.md"), ("from-scratch.md", "desde-cero.md"))
CODE = re.compile(r"(?ms)^( *)```\w*\n(.*?)^\1```")


def text(name):
    return (DOCS / name).read_text("utf-8")


def words_of(help_text, pattern):
    return set(re.findall(pattern, help_text))


def script_words():
    """What a script can say: the words of the list beside it, and all that a shot, a blast and an effect take."""
    page = (HERE / "web/words/moves.js").read_text("utf-8")
    found = {f"me:{word}" for word in re.findall(r"\bme:(\w+)", page)} | {f"boss.{word}" for word in re.findall(r"\bboss\.(\w+)", page)}
    for file, name in (("attacks", "SHOT"), ("attacks", "BLAST"), ("effects", "OWN")):
        options = re.search(rf"(?s)local {name} = \{{(.*?)\}}", (HERE / f"fightkit/lua/me/{file}.lua").read_text("utf-8"))[1]
        found |= set(re.findall(r"(\w+) = ", options))
    own = re.findall(r"(?m)^function Own:(\w+)", (HERE / "fightkit/lua/me/effects.lua").read_text("utf-8"))
    return found | {f"flame:{word}" for word in own} | {"farther_than", "closer_than", "starts_with", "weight", "hit.strong"}


def command_words():
    actions = [action for action in commands()._actions if hasattr(action, "choices") and action.choices]
    found = {f"fightkit.py {name}" for name in actions[0].choices}
    for made in actions[0].choices.values():
        found |= {option for action in made._actions for option in action.option_strings if option.startswith("--")}
    return found - {"--help"}


def anchors(page):
    """The ones that GitHub gives to its titles."""
    titles = re.findall(r"(?m)^#+ (.+)$", CODE.sub("", page))
    return {re.sub(r"[^\w\- ]", "", title.lower()).replace(" ", "-") for title in titles}


class TheGuides(unittest.TestCase):
    def test_every_word_is_in_them(self):
        needed = {
            "a fight": {*fight.ADDED, *fight.OF_A_ROUND, *arena.NUMBERS, *texts.NOT_NAMES, *fight.NEEDED, "music", "scene", "script",
                        "song", "effects", "walls", *texts.NAME_LANGUAGES},
            "a scene": words_of(scenes.OWN_HELP + scenes.ACTS + scenes.ALONG, r"(?m)^#   (?:\d+ )?([a-z]+)"),
            "an effect": words_of(effects.HELP, r"(?m)^#   (\w+):"),
            "the walls": words_of(walls.HELP, r"(?m)^#   (\w+):"),
            "what a boss loads": set(pieces.LOADS),
            "a script": script_words(),
            "the command line": command_words(),
        }
        for pages in zip(*IN_BOTH):
            # Only what is written as code counts: many of these are words of every day.
            whole = "\n".join(map(text, pages))
            code = "\n".join([found[1] for found in CODE.findall(whole)] + re.findall(r"`([^`\n]+)`", CODE.sub("", whole)))
            for what, words in needed.items():
                self.assertGreater(len(words), 3, what)
                missing = sorted(word for word in words if not re.search(rf"(?<![\w-]){re.escape(word)}(?![\w-])", code))
                self.assertEqual(missing, [], f"{pages[0]}: {what}")

    def test_both_show_the_same(self):
        def code(name):
            """Without the notes, which are in the language of each."""
            return [re.sub(r"(?m)\s*(#|--\s|\.\.\. |   +[^\W\d]).*$", "", block) for _, block in CODE.findall(text(name))]
        for english, spanish in IN_BOTH:
            self.assertEqual(code(english), code(spanish))
            rows = [re.findall(r"(?m)^\|", CODE.sub("", text(name))) for name in (english, spanish)]
            self.assertEqual(len(rows[0]), len(rows[1]), english)
            titles = [re.findall(r"(?m)^(#+) ", CODE.sub("", text(name))) for name in (english, spanish)]
            self.assertEqual(titles[0], titles[1])

    def test_the_names_are_those_of_now(self):
        self.assertEqual(text("names.md"), write_names.text(), "python tools/write_names.py")

    def test_the_links_go_somewhere(self):
        pages = [*DOCS.glob("*.md"), EXAMPLES / "README.md", HERE / "README.md"]
        for page in pages:
            for link in re.findall(r"\]\(([^)\s]+)\)", CODE.sub("", page.read_text("utf-8"))):
                if link.startswith("http"):
                    continue
                name, _, title = link.partition("#")
                target = (page.parent / name).resolve() if name else page
                self.assertTrue(target.exists(), f"{page.name}: {link}")
                if title:
                    self.assertIn(title, anchors(target.read_text("utf-8")), f"{page.name}: {link}")


class TheExamples(unittest.TestCase):
    def setUp(self):
        self.folder = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.folder)

    def finished(self, folder):
        said = io.StringIO()
        with contextlib.redirect_stdout(said):
            finish(Mod(folder))
        return said.getvalue()

    def test_they_make_a_mod(self):
        for name in ("first-fight", "own-way", "own-effects"):
            shutil.copytree(EXAMPLES / name, self.folder / name)
            self.finished(self.folder / name)
            self.assertTrue((self.folder / name / "mod.yml").is_file(), name)

    def test_the_one_from_scratch(self):
        """All of it but his files, which are made of the game's."""
        target = self.folder / "from-scratch"
        shutil.copytree(EXAMPLES / "from-scratch", target)
        mod = Mod(target)
        mod.add("boss", "Void Knight", "b16ex00")       # As fightkit.py boss does.
        found = fight.Fight(mod, target / "assets/fights/void.txt")
        self.assertEqual((found.brought, found.scripts, found.effects),
                         (["b16ex00"], [("b16ex00", "void_knight.lua")], ["slash"]))

    def test_the_first_one_of_the_guide(self):
        first = next(block for _, block in CODE.findall(text("guide.md")) if "name: Night Watch" in block)
        path = self.folder / "assets/fights/my_fight.txt"
        path.parent.mkdir(parents=True)
        path.write_text(re.sub(r"(?m)^ +", "", first), "utf-8")
        self.assertIn("my_fight.txt: only what the Arena has", self.finished(self.folder))

    def test_nothing_in_them_is_the_games(self):
        endings = {path.suffix for path in EXAMPLES.rglob("*") if path.is_file()}
        self.assertEqual(endings, {".md", ".txt", ".lua", ".scene", ".effect", ".walls", ".png"})


if __name__ == "__main__":
    unittest.main()
