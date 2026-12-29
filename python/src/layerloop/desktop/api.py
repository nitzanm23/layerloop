"""The calls the game makes on the desktop app, through window.pywebview.api.

call() runs the Engine, the same one the web game runs in Pyodide. load() and save() keep
progress and settings in the save files. pywebview runs each call on its own thread, so one lock
keeps them in order. Errors come back as {"error": "..."} instead of an exception, because
exceptions don't cross into JavaScript with their message.
"""

from __future__ import annotations

import threading

from ..engine import Engine
from .store import SaveError, Store


class DesktopApi:
    """What the game's DesktopEngine and DesktopStore (src/app) call."""

    def __init__(self, store: Store, engine: Engine | None = None) -> None:
        self._store = store
        self._engine = engine or Engine()
        self._lock = threading.Lock()

    # pywebview builds each JavaScript function from these parameter names, and the function's
    # body reads the built-in "arguments", so no parameter here may be called that.
    def call(self, name: str, args: str) -> str | dict[str, str]:
        """Runs an Engine call with JSON arguments and returns its JSON answer, or an error."""
        with self._lock:
            try:
                return self._engine.call(name, args)
            except (ValueError, TypeError, KeyError) as error:
                return {"error": str(error)}

    def load(self, kind: str) -> str | None:
        """The saved JSON for progress or settings, or None."""
        with self._lock:
            try:
                return self._store.load(kind)
            except SaveError:
                return None

    def save(self, kind: str, text: str) -> dict[str, str] | None:
        """Saves JSON for progress or settings. Returns None, or {"error": reason}."""
        with self._lock:
            try:
                self._store.save(kind, text)
            except (SaveError, OSError) as error:
                return {"error": str(error)}
        return None

    def versions(self) -> dict[str, str]:
        """The versions About shows: the engine, Python, and pywebview."""
        try:
            from importlib.metadata import version

            webview = version("pywebview")
        except Exception:
            webview = "not installed"
        return {**self._engine.versions(), "pywebview": webview}
