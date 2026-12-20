"""LayerLoop: coach, session and review tests."""

from __future__ import annotations

from layerloop import coach, method
from layerloop.cube import SOLVED, parse, turn_all
from layerloop.puzzles import Game, puzzle_game, solve_game
from layerloop.review import GameLog, review, round_half_up
from layerloop.session import Session


def puzzle(moves: str) -> Game:
    return Game("test", "Test", "exact", tuple(parse(moves)))


# --- Exact coaching ---


def test_a_best_move_counts_down_and_a_detour_counts_its_cost() -> None:
    state = turn_all(SOLVED, parse("R U"))
    best = coach.judge_exact(state, "U'")
    assert (best.verdict, best.extra, best.left) == ("best", 0, 1)
    detour = coach.judge_exact(state, "F")
    assert (detour.verdict, detour.extra, detour.left) == ("detour", 2, 3)
    assert "U' was better" in detour.message


def test_taking_back_the_last_move_is_told_apart_from_a_detour() -> None:
    state = turn_all(SOLVED, parse("R U F"))
    report = coach.judge_exact(state, "F", previous="F'")
    assert report.verdict == "undo"


def test_a_cube_out_of_reach_is_said_plainly_and_the_hint_leads_back() -> None:
    session = Session(puzzle_game(10))
    session.turn("U")
    session.turn("F")
    far = session.turn("D")
    assert far.verdict == "far" and "more than 8 moves" in far.message
    hint = session.hint()
    assert hint is not None and hint.move == "D'"
    session.turn("D'")
    back = session.turn("F'")
    assert back.verdict == "far" and back.message.startswith("Back where the coach can count")


def test_an_exact_hint_names_a_shortest_move() -> None:
    hint = coach.hint_exact(turn_all(SOLVED, parse("R U")))
    assert hint is not None and hint.move == "U'" and hint.left == 1


# --- Route coaching ---


def test_the_route_coach_counts_down_on_the_route_and_plans_again_off_it() -> None:
    state = turn_all(SOLVED, parse("R U F' L2 D B2 R'"))
    route = method.plan(state)
    on, rest = coach.judge_route(state, route[0].moves[0], route)
    assert on.verdict == "best" and on.left == coach.route_left(route) - 1
    off_move = next(m for m in ("U", "D", "F") if m != route[0].moves[0])
    off, replanned = coach.judge_route(state, off_move, route)
    assert coach.route_left(rest) == on.left
    assert off.verdict == "off" and off.extra == 0
    assert turn_all(turn_all(state, [off_move]), method.route_moves(replanned)) == SOLVED


def test_progress_is_only_announced_when_the_solve_gets_further() -> None:
    session = Session(solve_game(7, True))
    messages = []
    while not session.solved:
        messages.append(session.turn(session.hint().move).message)  # type: ignore[union-attr]
    finished = [m for m in messages if " done" in m]
    assert finished[0].startswith("Daisy done")
    assert len(finished) == len(set(finished))
    assert messages[-1] == "Solved."


# --- Sessions ---


def test_undo_and_redo_restore_the_cube_and_the_coach() -> None:
    session = Session(puzzle("R U"))
    session.turn("F")
    assert session.left == 3
    session.undo()
    assert (session.left, session.moves, session.undos) == (2, 0, 1)
    session.redo()
    assert session.left == 3 and session.moves == 1


def test_a_puzzle_is_solved_by_following_the_hints_and_reviewed_as_perfect() -> None:
    session = Session(puzzle_game(4))
    while not session.solved:
        session.turn(session.hint().move)  # type: ignore[union-attr]
    result = session.review()
    assert (result.score, result.stars, result.moves) == (100, 3, 4)
    assert result.headline == "A perfect solve: 4 moves, the fewest possible."


def test_show_me_marks_the_game_watched_and_restart_clears_it() -> None:
    session = Session(puzzle("R U"))
    step = session.demo_step()
    assert step is not None and session.watched
    session.restart()
    assert not session.watched and session.moves == 0


def test_a_lesson_task_ends_when_its_stage_is_done() -> None:
    from layerloop.lessons import lesson_game

    game = lesson_game("lesson-corners")
    assert game is not None
    session = Session(game)
    while not session.solved:
        session.turn(session.hint().move)  # type: ignore[union-attr]
    assert method.first_layer_done(session.state)
    assert not method.two_layers_done(session.state) or session.moves > 0


def test_a_whole_guided_solve_shows_its_stage_steadily() -> None:
    session = Session(solve_game(3, True))
    stages = []
    while not session.solved:
        stages.append(session.stage()[0])
        session.turn(session.hint().move)  # type: ignore[union-attr]
    assert stages == sorted(stages)


# --- The review ---


def test_the_review_scores_by_its_written_rules() -> None:
    log = GameLog("exact", 4, hints=1, undos=1, solved=True)
    log.reports = [coach.Report("U", "best", 0, 0, "")] * 5
    result = review(log)
    assert [part.points for part in result.parts] == [30, 32, 20, 3]
    assert result.stars == 2


def test_a_route_review_compares_with_the_coach_and_counts_moves_taken_back() -> None:
    log = GameLog("route", 100, solved=True)
    log.reports = [coach.Report("U", "best", 0, 0, "")] * 90 + [
        coach.Report("U'", "undo", 0, 0, "")
    ] * 10
    result = review(log)
    assert result.reference_name == "the coach's route"
    assert result.parts[2].points == 18
    assert result.headline == "Solved in 100 moves, exactly the coach's route."


def test_rounding_goes_half_up() -> None:
    assert [round_half_up(x) for x in (0.5, 1.5, 2.5)] == [1, 2, 3]
