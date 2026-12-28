"""Saved progress and settings, and how they are checked when loaded.

Both are plain JSON. The browser keeps them in localStorage (layerloop:progress:v1 and
layerloop:settings:v1), and the desktop app in one file per kind in the user's app data folder.
Whatever is loaded passes through the readers below first: anything missing, of the wrong type
or out of range falls back to the default, so a damaged save starts fresh instead of breaking
the game.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

HISTORY_SIZE = 30

DEFAULT_SETTINGS: dict[str, Any] = {
    "view": "3d",
    "sound": True,
    "volume": 0.6,
    "motion": "system",
    "coach": True,
    "letters": True,
    "speed": "normal",
    # "auto" follows the browser or the system until the player picks English or Hebrew.
    "language": "auto",
}


def empty_progress() -> dict[str, Any]:
    """Progress for a new player: nothing solved yet."""
    return {"best": {}, "lessons": {}, "history": []}


def _count(value: object, most: int) -> int | None:
    """A whole number from 0 to most, or None. True and False are not numbers here."""
    if isinstance(value, int) and not isinstance(value, bool) and 0 <= value <= most:
        return value
    return None


def read_settings(raw: object) -> dict[str, Any]:
    """Saved settings, keeping each valid value and using the default for the rest."""
    saved = raw if isinstance(raw, dict) else {}
    checks: dict[str, Callable[[Any], bool]] = {
        "view": lambda v: v in ("2d", "3d"),
        "sound": lambda v: isinstance(v, bool),
        "volume": lambda v: isinstance(v, int | float) and not isinstance(v, bool) and 0 <= v <= 1,
        "motion": lambda v: v in ("system", "full", "reduced"),
        "coach": lambda v: isinstance(v, bool),
        "letters": lambda v: isinstance(v, bool),
        "speed": lambda v: v in ("slow", "normal", "fast"),
        "language": lambda v: v in ("auto", "en", "he"),
    }
    return {
        key: saved[key] if key in saved and check(saved[key]) else DEFAULT_SETTINGS[key]
        for key, check in checks.items()
    }


def _read_best(raw: object) -> dict[str, int] | None:
    if not isinstance(raw, dict):
        return None
    best = {
        "stars": _count(raw.get("stars"), 3),
        "moves": _count(raw.get("moves"), 1_000_000),
        "score": _count(raw.get("score"), 100),
    }
    return None if None in best.values() else {k: v for k, v in best.items() if v is not None}


def _read_entry(raw: object) -> dict[str, Any] | None:
    if not isinstance(raw, dict):
        return None
    texts = [raw.get(key) for key in ("id", "title", "date")]
    numbers = {
        "moves": _count(raw.get("moves"), 1_000_000),
        "reference": _count(raw.get("reference"), 1_000_000),
        "score": _count(raw.get("score"), 100),
        "stars": _count(raw.get("stars"), 3),
    }
    if not all(isinstance(text, str) for text in texts) or None in numbers.values():
        return None
    return {"id": texts[0], "title": texts[1], "date": texts[2], **numbers}


def read_progress(raw: object) -> dict[str, Any]:
    """Saved progress, dropping every entry that doesn't check out."""
    progress = empty_progress()
    if not isinstance(raw, dict):
        return progress
    if isinstance(raw.get("best"), dict):
        for game_id, value in raw["best"].items():
            best = _read_best(value)
            if isinstance(game_id, str) and best:
                progress["best"][game_id] = best
    if isinstance(raw.get("lessons"), dict):
        for lesson_id, value in raw["lessons"].items():
            stars = _count(value, 3)
            if isinstance(lesson_id, str) and stars is not None:
                progress["lessons"][lesson_id] = stars
    if isinstance(raw.get("history"), list):
        entries = (_read_entry(item) for item in raw["history"])
        progress["history"] = [entry for entry in entries if entry][:HISTORY_SIZE]
    return progress


def record_game(progress: dict[str, Any], entry: dict[str, Any]) -> dict[str, Any]:
    """Records a finished game: keeps the better result and adds it to the history."""
    previous = progress["best"].get(entry["id"])
    better = previous is None or (entry["stars"], -entry["moves"], entry["score"]) > (
        previous["stars"],
        -previous["moves"],
        previous["score"],
    )
    best = dict(progress["best"])
    if better:
        best[entry["id"]] = {k: entry[k] for k in ("stars", "moves", "score")}
    return {**progress, "best": best, "history": [entry, *progress["history"]][:HISTORY_SIZE]}


def record_lesson(progress: dict[str, Any], lesson_id: str, stars: int) -> dict[str, Any]:
    """Records a lesson, keeping its best stars."""
    lessons = dict(progress["lessons"])
    lessons[lesson_id] = max(lessons.get(lesson_id, 0), stars)
    return {**progress, "lessons": lessons}
