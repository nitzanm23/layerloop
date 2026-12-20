"""LayerLoop: command line tests."""

from __future__ import annotations

import pytest

from layerloop.cli import main


def test_solve_prints_the_route_by_stage(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["solve", "R U F' L2 D B2"]) == 0
    out = capsys.readouterr().out
    assert "White cross" in out and "Corner turns" in out and out.rstrip().endswith("moves.")


def test_fewest_finds_the_shortest_way_back(capsys: pytest.CaptureFixture[str]) -> None:
    main(["fewest", "R U F'"])
    assert "(3 moves, the fewest)" in capsys.readouterr().out
    main(["fewest", ""])
    assert "Already solved." in capsys.readouterr().out


def test_the_daily_puzzle_and_a_scramble(capsys: pytest.CaptureFixture[str]) -> None:
    main(["daily", "2026-12-20"])
    assert "7 moves, the fewest" in capsys.readouterr().out
    main(["scramble"])
    assert len(capsys.readouterr().out.split()) == 25


@pytest.mark.parametrize("args", [["solve", "R X"], ["daily", "x"]])
def test_bad_input_is_refused(args: list[str]) -> None:
    with pytest.raises(SystemExit) as stop:
        main(args)
    assert stop.value.code == 2
