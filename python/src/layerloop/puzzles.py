"""The games a player can start, each named by an id that can sit in a link.

    puzzle-1 to puzzle-12   fixed short scrambles, from 2 to 7 moves, with the exact fewest moves
    daily-2026-12-20        a short scramble that follows the date, the same for everyone
    guided-<seed>           a full scramble with the coach showing every step of the method
    solve-<seed>            a full scramble on your own, with hints when you ask
    lesson-<id>             the board of a lesson's task (lessons.py)

A puzzle's coach is exact (search.py), a full solve's coach follows the method's route
(method.py), which is why the two kinds keep their reference differently: the fewest moves for a
puzzle, the length of the coach's route for a solve.

A game keeps its English title and note, which saved history uses. game_words() names it in
the player's language, worked out from its id.
"""

from __future__ import annotations

import datetime
import random
import re
from dataclasses import dataclass, field
from functools import cache

from . import method, search
from .cube import SOLVED, State, parse, scramble, turn_all
from .words import MONTHS, PUZZLE_NAMES, Language, say

SCRAMBLE_LENGTH = 25


@dataclass(frozen=True)
class Game:
    """Everything needed to start a game."""

    id: str
    title: str
    # "exact" for the coach that knows the fewest moves, "route" for the method's coach.
    coach: str
    # The moves from a solved cube to the start, which is how the start is stored.
    setup: tuple[str, ...]
    # The stage to finish (an index into method.STAGES), or None for a solved cube.
    goal: int | None = None
    # The coach shows each step of the route as the player goes.
    guided: bool = False
    # A short line under the title.
    note: str = field(default="", compare=False)

    @property
    def start(self) -> State:
        """The cube the game starts from."""
        return turn_all(SOLVED, self.setup)


@cache
def reference(game: Game) -> int:
    """The fewest moves (exact coach) or the coach's route length (route coach) from the start."""
    if game.coach == "exact":
        found = search.distance(game.start)
        if found is None:
            raise ValueError(f"{game.id} is too far from solved for the exact coach")
        return found
    return sum(len(step.moves) for step in method.plan(game.start, game.goal))


# The puzzle set, gentle to hard. Each scramble's fewest moves is checked by the tests.
PUZZLES: tuple[tuple[str, str], ...] = (
    ("F B2", "Two turns"),
    ("R' L'", "Two sides"),
    ("L2 B2 L2", "Half turns"),
    ("U B' R", "Three corners"),
    ("D2 B U' R", "Four turns"),
    ("B U D2 L2", "Up and down"),
    ("F' L B L2 B'", "Five turns"),
    ("R' L2 U' B2 L'", "Crossing paths"),
    ("U2 D2 F2 B2 L2 R2", "The checkerboard"),
    ("F2 R D' L' D2 R", "Six turns"),
    ("L B R D L' B2 R'", "Seven turns"),
    ("F B2 R2 D' F D L", "The long way back"),
)


def puzzle_game(index: int) -> Game:
    """Puzzle index + 1 of the set."""
    if not 0 <= index < len(PUZZLES):
        raise ValueError(f"There is no puzzle {index + 1}")
    moves, name = PUZZLES[index]
    return Game(
        f"puzzle-{index + 1}",
        f"Puzzle {index + 1}: {name}",
        "exact",
        tuple(parse(moves)),
        note="Solve it in the fewest moves. The coach knows the exact number.",
    )


def seed_from(text: str) -> int:
    """A whole number from text (FNV-1a), so a date always gives the same seed."""
    value = 0x811C9DC5
    for byte in text.encode():
        value = ((value ^ byte) * 0x01000193) & 0xFFFFFFFF
    return value


def daily_game(day: str) -> Game:
    """The daily puzzle: 6 moves out, or 7 on Sundays, the same for everyone on that date."""
    date = datetime.date.fromisoformat(day)
    length = 7 if date.isoweekday() == 7 else 6
    seed = seed_from(day)
    while True:
        moves = scramble(seed, length)
        if search.distance(turn_all(SOLVED, moves)) == length:
            break
        seed += 1
    return Game(
        f"daily-{day}",
        f"Daily puzzle: {date.strftime('%B')} {date.day}",
        "exact",
        tuple(moves),
        note=f"{length} moves from solved. The same puzzle for everyone today.",
    )


def solve_game(seed: int, guided: bool) -> Game:
    """A full scramble from a seed: guided by the coach, or on your own."""
    moves = scramble(seed, SCRAMBLE_LENGTH)
    if guided:
        return Game(
            f"guided-{seed}",
            "Guided solve",
            "route",
            tuple(moves),
            guided=True,
            note="The coach shows each step of the method as you go.",
        )
    return Game(
        f"solve-{seed}",
        "Free solve",
        "route",
        tuple(moves),
        note="Your own solve. The coach tracks the stages and helps when you ask.",
    )


def new_seed() -> int:
    """A fresh seed for a new scramble."""
    return random.randrange(1, 10**9)


def game_words(game: Game, lang: Language = "en") -> tuple[str, str]:
    """A game's title and note in a language, from its id: the same as its own in English."""
    kind, _, rest = game.id.partition("-")
    if kind == "puzzle":
        number = int(rest)
        name = PUZZLE_NAMES[lang][number - 1]
        return say(lang, "puzzle", number=number, name=name), say(lang, "puzzle_note")
    if kind == "daily":
        date = datetime.date.fromisoformat(rest)
        title = say(lang, "daily", month=MONTHS[lang][date.month - 1], day=date.day)
        return title, say(lang, "daily_note", length=len(game.setup))
    if kind in ("guided", "solve"):
        key = "guided" if kind == "guided" else "free"
        return say(lang, key), say(lang, f"{key}_note")
    return game.title, game.note


def game_for(game_id: str) -> Game | None:
    """The game for an id, or None for an id that doesn't name one."""
    found = re.fullmatch(r"puzzle-(\d+)", game_id)
    if found:
        index = int(found[1]) - 1
        return puzzle_game(index) if 0 <= index < len(PUZZLES) else None
    found = re.fullmatch(r"daily-(\d{4}-\d{2}-\d{2})", game_id)
    if found:
        try:
            return daily_game(found[1])
        except ValueError:
            return None
    found = re.fullmatch(r"(guided|solve)-(\d{1,9})", game_id)
    if found:
        return solve_game(int(found[2]), found[1] == "guided")
    return None
