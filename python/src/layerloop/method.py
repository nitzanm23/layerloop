"""The layer-by-layer method: how a beginner solves the cube, one step at a time, with reasons.

The game holds the cube with yellow on top (U), white at the bottom (D) and green in front (F),
and never turns the whole cube, so a face's letter always names the same center. The method
builds the cube from the bottom up, in eight stages:

    1. Daisy           the four white edges around the yellow center, white side up
    2. White cross     each white edge down to its own center
    3. White corners   R U R' U' until each corner drops in
    4. Middle layer    U R U' R' U' F' U F, or its mirror
    5. Yellow cross    F R U R' U' F'
    6. Yellow edges    R U R' U R U2 R' U
    7. Corner places   U R U' L' U R' U' L
    8. Corner turns    R' D' R D until each corner shows yellow

An algorithm is written for one face in front. Used for another side, its letters are swapped
the way that side sees the cube (front_frame). The early stages are worked out piece by piece:
the daisy by a small search, the rest by trying each way the algorithm could be applied and
keeping the shortest that works. The last layer's stages try short sequences of the algorithm
and keep the one with the fewest moves. Every step is checked on the cube before it is used, so
the method can't hand the player a step that doesn't do what it says.

This is a teaching route, not the shortest solution: about 100 to 150 moves, where an expert
method takes about 60 and the shortest takes at most 20.

Every reason comes in the player's language, from the templates in words.py. A step also keeps
what it says in data (its kind and its U turn), so steps can be joined without rewriting text.
"""

from __future__ import annotations

from collections import deque
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from functools import cache

from .cube import (
    CORNERS,
    EDGES,
    FACES,
    MOVES,
    PERMS,
    State,
    color,
    is_home,
    is_solved,
    next_moves,
    parse,
    simplify,
    turn,
    turn_all,
    where,
)
from .words import COLORS, Language, capital, counted, moves_text, say

COLOR_NAMES = COLORS["en"]

# The sides in order around the cube, each one to the right of the one before, seen from above
SIDES = "FRBL"

WHITE_EDGES = tuple(name for name in EDGES if "D" in name)
WHITE_CORNERS = tuple(name for name in CORNERS if "D" in name)
MIDDLE_EDGES = tuple(name for name in EDGES if "U" not in name and "D" not in name)
YELLOW_EDGES = tuple(name for name in EDGES if "U" in name)
YELLOW_CORNERS = tuple(name for name in CORNERS if "U" in name)

# The U-face positions of the four edges around the yellow center
U_EDGE_STICKERS = (1, 3, 5, 7)


def right_of(face: str) -> str:
    """The side to the right of a side, as seen from in front of it with yellow on top."""
    return SIDES[(SIDES.index(face) + 1) % 4]


def left_of(face: str) -> str:
    """The side to the left of a side."""
    return SIDES[(SIDES.index(face) - 1) % 4]


def front_frame(moves: str, front: str) -> list[str]:
    """An algorithm written with F in front, as played with another side in front.

    R U R' U' at the green side is R U R' U'. At the orange side, the right hand turns the blue
    face, so it becomes B U B' U'.
    """
    mapping = {
        "F": front,
        "R": right_of(front),
        "B": right_of(right_of(front)),
        "L": left_of(front),
        "U": "U",
        "D": "D",
    }
    return [mapping[move[0]] + move[1:] for move in parse(moves)]


def as_played(moves: str, front: str, lang: Language = "en") -> str:
    """An algorithm as the player turns it, and as it is learned when front isn't green.

    The cube on screen never turns as a whole, so the letters to play change with the side the
    algorithm works on. The algorithm as learned, with that side facing you, follows in brackets.
    """
    played = moves_text(lang, " ".join(front_frame(moves, front)))
    if front == "F":
        return played
    return say(
        lang, "as_played", played=played, moves=moves_text(lang, moves), color=COLORS[lang][front]
    )


