"""The review after a game, with a score the player can check by hand.

The score has four parts, each with its rule written next to it: solving (30), economy against
the coach's reference (40), focus, meaning moves that weren't taken straight back (20), and
playing without hints or undo (10). Speed never counts. The reference is the exact fewest moves
for a puzzle and the coach's route for a whole solve, and the review says which.

Stars follow the moves: three for the reference or better without hints, two within a quarter
more, one for solving. The words come in the player's language, from words.py.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from .coach import Report
from .words import Language, counted, moves_text, say


@dataclass
class GameLog:
    """What happened in one game, as the session records it."""

    coach: str
    # The fewest moves (exact) or the coach's route length (route) from the start.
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
    # "fewest moves" or "the coach's route", as the parts and headline name it.
    reference_name: str
    # "exact" or "route": which coach the reference comes from, whatever the language.
    coach: str
    parts: list[ScorePart]
    headline: str
    notes: list[str]


def round_half_up(value: float) -> int:
    """Rounds .5 up, as people do, instead of to the nearest even number as round() does."""
    return math.floor(value + 0.5)


def reversals(log: GameLog) -> int:
    """Moves that took back the move just before them."""
    return sum(1 for report in log.reports if report.verdict == "undo")


def review(log: GameLog, lang: Language = "en") -> Review:
    """Scores a game and writes notes from its moves."""
    moves = len(log.reports)
    name = say(lang, "fewest_moves" if log.coach == "exact" else "coach_route")
    economy = min(1.0, log.reference / max(1, moves)) if log.solved else 0.0
    taken_back = reversals(log)
    focus = (moves - taken_back) / moves if moves else 0.0
    support = log.hints + log.undos
    parts = [
        ScorePart(say(lang, "part_solved"), 30 if log.solved else 0, 30, say(lang, "rule_solved")),
        ScorePart(
            say(lang, "part_economy"),
            round_half_up(40 * economy),
            40,
            say(lang, "rule_economy", name=name, reference=log.reference, moves=moves),
        ),
        ScorePart(
            say(lang, "part_focus"),
            round_half_up(20 * focus) if log.solved else 0,
            20,
            say(lang, "rule_focus", taken=taken_back),
        ),
        ScorePart(
            say(lang, "part_own"),
            round_half_up(10 / (1 + support)) if log.solved else 0,
            10,
            say(
                lang,
                "rule_own",
                hints=counted(lang, log.hints, "hint"),
                undos=counted(lang, log.undos, "undo"),
            ),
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
        coach=log.coach,
        parts=parts,
        headline=headline(log, moves, stars, lang),
        notes=notes(log, moves, lang),
    )


def headline(log: GameLog, moves: int, stars: int, lang: Language = "en") -> str:
    """The one line at the top of the review."""
    if not log.solved:
        return say(lang, "not_solved")
    reference = log.reference
    if log.coach == "exact":
        if moves == reference and log.hints == 0:
            return say(lang, "perfect", moves=counted(lang, moves, "move"))
        if moves == reference:
            return say(lang, "fewest", count=moves, hints=counted(lang, log.hints, "hint"))
        return say(lang, "more_fewest", count=moves, extra=moves - reference, reference=reference)
    if moves < reference:
        return say(lang, "fewer_route", count=moves, extra=reference - moves, reference=reference)
    if moves == reference:
        return say(lang, "exact_route", count=moves)
    return say(lang, "more_route", count=moves, extra=moves - reference, reference=reference)


def notes(log: GameLog, moves: int, lang: Language = "en") -> list[str]:
    """Up to four short notes from this game's moves."""
    result = []
    detours = [r for r in log.reports if r.verdict in ("detour", "far")]
    if detours and log.coach == "exact":
        first = detours[0]
        number = log.reports.index(first) + 1
        result.append(
            say(
                lang,
                "first_detour",
                number=number,
                move=moves_text(lang, first.move),
                added=counted(lang, first.extra, "move"),
            )
        )
    off = sum(1 for r in log.reports if r.verdict == "off")
    if off and log.coach == "route":
        result.append(say(lang, "left_route", moves=counted(lang, off, "move_times")))
    taken_back = reversals(log)
    if taken_back:
        result.append(say(lang, "reversals", moves=counted(lang, taken_back, "move_times")))
    if log.hints:
        result.append(say(lang, "hints"))
    if log.solved and moves <= log.reference and log.hints == 0:
        result.append(say(lang, "next_longer" if log.coach == "exact" else "next_free"))
    if not result and moves:
        result.append(say(lang, "mostly"))
    return result[:4]
