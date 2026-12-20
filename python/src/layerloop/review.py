"""The review after a game, with a score the player can check by hand.

The score has four parts, each with its rule written next to it: solving (30), economy against
the coach's reference (40), focus, meaning moves that weren't taken straight back (20), and
playing without hints or undo (10). Speed never counts. The reference is the exact fewest moves
for a puzzle and the coach's route for a whole solve, and the review says which.

Stars follow the moves: three for the reference or better without hints, two within a quarter
more, one for solving.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from .coach import Report, plural


@dataclass
class GameLog:
    """What happened in one game, as the session records it."""

    coach: str
    # The fewest moves (exact) or the coach's route length (route) from the start
    reference: int
    reports: list[Report] = field(default_factory=list)
    hints: int = 0
    undos: int = 0
    solved: bool = False


@dataclass(frozen=True)
class ScorePart:
    """One line of the score."""

    label: str
    points: int
    max: int
    rule: str


@dataclass(frozen=True)
class Review:
    """The review the end screen shows."""

    score: int
    stars: int
    moves: int
    reference: int
    # "fewest moves" or "the coach's route", as the parts and headline name it
    reference_name: str
    parts: list[ScorePart]
    headline: str
    notes: list[str]


def round_half_up(value: float) -> int:
    """Rounds .5 up, as people do, instead of to the nearest even number as round() does."""
    return math.floor(value + 0.5)


def reversals(log: GameLog) -> int:
    """Moves that took back the move just before them."""
    return sum(1 for report in log.reports if report.verdict == "undo")


def review(log: GameLog) -> Review:
    """Scores a game and writes notes from its moves."""
    moves = len(log.reports)
    name = "fewest moves" if log.coach == "exact" else "the coach's route"
    economy = min(1.0, log.reference / max(1, moves)) if log.solved else 0.0
    taken_back = reversals(log)
    focus = (moves - taken_back) / moves if moves else 0.0
    support = log.hints + log.undos
    parts = [
        ScorePart("Solved", 30 if log.solved else 0, 30, "30 for reaching the goal"),
        ScorePart(
            "Economy",
            round_half_up(40 * economy),
            40,
            f"40 × {name} ÷ your moves, at most 40 ({log.reference} ÷ {moves})",
        ),
        ScorePart(
            "Focus",
            round_half_up(20 * focus) if log.solved else 0,
            20,
            f"20 × moves not taken straight back ÷ moves ({taken_back} taken back)",
        ),
        ScorePart(
            "On your own",
            round_half_up(10 / (1 + support)) if log.solved else 0,
            10,
            f"10 ÷ (1 + hints + undos) ({plural(log.hints, 'hint')}, {plural(log.undos, 'undo')})",
        ),
    ]
    if not log.solved:
        stars = 0
    elif moves <= log.reference and log.hints == 0:
        stars = 3
    elif moves <= math.ceil(log.reference * 1.25):
        stars = 2
    else:
        stars = 1
    return Review(
        score=sum(part.points for part in parts),
        stars=stars,
        moves=moves,
        reference=log.reference,
        reference_name=name,
        parts=parts,
        headline=headline(log, moves, stars),
        notes=notes(log, moves),
    )


def headline(log: GameLog, moves: int, stars: int) -> str:
    """The one line at the top of the review."""
    if not log.solved:
        return "Not solved yet. The review covers the moves so far."
    if log.coach == "exact":
        if moves == log.reference and log.hints == 0:
            return f"A perfect solve: {plural(moves, 'move')}, the fewest possible."
        if moves == log.reference:
            return f"Solved in the fewest moves, {moves}, with {plural(log.hints, 'hint')}."
        return (
            f"Solved in {moves} moves, {moves - log.reference} more than the fewest "
            f"({log.reference})."
        )
    if moves < log.reference:
        return (
            f"Solved in {moves} moves, {log.reference - moves} fewer than the coach's route "
            f"({log.reference})."
        )
    if moves == log.reference:
        return f"Solved in {moves} moves, exactly the coach's route."
    return (
        f"Solved in {moves} moves, {moves - log.reference} more than the coach's route "
        f"({log.reference})."
    )


def notes(log: GameLog, moves: int) -> list[str]:
    """Up to four short notes from this game's moves."""
    result = []
    detours = [r for r in log.reports if r.verdict in ("detour", "far")]
    if detours and log.coach == "exact":
        first = detours[0]
        number = log.reports.index(first) + 1
        result.append(
            f"The first detour was move {number}, {first.move}. "
            f"It added {plural(first.extra, 'move')}."
        )
    off = sum(1 for r in log.reports if r.verdict == "off")
    if off and log.coach == "route":
        result.append(
            f"{plural(off, 'move')} left the coach's route. That is fine: the method is one way, "
            "and the review compares the whole solve, not each move."
        )
    taken_back = reversals(log)
    if taken_back:
        result.append(
            f"{plural(taken_back, 'move')} took back the move before. "
            "Undo does the same for free, and keeps the count honest."
        )
    if log.hints:
        result.append(
            "Hints are there to learn from. Next time, say the next move to yourself before you "
            "ask."
        )
    if log.solved and moves <= log.reference and log.hints == 0:
        result.append(
            "Next step: a longer puzzle, or a free solve with the method."
            if log.coach == "exact"
            else "Next step: try a free solve, where the coach stays quiet until you ask."
        )
    if not result and moves:
        result.append("Most moves were on the coach's way. Aim for no detours next time.")
    return result[:4]
