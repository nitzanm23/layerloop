"""Every call the game makes, in JSON, the same in the browser and on the desktop.

The game's screens never touch the rules themselves. They ask this Engine: what games there are,
what a turn does, what the coach says, how a game scores. In the browser a Web Worker runs it in
Pyodide, and in the desktop app pywebview calls it directly. Both go through call(), which takes
the method's name and its arguments as JSON text and answers in JSON text, and only runs the
methods listed in CALLS.

The screens set the language once with set_language. From then on every name, lesson, reason
and review comes back in it.
"""

from __future__ import annotations

import datetime
import json
import platform
from dataclasses import asdict
from typing import Any

from . import __version__, method, progress
from .coach import Hint, Report, stickers_of
from .cube import SOLVED, colors, turn_all
from .lessons import Lesson, Step, all_lessons, lesson_game, lesson_stars, lesson_task_title
from .puzzles import (
    PUZZLES,
    Game,
    daily_game,
    game_for,
    game_words,
    new_seed,
    puzzle_game,
    reference,
    solve_game,
)
from .session import Session
from .words import Language, language, say

# The methods call() may run, which are all the game needs.
CALLS = frozenset(
    {
        "versions",
        "set_language",
        "catalog",
        "lessons",
        "stages",
        "game",
        "new_solve",
        "start",
        "turn",
        "undo",
        "redo",
        "hint",
        "demo_step",
        "restart",
        "review",
        "close",
        "read_progress",
        "read_settings",
        "record_game",
        "record_lesson",
        "lesson_stars",
    }
)

# Sessions kept at once: a game, a lesson task, and room for a few left open.
MAX_SESSIONS = 8


def cube_json(setup: tuple[str, ...] | list[str]) -> str:
    """A cube, given as moves from solved, as its 54 sticker letters."""
    return colors(turn_all(SOLVED, setup))


def game_title(game: Game, lang: Language = "en") -> str:
    """A game's title in a language: a lesson task's is its step's title."""
    return lesson_task_title(game.id, lang) or game_words(game, lang)[0]


def game_json(game: Game, lang: Language = "en") -> dict[str, Any]:
    """A game as the screens read it, named in the player's language."""
    return {
        "id": game.id,
        "title": game_title(game, lang),
        "note": game_words(game, lang)[1],
        "coach": game.coach,
        "guided": game.guided,
        "goal": game.goal,
        "start": colors(game.start),
        "reference": reference(game),
    }


def report_json(report: Report | None) -> dict[str, Any] | None:
    """A move report."""
    return asdict(report) if report else None


def hint_json(hint: Hint | None) -> dict[str, Any] | None:
    """A hint, with the step it belongs to and the stickers to light up."""
    if hint is None:
        return None
    return {
        "move": hint.move,
        "left": hint.left,
        "reason": hint.reason,
        "step": list(hint.step),
        "stage": hint.stage,
        "stickers": list(hint.stickers),
    }


def step_json(step: Step, lang: Language = "en") -> dict[str, Any]:
    """A lesson step, with only the fields its kind uses."""
    if step.kind == "read":
        data: dict[str, Any] = {
            "kind": "read",
            "title": step.title,
            "paragraphs": list(step.paragraphs),
        }
        if step.setup or step.pieces:
            data["cube"] = cube_json(step.setup)
            data["stickers"] = list(stickers_of(turn_all(SOLVED, step.setup), step.pieces))
        return data
    if step.kind == "watch":
        return {
            "kind": "watch",
            "title": step.title,
            "paragraphs": list(step.paragraphs),
            "cube": cube_json(step.setup),
            "segments": [
                {"moves": list(segment.moves), "caption": segment.caption}
                for segment in step.segments
            ],
        }
    if step.kind == "task":
        assert step.game is not None
        return {
            "kind": "task",
            "title": step.title,
            "prompt": step.prompt,
            "game": game_json(step.game, lang),
            "fewest": step.fewest,
        }
    return {
        "kind": "quiz",
        "question": step.question,
        "options": list(step.options),
        "answer": step.answer,
        "explanation": step.explanation,
    }


def lesson_json(lesson: Lesson, lang: Language = "en") -> dict[str, Any]:
    """A lesson with its steps."""
    return {
        "id": lesson.id,
        "title": lesson.title,
        "summary": lesson.summary,
        "steps": [step_json(step, lang) for step in lesson.steps],
    }


def find_game(game_id: str) -> Game | None:
    """Any game by its id, lesson tasks included."""
    return game_for(game_id) or lesson_game(game_id)


