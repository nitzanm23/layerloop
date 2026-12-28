"""LayerLoop: the engine in Hebrew, and the templates and lessons behind it."""

from __future__ import annotations

import json
import re
from string import Formatter
from typing import Any

from layerloop import coach, method
from layerloop.cube import SOLVED, scramble, turn_all
from layerloop.engine import Engine
from layerloop.lessons import all_lessons
from layerloop.lessons_he import HEBREW
from layerloop.progress import read_settings
from layerloop.puzzles import PUZZLES, daily_game, game_words, puzzle_game, solve_game
from layerloop.review import GameLog, review
from layerloop.words import NOUNS, PUZZLE_NAMES, TEXT, counted, language, say

HEBREW_LETTER = re.compile(r"[\u05d0-\u05ea]")
LATIN_WORD = re.compile(r"\b[a-z]{3,}\b")


def fields(template: str) -> set[str]:
    return {name for _, name, _, _ in Formatter().parse(template) if name}


def call(engine: Engine, name: str, *args: object) -> Any:
    return json.loads(engine.call(name, json.dumps(args)))


def test_every_template_has_a_hebrew_partner_with_the_same_values() -> None:
    assert TEXT["en"].keys() == TEXT["he"].keys()
    assert NOUNS["en"].keys() == NOUNS["he"].keys()
    assert len(PUZZLE_NAMES["he"]) == len(PUZZLE_NAMES["en"]) == len(PUZZLES)
    for key, english in TEXT["en"].items():
        # English starts some sentences with a capital (Edge, Corner). Hebrew has none.
        lower = {name.lower() for name in fields(english)}
        assert fields(TEXT["he"][key]) <= fields(english) | lower, key
        assert HEBREW_LETTER.search(TEXT["he"][key]), key


def test_counts_read_naturally_in_both_languages() -> None:
    assert counted("en", 1, "move") == "1 move"
    assert counted("en", 3, "time") == "3 times"
    assert counted("he", 1, "move") == "מהלך אחד"
    assert counted("he", 2, "other") == "עוד 2 מהלכים"
    assert language("he") == "he" and language("fr") == "en"


def test_the_whole_route_reads_in_hebrew_with_the_same_moves() -> None:
    cube = turn_all(SOLVED, scramble(11, 20))
    english, hebrew = method.plan(cube), method.plan(cube, lang="he")
    assert [step.moves for step in english] == [step.moves for step in hebrew]
    for step in hebrew:
        assert HEBREW_LETTER.search(step.text), step.text
        # Only move letters and color-free notation may stay Latin.
        assert not LATIN_WORD.search(step.text), step.text
    assert method.stage_name(0, "he") == "חיננית"


def test_the_coach_judges_in_hebrew() -> None:
    state = turn_all(SOLVED, ["R", "U"])
    best = coach.judge_exact(state, "U'", lang="he")
    assert best.message == "מהלך מיטבי. נותרו מהלך אחד."
    hint = coach.hint_exact(state, "he")
    assert hint is not None and HEBREW_LETTER.search(hint.reason)


def test_the_review_scores_the_same_and_speaks_hebrew() -> None:
    log = GameLog("exact", 3, solved=True, hints=1)
    english, hebrew = review(log), review(log, "he")
    assert [p.points for p in english.parts] == [p.points for p in hebrew.parts]
    assert hebrew.parts[0].label == "פתרון"
    assert hebrew.notes == [say("he", "hints")]


def test_every_lesson_and_step_has_its_hebrew() -> None:
    english, hebrew = all_lessons(), all_lessons("he")
    assert [lesson.id for lesson in english] == list(HEBREW)
    for en_lesson, he_lesson in zip(english, hebrew, strict=True):
        assert HEBREW_LETTER.search(he_lesson.title) and HEBREW_LETTER.search(he_lesson.summary)
        for step, translated in zip(en_lesson.steps, he_lesson.steps, strict=True):
            assert len(translated.paragraphs) == len(step.paragraphs)
            assert len(translated.options) == len(step.options)
            assert (translated.game, translated.answer, translated.setup) == (
                step.game,
                step.answer,
                step.setup,
            )
            assert [s.moves for s in translated.segments] == [s.moves for s in step.segments]
            for segment in translated.segments:
                assert HEBREW_LETTER.search(segment.caption)
            for name in ("title", "prompt", "question", "explanation"):
                text = getattr(translated, name)
                assert bool(text) == bool(getattr(step, name)), (en_lesson.id, name)
                assert not text or HEBREW_LETTER.search(text), (en_lesson.id, name)


def test_games_keep_their_english_names_and_get_hebrew_ones() -> None:
    games = [puzzle_game(i) for i in range(len(PUZZLES))]
    games += [daily_game("2026-12-24"), solve_game(5, True), solve_game(5, False)]
    assert all(game_words(game) == (game.title, game.note) for game in games)
    assert game_words(puzzle_game(8), "he")[0] == "חידה 9: לוח השחמט"
    assert game_words(daily_game("2026-12-24"), "he")[0] == "החידה היומית: 24 בדצמבר"


def test_the_engine_answers_in_the_language_it_was_given() -> None:
    engine = Engine()
    assert call(engine, "set_language", "he") == "he"
    assert call(engine, "catalog", "2026-12-24")["puzzles"][0]["title"] == "חידה 1: שני סיבובים"
    assert call(engine, "lessons")[0]["title"] == "סיבובים והלולאה"
    assert call(engine, "stages")[1]["name"] == "צלב לבן"
    assert call(engine, "game", "lesson-cross")["title"] == "הצלב שלכם"
    started = call(engine, "start", "puzzle-1")
    assert HEBREW_LETTER.search(call(engine, "hint", started["session"])["hint"]["reason"])
    assert call(engine, "set_language", "xx") == "en"


def test_saved_history_is_named_in_the_current_language() -> None:
    engine = Engine()
    entry = {
        "id": "puzzle-2",
        "title": "Puzzle 2: Two sides",
        "date": "2026-12-24",
        "moves": 2,
        "reference": 2,
        "score": 100,
        "stars": 3,
    }
    call(engine, "set_language", "he")
    saved = call(engine, "read_progress", {"history": [entry]})
    assert saved["history"][0]["title"] == "חידה 2: שני צדדים"


def test_the_language_setting_starts_on_auto_and_keeps_a_pick() -> None:
    assert read_settings({})["language"] == "auto"
    assert read_settings({"language": "he"})["language"] == "he"
    assert read_settings({"language": "fr"})["language"] == "auto"