def from_there(moves: str, front: str, lang: Language = "en") -> str:
    """An algorithm for a sentence that has already turned the player to face a side."""
    played = moves_text(lang, " ".join(front_frame(moves, front)))
    if front == "F":
        return played
    return say(lang, "from_there", moves=moves_text(lang, moves), played=played)


def piece_name(piece: str, lang: Language = "en") -> str:
    """A piece by its colors, white or yellow first, such as "white-orange-green"."""
    order = "UDFRBL"
    joiner = "־" if lang == "he" else "-"
    return joiner.join(COLORS[lang][f] for f in sorted(piece, key=order.index))


def named(kind: str, piece: str, lang: Language) -> dict[str, str]:
    """A piece's name for the templates, inside a sentence and starting one: edge and Edge."""
    name = say(lang, kind, colors=piece_name(piece, lang))
    return {kind: name, capital(kind): capital(name)}


def center(face: str, lang: Language) -> str:
    """The center of a face, by its color: "the green center"."""
    return say(lang, "center", color=COLORS[lang][face])


def side_of_slot(slot: str) -> str:
    """For a slot touching two sides, the one with the other to its right: its front."""
    sides = [f for f in slot if f in SIDES]
    first, second = sides
    return first if right_of(first) == second else second


# --- Stages ---


def _all_home(state: State, pieces: Sequence[str]) -> bool:
    return all(is_home(state, piece) for piece in pieces)


FACES_INDEX_D = {edge: edge.index("D") for edge in WHITE_EDGES}


def is_petal(state: State, edge: str) -> bool:
    """Whether a white edge sits next to the yellow center with its white side up."""
    return where(state, edge)[1][FACES_INDEX_D[edge]] in U_EDGE_STICKERS


def daisy_done(state: State) -> bool:
    """Whether every white edge is either a petal or already in its place in the cross."""
    return all(is_petal(state, edge) or is_home(state, edge) for edge in WHITE_EDGES)


def cross_done(state: State) -> bool:
    """Whether the white cross is finished: each white edge on its own center."""
    return _all_home(state, WHITE_EDGES)


def first_layer_done(state: State) -> bool:
    """Whether the whole white layer is finished."""
    return cross_done(state) and _all_home(state, WHITE_CORNERS)


def two_layers_done(state: State) -> bool:
    """Whether the first two layers are finished."""
    return first_layer_done(state) and _all_home(state, MIDDLE_EDGES)


def yellow_cross_done(state: State) -> bool:
    """Whether the first two layers are done and the top shows a yellow cross."""
    return two_layers_done(state) and all(color(state, p) == "U" for p in U_EDGE_STICKERS)


def yellow_edges_done(state: State) -> bool:
    """Whether the yellow edges are in place too."""
    return two_layers_done(state) and _all_home(state, YELLOW_EDGES)


def corner_places_done(state: State) -> bool:
    """Whether every yellow corner is in its place, turned any way."""
    return yellow_edges_done(state) and all(
        where(state, corner)[0] == corner for corner in YELLOW_CORNERS
    )


@dataclass(frozen=True)
class Stage:
    """One stage of the method: its name, what finishing it means, and its algorithm.

    name and goal are in English. stage_name() and stage_goal() give them in a language.
    """

    id: str
    name: str
    goal: str
    algorithm: str
    done: Callable[[State], bool]


def stage_name(index: int, lang: Language = "en") -> str:
    """A stage's name in a language."""
    return say(lang, f"stage_{STAGES[index].id}")


def stage_goal(index: int, lang: Language = "en") -> str:
    """What finishing a stage means, in a language."""
    return say(lang, f"goal_{STAGES[index].id}")


