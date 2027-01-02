"""Brings FightKit from Mirage Arena Reborn's source, where it is kept: update_fightkit.py <its folder>.
With --check it only says whether both are the same."""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parents[1] / "fightkit"


def files(folder):
    return {path.relative_to(folder).as_posix(): path.read_bytes() for path in folder.rglob("*") if path.suffix in (".py", ".lua")}


def main(source, check=False):
    ours, theirs = files(HERE), files(pathlib.Path(source) / "Tools/FightKit")
    if "fightkit.py" not in theirs:
        sys.exit(f"{source} is not the mod's source: it has no Tools/FightKit")
    changed = sorted(name for name in {*ours, *theirs} if ours.get(name) != theirs.get(name))
    for name in changed if not check else []:
        if name in theirs:
            (HERE / name).parent.mkdir(parents=True, exist_ok=True)
            (HERE / name).write_bytes(theirs[name])
        else:
            (HERE / name).unlink()
    print("The same." if not changed else f"{'Different' if check else 'Changed'}: {', '.join(changed)}")
    return 1 if check and changed else 0


if __name__ == "__main__":
    given = [word for word in sys.argv[1:] if word != "--check"]
    sys.exit(main(given[0], "--check" in sys.argv) if len(given) == 1 else __doc__)
