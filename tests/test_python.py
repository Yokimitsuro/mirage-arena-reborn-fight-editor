"""That nothing here needs a Python newer than the one the guide asks for, 3.8."""
import ast
import pathlib
import unittest

HERE = pathlib.Path(__file__).resolve().parents[1]
OLDEST = (3, 8)
LATER = {"removesuffix", "removeprefix", "is_relative_to", "with_stem", "hardlink_to", "file_digest", "pairwise", "batched"}
LATER_OPTIONS = {"write_text": "newline", "read_text": "newline", "zip": "strict", "dataclass": "slots", "rmtree": "onexc"}


class ItsPython(unittest.TestCase):
    def test_an_old_one_is_enough(self):
        files = [HERE / "editor.py", *HERE.glob("desk/*.py"), *HERE.glob("fightkit/*.py"), *HERE.glob("tools/*.py")]
        self.assertGreater(len(files), 20)
        for path in files:
            for node in ast.walk(ast.parse(path.read_text("utf-8"), str(path), feature_version=OLDEST)):
                where = f"{path.name}, line {getattr(node, 'lineno', 0)}"
                if isinstance(node, ast.Attribute):
                    self.assertNotIn(node.attr, LATER, where)
                elif isinstance(node, ast.Call):
                    called = getattr(node.func, "attr", getattr(node.func, "id", ""))
                    self.assertNotIn(LATER_OPTIONS.get(called, "none"), [given.arg for given in node.keywords], where)


if __name__ == "__main__":
    unittest.main()