STAGES: tuple[Stage, ...] = (
    Stage(
        "daisy",
        "Daisy",
        "Bring the four white edges up around the yellow center, white side up.",
        "",
        daisy_done,
    ),
    Stage(
        "cross",
        "White cross",
        "Take each white edge down to its own center.",
        "",
        cross_done,
    ),
    Stage(
        "corners",
        "White corners",
        "Put the four white corners in, to finish the first layer.",
        "R U R' U'",
        first_layer_done,
    ),
    Stage(
        "middle",
        "Middle layer",
        "Put the four middle edges in, to finish the second layer.",
        "U R U' R' U' F' U F",
        two_layers_done,
    ),
    Stage(
        "yellow-cross",
        "Yellow cross",
        "Turn the top edges until yellow faces up on all four.",
        "F R U R' U' F'",
        yellow_cross_done,
    ),
    Stage(
        "yellow-edges",
        "Yellow edges",
        "Swap the top edges until each one matches its center.",
        "R U R' U R U2 R' U",
        yellow_edges_done,
    ),
    Stage(
        "corner-places",
        "Corner places",
        "Move the top corners until each one sits between its own colors.",
        "U R U' L' U R' U' L",
        corner_places_done,
    ),
    Stage(
        "corner-turns",
        "Corner turns",
        "Turn each top corner until its yellow faces up.",
        "R' D' R D",
        is_solved,
    ),
)

STAGE_INDEX = {stage.id: index for index, stage in enumerate(STAGES)}


def current_stage(state: State) -> int:
    """The index of the stage to work on now, or len(STAGES) when the cube is solved.

    The daisy is only a way to the cross, so a cube with its cross done has no daisy to make.
    """
    if is_solved(state):
        return len(STAGES)
    for index, stage in enumerate(STAGES):
        if stage.id == "daisy" and cross_done(state):
            continue
        if not stage.done(state):
            return index
    return len(STAGES)


def stage_progress(state: State, index: int) -> tuple[int, int]:
    """How many of a stage's pieces are finished, out of how many."""
    stage = STAGES[index].id if index < len(STAGES) else "solved"
    if stage == "daisy":
        ready = sum(is_petal(state, e) or is_home(state, e) for e in WHITE_EDGES)
        return ready, 4
    pieces = {
        "cross": WHITE_EDGES,
        "corners": WHITE_CORNERS,
        "middle": MIDDLE_EDGES,
        "yellow-edges": YELLOW_EDGES,
    }.get(stage)
    if pieces:
        return sum(is_home(state, piece) for piece in pieces), 4
    if stage == "yellow-cross":
        return sum(color(state, p) == "U" for p in U_EDGE_STICKERS), 4
    if stage == "corner-places":
        return sum(where(state, c)[0] == c for c in YELLOW_CORNERS), 4
    if stage == "corner-turns":
        return sum(is_home(state, c) for c in YELLOW_CORNERS), 4
    return 4, 4


# --- Steps ---


@dataclass(frozen=True)
class Step:
    """One step of the route: which stage, the moves, the coach's reason, and its pieces.

    A U turn on its own in the last stage keeps its kind ("next_corner" or "line_up"), so two of
    them can be joined into one step and its text written again in the route's language.
    """

    stage: int
    moves: tuple[str, ...]
    text: str
    pieces: tuple[str, ...]
    kind: str = ""


def _u_turn(k: int) -> list[str]:
    return [[], ["U"], ["U2"], ["U'"]][k % 4]


def _u_words(k: int) -> str:
    return ["", "U", "U2", "U'"][k % 4]


# --- Daisy: a small search for each white edge ---


@cache
def _sticker_distance(goal: frozenset[int]) -> dict[int, int]:
    """For each sticker position, the fewest moves to bring a sticker there into the goal.

    Counted for one sticker on its own, which makes it a lower bound for the search below.
    """
    distances = dict.fromkeys(goal, 0)
    frontier = list(goal)
    depth = 0
    while frontier:
        depth += 1
        found = []
        for position in frontier:
            for move in MOVES:
                # The sticker at PERMS[move][position] moves to position
                source = PERMS[move][position]
                if source not in distances:
                    distances[source] = depth
                    found.append(source)
        frontier = found
    return distances


PETAL_GOAL = frozenset(U_EDGE_STICKERS)


def _white_sticker(state: State, edge: str) -> int:
    return where(state, edge)[1][FACES_INDEX_D[edge]]


