"""The exact fewest moves for a cube that is close to solved, by meeting in the middle.

A full cube can be 20 moves from solved, and searching that far is out of reach here. The
puzzles start much closer, so the coach can know the exact answer there. Two searches meet in
the middle: one goes out 4 moves from the solved cube and remembers every cube it reaches (about
47,000), and the other goes out up to 4 moves from the puzzle and stops at the first cube the
first one knows. That finds the fewest moves for any cube up to 8 moves from solved, in well
under a second.

Every move can be undone, so a cube that is k moves out from solved is also k moves from solved.
"""

from __future__ import annotations

from functools import cache

from .cube import MOVES, SOLVED, State, next_moves, turn

# How far each side searches. Together they reach 8 moves.
NEAR = 4
FAR = 4
REACH = NEAR + FAR


@cache
def near_solved() -> dict[State, int]:
    """Every cube within NEAR moves of solved, with its distance. Built once, then kept."""
    table: dict[State, int] = {SOLVED: 0}
    frontier: list[tuple[State, str | None]] = [(SOLVED, None)]
    for depth in range(1, NEAR + 1):
        found: list[tuple[State, str | None]] = []
        for state, last in frontier:
            for move in next_moves(last):
                child = turn(state, move)
                if child not in table:
                    table[child] = depth
                    found.append((child, move))
        frontier = found
    return table


def distance(state: State, limit: int = REACH) -> int | None:
    """The fewest moves from a cube to solved, or None when it is more than limit moves away."""
    table = near_solved()
    if state in table:
        return table[state] if table[state] <= limit else None
    # A solution of length n meets the table after n - NEAR moves from this side, so a search
    # for at most limit moves never needs to go deeper than limit - NEAR.
    depth_needed = min(FAR, limit - NEAR)
    best: int | None = None
    seen = {state}
    frontier: list[tuple[State, str | None]] = [(state, None)]
    for depth in range(1, depth_needed + 1):
        found: list[tuple[State, str | None]] = []
        for current, last in frontier:
            for move in next_moves(last):
                child = turn(current, move)
                if child in seen:
                    continue
                seen.add(child)
                rest = table.get(child)
                if rest is not None and (best is None or depth + rest < best):
                    best = depth + rest
                found.append((child, move))
        frontier = found
        # Once the best found is within NEAR of this depth, no deeper cube can beat it.
        if best is not None and best - NEAR <= depth:
            break
    if best is None or best > limit:
        return None
    return best


def best_moves(state: State) -> list[str]:
    """Every first move of a shortest solution, in notation order. Empty when solved or far."""
    here = distance(state)
    if not here:
        return []
    return [move for move in MOVES if distance(turn(state, move), here - 1) == here - 1]


def solve(state: State) -> list[str] | None:
    """One shortest solution, or None when the cube is more than REACH moves from solved."""
    moves: list[str] = []
    here = distance(state)
    if here is None:
        return None
    while here:
        move = best_moves(state)[0]
        moves.append(move)
        state = turn(state, move)
        here -= 1
    return moves
