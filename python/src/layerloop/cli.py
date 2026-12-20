"""The engine from a terminal: solve any cube with the method, or a short one exactly.

layerloop solve "R U F' L2 D"     the method's route, stage by stage, with reasons
layerloop fewest "R U F' L2"      the fewest moves, for a cube up to 8 moves from solved
layerloop daily 2026-12-20        the daily puzzle for a date and its shortest solution
layerloop scramble                a fresh 25-move scramble
"""

from __future__ import annotations

import argparse
import datetime
from collections.abc import Sequence

from . import __version__, method, search
from .cube import SOLVED, notation, parse, scramble, turn_all
from .puzzles import daily_game, new_seed


def route_text(moves: Sequence[str]) -> str:
    """The method's route for a scrambled cube, one numbered step per line."""
    route = method.plan(turn_all(SOLVED, moves))
    lines = []
    stage = -1
    for number, step in enumerate(route, start=1):
        if step.stage != stage:
            stage = step.stage
            lines.append(f"\n{method.STAGES[stage].name}")
        lines.append(f"{number:>4}. {notation(step.moves)}\n      {step.text}")
    total = sum(len(step.moves) for step in route)
    lines.append(f"\n{total} moves.")
    return "\n".join(lines).lstrip()


def fewest_text(moves: Sequence[str]) -> str:
    """The fewest moves back to solved, or a note that the cube is too far out."""
    solution = search.solve(turn_all(SOLVED, moves))
    if solution is None:
        return f"More than {search.REACH} moves from solved. Try: layerloop solve"
    if not solution:
        return "Already solved."
    return f"{notation(solution)}  ({len(solution)} moves, the fewest)"


def main(argv: Sequence[str] | None = None) -> int:
    """Runs one command and returns the exit code."""
    parser = argparse.ArgumentParser(prog="layerloop", description="LayerLoop in a terminal")
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    commands = parser.add_subparsers(dest="command", required=True)
    solve_parser = commands.add_parser("solve", help="the method's route for a scramble")
    solve_parser.add_argument("moves")
    fewest_parser = commands.add_parser("fewest", help="the fewest moves, up to 8")
    fewest_parser.add_argument("moves")
    daily_parser = commands.add_parser("daily", help="the daily puzzle for a date")
    daily_parser.add_argument("date", nargs="?", default=datetime.date.today().isoformat())
    commands.add_parser("scramble", help="a fresh 25-move scramble")
    args = parser.parse_args(argv)

    if args.command in ("solve", "fewest"):
        try:
            moves = parse(args.moves)
        except ValueError as error:
            parser.error(str(error))
        print(route_text(moves) if args.command == "solve" else fewest_text(moves))
    elif args.command == "daily":
        try:
            game = daily_game(args.date)
        except ValueError:
            parser.error("the date must look like 2026-12-20")
        print(f"{game.title}\nScramble: {notation(game.setup)}")
        print(f"Solution: {fewest_text(game.setup)}")
    else:
        print(notation(scramble(new_seed(), 25)))
    return 0