def _home_white(edge: str) -> int:
    return EDGES[edge][FACES_INDEX_D[edge]]


def _daisy_search(
    state: State, edge: str, petals: Sequence[str], homes: Sequence[str]
) -> list[str]:
    """The fewest moves that bring one white edge up, white side up.

    The petals already up stay up, and the white edges already in their places in the cross stay
    there. A short search with a lower bound for every piece it watches (IDA*).
    """
    up = _sticker_distance(PETAL_GOAL)
    watched = [(piece, up) for piece in (edge, *petals)]
    watched += [(piece, _sticker_distance(frozenset({_home_white(piece)}))) for piece in homes]

    def estimate(current: State) -> int:
        """The fewest moves any watched white sticker still needs, a guess that never overshoots."""
        return max(table[_white_sticker(current, piece)] for piece, table in watched)

    path: list[str] = []

    def dig(current: State, budget: int, last: str | None) -> bool:
        """Searches deeper within the budget, and keeps the moves of the first finished daisy."""
        guess = estimate(current)
        if guess == 0:
            return True
        if guess > budget:
            return False
        for move in next_moves(last):
            path.append(move)
            if dig(turn(current, move), budget - 1, move):
                return True
            path.pop()
        return False

    for budget in range(0, 10):
        if dig(state, budget, None):
            return path
    raise RuntimeError("No daisy step found")


def _daisy_step(state: State, lang: Language) -> Step:
    petals = [e for e in WHITE_EDGES if is_petal(state, e)]
    homes = [e for e in WHITE_EDGES if is_home(state, e)]
    options = []
    for edge in WHITE_EDGES:
        if edge in petals or edge in homes:
            continue
        options.append((_daisy_search(state, edge, petals, homes), edge))
    moves, edge = min(options, key=lambda option: (len(option[0]), WHITE_EDGES.index(option[1])))
    keep = []
    if petals:
        keep.append(say(lang, "keep_petals"))
    if homes:
        keep.append(say(lang, "keep_homes"))
    extra = say(lang, "meanwhile", kept=say(lang, "keep_join").join(keep)) if keep else ""
    return Step(
        0,
        tuple(moves),
        say(lang, "daisy", **named("edge", edge, lang), extra=extra),
        (edge,),
    )


# --- White cross ---


def _cross_step(state: State, lang: Language) -> Step:
    best: tuple[int, str, list[str]] | None = None
    for edge in WHITE_EDGES:
        if is_home(state, edge):
            continue
        if _white_sticker(state, edge) not in U_EDGE_STICKERS:
            continue
        side = next(f for f in edge if f != "D")
        for k in range(4):
            moves = [*_u_turn(k), side + "2"]
            after = turn_all(state, moves)
            if is_home(after, edge):
                if best is None or k < best[0] or (k == best[0] and len(moves) < len(best[2])):
                    best = (k, edge, moves)
                break
    if best is None:
        raise RuntimeError("A cross step needs a full daisy")
    k, edge, moves = best
    side = next(f for f in edge if f != "D")
    words = {**named("edge", edge, lang), "center": center(side, lang), "side": side}
    if k:
        text = say(lang, "cross_turn", u=_u_words(k), **words)
    else:
        text = say(lang, "cross_there", **words)
    return Step(1, tuple(moves), text, (edge,))


# --- White corners ---

SEXY = "R U R' U'"


MIRROR = "L' U' L U"


