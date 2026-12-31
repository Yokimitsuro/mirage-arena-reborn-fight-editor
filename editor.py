"""The editor of fights for Mirage Arena Reborn. It opens in your browser; close this window when
you have done."""
import sys
import webbrowser

if sys.version_info < (3, 8):
    sys.exit("It needs Python 3.8 or later: https://www.python.org/downloads/")

from desk.server import serve


def main():
    server, address = serve()
    print(__doc__.strip())
    print(f"\nIf it does not open by itself: {address}")
    if "--quiet" not in sys.argv:
        webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
