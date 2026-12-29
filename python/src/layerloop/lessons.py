"""The Academy: eight short lessons, from the first turn to a solved cube.

Each lesson reads a little, shows something on the cube, asks the player to do it, and asks one
question. The tasks are real games with the coach: the first two are exact puzzles, and the
others start from a cube where the stage before is done and end when the lesson's stage is.
Every cube here comes from a fixed scramble and the method's own route, so it is the same for
everyone and always shows the case the lesson is about.

Stars: one for finishing, one for the first answer to the question being right, and one for
doing the task in the coach's number of moves or fewer.

The lessons are written here in English. all_lessons() gives them in the player's language: the
demonstrations' captions come from the method in that language, and the Hebrew words from
lessons_he.py are laid over the same steps.
"""

from __future__ import annotations

from dataclasses import dataclass, field, replace
from functools import cache

from . import method
from .cube import SOLVED, parse, scramble, turn_all
from .lessons_he import HEBREW
from .puzzles import SCRAMBLE_LENGTH, Game
from .words import Language, say

# The scramble every stage lesson starts from, chosen so each stage shows its usual cases.
LESSON_SEED = 2038


@dataclass(frozen=True)
class Segment:
    """Part of a demonstration: some moves and what they do."""

    moves: tuple[str, ...]
    caption: str


@dataclass(frozen=True)
class Step:
    """One step of a lesson. Which fields it uses depends on its kind."""

    kind: str  # "read", "watch", "task" or "quiz"
    title: str = ""
    paragraphs: tuple[str, ...] = ()
    # The cube to show, as moves from solved (read and watch).
    setup: tuple[str, ...] = ()
    # Pieces to light up on the cube (read).
    pieces: tuple[str, ...] = ()
    # The demonstration (watch).
    segments: tuple[Segment, ...] = ()
    # The task (task).
    prompt: str = ""
    game: Game | None = None
    fewest: bool = False
    # The question (quiz).
    question: str = ""
    options: tuple[str, ...] = ()
    answer: int = 0
    explanation: str = ""


@dataclass(frozen=True)
class Lesson:
    """One lesson of the Academy."""

    id: str
    title: str
    summary: str
    steps: tuple[Step, ...] = field(default_factory=tuple)


def lesson_stars(first_answer_right: bool, task_in_fewest: bool) -> int:
    """A lesson's stars: one for finishing, one for the first answer, one for the task."""
    return 1 + int(first_answer_right) + int(task_in_fewest)


# --- The lesson cubes, from one fixed scramble and the method's route ---
@cache
def _route(lang: Language = "en") -> tuple[tuple[str, ...], tuple[method.Step, ...]]:
    moves = tuple(scramble(LESSON_SEED, SCRAMBLE_LENGTH))
    return moves, tuple(method.plan(turn_all(SOLVED, moves), lang=lang))


def before_stage(stage: str) -> tuple[str, ...]:
    """Moves from solved to the lesson cube just before a stage starts."""
    moves, route = _route()
    index = method.STAGE_INDEX[stage]
    played: list[str] = list(moves)
    for step in route:
        if step.stage >= index:
            break
        played.extend(step.moves)
    return tuple(played)


def stage_segments(
    stage: str, limit: int = 4, lang: Language = "en"
) -> tuple[tuple[str, ...], tuple[Segment, ...]]:
    """The lesson cube before a stage, and that stage's steps as captioned segments."""
    _, route = _route(lang)
    index = method.STAGE_INDEX[stage]
    setup = before_stage(stage)
    steps = [step for step in route if step.stage == index][:limit]
    return setup, tuple(Segment(step.moves, step.text) for step in steps)


def stage_game(stage: str, title: str) -> Game:
    """A task: finish one stage, starting from the lesson cube where the stage before is done."""
    return Game(
        f"lesson-{stage}",
        title,
        "route",
        before_stage(stage),
        goal=method.STAGE_INDEX[stage],
        guided=False,
    )


def _loop_segments(lang: Language) -> tuple[Segment, ...]:
    loop = tuple(parse("R U R' U'"))
    return tuple(
        Segment(loop, say(lang, "loop_step", n=n) + (say(lang, "loop_again") if n == 6 else ""))
        for n in range(1, 7)
    )


