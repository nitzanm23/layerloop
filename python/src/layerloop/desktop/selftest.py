"""A check of the packaged app that needs no window: the release workflow runs it on each build.

It checks that the built game is inside the app, with every script and style its page loads,
then plays a puzzle and a whole guided solve through the same calls the page makes, and writes
and reads back a save. A file missing from the installer fails here instead of on someone's
computer.
"""

from __future__ import annotations

import json
import re
import sys
import tempfile
from pathlib import Path
from typing import Any

from ..cube import from_colors
from ..search import solve
from .api import DesktopApi
from .store import Store


def page_files(ui: Path) -> list[Path]:
    """The scripts and styles the game's page links to, as files in the ui folder."""
    html = (ui / "index.html").read_text(encoding="utf-8")
    links = re.findall(r'(?:src|href)="\./([^"]+\.(?:js|css))"', html)
    return [ui / link for link in links]


def play_a_game(api: DesktopApi) -> bool:
    """Plays puzzle 1 in the fewest moves and a whole guided solve, through call().

    The puzzle checks the exact search and the review's perfect score. The guided solve follows
    the coach's hints from a full scramble to a solved cube, which runs every stage of the
    method inside the built app.
    """

    def call(name: str, *args: object) -> Any:
        """One engine call, the way the page makes it: JSON in, JSON out."""
        answer = api.call(name, json.dumps(args))
        assert isinstance(answer, str), answer
        return json.loads(answer)

    opened = call("start", "puzzle-1")
    session = opened["session"]
    for move in solve(from_colors(opened["state"]["cube"])) or []:
        call("turn", session, move)
    result = call("review", session)
    perfect = result["score"] == 100 and result["stars"] == 3

    guided = call("start", "guided-7")["session"]
    state = call("hint", guided)["state"]
    for _ in range(400):
        if state["solved"]:
            break
        state = call("turn", guided, state["guide"]["move"])["state"]
    return bool(perfect and state["solved"])


def run(ui: Path) -> int:
    """Print one line per step and return 0 when every step passed."""
    checks: list[tuple[str, bool]] = []
    page = ui / "index.html"
    checks.append(("game page", page.is_file()))
    if page.is_file():
        files = page_files(ui)
        checks.append(("page scripts and styles", bool(files) and all(f.is_file() for f in files)))
        checks.append(("brand files", (ui / "brand" / "logo-dark.svg").is_file()))
    with tempfile.TemporaryDirectory() as folder:
        api = DesktopApi(Store(Path(folder)))
        try:
            checks.append(("a puzzle and a guided solve played", play_a_game(api)))
        # Any failure here, of any kind, is a failed check.
        except Exception as error:
            checks.append((f"a puzzle and a guided solve played ({error})", False))
        saved = json.dumps({"best": {"puzzle-1": {"stars": 3, "moves": 2, "score": 100}}})
        checks.append(("save", api.save("progress", saved) is None))
        checks.append(("load", api.load("progress") == saved))
        checks.append(("refuse a bad save", api.save("progress", "{not json") is not None))
        checks.append(("versions", "Engine" in api.versions()))
    # A Windows app built without a console has no stdout. The exit code still tells.
    for name, passed in checks:
        if sys.stdout is not None:
            print(f"{'ok' if passed else 'FAILED'}  {name}")
    return 0 if all(passed for _, passed in checks) else 1
