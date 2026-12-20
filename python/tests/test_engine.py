"""LayerLoop: engine tests, through the same JSON calls the page makes."""

from __future__ import annotations

import json
from typing import Any

import pytest

from layerloop import __version__
from layerloop.cube import SOLVED, colors, from_colors
from layerloop.engine import CALLS, Engine
from layerloop.search import solve


def call(engine: Engine, name: str, *args: object) -> Any:
    return json.loads(engine.call(name, json.dumps(args)))


@pytest.fixture
def engine() -> Engine:
    return Engine()


def test_only_the_listed_calls_run(engine: Engine) -> None:
    for name in ("_session", "__init__", "os_system"):
        with pytest.raises(ValueError, match="Unknown call"):
            engine.call(name, "[]")
    assert all(callable(getattr(engine, name)) for name in CALLS)


def test_versions_name_the_engine_and_python(engine: Engine) -> None:
    assert call(engine, "versions")["Engine"] == __version__


def test_the_catalog_lists_the_puzzles_and_the_daily_puzzle(engine: Engine) -> None:
    catalog = call(engine, "catalog", "2026-12-20")
    assert [game["reference"] for game in catalog["puzzles"]][:3] == [2, 2, 3]
    assert catalog["daily"]["id"] == "daily-2026-12-20"
    assert len(catalog["daily"]["start"]) == 54
    with pytest.raises(ValueError):
        call(engine, "catalog", "someday")


def test_a_puzzle_is_played_to_its_review(engine: Engine) -> None:
    opened = call(engine, "start", "puzzle-2")
    session = opened["session"]
    assert opened["state"]["left"] == 2 and opened["state"]["guide"] is None
    for move in solve(from_colors(opened["state"]["cube"])) or []:
        answer = call(engine, "turn", session, move)
    assert answer["report"]["verdict"] == "best"
    assert answer["state"]["solved"] and answer["state"]["cube"] == colors(SOLVED)
    result = call(engine, "review", session)
    assert (result["score"], result["stars"], len(result["reports"])) == (100, 3, 2)


def test_a_guided_solve_carries_the_coachs_next_step(engine: Engine) -> None:
    game_id = call(engine, "new_solve", True)
    assert game_id.startswith("guided-")
    state = call(engine, "start", game_id)["state"]
    guide = state["guide"]
    assert guide["move"] == guide["step"][0] and guide["stickers"]
    assert state["stage"]["index"] == 0


def test_undo_redo_hint_show_me_and_restart_answer_with_the_new_state(engine: Engine) -> None:
    session = call(engine, "start", "puzzle-5")["session"]
    assert call(engine, "hint", session)["state"]["hints"] == 1
    shown = call(engine, "demo_step", session)
    assert shown["report"]["verdict"] == "best" and shown["state"]["watched"]
    assert call(engine, "undo", session)["state"]["canRedo"]
    assert call(engine, "redo", session)["state"]["moves"] == 1
    assert call(engine, "restart", session)["state"]["moves"] == 0
    with pytest.raises(ValueError, match="is not a move"):
        call(engine, "turn", session, "X")


def test_a_closed_session_is_explained(engine: Engine) -> None:
    session = call(engine, "start", "puzzle-1")["session"]
    call(engine, "close", session)
    with pytest.raises(ValueError, match="closed"):
        call(engine, "turn", session, "U")
    assert call(engine, "start", "nothing") is None


def test_lessons_and_stages_come_as_json(engine: Engine) -> None:
    lessons = call(engine, "lessons")
    assert [lesson["id"] for lesson in lessons][:2] == ["loop", "pieces"]
    watch = next(step for step in lessons[0]["steps"] if step["kind"] == "watch")
    assert len(watch["segments"]) == 6 and len(watch["cube"]) == 54
    for lesson in lessons:
        task = next(step for step in lesson["steps"] if step["kind"] == "task")
        assert call(engine, "start", task["game"]["id"])["game"] == task["game"]
    stages = call(engine, "stages")
    assert stages[0]["id"] == "daisy" and len(stages) == 8


def test_saved_data_is_checked_and_recorded(engine: Engine) -> None:
    assert call(engine, "read_settings", {"view": "2d", "volume": 9})["view"] == "2d"
    entry = {
        "id": "puzzle-1",
        "title": "Puzzle 1",
        "date": "2026-12-20",
        "moves": 2,
        "reference": 2,
        "score": 100,
        "stars": 3,
    }
    saved = call(engine, "record_game", {"best": {"x": {"stars": 7}}}, entry)
    assert saved["best"] == {"puzzle-1": {"stars": 3, "moves": 2, "score": 100}}
    assert call(engine, "record_lesson", saved, "loop", 2)["lessons"] == {"loop": 2}
    assert call(engine, "lesson_stars", True, False) == 2