def _corners_step(state: State, lang: Language) -> Step:
    done = [c for c in WHITE_CORNERS if is_home(state, c)]
    keep = (*WHITE_EDGES, *done)
    best: tuple[list[str], str, int, int, str] | None = None
    for corner in WHITE_CORNERS:
        if corner in done or "U" not in where(state, corner)[0]:
            continue
        front = side_of_slot(corner)
        # The right hand with this side in front, or the left hand from the side to its right
        hands = (
            ("right", front_frame(SEXY, front)),
            ("left", front_frame(MIRROR, right_of(front))),
        )
        for hand, algorithm in hands:
            for k in range(4):
                current = turn_all(state, _u_turn(k))
                for times in range(1, 6):
                    current = turn_all(current, algorithm)
                    if is_home(current, corner) and _all_home(current, keep):
                        moves = [*_u_turn(k), *(algorithm * times)]
                        if best is None or len(moves) < len(best[0]):
                            best = (moves, corner, k, times, hand)
                        break
    if best is not None:
        moves, corner, k, times, hand = best
        front = side_of_slot(corner)
        right = right_of(front)
        if hand == "right":
            written = as_played(SEXY, front, lang)
        else:
            written = say(lang, "left_hand", written=as_played(MIRROR, right, lang))
        words = {
            **named("corner", corner, lang),
            "place": say(lang, "between", front=COLORS[lang][front], right=COLORS[lang][right]),
            "written": written,
            "repeat": counted(lang, times, "time"),
        }
        if k:
            text = say(lang, "corner_turn", u=_u_words(k), **words)
        else:
            text = say(lang, "corner_there", **words)
        return Step(2, tuple(moves), text, (corner,))
    # Every white corner left is stuck in the bottom layer: lift one out
    for corner in WHITE_CORNERS:
        if corner in done:
            continue
        slot = where(state, corner)[0]
        front = side_of_slot(slot)
        algorithm = front_frame(SEXY, front)
        text = say(
            lang,
            "corner_stuck",
            **named("corner", corner, lang),
            moves=moves_text(lang, " ".join(algorithm)),
        )
        return Step(2, tuple(algorithm), text, (corner,))
    raise RuntimeError("No corner step found")


# --- Middle layer ---

RIGHT_INSERT = "U R U' R' U' F' U F"
LEFT_INSERT = "U' L' U L U F U' F'"


def _middle_step(state: State, lang: Language) -> Step:
    done = [e for e in MIDDLE_EDGES if is_home(state, e)]
    keep = (*WHITE_EDGES, *WHITE_CORNERS, *done)
    best: tuple[list[str], str, str, int] | None = None
    for edge in MIDDLE_EDGES:
        if edge in done or "U" not in where(state, edge)[0]:
            continue
        for front in edge:
            for which, written in (("right", RIGHT_INSERT), ("left", LEFT_INSERT)):
                algorithm = front_frame(written, front)
                for k in range(4):
                    moves = [*_u_turn(k), *algorithm]
                    after = turn_all(state, moves)
                    if is_home(after, edge) and _all_home(after, keep):
                        if best is None or len(moves) < len(best[0]):
                            best = (moves, edge, front + which, k)
                        break
    if best is not None:
        moves, edge, front_way, k = best
        front, way = front_way[0], front_way[1:]
        other = next(f for f in edge if f != front)
        written = as_played(RIGHT_INSERT if way == "right" else LEFT_INSERT, front, lang)
        played = simplify(moves)
        joined = ""
        if k and len(played) < len(moves):
            first = front_frame(RIGHT_INSERT if way == "right" else LEFT_INSERT, front)[0]
            if len(played) == len(moves) - 1:
                joined = say(lang, "join_make", u=_u_words(k), first=first, made=played[0])
            else:
                joined = say(lang, "join_cancel", u=_u_words(k), first=first)
        words = {
            **named("edge", edge, lang),
            "center": center(front, lang),
            "other": COLORS[lang][other],
            "way": say(lang, f"way_{way}"),
            "written": written,
            "joined": joined,
        }
        if k:
            text = say(lang, "middle_turn", u=_u_words(k), **words)
        else:
            text = say(lang, "middle_there", **words)
        return Step(3, tuple(played), text, (edge,))
    for edge in MIDDLE_EDGES:
        if edge in done:
            continue
        slot = where(state, edge)[0]
        front = side_of_slot(slot)
        algorithm = front_frame(RIGHT_INSERT, front)
        text = say(
            lang,
            "middle_stuck",
            **named("edge", edge, lang),
            written=as_played(RIGHT_INSERT, front, lang),
        )
        return Step(3, tuple(algorithm), text, (edge,))
    raise RuntimeError("No middle step found")


