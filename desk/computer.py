"""The computer's own windows: the one for choosing a folder, and the one that shows what is in it."""
import subprocess
import sys

MOST_TITLE = 80
LONGEST = 600                # Seconds that it may be open.
ASK_FOLDER = """import sys, tkinter, tkinter.filedialog as dialogs
root = tkinter.Tk(); root.withdraw(); root.attributes("-topmost", True)
sys.stdout.buffer.write((dialogs.askdirectory(parent=root, title=sys.argv[1]) or "").encode("utf-8"))"""

host = None                  # host.Host, if the program for Windows is who runs this: then it has the window.


def choose_folder(title):
    """The one that is chosen. Nothing if there is no window for it, or none is."""
    title = str(title)[:MOST_TITLE]
    if host:
        return host.ask(choose_folder=title)
    try:
        answer = subprocess.run([sys.executable, "-c", ASK_FOLDER, title], capture_output=True, timeout=LONGEST)
    except (OSError, subprocess.SubprocessError):
        return None
    return answer.stdout.decode("utf-8") or None if not answer.returncode else None


def show_folder(folder):
    command = {"win32": "explorer", "darwin": "open"}.get(sys.platform, "xdg-open")
    subprocess.Popen([command, str(folder)])
