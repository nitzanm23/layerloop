"""The desktop app: a native window that shows the game, runs its engine, and keeps its saves.

The page is the same TypeScript game as the website, built into the ui/ folder next to this file
(npm run build:desktop). pywebview shows it in the system's own web view (WebKit on macOS, Edge
WebView2 on Windows) and serves it from a small local server, so its scripts load the way they
do on the website. The page calls the Engine and the save files through DesktopApi, so on the
desktop the rules run in the computer's own Python instead of Pyodide.

    layerloop-desktop                    open the game
    layerloop-desktop --self-test        check the built app, then exit
    layerloop-desktop --ui URL --debug   load the page from a dev server, with the web inspector
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .. import __version__
from .api import DesktopApi
from .store import Store

UI = Path(__file__).parent / "ui"
# The app icon, for the Dock when LayerLoop runs from the source, and for Linux windows.
ICON = Path(__file__).parent / "icon.png"
# The game's paper color, so the window never flashes another color while the page loads.
BACKGROUND = "#ECEEF1"


def brand_macos() -> bool:
    """Give LayerLoop its own name and icon on macOS when it runs from the source.

    The built app gets both from its bundle (packaging/layerloop.spec). Run as layerloop-desktop,
    it is the Python program itself, so macOS would show Python's rocket in the Dock
    and "Python" in the menu bar. AppKit and Foundation come with pywebview on macOS. Returns
    whether anything was changed.
    """
    if sys.platform != "darwin" or getattr(sys, "frozen", False):
        return False
    try:
        from AppKit import NSApplication, NSImage
        from Foundation import NSBundle
    except ImportError:
        return False
    # The menu bar reads the name when the application starts, so it is set first.
    info = NSBundle.mainBundle().infoDictionary()
    if info is not None:
        info["CFBundleName"] = "LayerLoop"
    image = NSImage.alloc().initWithContentsOfFile_(str(ICON))
    if image is not None:
        NSApplication.sharedApplication().setApplicationIconImage_(image)
    return True


def main(argv: list[str] | None = None) -> int:
    """Start the desktop app, or run its self-test, and return the exit code."""
    parser = argparse.ArgumentParser(prog="layerloop-desktop", description="LayerLoop")
    parser.add_argument("--version", action="version", version=f"LayerLoop {__version__}")
    parser.add_argument("--self-test", action="store_true", help="check the app, then exit")
    parser.add_argument("--debug", action="store_true", help="open the web inspector")
    parser.add_argument("--ui", help="load the game from this address, such as a dev server")
    parser.add_argument("--data", type=Path, help="keep the save files in this folder")
    # macOS passes -psn_... when an app is opened from Finder, which argparse would reject.
    args, _ = parser.parse_known_args(argv)

    if args.self_test:
        from .selftest import run

        return run(UI)

    if not args.ui and not (UI / "index.html").exists():
        print("The game is not built. Run npm run build:desktop first.", file=sys.stderr)
        return 1

    import webview

    brand_macos()
    webview.create_window(
        "LayerLoop",
        args.ui or str(UI / "index.html"),
        js_api=DesktopApi(Store(args.data)),
        width=1320,
        height=860,
        min_size=(900, 620),
        background_color=BACKGROUND,
    )
    # The icon here is for Linux. macOS and Windows take theirs from the app or brand_macos().
    webview.start(debug=args.debug, http_server=True, icon=str(ICON))
    return 0


if __name__ == "__main__":
    sys.exit(main())