# --- The last layer: short sequences of each algorithm ---


def _search_macros(
    state: State, macros: Sequence[tuple[str, list[str]]], goal: Callable[[State], bool]
) -> list[tuple[str, list[str]]]:
    """The fewest-moves sequence of macros (named move lists) that reaches the goal."""
    queue: deque[tuple[State, list[tuple[str, list[str]]], int]] = deque([(state, [], 0)])
    best: tuple[int, list[tuple[str, list[str]]]] | None = None
    seen = {state: 0}
    while queue:
        current, used, cost = queue.popleft()
        if best is not None and cost >= best[0]:
            continue
        if goal(current):
            best = (cost, used)
            continue
        if len(used) >= 4:
            continue
        for name, moves in macros:
            after = turn_all(current, moves)
            total = cost + len(moves)
            if seen.get(after, 99) <= total:
                continue
            seen[after] = total
            queue.append((after, [*used, (name, moves)], total))
    if best is None:
        raise RuntimeError("No last layer sequence found")
    return best[1]


_U_MACROS = [("U", ["U"]), ("U2", ["U2"]), ("U'", ["U'"])]


def _yellow_shape(state: State) -> str:
    up = [color(state, p) == "U" for p in U_EDGE_STICKERS]
    count = sum(up)
    if count == 0:
        return "dot"
    if count == 4:
        return "cross"
    # Positions 1 and 7 are back and front, 3 and 5 are left and right
    if (up[0] and up[3]) or (up[1] and up[2]):
        return "line"
    return "L"


CROSS = "F R U R' U' F'"
SWAP = "R U R' U R U2 R' U"
CYCLE = "U R U' L' U R' U' L"


def _yellow_cross_step(state: State, lang: Language) -> Step:
    macros = [(front, front_frame(CROSS, front)) for front in SIDES]
    (front, moves), *_ = _search_macros(state, macros, yellow_cross_done)
    shape = _yellow_shape(state)
    algorithm = from_there(CROSS, front, lang)
    if shape == "dot":
        text = say(lang, "dot", written=as_played(CROSS, front, lang))
    else:
        key = "ell" if shape == "L" else "line"
        text = say(lang, key, color=COLORS[lang][front], written=algorithm)
    return Step(4, tuple(moves), text, YELLOW_EDGES)


def _matching_edges(state: State) -> int:
    return sum(is_home(state, edge) for edge in YELLOW_EDGES)


def _yellow_edges_step(state: State, lang: Language) -> Step:
    macros = [*_U_MACROS]
    for front in SIDES:
        macros.append((front, front_frame(SWAP, front)))
    (name, moves), *_ = _search_macros(state, macros, yellow_edges_done)
    if name in ("U", "U2", "U'"):
        after = turn_all(state, moves)
        key = "edges_done" if yellow_edges_done(after) else "edges_ready"
        return Step(5, tuple(moves), say(lang, key, u=name), YELLOW_EDGES)
    text = say(
        lang,
        "swap",
        written=as_played(SWAP, name, lang),
        front=COLORS[lang][name],
        left=COLORS[lang][left_of(name)],
    )
    return Step(5, tuple(moves), text, YELLOW_EDGES)


def _corner_places_step(state: State, lang: Language) -> Step:
    macros = [(front, front_frame(CYCLE, front)) for front in SIDES]
    (front, moves), *_ = _search_macros(state, macros, corner_places_done)
    placed = [c for c in YELLOW_CORNERS if where(state, c)[0] == c]
    if placed:
        text = say(
            lang,
            "placed",
            **named("corner", placed[0], lang),
            color=COLORS[lang][front],
            written=from_there(CYCLE, front, lang),
        )
    else:
        text = say(lang, "none_placed", written=as_played(CYCLE, front, lang))
    return Step(6, tuple(moves), text, YELLOW_CORNERS)


# --- Corner turns: R' D' R D at the front right corner ---

TWIST = "R' D' R D"


