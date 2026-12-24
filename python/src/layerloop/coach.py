"""The coach: a verdict on every move, and hints with their reasons.

The coach works two ways, and says which:

    exact   For the puzzles, which start at most 8 moves from solved. The search knows the
            fewest moves from every cube there, so a move is either one of the best, or it
            adds a known number of moves.
    route   For a whole solve. Nothing can count the fewest moves from a scrambled cube here, so
            the coach follows the method's route instead. A move on the route counts down. A
            move off it makes the coach plan again from the new cube. The coach doesn't put a
            price on that move: the method's route is not the shortest, and its length can jump
            by twenty moves after a small change, so a price would mislead. It reports progress
            in pieces instead (white cross: 3 of 4), and the review compares the whole solve with
            the route the coach started with.

Every message comes in the player's language, from the templates in words.py.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

from . import method, search
from .cube import CORNERS, EDGES, State, inverse, notation, turn, where
from .words import Language, counted, moves_text, say

Verdict = str  # "best", "detour", "undo" or "far" (exact), "best", "off" or "undo" (route)


@dataclass(frozen=True)
class Report:
    """The coach's verdict on one move."""

    move: str
    verdict: Verdict
    # Moves the move added to the shortest way. Always 0 for the route coach, which doesn't
    # price a move
    extra: int
    # Fewest moves left (exact), or moves left on the coach's route
    left: int
    message: str


@dataclass(frozen=True)
class Hint:
    """The next move, the step it belongs to, and why."""

    move: str
    left: int
    reason: str
    # The step's moves still to play, starting with this one (route coaching only)
    step: tuple[str, ...]
    stage: int
    # The positions of the stickers of the pieces the step is about, to light up on screen
    stickers: tuple[int, ...]


def stickers_of(state: State, pieces: Sequence[str]) -> tuple[int, ...]:
    """The positions where some pieces' stickers are now."""
    positions: list[int] = []
    for piece in pieces:
        if piece in EDGES or piece in CORNERS:
            positions.extend(where(state, piece)[1])
    return tuple(positions)


# --- Exact coaching ---


def judge_exact(
    state: State, move: str, previous: str | None = None, lang: Language = "en"
) -> Report:
    """The verdict on a move in a puzzle, from the fewest moves before and after it."""
    before = search.distance(state)
    after_state = turn(state, move)
    after = search.distance(after_state)
    if before is None:
        if after is None:
            return Report(
                move,
                "far",
                0,
                search.REACH + 1,
                say(lang, "still_far", reach=search.REACH),
            )
        return Report(
            move,
            "far",
            0,
            after,
            say(lang, "back_in_reach", left=counted(lang, after, "move")),
        )
    if after is None:
        return Report(
            move,
            "far",
            search.REACH + 1 - before,
            search.REACH + 1,
            say(lang, "too_far", move=move, reach=search.REACH),
        )
    extra = after - before + 1
    if after == before - 1:
        if after == 0:
            message = say(lang, "solved_fewest", move=move)
        else:
            message = say(lang, "best", left=counted(lang, after, "move"))
        return Report(move, "best", 0, after, message)
    better = notation(search.best_moves(state)[:2]).replace(" ", say(lang, "or"))
    if previous is not None and move == inverse(previous):
        return Report(
            move,
            "undo",
            extra,
            after,
            say(lang, "takeback", move=move, previous=previous),
        )
    return Report(
        move,
        "detour",
        extra,
        after,
        say(
            lang,
            "detour",
            added=counted(lang, extra, "move"),
            left=counted(lang, after, "move"),
            better=better,
        ),
    )


