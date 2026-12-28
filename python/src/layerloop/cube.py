"""The cube: its 54 stickers, the 18 face turns, and the pieces the stickers belong to.

A cube is a tuple of 54 numbers. Position i holds the sticker that started at position i on the
solved cube, so the solved cube is 0, 1, 2 ... 53, and a sticker's color is the face it started
on (sticker // 9). Positions go face by face in the order U R F D L B, nine to a face, row by row
as each face is seen from outside:

          U                 U is seen from above, with B at the top edge
        L F R B             L F R B are seen from the side, with U at the top edge
          D                 D is seen from below, with F at the top edge

The turns are not typed in by hand. Each sticker gets a point in space, and a turn rotates the
points of one face by 90 degrees, which gives each turn's permutation. A face's letter names the
face, not a color: the colors (yellow on U, white on D, green on F) belong to the game's screen.

Notation is the usual one: R turns the right face clockwise as seen from the right, R' turns it
counterclockwise, and R2 turns it twice. A half turn counts as one move.
"""

from __future__ import annotations

import random
import re
from collections.abc import Iterable, Sequence
from operator import itemgetter

FACES = "URFDLB"

# The six turns' axes and the two in-face directions, as seen from outside each face.
_FRAMES: dict[str, tuple[tuple[int, int, int], tuple[int, int, int], tuple[int, int, int]]] = {
    #     normal        right         down
    "U": ((0, 1, 0), (1, 0, 0), (0, 0, 1)),
    "R": ((1, 0, 0), (0, 0, -1), (0, -1, 0)),
    "F": ((0, 0, 1), (1, 0, 0), (0, -1, 0)),
    "D": ((0, -1, 0), (1, 0, 0), (0, 0, -1)),
    "L": ((-1, 0, 0), (0, 0, 1), (0, -1, 0)),
    "B": ((0, 0, -1), (-1, 0, 0), (0, -1, 0)),
}

Point = tuple[int, int, int]
State = tuple[int, ...]


def _point(index: int) -> Point:
    """Where a sticker position sits in space, in steps of 1, with the cube's center at 0.

    Cubie centers are at -1, 0 and 1 on each axis, and a sticker sits 1.5 out from its cubie's
    center along the face's normal. Doubled, so every coordinate is a whole number.
    """
    face, cell = divmod(index, 9)
    row, col = divmod(cell, 3)
    normal, right, down = _FRAMES[FACES[face]]
    return tuple(  # type: ignore[return-value]
        3 * n + 2 * (col - 1) * r + 2 * (row - 1) * d
        for n, r, d in zip(normal, right, down, strict=True)
    )


POINTS: tuple[Point, ...] = tuple(_point(i) for i in range(54))
_INDEX = {point: index for index, point in enumerate(POINTS)}


def _rotate(point: Point, axis: Point) -> Point:
    """Turns a point 90 degrees clockwise as seen from the end of the axis."""
    x, y, z = point
    if axis == (1, 0, 0):
        return (x, z, -y)
    if axis == (-1, 0, 0):
        return (x, -z, y)
    if axis == (0, 1, 0):
        return (-z, y, x)
    if axis == (0, -1, 0):
        return (z, y, -x)
    if axis == (0, 0, 1):
        return (y, -x, z)
    return (-y, x, z)


def _quarter_turn(face: str) -> State:
    """The permutation of one clockwise quarter turn: new state[j] = old state[perm[j]]."""
    axis = _FRAMES[face][0]
    perm = list(range(54))
    for index, point in enumerate(POINTS):
        if sum(p * a for p, a in zip(point, axis, strict=True)) > 0:
            perm[_INDEX[_rotate(point, axis)]] = index
    return tuple(perm)


def _compose(first: State, second: State) -> State:
    """The permutation of doing first, then second."""
    return tuple(first[i] for i in second)


MOVES: tuple[str, ...] = tuple(face + suffix for face in FACES for suffix in ("", "'", "2"))

PERMS: dict[str, State] = {}
for _face in FACES:
    _one = _quarter_turn(_face)
    _two = _compose(_one, _one)
    PERMS[_face] = _one
    PERMS[_face + "2"] = _two
    PERMS[_face + "'"] = _compose(_two, _one)

_GETTERS = {move: itemgetter(*perm) for move, perm in PERMS.items()}

SOLVED: State = tuple(range(54))

# The pieces: each is the positions of its stickers. Centers never move, so only edges and
# corners are listed. A piece is named by its faces, such as "UF" or "DFR".
CENTERS = tuple(face * 9 + 4 for face in range(6))