class Engine:
    """The open game sessions, and every call the game's screens make."""

    def __init__(self) -> None:
        self.lang: Language = "en"
        self._sessions: dict[int, Session] = {}
        self._next = 1

    def call(self, name: str, args: str) -> str:
        """Runs one of the CALLS with its arguments as a JSON array, and answers in JSON text."""
        if name not in CALLS:
            raise ValueError(f"Unknown call: {name}")
        result = getattr(self, name)(*json.loads(args))
        return json.dumps(result)

    # --- What there is to play ---
    def versions(self) -> dict[str, str]:
        """The engine's version and the Python it runs on."""
        return {"Engine": __version__, "Python": platform.python_version()}

    def set_language(self, lang: str) -> str:
        """Sets the language the engine answers in, "en" or "he", and returns the one it set."""
        self.lang = language(lang)
        return self.lang

    def catalog(self, day: str) -> dict[str, Any]:
        """The puzzle set and the daily puzzle for a date."""
        datetime.date.fromisoformat(day)
        return {
            "puzzles": [game_json(puzzle_game(i), self.lang) for i in range(len(PUZZLES))],
            "daily": game_json(daily_game(day), self.lang),
        }

    def lessons(self) -> list[dict[str, Any]]:
        """Every lesson with its steps."""
        return [lesson_json(lesson, self.lang) for lesson in all_lessons(self.lang)]

    def stages(self) -> list[dict[str, str]]:
        """The method's stages, in order, with their goals and algorithms."""
        return [
            {
                "id": stage.id,
                "name": method.stage_name(index, self.lang),
                "goal": method.stage_goal(index, self.lang),
                "algorithm": stage.algorithm,
            }
            for index, stage in enumerate(method.STAGES)
        ]

    def game(self, game_id: str) -> dict[str, Any] | None:
        """The game for an id, or None for an id that doesn't exist."""
        found = find_game(game_id)
        return game_json(found, self.lang) if found else None

    def new_solve(self, guided: bool) -> str:
        """The id of a fresh scramble, guided by the coach or on your own."""
        return solve_game(new_seed(), bool(guided)).id

    # --- Playing ---
    def start(self, game_id: str) -> dict[str, Any] | None:
        """Opens a session for a game and returns its id, the game, and the first state."""
        found = find_game(game_id)
        if found is None:
            return None
        session_id = self._next
        self._next += 1
        self._sessions[session_id] = Session(found, self.lang)
        while len(self._sessions) > MAX_SESSIONS:
            del self._sessions[min(self._sessions)]
        session = self._sessions[session_id]
        return {
            "session": session_id,
            "game": game_json(found, self.lang),
            "state": self._state(session),
        }

    def turn(self, session_id: int, move: str) -> dict[str, Any]:
        """Plays one move and returns the coach's verdict and the new state."""
        session = self._session(session_id)
        report = session.turn(str(move))
        return {"report": report_json(report), "state": self._state(session)}

    def undo(self, session_id: int) -> dict[str, Any]:
        """Takes back the last move."""
        session = self._session(session_id)
        return {"report": report_json(session.undo()), "state": self._state(session)}

    def redo(self, session_id: int) -> dict[str, Any]:
        """Plays the last undone move again."""
        session = self._session(session_id)
        return {"report": report_json(session.redo()), "state": self._state(session)}

    def hint(self, session_id: int) -> dict[str, Any]:
        """The next move with its reason, counted as help."""
        session = self._session(session_id)
        return {"hint": hint_json(session.ask_hint()), "state": self._state(session)}

    def demo_step(self, session_id: int) -> dict[str, Any]:
        """Plays one move of "Show me", with the coach's reason for it."""
        session = self._session(session_id)
        step = session.demo_step()
        found, report = step if step else (None, None)
        return {
            "hint": hint_json(found),
            "report": report_json(report),
            "state": self._state(session),
        }

    def restart(self, session_id: int) -> dict[str, Any]:
        """Starts the same game again."""
        session = self._session(session_id)
        session.restart()
        return {"state": self._state(session)}

    def review(self, session_id: int) -> dict[str, Any]:
        """The review of the game so far, with every move for the move list."""
        session = self._session(session_id)
        return {
            **asdict(session.review()),
            "reports": [report_json(report) for report in session.reports],
        }

    def close(self, session_id: int) -> None:
        """Forgets a session the game no longer shows."""
        self._sessions.pop(session_id, None)

    # --- Saved data ---
    def read_progress(self, raw: object) -> dict[str, Any]:
        """Saved progress, checked entry by entry, with its history named in the language."""
        return self._named(progress.read_progress(raw))

    def read_settings(self, raw: object) -> dict[str, Any]:
        """Saved settings, checked value by value."""
        return progress.read_settings(raw)

    def record_game(self, saved: object, entry: dict[str, Any]) -> dict[str, Any]:
        """Progress with a finished game added."""
        return self._named(progress.record_game(progress.read_progress(saved), entry))

    def record_lesson(self, saved: object, lesson_id: str, stars: int) -> dict[str, Any]:
        """Progress with a finished lesson added."""
        return self._named(progress.record_lesson(progress.read_progress(saved), lesson_id, stars))

    def lesson_stars(self, first_answer_right: bool, task_in_fewest: bool) -> int:
        """A lesson's stars."""
        return lesson_stars(bool(first_answer_right), bool(task_in_fewest))

    # --- Internals ---
    def _named(self, saved: dict[str, Any]) -> dict[str, Any]:
        """Progress whose history names each game in the language, whatever it was saved in."""
        history = []
        for entry in saved["history"]:
            found = find_game(entry["id"])
            history.append({**entry, "title": game_title(found, self.lang)} if found else entry)
        return {**saved, "history": history}

    def _session(self, session_id: int) -> Session:
        session = self._sessions.get(int(session_id))
        if session is None:
            raise ValueError(say(self.lang, "closed"))
        return session

    @staticmethod
    def _state(session: Session) -> dict[str, Any]:
        stage, done, total = session.stage()
        hint = session.hint() if session.game.guided else None
        return {
            "cube": colors(session.state),
            "moves": session.moves,
            "left": session.left,
            "solved": session.solved,
            "canUndo": session.can_undo,
            "canRedo": session.can_redo,
            "hints": session.hints,
            "undos": session.undos,
            "watched": session.watched,
            "stage": {"index": stage, "done": done, "total": total},
            # A guided solve shows the coach's next step all the time, without counting it.
            "guide": hint_json(hint),
        }
