"""LayerLoop: method tests."""

from __future__ import annotations

import re
import statistics

import pytest

from layerloop import method
from layerloop.cube import (
    CORNERS,
    EDGES,
    SOLVED,
    is_home,
    is_solved,
    parse,
    scramble,
    turn_all,
    where,
)


@pytest.mark.parametrize("chunk", range(4))
def test_the_route_solves_every_scramble_and_finishes_each_stage_in_order(chunk: int) -> None:
    lengths = []
    for seed in range(chunk * 50, chunk * 50 + 50):
        state = turn_all(SOLVED, scramble(seed, 25))
        route = method.plan(state)
        for index, step in enumerate(route):
            state = turn_all(state, step.moves)
            following = route[index + 1] if index + 1 < len(route) else None
            # When a stage's last step is played, that stage and every one before it is done.
            if following is None or following.stage > step.stage:
                for stage in range(1, step.stage + 1):
                    assert method.stage_done(state, stage), (seed, stage)
        assert is_solved(state), seed
        lengths.append(len(method.route_moves(route)))
    assert statistics.mean(lengths) < 160
    assert max(lengths) < 230


def test_an_algorithm_is_played_from_any_side() -> None:
    assert method.front_frame("R U R' U'", "F") == ["R", "U", "R'", "U'"]
    assert method.front_frame("R U R' U'", "R") == ["B", "U", "B'", "U'"]
    assert method.front_frame("F R U R' U' F'", "L") == ["L", "F", "U", "F'", "U'", "L'"]


def test_the_corner_cycle_keeps_the_front_right_corner_and_the_edges() -> None:
    state = turn_all(SOLVED, parse("U R U' L' U R' U' L"))
    assert is_home(state, "URF")
    assert sum(is_home(state, c) for c in CORNERS if "U" in c) == 1
    assert all(is_home(state, e) for e in EDGES)


def test_the_edge_swap_trades_the_front_and_left_edges() -> None:
    state = turn_all(SOLVED, parse("R U R' U R U2 R' U"))
    assert where(state, "UF")[0] == "UL" and where(state, "UL")[0] == "UF"
    assert is_home(state, "UR") and is_home(state, "UB")


def test_a_solved_cube_has_nothing_left_and_every_stage_done() -> None:
    assert method.plan(SOLVED) == []
    assert method.current_stage(SOLVED) == len(method.STAGES)
    assert all(stage.done(SOLVED) for stage in method.STAGES)


def test_a_finished_cross_skips_the_daisy() -> None:
    state = turn_all(SOLVED, parse("R U R' U'"))
    assert method.cross_done(state)
    assert method.STAGES[method.current_stage(state)].id == "corners"


def test_a_route_can_stop_at_a_stage() -> None:
    state = turn_all(SOLVED, scramble(5, 25))
    route = method.plan(state, method.STAGE_INDEX["corners"])
    after = turn_all(state, method.route_moves(route))
    assert method.first_layer_done(after)
    assert {step.stage for step in route} <= {0, 1, 2}


def test_the_coach_names_pieces_by_their_colors_without_semicolons_or_long_dashes() -> None:
    route = method.plan(turn_all(SOLVED, scramble(11, 25)))
    for step in route:
        assert not re.search("[;\u2013\u2014]", step.text)
    assert method.piece_name("RFD") == "white-green-orange"
    assert any("white-" in step.text for step in route)
