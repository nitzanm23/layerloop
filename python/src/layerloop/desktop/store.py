"""The save file: progress and settings, as JSON, in the user's app data folder.

The browser keeps these in localStorage. A desktop app keeps them in a file the user owns, so
they survive reinstalling the app and are easy to back up. Each kind of save is its own file,
written to a temporary file first and then moved into place, so a crash halfway through a write
never leaves half a save. The engine checks what it loads (layerloop/progress.py), and this file
checks only that it is JSON of a sane size.
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
from pathlib import Path
from typing import Literal

Kind = Literal["progress", "settings"]
KINDS: tuple[Kind, ...] = ("progress", "settings")

# A full save is a few kilobytes. Anything far larger is a mistake, not a save.
MAX_BYTES = 1_000_000


def default_folder() -> Path:
    """The usual place for app data on each system."""
    home = Path.home()
    if sys.platform == "darwin":
        return home / "Library" / "Application Support" / "LayerLoop"
    if sys.platform == "win32":
        return Path(os.environ.get("APPDATA") or home / "AppData" / "Roaming") / "LayerLoop"
    return Path(os.environ.get("XDG_DATA_HOME") or home / ".local" / "share") / "layerloop"


class SaveError(ValueError):
    """A save that was refused: an unknown kind, text that isn't JSON, or too much of it."""


class Store:
    """Reads and writes the save files in one folder."""

    def __init__(self, folder: Path | None = None) -> None:
        self.folder = folder or default_folder()

    def path(self, kind: str) -> Path:
        """The file for a kind of save."""
        if kind not in KINDS:
            raise SaveError(f"Unknown save: {kind}")
        return self.folder / f"{kind}.json"

    def load(self, kind: str) -> str | None:
        """Returns the saved JSON text, or None when there is no save or it can't be read."""
        path = self.path(kind)
        try:
            text = path.read_text(encoding="utf-8")
            json.loads(text)
        except (OSError, ValueError):
            return None
        return text

    def save(self, kind: str, text: str) -> None:
        """Checks the JSON and writes it in one step, through a temporary file."""
        path = self.path(kind)
        if len(text.encode("utf-8")) > MAX_BYTES:
            raise SaveError("The save is too large")
        try:
            json.loads(text)
        except ValueError as error:
            raise SaveError("The save is not JSON") from error
        self.folder.mkdir(parents=True, exist_ok=True)
        handle, temporary = tempfile.mkstemp(dir=self.folder, prefix=f".{kind}-", suffix=".tmp")
        try:
            with os.fdopen(handle, "w", encoding="utf-8") as file:
                file.write(text)
            os.replace(temporary, path)
        except BaseException:
            Path(temporary).unlink(missing_ok=True)
            raise
