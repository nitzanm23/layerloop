/**
 * LayerLoop: the home screen.
 *
 * A cube scrambles and solves itself beside the title, with the coach's reason for each step and
 * the eight stages along a rail, so the first thing a visitor sees is what the game teaches.
 * Below are the ways to play, each with the player's progress: the Academy, a guided solve, the
 * daily puzzle, the puzzles and a free solve. The main button leads to the next lesson, and to a
 * free solve once the Academy is done. The website shows the credit lines at the bottom,
 * and the desktop app shows them in About.
 */

import { brandUrl, type Screen } from "../app";
import { startTour } from "../cube/tour";
import { h, icon, stars, type IconName } from "../dom";
import type { Lesson, Progress } from "../engine/types";
import { credit } from "../ui/credit";

/** The hero's main button: the Academy until every lesson is done, then a free solve */
export function mainAction(
  lessons: Lesson[],
  progress: Progress,
): { label: string; href: string; icon: IconName } {
  const next = lessons.find((lesson) => !progress.lessons[lesson.id]);
  if (!next)
    return { label: "Free solve", href: "#/new/solve", icon: "sliders" };
  const started = lessons.some((lesson) => progress.lessons[lesson.id]);
  return {
    label: started ? "Next lesson" : "Start learning",
    href: `#/academy/${next.id}`,
    icon: "book",
  };
}

/** One way to play, as a card */
function card(
  iconName: IconName,
  title: string,
  text: string,
  status: HTMLElement | string,
  href: string,
  tone = "",
): HTMLElement {
  return h(
    "a",
    { class: `mode ${tone}`, href },
    h("span", { class: "mode-icon" }, icon(iconName)),
    h("span", { class: "mode-title" }, title),
    h("span", { class: "mode-text" }, text),
    h("span", { class: "mode-status" }, status),
  );
}

/** Home: the self-solving cube, and the ways to play with progress on each */
export const homeScreen: Screen = (app, root) => {
  const { progress, catalog, lessons } = app;
  const today = catalog.daily;
  const daily = progress.best[today.id];
  const solvedPuzzles = catalog.puzzles.filter(
    (game) => progress.best[game.id],
  ).length;
  const lessonsDone = lessons.filter(
    (lesson) => progress.lessons[lesson.id],
  ).length;
  const main = mainAction(lessons, progress);
  const solves = progress.history.filter(
    (entry) => entry.id.startsWith("solve-") || entry.id.startsWith("guided-"),
  ).length;
  const show = startTour(app.motion);

  root.append(
    h(
      "main",
      { class: "home" },
      h(
        "header",
        { class: "home-bar" },
        h("img", {
          class: "home-logo",
          src: brandUrl("logo.svg"),
          width: 248,
          height: 44,
          alt: "LayerLoop",
        }),
        h("span", { class: "bar-spacer" }),
        app.homePage
          ? h(
              "a",
              { class: "bar-button labelled home-link", href: app.homePage },
              icon("home"),
              h("span", {}, "Home"),
            )
          : null,
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": "Settings",
            onclick: () => void app.openSettings(),
          },
          icon("settings"),
        ),
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": "About LayerLoop",
            onclick: () => void app.openAbout(),
          },
          icon("info"),
        ),
      ),
      h(
        "section",
        { class: "hero" },
        h(
          "div",
          { class: "hero-text" },
          h("h1", { tabindex: -1 }, "Solve the cube, one layer at a time."),
          h(
            "p",
            { class: "lede" },
            "A coach that knows the way. It shows the next step of the beginner's method, says why, and tells you how each turn went. Eight short lessons take you from your first turn to a solved cube.",
          ),
          h(
            "div",
            { class: "hero-actions" },
            h(
              "a",
              { class: "button primary", href: main.href },
              icon(main.icon),
              main.label,
            ),
            h(
              "a",
              { class: "button", href: "#/new/guided" },
              icon("cube"),
              "Guided solve",
            ),
          ),
        ),
        show.element,
      ),
      h(
        "nav",
        { class: "modes", "aria-label": "Ways to play" },
        card(
          "book",
          "Academy",
          "Eight lessons: the notation, the pieces, then each stage of the method.",
          `${lessonsDone} of ${lessons.length} lessons`,
          "#/academy",
        ),
        card(
          "cube",
          "Guided solve",
          "A full scramble, with the coach showing each step and the pieces it moves.",
          "A new scramble each time",
          "#/new/guided",
        ),
        card(
          "calendar",
          "Daily puzzle",
          `${today.reference} moves from solved, the same for everyone today. Find the fewest.`,
          daily ? stars(daily.stars) : "Not solved yet",
          `#/play/${today.id}`,
          "daily",
        ),
        card(
          "puzzle",
          "Puzzles",
          "Twelve short scrambles, from 2 to 7 moves, with the exact fewest moves.",
          `${solvedPuzzles} of ${catalog.puzzles.length} solved`,
          "#/puzzles",
        ),
        card(
          "sliders",
          "Free solve",
          "Your own solve. The coach stays quiet until you ask, and reviews it at the end.",
          solves ? `${solves} solved` : "Not tried yet",
          "#/new/solve",
        ),
      ),
      __DESKTOP__ ? null : credit("home-footer", brandUrl("logo.svg")),
    ),
  );
  return show.stop;
};
