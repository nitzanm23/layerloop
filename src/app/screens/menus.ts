/**
 * LayerLoop: the lists to choose a game from, and the screen that opens one.
 *
 * Puzzles show the daily puzzle first, then the set of twelve, each with a small drawing of its
 * scrambled cube, its fewest moves and the best result so far. The Academy lists its lessons
 * with their stars. The game screen asks the engine for the game in the URL and opens
 * PlayScreen. A link to new/guided or new/solve asks the engine for a fresh scramble first.
 */

import type { App, Screen } from "../app";
import { IsoCube } from "../cube/iso";
import { h, icon, stars } from "../dom";
import type { Game } from "../engine/types";
import { PlayScreen } from "./play";

/** The header of a list screen, with the way back */
function listHeader(title: string, text: string): HTMLElement {
  return h(
    "header",
    { class: "list-header" },
    h(
      "a",
      { class: "bar-button labelled", href: "#/" },
      icon("back"),
      h("span", {}, "Menu"),
    ),
    h("div", {}, h("h1", { tabindex: -1 }, title), h("p", {}, text)),
  );
}

/** A small drawing of a game's starting cube */
function preview(cube: string): SVGSVGElement {
  const drawing = new IsoCube("");
  drawing.show(cube);
  drawing.element.setAttribute("aria-hidden", "true");
  drawing.element.removeAttribute("role");
  return drawing.element;
}

/** One puzzle in a list, with its drawing, fewest moves and best result */
function puzzleTile(app: App, game: Game, label: string): HTMLElement {
  const best = app.progress.best[game.id];
  const name = game.title.replace(/^.*?: /, "");
  return h(
    "a",
    { class: `tile${best ? " solved" : ""}`, href: `#/play/${game.id}` },
    preview(game.start),
    h("span", { class: "tile-label" }, label),
    h("span", { class: "tile-name" }, name),
    h("span", { class: "tile-goal" }, `${game.reference} moves`),
    best
      ? h(
          "span",
          { class: "tile-status" },
          stars(best.stars),
          `Best ${best.moves}`,
        )
      : h("span", { class: "tile-status" }, "Not solved yet"),
  );
}

/** Today's daily puzzle and the set of twelve */
export const puzzlesScreen: Screen = (app, root) => {
  const today = app.catalog.daily;
  root.append(
    h(
      "main",
      { class: "list" },
      listHeader(
        "Puzzles",
        "Short scrambles, two to seven moves from solved. The coach knows the exact fewest moves for every one, so it can tell you after each turn whether it was one of the best.",
      ),
      h("h2", { class: "list-section" }, "Today"),
      h(
        "div",
        { class: "tiles" },
        puzzleTile(app, today, today.title.replace(/: .*/, "")),
      ),
      h("h2", { class: "list-section" }, "The set"),
      h(
        "div",
        { class: "tiles" },
        ...app.catalog.puzzles.map((game, index) =>
          puzzleTile(app, game, `Puzzle ${index + 1}`),
        ),
      ),
    ),
  );
};

/** The Academy: the eight lessons with their stars */
export const academyScreen: Screen = (app, root) => {
  root.append(
    h(
      "main",
      { class: "list" },
      listHeader(
        "Academy",
        "Eight short lessons, from the first turn to a solved cube. Each has something to read, a demonstration, a cube to work on and one question.",
      ),
      h(
        "ol",
        { class: "lessons" },
        ...app.lessons.map((lesson, index) => {
          const earned = app.progress.lessons[lesson.id];
          return h(
            "li",
            {},
            h(
              "a",
              {
                class: `lesson-card${earned ? " done" : ""}`,
                href: `#/academy/${lesson.id}`,
              },
              h("span", { class: "lesson-number" }, String(index + 1)),
              h("span", { class: "lesson-title" }, lesson.title),
              h("span", { class: "lesson-summary" }, lesson.summary),
              earned
                ? stars(earned)
                : h("span", { class: "lesson-status" }, "Not started"),
            ),
          );
        }),
      ),
    ),
  );
};

/** Where the review's Next button leads after a game */
export function nextFor(
  app: App,
  game: Game,
): { label: string; path: string } | null {
  const puzzle = /^puzzle-(\d+)$/.exec(game.id);
  if (puzzle) {
    const number = Number(puzzle[1]);
    return number < app.catalog.puzzles.length
      ? { label: `Puzzle ${number + 1}`, path: `play/puzzle-${number + 1}` }
      : { label: "All puzzles", path: "puzzles" };
  }
  if (game.id.startsWith("daily-"))
    return { label: "More puzzles", path: "puzzles" };
  if (game.id.startsWith("guided-"))
    return { label: "Another guided solve", path: "new/guided" };
  if (game.id.startsWith("solve-"))
    return { label: "Another scramble", path: "new/solve" };
  return null;
}

/** A game, from the id in the URL */
export const playScreen: Screen = (app, root, path) => {
  const id = path[0] ?? "";
  let screen: PlayScreen | null = null;
  let closed = false;
  void app.engine.call("game", id).then((game) => {
    if (closed) return;
    if (!game) {
      app.go("");
      return;
    }
    screen = new PlayScreen(app, game, { next: nextFor(app, game) });
    root.append(screen.element);
    root.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  });
  return () => {
    closed = true;
    screen?.destroy();
  };
};

/** A fresh scramble: asks the engine for one, then opens it in place of this link */
export const newScreen: Screen = (app, _root, path) => {
  const guided = path[0] !== "solve";
  void app.engine.call("new_solve", guided).then((id) => {
    // Replacing the history entry means Back skips this step and leaves the game
    history.replaceState(null, "", `#/play/${id}`);
    void app.go(`play/${id}`);
  });
};
