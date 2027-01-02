"""Makes dist/Mirage-Arena-Fight-Editor.exe, which has the editor and the Python that runs this inside.
It needs Windows, a Python from python.org and Rust (https://rustup.rs).
With --offline it downloads nothing: what windows/Cargo.toml asks for has to be there already."""
import io
import json
import os
import pathlib
import py_compile
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
WINDOWS, DIST = ROOT / "windows", ROOT / "dist"
NAME = "Mirage-Arena-Fight-Editor.exe"
TARGET = "x86_64-pc-windows-msvc"

EDITOR = ["editor.py", "LICENSE", "desk/**/*.py", "fightkit/*.py", "fightkit/**/*.lua", "web/**/*"]

PYTHON = pathlib.Path(sys.base_prefix)
SHORT = f"python{sys.version_info.major}{sys.version_info.minor}"
PROGRAMS = ["pythonw.exe", f"{SHORT}.dll", "vcruntime140.dll", "vcruntime140_1.dll", "LICENSE.txt"]
EXTENSIONS = ["_queue.pyd", "_socket.pyd", "select.pyd", "unicodedata.pyd"]
# Of its library, what an editor without a console, tests or windows of its own never asks for.
NOT_NEEDED = {
    "__phello__", "__pycache__", "_pyrepl", "asyncio", "concurrent", "ctypes", "curses", "dbm", "ensurepip", "idlelib",
    "multiprocessing", "pydoc_data", "site-packages", "sqlite3", "test", "tkinter", "turtledemo", "unittest", "venv",
    "wsgiref", "xmlrpc", "zoneinfo", "turtle.py", "doctest.py", "pdb.py", "pydoc.py",
}
# Where it looks for what it imports, and nowhere else: not even in another Python of the computer.
PATHS = f"{SHORT}.zip\n.\n..\\editor\n"

LICENSES = "LICEN[SC]E*", "COPYING*", "NOTICE*"


def library(folder):
    """Python's own library, compiled."""
    packed, source = io.BytesIO(), PYTHON / "Lib"
    with zipfile.ZipFile(packed, "w") as library:          # (The one that it goes in makes it smaller.)
        for path in sorted(source.rglob("*.py")):
            name = path.relative_to(source)
            if NOT_NEEDED.isdisjoint(name.parts):
                compiled = folder / "one.pyc"
                py_compile.compile(path, compiled, name.as_posix(), doraise=True, optimize=2,
                                   invalidation_mode=py_compile.PycInvalidationMode.UNCHECKED_HASH)
                add(library, name.with_suffix(".pyc").as_posix(), compiled.read_bytes())
    return packed.getvalue()


def add(package, name, data):
    """With no date, so that the same makes the same."""
    package.writestr(zipfile.ZipInfo(name), data, package.compression, 9)


def licenses():
    """Those of what the program is built with. windows/licenses has the ones that do not come with it."""
    tree = cargo("tree", "--target", TARGET, "--edges", "normal", "--prefix", "none", "--format", "{p}", output=True)
    used = {tuple(line.split()[:2]) for line in tree.splitlines() if line.strip()}
    about = json.loads(cargo("metadata", "--format-version", "1", "--filter-platform", TARGET, output=True))
    rule = "=" * 80
    said = ["Mirage Arena Fight Editor has these inside. Python's own license is in python/LICENSE.txt.\n"]
    said += [f"{rule}\n{path.read_text('utf-8')}" for path in sorted((WINDOWS / "licenses").glob("*.txt"))]
    for one in sorted(about["packages"], key=lambda one: one["name"]):
        if (one["name"], f"v{one['version']}") in used and one["source"]:
            folder = pathlib.Path(one["manifest_path"]).parent
            files = sorted({path for pattern in LICENSES for path in folder.glob(pattern) if path.is_file()})
            texts = [path.read_text("utf-8", "replace").strip() for path in files]
            by = ", ".join(one["authors"]) or one["repository"] or ""
            said.append("\n\n".join([f"{rule}\n{one['name']} {one['version']} ({one['license']}) {by}".rstrip(), *texts]) + "\n")
    return "\n".join(said)


def package(where):
    with zipfile.ZipFile(where, "w", zipfile.ZIP_DEFLATED) as package, tempfile.TemporaryDirectory() as folder:
        for name in PROGRAMS:
            add(package, f"python/{name}", (PYTHON / name).read_bytes())
        for name in EXTENSIONS:
            add(package, f"python/{name}", (PYTHON / "DLLs" / name).read_bytes())
        add(package, f"python/{SHORT}.zip", library(pathlib.Path(folder)))
        add(package, f"python/{SHORT}._pth", PATHS)
        add(package, "licenses.txt", licenses())
        for path in sorted({path for pattern in EDITOR for path in ROOT.glob(pattern) if path.is_file()}):
            add(package, f"editor/{path.relative_to(ROOT).as_posix()}", path.read_bytes())


def cargo(*given, output=False):
    offline = ["--offline"] if "--offline" in sys.argv else []
    done = subprocess.run(["cargo", *given, *offline], cwd=WINDOWS, check=True, encoding="utf-8",
                          stdout=subprocess.PIPE if output else None)
    return done.stdout


def nameless():
    """What the compiler writes of where everything was, without the folders of who builds it."""
    folders = {pathlib.Path.home(): "home", ROOT: "editor"}
    return "\x1f".join(f"--remap-path-prefix={folder}={name}" for folder, name in folders.items())


def main():
    if sys.platform != "win32" or not (PYTHON / "pythonw.exe").is_file():
        sys.exit(__doc__)
    DIST.mkdir(exist_ok=True)
    os.environ.update(PACKAGE=str(DIST / "package.zip"), CARGO_ENCODED_RUSTFLAGS=nameless())
    package(DIST / "package.zip")
    cargo("build", "--release", "--target", TARGET)
    shutil.copyfile(WINDOWS / "target" / TARGET / "release" / NAME, DIST / NAME)
    print(f"{DIST / NAME}: {(DIST / NAME).stat().st_size / (1 << 20):.1f} MB")


if __name__ == "__main__":
    main()
