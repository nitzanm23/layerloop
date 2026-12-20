"""LayerLoop: starts the desktop app inside the PyInstaller build.

PyInstaller packs a script rather than a package's entry point, so this one calls the same
main() as the layerloop-desktop command.
"""

import sys

from layerloop.desktop.app import main

if __name__ == "__main__":
    sys.exit(main())
