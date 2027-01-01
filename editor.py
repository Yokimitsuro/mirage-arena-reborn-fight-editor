"""The editor of fights for Mirage Arena Reborn. It opens in your browser; close this window when you have done."""
import argparse
import pathlib
import sys
import threading
import webbrowser

if sys.version_info < (3, 8):
    sys.exit("It needs Python 3.8 or later: https://www.python.org/downloads/")

from desk import computer
from desk.desk import Desk
from desk.host import Host
from desk.server import serve
from desk.settings import SETTINGS, Settings


def in_the_browser(server, address, opens):
    print(__doc__.strip())
    print(f"\nIf it does not open by itself: {address}")
    if opens:
        webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


def in_its_window(server, address):
    """For the program for Windows, which shows the page and ends this when it is closed."""
    computer.host = Host()
    threading.Thread(target=server.serve_forever, daemon=True).start()
    computer.host.tell(address=address)
    computer.host.listen()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--quiet", action="store_true", help="it does not open the browser")
    parser.add_argument("--settings", type=pathlib.Path, default=SETTINGS, help="where it keeps what it remembers")
    parser.add_argument("--hosted", action="store_true", help=argparse.SUPPRESS)
    given = parser.parse_args()
    server, address = serve(Desk(Settings(given.settings)))
    if given.hosted:
        in_its_window(server, address)
    else:
        in_the_browser(server, address, not given.quiet)


if __name__ == "__main__":
    main()