# --- The lessons ---
@cache
def all_lessons(lang: Language = "en") -> tuple[Lesson, ...]:
    """Every lesson, in order, in a language. Built once per language, since each one plays
    part of the method's route."""
    lessons = _lessons(lang)
    if lang == "en":
        return lessons
    return tuple(
        replace(
            lesson,
            title=HEBREW[lesson.id]["title"],
            summary=HEBREW[lesson.id]["summary"],
            steps=tuple(
                replace(step, **words)
                for step, words in zip(lesson.steps, HEBREW[lesson.id]["steps"], strict=True)
            ),
        )
        for lesson in lessons
    )


def _lessons(lang: Language) -> tuple[Lesson, ...]:
    """The lessons in English, with the demonstrations captioned in the language."""
    daisy_setup, daisy_steps = stage_segments("daisy", lang=lang)
    _, cross_steps = stage_segments("cross", lang=lang)
    corner_setup, corner_steps = stage_segments("corners", 2, lang)
    middle_setup, middle_steps = stage_segments("middle", 2, lang)
    yellow_setup, yellow_steps = stage_segments("yellow-cross", lang=lang)
    edges_setup, edges_steps = stage_segments("yellow-edges", lang=lang)
    _, places_steps = stage_segments("corner-places", lang=lang)
    turns_setup, turns_steps = stage_segments("corner-turns", 8, lang)
    return (
        Lesson(
            "loop",
            "Turns and the loop",
            "Read the notation, and see why repeating a few turns brings the cube back.",
            (
                Step(
                    "read",
                    "Six faces, six letters",
                    (
                        "Each face is named by its center, and the centers never move: U is up "
                        "(yellow), D is down (white), F is front (green), B is back (blue), R "
                        "is right (orange) and L is left (red).",
                        "A letter turns that face a quarter turn clockwise, as you look straight "
                        "at it. R' turns it back, counterclockwise, and R2 turns it twice. "
                        "Turning the whole cube around to look at it changes nothing.",
                    ),
                ),
                Step(
                    "watch",
                    "The loop",
                    ("Four turns, R U R' U', played six times.",),
                    setup=(),
                    segments=_loop_segments(lang),
                ),
                Step(
                    "read",
                    "Why it comes back",
                    (
                        "Any list of turns, repeated, brings the cube back sooner or later. R U "
                        "R' U' takes 6 times, R U takes 105.",
                        "That is what makes an algorithm work: it moves a few pieces, and the "
                        "loop puts everything else back where it was. The rest of the Academy "
                        "uses that idea at every stage.",
                    ),
                ),
                Step(
                    "task",
                    "Undo it",
                    prompt="This cube had R U R' U' done to it once. Put it back in 4 moves.",
                    game=Game("lesson-loop", "Undo it", "exact", tuple(parse("R U R' U'"))),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question="Which turns undo R U?",
                    options=("U' R'", "R' U'", "U R"),
                    answer=0,
                    explanation=(
                        "Undo the last turn first: U' takes back U, then R' takes back R. "
                        "Undoing is like taking off shoes and socks: the order flips."
                    ),
                ),
            ),
        ),
        Lesson(
            "pieces",
            "Centers, edges, and corners",
            "A cube is 20 pieces that each belong in one place, not six colored faces.",
            (
                Step(
                    "read",
                    "Twenty pieces",
                    (
                        "The 6 centers don't move, so they decide where everything goes. The 12 "
                        "edges have two colors and the 8 corners have three.",
                        "Each piece belongs in one place: between the centers of its own "
                        "colors. The white-orange edge belongs between the white and orange "
                        "centers, and nowhere else. Solving means bringing all 20 pieces home, "
                        "turned the right way.",
                    ),
                    setup=tuple(parse("R U F")),
                    pieces=("RD", "RFD"),
                ),
                Step(
                    "task",
                    "Bring them home",
                    prompt="Two turns took these pieces away. Bring every piece home in 2 moves.",
                    game=Game("lesson-pieces", "Bring them home", "exact", tuple(parse("R F"))),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question="Where does the white-orange-green corner belong?",
                    options=(
                        "Between the white, orange, and green centers",
                        "Anywhere on the white face",
                        "Next to the yellow center",
                    ),
                    answer=0,
                    explanation=(
                        "A corner has one home, between its three colors' centers. On the white "
                        "face it could still be in the wrong corner."
                    ),
                ),
            ),
        ),
        Lesson(
            "cross",
            "The daisy and the white cross",
            "Bring the white edges up around yellow, then take each one down to its center.",
            (
                Step(
                    "read",
                    "Start with a daisy",
                    (
                        "The first goal is a white cross on the bottom, with each edge matching "
                        "the center beside it. The easiest way there goes through the top.",
                        "First make a daisy: the four white edges around the yellow center, "
                        "white side up, like petals. Then take each petal down. Turn U until it "
                        "stands over the center of its other color, and turn that face twice.",
                    ),
                ),
                Step(
                    "watch",
                    "A daisy, then the cross",
                    (),
                    setup=daisy_setup,
                    segments=daisy_steps + cross_steps,
                ),
                Step(
                    "task",
                    "Your cross",
                    prompt="Make the white cross. The coach knows a route, and any way counts.",
                    game=stage_game("cross", "Your cross"),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question="A petal stands over the red center. Which turn takes it down?",
                    options=("L2", "R2", "L"),
                    answer=0,
                    explanation=(
                        "Red is on the left (L), and a half turn, L2, takes the petal from the top "
                        "to the bottom with its white side down."
                    ),
                ),
            ),
        ),
        Lesson(
            "corners",
            "White corners: R U R' U'",
            "One short loop puts each white corner in, from above its place.",
            (
                Step(
                    "read",
                    "Above, then in",
                    (
                        "Find a white corner in the top layer. Turn U until it sits right above "
                        "its place, between the centers of its other two colors.",
                        "Hold that place at the front right and repeat R U R' U' until the "
                        "corner drops in with white facing down: once, three times, or five "
                        "times. When white faces forward, the left hand's L' U' L U does it in "
                        "one go, from the side to the right.",
                        "The cube on screen always keeps green facing you, so the letters "
                        "follow the side you work on. R U R' U' with orange facing you turns the "
                        "blue face: B U B' U'. The coach writes both, the letters to play first "
                        "and the algorithm as you learned it in brackets.",
                    ),
                ),
                Step(
                    "watch",
                    "Two corners go in",
                    (),
                    setup=corner_setup,
                    segments=corner_steps,
                ),
                Step(
                    "task",
                    "The first layer",
                    prompt="Put all four white corners in to finish the first layer.",
                    game=stage_game("corners", "The first layer"),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question=(
                        "The corner is above its place with white facing up. How many R U R' U'?"
                    ),
                    options=("3", "1", "5"),
                    answer=0,
                    explanation=(
                        "Three. Each R U R' U' turns the corner a third of the way, so white-up "
                        "takes three to end facing down."
                    ),
                ),
            ),
        ),
        Lesson(
            "middle",
            "The middle layer",
            "Match an edge with its center, then send it left or right.",
            (
                Step(
                    "read",
                    "Match, then send",
                    (
                        "Find a top edge with no yellow on it. Turn U until its front color "
                        "matches the center below it, so it stands in a T.",
                        "Its top color says where it goes. To the right: U R U' R' U' F' U F. To "
                        "the left: U' L' U L U F U' F'. Both lift a corner out for a moment and "
                        "put it back.",
                    ),
                ),
                Step(
                    "watch",
                    "Two edges go in",
                    (),
                    setup=middle_setup,
                    segments=middle_steps,
                ),
                Step(
                    "task",
                    "Two layers",
                    prompt="Put the four middle edges in to finish the second layer.",
                    game=stage_game("middle", "Two layers"),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question="The edge's top color matches the center on the left. Which one?",
                    options=("U' L' U L U F U' F'", "U R U' R' U' F' U F"),
                    answer=0,
                    explanation=(
                        "The edge goes to the side its top color shows, so the left algorithm, "
                        "which starts by turning U away from that side."
                    ),
                ),
            ),
        ),
        Lesson(
            "yellow-cross",
            "The yellow cross",
            "One algorithm turns a dot into an L, an L into a line, and a line into a cross.",
            (
                Step(
                    "read",
                    "Dot, L, line, cross",
                    (
                        "Look only at the yellow on top. Its edges show a dot, an L, a line, or "
                        "a cross, and F R U R' U' F' moves one shape along.",
                        "Hold an L at the back and left, and a line from left to right. A dot "
                        "goes any way round.",
                    ),
                ),
                Step(
                    "watch",
                    "The cross appears",
                    (),
                    setup=yellow_setup,
                    segments=yellow_steps,
                ),
                Step(
                    "task",
                    "Your yellow cross",
                    prompt="Make the yellow cross on top.",
                    game=stage_game("yellow-cross", "Your yellow cross"),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question="The top shows a yellow line. How do you hold it?",
                    options=("Left to right", "Front to back", "Any way"),
                    answer=0,
                    explanation=(
                        "Left to right. Held front to back, F R U R' U' F' turns it into an L "
                        "instead."
                    ),
                ),
            ),
        ),
        Lesson(
            "yellow-top",
            "Edges and corners in place",
            "Swap the yellow edges into place, then cycle the corners into theirs.",
            (
                Step(
                    "read",
                    "Two swaps",
                    (
                        "Turn U until two yellow edges match their centers. Hold them at the "
                        "back and right, and R U R' U R U2 R' U swaps the other two.",
                        "For the corners, find one that sits between its three colors, turned "
                        "any way. Keep it at the front right and U R U' L' U R' U' L moves the "
                        "other three round. Twice at most, and all four are in place.",
                    ),
                ),
                Step(
                    "watch",
                    "Edges, then corners",
                    (),
                    setup=edges_setup,
                    segments=edges_steps + places_steps,
                ),
                Step(
                    "task",
                    "In their places",
                    prompt="Put the yellow edges and then the yellow corners in their places.",
                    game=stage_game("corner-places", "In their places"),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question="U R U' L' U R' U' L moves three corners. Which one stays?",
                    options=("Front right", "Front left", "Back left"),
                    answer=0,
                    explanation=(
                        "The front right one. That is why a corner already home goes there."
                    ),
                ),
            ),
        ),
        Lesson(
            "finish",
            "Trust the loop: R' D' R D",
            "Turn the last corners, even when the bottom looks broken on the way.",
            (
                Step(
                    "read",
                    "Keep going",
                    (
                        "Hold the cube with yellow on top. Repeat R' D' R D at the front-right "
                        "corner until its yellow faces up, then turn only U to bring the next "
                        "corner there.",
                        "Halfway through, the white layer looks broken. Don't stop and don't "
                        "turn the cube: when every corner shows yellow, the loop puts the "
                        "bottom back.",
                    ),
                ),
                Step(
                    "watch",
                    "The last corners",
                    (),
                    setup=turns_setup,
                    segments=turns_steps,
                ),
                Step(
                    "task",
                    "Solve it",
                    prompt="Turn the last corners and solve the cube.",
                    game=Game("lesson-finish", "Solve it", "route", before_stage("corner-turns")),
                    fewest=True,
                ),
                Step(
                    "quiz",
                    question=(
                        "Halfway through the corners, the white layer looks broken. What now?"
                    ),
                    options=(
                        "Keep going: it comes back when every corner is done",
                        "Undo and start the stage again",
                        "Turn D to fix it",
                    ),
                    answer=0,
                    explanation=(
                        "Keep going. Each R' D' R D pair is part of a loop that only closes when "
                        "all the corners are turned."
                    ),
                ),
            ),
        ),
    )


def lesson_task_title(game_id: str, lang: Language = "en") -> str | None:
    """The title of the lesson task a game is, in a language, or None for any other game."""
    for lesson in all_lessons(lang):
        for step in lesson.steps:
            if step.game is not None and step.game.id == game_id:
                return step.title
    return None


def lesson_game(game_id: str) -> Game | None:
    """The game of a lesson's task, by its id, such as lesson-cross."""
    for lesson in all_lessons():
        for step in lesson.steps:
            if step.game is not None and step.game.id == game_id:
                return step.game
    return None
