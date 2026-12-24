"""LayerLoop: saved content tests."""

from __future__ import annotations

import json
from pathlib import Path

from layerloop.content import tour, tours
from layerloop.cube import SOLVED, turn_all

SAVED = Path(__file__).resolve().parents[2] / "src" / "content" / "tour.json"


def test_the_saved_tour_matches_the_method() -> None:
    saved = json.loads(SAVED.read_text(encoding="utf-8"))
    assert saved == tours(), "Run npm run content to update src/content/tour.json"


def test_the_tour_scrambles_and_then_solves() -> None:
    data = tour()
    state = turn_all(SOLVED, data["scramble"])
    assert state != SOLVED
    for step in data["steps"]:
        state = turn_all(state, step["moves"])
    assert state == SOLVED