def hint_exact(state: State, lang: Language = "en") -> Hint | None:
    """One of the best next moves in a puzzle, with how many moves are left after it."""
    moves = search.best_moves(state)
    if not moves:
        return None
    left = (search.distance(state) or 1) - 1
    others = len(moves) - 1
    also = say(lang, "also", others=counted(lang, others, "same")) if others else ""
    reason = (
        say(lang, "shortest", move=moves[0], also=also, left=counted(lang, left, "move"))
        if left
        else say(lang, "solves", move=moves[0])
    )
    return Hint(moves[0], left, reason, (moves[0],), len(method.STAGES), ())


# --- Route coaching ---


def route_left(route: Sequence[method.Step]) -> int:
    """The moves left on a route."""
    return sum(len(step.moves) for step in route)


def advance(route: Sequence[method.Step]) -> list[method.Step]:
    """The route after its first move is played."""
    first, *rest = route
    if len(first.moves) == 1:
        return list(rest)
    return [
        method.Step(first.stage, first.moves[1:], first.text, first.pieces, first.kind),
        *rest,
    ]


Mark = tuple[int, int]


def progress_mark(state: State) -> Mark:
    """How far the method has come on a cube: its stage, and the pieces done in that stage."""
    stage = method.current_stage(state)
    if stage >= len(method.STAGES):
        return stage, 4
    return stage, method.stage_progress(state, stage)[0]


def _inside(text: str, lang: Language) -> str:
    """A name or goal as it reads inside a sentence: lowercase in English, as it is in Hebrew."""
    return text[:1].lower() + text[1:] if lang == "en" else text


def progress_message(after: State, best: Mark, lang: Language = "en") -> tuple[str | None, Mark]:
    """A line about progress when a move gets further than the best so far, and the new best.

    Algorithms take earlier stages apart for a moment (R U R' U' lifts a white corner out and
    puts it back), so progress is measured against the best mark reached, and a stage that
    comes back together again says nothing new.
    """
    mark = progress_mark(after)
    if mark <= best:
        return None, best
    stage, done = mark
    if stage >= len(method.STAGES):
        return say(lang, "solved"), mark
    if stage > best[0]:
        finished = method.stage_name(best[0], lang)
        skipped = [_inside(method.stage_name(i, lang), lang) for i in range(best[0] + 1, stage)]
        also = (
            say(lang, "also_finished", stages=say(lang, "and_the").join(skipped)) if skipped else ""
        )
        message = say(
            lang,
            "stage_done",
            finished=finished,
            also=also,
            upcoming=_inside(method.stage_name(stage, lang), lang),
            goal=_inside(method.stage_goal(stage, lang), lang),
        )
        return message, mark
    total = method.stage_progress(after, stage)[1]
    return say(
        lang, "stage_count", stage=method.stage_name(stage, lang), done=done, total=total
    ), mark


def judge_route(
    state: State,
    move: str,
    route: Sequence[method.Step],
    previous: str | None = None,
    goal: int | None = None,
    lang: Language = "en",
) -> tuple[Report, list[method.Step]]:
    """The verdict on a move in a whole solve, and the route from the cube after it."""
    after_state = turn(state, move)
    if route and route[0].moves[0] == move:
        rest = advance(route)
        left = route_left(rest)
        message = (
            say(lang, "on_route", left=counted(lang, left, "move")) if left else say(lang, "done")
        )
        return Report(move, "best", 0, left, message), rest
    rest = method.plan(after_state, goal, lang)
    left = route_left(rest)
    if previous is not None and move == inverse(previous):
        message = say(lang, "route_takeback", move=move, previous=previous)
        return Report(move, "undo", 0, left, message), rest
    expected = route[0].moves[0] if route else ""
    message = say(lang, "off_route", expected=moves_text(lang, expected))
    return Report(move, "off", 0, left, message), rest


def hint_route(state: State, route: Sequence[method.Step]) -> Hint | None:
    """The next move on the route, with the reason for the whole step it belongs to."""
    if not route:
        return None
    step = route[0]
    return Hint(
        step.moves[0],
        route_left(route) - 1,
        step.text,
        step.moves,
        step.stage,
        stickers_of(state, step.pieces),
    )
