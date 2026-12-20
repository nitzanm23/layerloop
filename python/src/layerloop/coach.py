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
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

from . import method, search
from .cube import CORNERS, EDGES, State, inverse, notation, turn, where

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


def plural(count: int, word: str) -> str:
    """A count and a word, with an s when the count isn't 1."""
    return f"{count} {word}{'' if count == 1 else 's'}"


def stickers_of(state: State, pieces: Sequence[str]) -> tuple[int, ...]:
    """The positions where some pieces' stickers are now."""
    positions: list[int] = []
    for piece in pieces:
        if piece in EDGES or piece in CORNERS:
            positions.extend(where(state, piece)[1])
    return tuple(positions)


# --- Exact coaching ---


def judge_exact(state: State, move: str, previous: str | None = None) -> Report:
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
                f"Still more than {search.REACH} moves from solved. Take moves back to return "
                "to where the coach can count.",
            )
        return Report(
            move,
            "far",
            0,
            after,
            f"Back where the coach can count: {plural(after, 'move')} left.",
        )
    if after is None:
        return Report(
            move,
            "far",
            search.REACH + 1 - before,
            search.REACH + 1,
            f"{move} takes the cube more than {search.REACH} moves from solved, beyond what the "
            f"coach can count exactly. Undo is free.",
        )
    extra = after - before + 1
    if after == before - 1:
        if after == 0:
            message = f"{move}. Solved in the fewest moves."
        else:
            message = f"Best move. {plural(after, 'move')} left."
        return Report(move, "best", 0, after, message)
    better = notation(search.best_moves(state)[:2]).replace(" ", " or ")
    if previous is not None and move == inverse(previous):
        return Report(
            move,
            "undo",
            extra,
            after,
            f"{move} takes back {previous}. Undo does the same and costs nothing.",
        )
    return Report(
        move,
        "detour",
        extra,
        after,
        f"That adds {plural(extra, 'move')}: {plural(after, 'move')} left. {better} was better.",
    )


def hint_exact(state: State) -> Hint | None:
    """One of the best next moves in a puzzle, with how many moves are left after it."""
    moves = search.best_moves(state)
    if not moves:
        return None
    left = (search.distance(state) or 1) - 1
    others = len(moves) - 1
    also = f" ({plural(others, 'other move')} would do as well)" if others else ""
    reason = (
        f"{moves[0]} is one of the shortest ways{also}: {plural(left, 'move')} left after it."
        if left
        else f"{moves[0]} solves it."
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
    return [method.Step(first.stage, first.moves[1:], first.text, first.pieces), *rest]


Mark = tuple[int, int]


def progress_mark(state: State) -> Mark:
    """How far the method has come on a cube: its stage, and the pieces done in that stage."""
    stage = method.current_stage(state)
    if stage >= len(method.STAGES):
        return stage, 4
    return stage, method.stage_progress(state, stage)[0]


def progress_message(after: State, best: Mark) -> tuple[str | None, Mark]:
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
        return "Solved.", mark
    if stage > best[0]:
        finished = method.STAGES[best[0]].name
        skipped = [st.name.lower() for st in method.STAGES[best[0] + 1 : stage]]
        also = f", and the {' and the '.join(skipped)} came out finished too" if skipped else ""
        upcoming = method.STAGES[stage]
        goal = upcoming.goal[0].lower() + upcoming.goal[1:]
        return f"{finished} done{also}. Next, {upcoming.name.lower()}: {goal}", mark
    total = method.stage_progress(after, stage)[1]
    return f"{method.STAGES[stage].name}: {done} of {total}.", mark


def judge_route(
    state: State,
    move: str,
    route: Sequence[method.Step],
    previous: str | None = None,
    goal: int | None = None,
) -> tuple[Report, list[method.Step]]:
    """The verdict on a move in a whole solve, and the route from the cube after it."""
    after_state = turn(state, move)
    if route and route[0].moves[0] == move:
        rest = advance(route)
        left = route_left(rest)
        message = f"On the route. {plural(left, 'move')} left." if left else "Done."
        return Report(move, "best", 0, left, message), rest
    rest = method.plan(after_state, goal)
    left = route_left(rest)
    if previous is not None and move == inverse(previous):
        message = f"{move} takes back {previous}. Undo does the same and keeps the count honest."
        return Report(move, "undo", 0, left, message), rest
    expected = route[0].moves[0] if route else ""
    message = (
        f"Off the coach's route (it had {expected}), so it plans again from here. "
        "Your own way counts too."
    )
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
