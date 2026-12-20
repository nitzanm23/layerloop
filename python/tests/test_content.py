"""LayerLoop: games, lessons and saved data tests."""

from __future__ import annotations

import json
import re

import pytest

from layerloop import method
from layerloop.lessons import all_lessons, lesson_game, lesson_stars
from layerloop.progress import (
    DEFAULT_SETTINGS,
    HISTORY_SIZE,
    empty_progress,
    read_progress,
    read_settings,
    record_game,
    record_lesson,
)
from layerloop.puzzles import PUZZLES, daily_game, game_for, puzzle_game, reference, solve_game

STATED = [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7]


@pytest.mark.parametrize("index", range(len(PUZZLES)))
def test_each_puzzle_has_its_stated_fewest_moves(index: int) -> None:
    assert reference(puzzle_game(index)) == STATED[index]


def test_one_daily_puzzle_per_date_six_moves_out_or_seven_on_sundays() -> None:
    assert daily_game("2026-12-20") == daily_game("2026-12-20")
    assert reference(daily_game("2026-12-20")) == 7
    assert reference(daily_game("2026-12-21")) == 6
    assert daily_game("2026-12-21").setup != daily_game("2026-12-22").setup


def test_ids_lead_back_to_their_games() -> None:
    assert game_for("puzzle-3") == puzzle_game(2)
    assert game_for("guided-12") == solve_game(12, True)
    assert game_for("solve-12") == solve_game(12, False)
    for wrong in ("puzzle-0", "puzzle-13", "daily-2026-13-40", "solve-x", "nothing"):
        assert game_for(wrong) is None


def test_lessons_have_unique_ids_one_task_and_valid_answers() -> None:
    lessons = all_lessons()
    assert len(lessons) == 8 and len({lesson.id for lesson in lessons}) == 8
    for lesson in lessons:
        assert sum(step.kind == "task" for step in lesson.steps) == 1
        for step in lesson.steps:
            if step.kind == "quiz":
                assert 0 <= step.answer < len(step.options)


def test_every_lesson_task_starts_unfinished_and_says_its_numbers_right() -> None:
    for lesson in all_lessons():
        task = next(step for step in lesson.steps if step.kind == "task")
        assert task.game is not None and lesson_game(task.game.id) == task.game
        assert reference(task.game) > 0
        named = re.search(r"in (\d+) moves", task.prompt)
        if named:
            assert int(named[1]) == reference(task.game)


def test_every_stage_lesson_shows_its_stage() -> None:
    for lesson in all_lessons():
        for step in lesson.steps:
            if step.kind == "watch":
                assert step.segments


def test_the_text_has_no_long_dashes_or_semicolons() -> None:
    text = json.dumps([str(lesson) for lesson in all_lessons()], ensure_ascii=False)
    text += json.dumps([str(stage) for stage in method.STAGES], ensure_ascii=False)
    assert not re.search("[\u2013\u2014;]", text)


def test_lessons_score_one_star_for_finishing_and_one_each_for_answer_and_task() -> None:
    assert lesson_stars(False, False) == 1
    assert lesson_stars(True, True) == 3


# --- Saved data ---


def entry(game_id: str, stars: int, moves: int) -> dict[str, object]:
    return {
        "id": game_id,
        "title": game_id,
        "date": "2026-12-20",
        "moves": moves,
        "reference": 5,
        "score": 90,
        "stars": stars,
    }


def test_missing_or_broken_settings_fall_back_to_the_defaults() -> None:
    assert read_settings(None) == DEFAULT_SETTINGS
    loaded = read_settings({"view": "2d", "volume": 4, "speed": "warp", "letters": False})
    assert loaded == {**DEFAULT_SETTINGS, "view": "2d", "letters": False}


def test_entries_that_dont_check_out_are_dropped() -> None:
    progress = read_progress(
        {
            "best": {"puzzle-1": {"stars": 3, "moves": 2, "score": 100}, "bad": {"stars": 9}},
            "lessons": {"loop": 2, "pieces": "three"},
            "history": [entry("puzzle-1", 3, 2), {"id": 4}],
        }
    )
    assert list(progress["best"]) == ["puzzle-1"]
    assert progress["lessons"] == {"loop": 2}
    assert len(progress["history"]) == 1
    assert read_progress("not json") == empty_progress()


def test_the_better_result_is_kept_and_the_history_is_bounded() -> None:
    progress = record_game(empty_progress(), entry("puzzle-1", 2, 6))
    progress = record_game(progress, entry("puzzle-1", 1, 9))
    assert progress["best"]["puzzle-1"]["moves"] == 6
    for _ in range(HISTORY_SIZE + 5):
        progress = record_game(progress, entry("x", 1, 9))
    assert len(progress["history"]) == HISTORY_SIZE
    assert record_lesson(record_lesson(progress, "loop", 3), "loop", 1)["lessons"]["loop"] == 3