def _pieces(size: int) -> dict[str, tuple[int, ...]]:
    """Groups the sticker positions by the cubie they sit on: 2 for edges, 3 for corners."""
    groups: dict[Point, list[int]] = {}
    for index, point in enumerate(POINTS):
        if index in CENTERS:
            continue
        cubie = tuple(round(c / 3) for c in point)
        groups.setdefault(cubie, []).append(index)  # type: ignore[arg-type]
    pieces = {}
    for stickers in groups.values():
        if len(stickers) == size:
            ordered = tuple(sorted(stickers, key=lambda s: FACES.index(FACES[s // 9])))
            pieces["".join(FACES[s // 9] for s in ordered)] = ordered
    return pieces


EDGES: dict[str, tuple[int, ...]] = _pieces(2)
CORNERS: dict[str, tuple[int, ...]] = _pieces(3)


def turn(state: State, move: str) -> State:
    """The cube after one move."""
    return _GETTERS[move](state)  # type: ignore[no-any-return]


def turn_all(state: State, moves: Iterable[str]) -> State:
    """The cube after a list of moves, in order."""
    for move in moves:
        state = _GETTERS[move](state)
    return state


def color(state: State, position: int) -> str:
    """The face letter of the sticker at a position, which is its color's name in the code."""
    return FACES[state[position] // 9]


def colors(state: State) -> str:
    """The 54 stickers as face letters, in position order, as the screen draws them."""
    return "".join(FACES[sticker // 9] for sticker in state)


def is_solved(state: State) -> bool:
    """Whether every face is one color."""
    return state == SOLVED


_TOKEN = re.compile(r"[URFDLB](?:2|'|’)?")


def parse(text: str) -> list[str]:
    """Moves from notation such as "R U R' U'", with or without spaces.

    Raises ValueError with the part it couldn't read, so a typo is easy to find.
    """
    compact = re.sub(r"\s+", "", text)
    moves: list[str] = []
    at = 0
    while at < len(compact):
        found = _TOKEN.match(compact, at)
        if not found:
            raise ValueError(f"Can't read {compact[at : at + 3]!r}: use U R F D L B, ' and 2")
        moves.append(found.group().replace("’", "'"))
        at = found.end()
    return moves


def notation(moves: Sequence[str]) -> str:
    """Moves written out with spaces, such as "R U R' U'"."""
    return " ".join(moves)


def inverse(move: str) -> str:
    """The move that undoes a move."""
    if move.endswith("2"):
        return move
    if move.endswith("'"):
        return move[0]
    return move + "'"


def invert(moves: Sequence[str]) -> list[str]:
    """The moves that undo a list of moves: each one undone, last first."""
    return [inverse(move) for move in reversed(moves)]


_QUARTERS = {"": 1, "2": 2, "'": 3}
_SUFFIX = {1: "", 2: "2", 3: "'"}


def quarters(move: str) -> int:
    """How many clockwise quarter turns a move is: 1, 2 or 3."""
    return _QUARTERS[move[1:]]


def simplify(moves: Sequence[str]) -> list[str]:
    """The same turns with neighbors on one face merged, so R R becomes R2 and R R' disappears."""
    out: list[str] = []
    for move in moves:
        if out and out[-1][0] == move[0]:
            total = (quarters(out.pop()) + quarters(move)) % 4
            if total:
                out.append(move[0] + _SUFFIX[total])
        else:
            out.append(move)
    return out


OPPOSITE = {"U": "D", "D": "U", "R": "L", "L": "R", "F": "B", "B": "F"}


def next_moves(previous: str | None) -> tuple[str, ...]:
    """The moves worth trying after another one in a search.

    The same face twice in a row is one move, and of two opposite faces in a row only one
    order is needed, since they don't affect each other.
    """
    if previous is None:
        return MOVES
    face = previous[0]
    return tuple(
        move
        for move in MOVES
        if move[0] != face
        and not (OPPOSITE[face] == move[0] and FACES.index(move[0]) < FACES.index(face))
    )


def scramble(seed: int, length: int) -> list[str]:
    """A random list of moves with no wasted turns, the same for the same seed."""
    rng = random.Random(seed)
    moves: list[str] = []
    while len(moves) < length:
        options = next_moves(moves[-1] if moves else None)
        moves.append(rng.choice(options))
    return moves


def piece_at(state: State, positions: tuple[int, ...]) -> str:
    """The faces of the piece sitting at some positions, sorted, such as "DFR"."""
    return "".join(sorted((color(state, p) for p in positions), key=FACES.index))


def where(state: State, piece: str) -> tuple[str, tuple[int, ...]]:
    """Where a piece, named by its home slot such as "DF", is now: the slot's name and positions.

    The positions come in the order of the piece's own faces, so the first one holds the sticker
    of the piece's first face. This is how the coach reads which way a piece is turned.
    """
    pieces = EDGES if len(piece) == 2 else CORNERS
    for slot, positions in pieces.items():
        if piece_at(state, positions) == piece:
            by_face = {color(state, p): p for p in positions}
            return slot, tuple(by_face[face] for face in piece)
    raise ValueError(f"No piece {piece}")


def is_home(state: State, piece: str) -> bool:
    """Whether a piece is in its own slot and turned the right way."""
    pieces = EDGES if len(piece) == 2 else CORNERS
    return all(color(state, p) == FACES[p // 9] for p in pieces[piece])


def from_colors(text: str) -> State:
    """A cube from 54 face letters, as colors() writes them.

    Each edge and corner is found by its colors, so any arrangement a real cube can reach comes
    back as the same state. Raises ValueError for one it can't, such as a missing piece.
    """
    if len(text) != 54 or any(c not in FACES for c in text):
        raise ValueError("A cube needs 54 stickers, each one of U R F D L B")
    if any(text[c] != FACES[i] for i, c in enumerate(CENTERS)):
        raise ValueError("The centers must be in their places: U R F D L B")
    state = list(range(54))
    for pieces in (EDGES, CORNERS):
        for positions in pieces.values():
            faces = [text[p] for p in positions]
            name = "".join(sorted(faces, key=FACES.index))
            if name not in pieces:
                raise ValueError(f"No piece has the colors {name}")
            home = pieces[name]
            home_by_face = {FACES[h // 9]: h for h in home}
            for position, face in zip(positions, faces, strict=True):
                state[position] = home_by_face[face]
    result = tuple(state)
    if sorted(result) != list(range(54)):
        raise ValueError("A piece appears twice")
    return result