def _corner_turns_steps(state: State, lang: Language) -> list[Step]:
    """The whole last stage: each corner turned at front-right, with U between them."""
    steps = []
    algorithm = parse(TWIST)
    for _ in range(4):
        times = 0
        while color(state, 8) != "U":
            state = turn_all(state, algorithm)
            times += 1
            if times > 4:
                raise RuntimeError("A corner did not turn")
        if times:
            corner = _corner_at_front_right(state)
            text = say(
                lang,
                "twist",
                moves=moves_text(lang, TWIST),
                times=counted(lang, times, "times"),
            )
            steps.append(Step(7, tuple(algorithm * times), text, (corner,)))
        if all(color(state, p) == "U" for p in range(9)) and is_solved_after_u(state):
            break
        state = turn(state, "U")
        steps.append(
            Step(7, ("U",), say(lang, "next_corner", u="U"), YELLOW_CORNERS, "next_corner")
        )
    for k in range(4):
        if is_solved(turn_all(state, _u_turn(k))):
            if k:
                steps.append(
                    Step(
                        7,
                        tuple(_u_turn(k)),
                        say(lang, "line_up", u=_u_words(k)),
                        YELLOW_CORNERS,
                        "line_up",
                    )
                )
            return _merge_turns(steps, lang)
    raise RuntimeError("The corners did not finish")


def is_solved_after_u(state: State) -> bool:
    """Whether some turn of U (or none) solves the cube."""
    return any(is_solved(turn_all(state, _u_turn(k))) for k in range(4))


def _corner_at_front_right(state: State) -> str:
    return "".join(sorted((color(state, p) for p in CORNERS["URF"]), key=FACES.index))


def _merge_turns(steps: list[Step], lang: Language) -> list[Step]:
    """Joins U steps that follow each other, so the route never says U, then U again."""
    merged: list[Step] = []
    for step in steps:
        if (
            merged
            and all(m[0] == "U" for m in step.moves)
            and all(m[0] == "U" for m in merged[-1].moves)
        ):
            moves = tuple(simplify([*merged[-1].moves, *step.moves]))
            if not moves:
                merged.pop()
                continue
            kind = "line_up" if step.kind == "line_up" else "next_corner"
            text = say(lang, kind, u=moves[0])
            merged[-1] = Step(step.stage, moves, text, step.pieces, kind)
            continue
        merged.append(step)
    return merged


# --- The route ---


def next_steps(state: State, lang: Language = "en") -> list[Step]:
    """The step (or, for the last stage, the steps) to play next. Empty when solved."""
    stage = current_stage(state)
    if stage >= len(STAGES):
        return []
    kind = STAGES[stage].id
    if kind == "corner-turns":
        return _corner_turns_steps(state, lang)
    step = {
        "daisy": _daisy_step,
        "cross": _cross_step,
        "corners": _corners_step,
        "middle": _middle_step,
        "yellow-cross": _yellow_cross_step,
        "yellow-edges": _yellow_edges_step,
        "corner-places": _corner_places_step,
    }[kind](state, lang)
    return [step]


def plan(state: State, until: int | None = None, lang: Language = "en") -> list[Step]:
    """The whole route from a cube to solved, or until a stage (by index) is done.

    Each step is checked: it must be played on the cube to reach the next one, and the route
    must end where it says. A route that loops raises RuntimeError instead of running forever.
    """
    route: list[Step] = []
    for _ in range(80):
        if until is not None and stage_done(state, until):
            return route
        steps = next_steps(state, lang)
        if not steps:
            return route
        for step in steps:
            state = turn_all(state, step.moves)
            route.append(step)
    raise RuntimeError("The route did not finish")


def stage_done(state: State, index: int) -> bool:
    """Whether a stage's goal is met. The daisy counts as met once the cross is."""
    stage = STAGES[index]
    if stage.id == "daisy":
        return daisy_done(state) or cross_done(state)
    return stage.done(state)


def route_moves(route: Sequence[Step]) -> list[str]:
    """Every move of a route, in order."""
    return [move for step in route for move in step.moves]
