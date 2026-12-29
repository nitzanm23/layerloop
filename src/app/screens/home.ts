/**
 * LayerLoop: the home screen.
 *
 * A cube scrambles and solves itself beside the title, with the coach's reason for each step and
 * the eight stages along a rail, so the first thing a visitor sees is what the game teaches.
 * Below are the ways to play, each with the player's progress: the Academy, a guided solve, the
 * daily puzzle, the puzzles, and a free solve. The main button leads to the next lesson, and to a
 * free solve once the Academy is done. The website shows the credit lines at the bottom,
 * and the desktop app shows them in About.
 */

import { t } from "../../i18n";
import { brandUrl, type Screen } from "../app";
import { startTour } from "../cube/tour";
import { h, icon, stars, type IconName } from "../dom";
import type { Lesson, Progress } from "../engine/types";
import { credit } from "../ui/credit";

/** The hero's main button: the Academy until every lesson is done, then a free solve. */
export function mainAction(
  lessons: Lesson[],
  progress: Progress,
): { label: string; href: string; icon: IconName } {
  const words = t().home;
  const next = lessons.find((lesson) => !progress.lessons[lesson.id]);
  if (!next) return { label: words.free, href: "#/new/solve", icon: "sliders" };
  const started = lessons.some((lesson) => progress.lessons[lesson.id]);
  return {
    label: started ? words.nextLesson : words.start,
    href: `#/academy/${next.id}`,
    icon: "book",
  };
}

/** One way to play, as a card. */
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

/** Home: the self-solving cube, and the ways to play with progress on each. */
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
  const words = t().home;
  const bar = t().bar;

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
              h("span", {}, bar.home),
            )
          : null,
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": bar.settings,
            onclick: () => void app.openSettings(),
          },
          icon("settings"),
        ),
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": bar.about,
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
          h("h1", { tabindex: -1 }, words.title),
          h("p", { class: "lede" }, words.lede),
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
              words.guided,
            ),
          ),
        ),
        show.element,
      ),
      h(
        "nav",
        { class: "modes", "aria-label": words.modes },
        card(
          "book",
          words.academy,
          words.academyText,
          words.lessonsDone(lessonsDone, lessons.length),
          "#/academy",
        ),
        card(
          "cube",
          words.guided,
          words.guidedText,
          words.guidedStatus,
          "#/new/guided",
        ),
        card(
          "calendar",
          words.daily,
          words.dailyText(today.reference),
          daily ? stars(daily.stars) : words.notSolved,
          `#/play/${today.id}`,
          "daily",
        ),
        card(
          "puzzle",
          words.puzzles,
          words.puzzlesText,
          words.solved(solvedPuzzles, catalog.puzzles.length),
          "#/puzzles",
        ),
        card(
          "sliders",
          words.free,
          words.freeText,
          solves ? words.solves(solves) : words.notTried,
          "#/new/solve",
        ),
      ),
      __DESKTOP__ ? null : credit("home-footer", brandUrl("logo.svg")),
    ),
  );
  return show.stop;
};
