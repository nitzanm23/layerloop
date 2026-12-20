"""What the page shows before Python is running: a cube that scrambles and solves itself.

The product page opens with a cube that scrambles, then solves itself stage by stage with the
coach's reason under each step. The product page never starts Pyodide, so this tour is worked
out here once and saved as src/content/tour.json (python/scripts/write_content.py). A test checks
the saved file still matches, so it can't drift from the method.
"""

from __future__ import annotations

from typing import Any

from . import method
from .cube import SOLVED, scramble, turn_all

TOUR_SEED = 7
TOUR_LENGTH = 20


def tour() -> dict[str, Any]:
    """A scramble, then the method's whole route, step by step with each stage's name."""
    moves = scramble(TOUR_SEED, TOUR_LENGTH)
    route = method.plan(turn_all(SOLVED, moves))
    return {
        "scramble": moves,
        "steps": [
            {
                "stage": method.STAGES[step.stage].name,
                "moves": list(step.moves),
                "text": step.text,
            }
            for step in route
        ],
    }
