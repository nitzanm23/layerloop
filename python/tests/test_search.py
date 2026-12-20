"""LayerLoop: exact search tests."""

from __future__ import annotations

from collections import Counter

import pytest

from layerloop import search
from layerloop.cube import MOVES, SOLVED, State, parse, scramble, turn, turn_all


def brute(state: State, limit: int) -> int | None:
    """The fewest moves by plain breadth-first search, to check the meeting in the middle."""
    seen = {state}
    frontier = [state]
    for depth in range(limit + 1):
        if SOLVED in frontier:
            return depth
        frontier = [c for s in frontier for m in MOVES if (c := turn(s, m)) not in seen]
        seen.update(frontier)
    return None


def test_the_table_holds_the_known_counts_of_cubes_near_solved() -> None:
    counts = Counter(search.near_solved().values())
    assert [counts[d] for d in range(5)] == [1, 18, 243, 3240, 43239]


@pytest.mark.parametrize("seed", range(12))
def test_the_meeting_in_the_middle_agrees_with_plain_search(seed: int) -> None:
    state = turn_all(SOLVED, scramble(seed, 1 + seed % 4))
    assert search.distance(state) == brute(state, 4)


@pytest.mark.parametrize("length", range(1, 9))
def test_solutions_are_short_and_real(length: int) -> None:
    state = turn_all(SOLVED, scramble(100 + length, length))
    found = search.distance(state)
    assert found is not None and found <= length
    solution = search.solve(state)
    assert solution is not None and len(solution) == found
    assert turn_all(state, solution) == SOLVED


def test_every_best_move_brings_the_cube_one_move_closer() -> None:
    state = turn_all(SOLVED, parse("F2 R D' L' D2 R"))
    here = search.distance(state)
    assert here == 6
    best = search.best_moves(state)
    assert best
    for move in MOVES:
        after = search.distance(turn(state, move))
        assert (after == here - 1) == (move in best)


def test_the_checkerboard_is_six_moves_and_the_superflip_is_out_of_reach() -> None:
    assert search.distance(turn_all(SOLVED, parse("U2 D2 F2 B2 L2 R2"))) == 6
    superflip = parse("U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2")
    assert search.distance(turn_all(SOLVED, superflip)) is None
    assert search.solve(turn_all(SOLVED, superflip)) is None
