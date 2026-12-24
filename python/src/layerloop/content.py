"""What the page shows before Python is running: a cube that scrambles and solves itself.

The product page opens with a cube that scrambles, then solves itself stage by stage with the
coach's reason under each step. The product page never starts Pyodide, so this tour is worked
out here once, in each language, and saved as src/content/tour.json
(python/scripts/write_content.py). A test checks the saved file still matches, so it can't drift
from the method.
"""

from __future__ import annotations

from typing import Any

from . import method
from .cube import SOLVED, scramble, turn_all
from .words import LANGUAGES, Language

TOUR_SEED = 7
TOUR_LENGTH = 20


def tour(lang: Language = "en") -> dict[str, Any]:
    """A scramble, then the method's whole route, step by step with each stage's name."""
    moves = scramble(TOUR_SEED, TOUR_LENGTH)
    route = method.plan(turn_all(SOLVED, moves), lang=lang)
    return {
        "scramble": moves,
        "stages": [method.stage_name(stage, lang) for stage in range(len(method.STAGES))],
        "steps": [
            {
                "index": step.stage,
                "stage": method.stage_name(step.stage, lang),
                "moves": list(step.moves),
                "text": step.text,
            }
            for step in route
        ],
    }


def tours() -> dict[str, Any]:
    """The tour in every language, as tour.json holds it."""
    return {lang: tour(lang) for lang in LANGUAGES}
