"""LayerLoop: cube tests."""

from __future__ import annotations

from itertools import pairwise

import pytest

from layerloop.cube import (
    CORNERS,
    EDGES,
    MOVES,
    SOLVED,
    colors,
    from_colors,
    inverse,
    invert,
    is_home,
    next_moves,
    parse,
    scramble,
    simplify,
    turn,
    turn_all,
    where,
)


def test_a_turn_moves_the_rows_its_way() -> None:
    after_u = colors(turn(SOLVED, "U"))
    # U, seen from above, carries the front's top row to the left.
    assert after_u[36:39] == "FFF"
    assert after_u[18:21] == "RRR"
    after_r = colors(turn(SOLVED, "R"))
    # R carries the front's right column up.
    assert after_r[2] + after_r[5] + after_r[8] == "FFF"


@pytest.mark.parametrize(
    ("moves", "order"), [("R U R' U'", 6), ("R U", 105), ("R", 4), ("R U2 D' B D'", 1260)]
)
def test_a_repeated_sequence_comes_back_after_its_known_order(moves: str, order: int) -> None:
    state = SOLVED
    for times in range(1, order + 1):
        state = turn_all(state, parse(moves))
        assert (state == SOLVED) == (times == order)


def test_every_move_is_undone_by_its_inverse() -> None:
    for move in MOVES:
        assert turn(turn(SOLVED, move), inverse(move)) == SOLVED


def test_a_scramble_is_undone_by_its_inverse_and_is_the_same_for_its_seed() -> None:
    moves = scramble(42, 25)
    assert scramble(42, 25) == moves
    assert turn_all(turn_all(SOLVED, moves), invert(moves)) == SOLVED
    assert all(a[0] != b[0] for a, b in pairwise(moves))


def test_searches_skip_repeated_faces_and_one_order_of_opposite_faces() -> None:
    assert len(next_moves(None)) == 18
    after_r = next_moves("R")
    assert not any(move[0] == "R" for move in after_r)
    assert len(next_moves("L")) == 12 and len(after_r) == 15


def test_notation_reads_with_or_without_spaces_and_explains_a_typo() -> None:
    assert parse("RUR'U'") == ["R", "U", "R'", "U'"]
    assert parse("F2 B’") == ["F2", "B'"]
    with pytest.raises(ValueError, match="Can't read 'X"):
        parse("R X")


def test_turns_of_one_face_merge() -> None:
    assert simplify(["R", "R", "U", "U'", "F", "F2"]) == ["R2", "F'"]
    assert simplify(["U2", "U", "R"]) == ["U'", "R"]


def test_there_are_12_edges_and_8_corners_each_found_wherever_it_is() -> None:
    assert len(EDGES) == 12 and len(CORNERS) == 8
    state = turn_all(SOLVED, scramble(3, 20))
    for piece in [*EDGES, *CORNERS]:
        _, positions = where(state, piece)
        assert len(positions) == len(piece)
    assert all(is_home(SOLVED, piece) for piece in [*EDGES, *CORNERS])


def test_stickers_turn_back_into_the_same_cube() -> None:
    for seed in range(20):
        state = turn_all(SOLVED, scramble(seed, 25))
        assert from_colors(colors(state)) == state


@pytest.mark.parametrize(
    ("text", "error"),
    [
        ("U" * 54, "centers"),
        ("UUU", "54 stickers"),
        (colors(SOLVED).replace("RRR", "RRU", 1), "No piece"),
    ],
)
def test_impossible_stickers_are_refused(text: str, error: str) -> None:
    with pytest.raises(ValueError, match=error):
        from_colors(text)
