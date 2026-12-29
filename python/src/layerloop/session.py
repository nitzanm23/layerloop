"""One game in progress: the cube, the moves, undo and redo, hints, and the coach's verdicts.

The session keeps the coach's view up to date as the player turns. For a puzzle that is the
exact fewest moves left. For a whole solve it is the method's route from the current cube,
planned again whenever a move leaves it. Undo puts back the cube and the route as they were.
The coach, the route, and the review write in the session's language.
"""

from __future__ import annotations

from dataclasses import dataclass, field, replace

from . import coach, method, search
from .coach import Hint, Report
from .cube import MOVES, State, inverse, is_solved, turn
from .puzzles import Game, reference
from .review import GameLog, Review, review
from .words import Language, say


@dataclass
class Played:
    """One move on the record, with the cube and route from before it, for undo."""

    report: Report
    before: State
    route: list[method.Step] | None
    mark: coach.Mark


@dataclass
class Session:
    """The game in progress."""

    game: Game
    lang: Language = "en"
    state: State = field(init=False)
    record: list[Played] = field(default_factory=list)
    undone: list[Played] = field(default_factory=list)
    route: list[method.Step] | None = None
    hints: int = 0
    undos: int = 0
    # "Show me" played some of it, so a solve doesn't count.
    watched: bool = False
    # The furthest the method has come, which progress lines are measured against.
    mark: coach.Mark = (0, 0)

    def __post_init__(self) -> None:
        self.state = self.game.start
        if self.game.coach == "route":
            self.route = method.plan(self.state, self.game.goal, self.lang)
        self.mark = coach.progress_mark(self.state)

    # --- What the screen reads ---
    @property
    def moves(self) -> int:
        """Moves made so far."""
        return len(self.record)

    @property
    def solved(self) -> bool:
        """Whether the goal is reached: a solved cube, or the lesson's stage finished."""
        if self.game.goal is not None:
            return method.stage_done(self.state, self.game.goal)
        return is_solved(self.state)

    @property
    def left(self) -> int:
        """Fewest moves left (puzzles) or moves left on the coach's route (solves)."""
        if self.route is not None:
            return coach.route_left(self.route)
        found = search.distance(self.state)
        return found if found is not None else search.REACH + 1

    @property
    def can_undo(self) -> bool:
        """Whether there is a move to take back."""
        return bool(self.record)

    @property
    def can_redo(self) -> bool:
        """Whether there is an undone move to play again."""
        return bool(self.undone)

    @property
    def reports(self) -> list[Report]:
        """The coach's verdict on every move still on the record."""
        return [played.report for played in self.record]

    # --- Playing ---
    def turn(self, move: str) -> Report:
        """Plays one move and returns the coach's verdict on it."""
        if move not in MOVES:
            raise ValueError(f"{move!r} is not a move: use U R F D L B, with ' or 2")
        if self.solved:
            raise ValueError(say(self.lang, "game_solved"))
        previous = self.record[-1].report.move if self.record else None
        before, route, mark = self.state, self.route, self.mark
        if self.route is not None:
            report, self.route = coach.judge_route(
                self.state, move, self.route, previous, self.game.goal, self.lang
            )
        else:
            report = coach.judge_exact(self.state, move, previous, self.lang)
        self.state = turn(self.state, move)
        if self.game.coach == "route":
            progress, self.mark = coach.progress_message(self.state, self.mark, self.lang)
            if progress and report.verdict != "undo":
                report = replace(report, message=progress)
        self.record.append(Played(report, before, route, mark))
        self.undone.clear()
        return report

    def undo(self) -> Report | None:
        """Takes back the last move. Free in moves, counted as help."""
        if not self.record:
            return None
        played = self.record.pop()
        self.state, self.route, self.mark = played.before, played.route, played.mark
        self.undone.append(played)
        self.undos += 1
        return played.report

    def redo(self) -> Report | None:
        """Plays the last undone move again, with the same verdict."""
        if not self.undone:
            return None
        played = self.undone.pop()
        self.state = turn(played.before, played.report.move)
        self.mark = max(played.mark, coach.progress_mark(self.state))
        if played.route is not None:
            self.route = coach.judge_route(
                played.before, played.report.move, played.route, None, self.game.goal, self.lang
            )[1]
        self.record.append(played)
        return played.report

    def hint(self) -> Hint | None:
        """The coach's next move and its reason, without counting it as help."""
        if self.solved:
            return None
        if self.route is not None:
            return coach.hint_route(self.state, self.route)
        found = coach.hint_exact(self.state, self.lang)
        if found is None and self.record:
            # Out of the exact search's reach: the way back is to take moves back.
            last = self.record[-1].report.move
            back = inverse(last)
            return Hint(
                back,
                self.left,
                say(self.lang, "far_back", reach=search.REACH, back=back, last=last),
                (back,),
                len(method.STAGES),
                (),
            )
        return found

    def ask_hint(self) -> Hint | None:
        """A hint the player asked for, which counts as help in the review."""
        found = self.hint()
        if found is not None:
            self.hints += 1
        return found

    def demo_step(self) -> tuple[Hint, Report] | None:
        """Plays the coach's next move for "Show me". A game shown this way isn't scored."""
        found = self.hint()
        if found is None:
            return None
        self.watched = True
        return found, self.turn(found.move)

    def restart(self) -> None:
        """Starts the same game again, with a clean record."""
        self.state = self.game.start
        self.record.clear()
        self.undone.clear()
        self.route = (
            method.plan(self.state, self.game.goal, self.lang)
            if self.game.coach == "route"
            else None
        )
        self.hints = self.undos = 0
        self.watched = False
        self.mark = coach.progress_mark(self.state)

    # --- The review ---
    def log(self) -> GameLog:
        """What happened so far, for the review."""
        return GameLog(
            self.game.coach,
            reference(self.game),
            self.reports,
            self.hints,
            self.undos,
            self.solved,
        )

    def review(self) -> Review:
        """The review of the game so far."""
        return review(self.log(), self.lang)

    def stage(self) -> tuple[int, int, int]:
        """The stage the solve is working on, and how many of its four pieces are done now.

        The stage follows the coach's route, so it holds steady while an algorithm takes the
        cube apart for a moment. Without a route it is the cube's own first unfinished stage.
        """
        if self.solved:
            return len(method.STAGES), 4, 4
        index = self.route[0].stage if self.route else method.current_stage(self.state)
        if index >= len(method.STAGES):
            return index, 4, 4
        done, total = method.stage_progress(self.state, index)
        return index, done, total
