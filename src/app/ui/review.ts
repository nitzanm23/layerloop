/**
 * LayerLoop: the review after a solve.
 *
 * The score and stars first, then the four parts of the score with the rule beside each, the
 * coach's notes from this game, and every move as a chip colored by the coach's verdict. It
 * settles with "next", "again" or "menu", or null when closed with Escape.
 */

import type { Review } from "../engine/types";
import { h, stars } from "../dom";
import { showDialog } from "./dialog";

/** Opens the review and settles with the button that closed it */
export function showReview(
  host: HTMLElement,
  result: Review,
  next: { label: string } | null,
): Promise<string | null> {
  const body = h(
    "div",
    { class: "review" },
    h(
      "div",
      { class: "review-score" },
      h(
        "p",
        { class: "score" },
        h("strong", {}, String(result.score)),
        h("span", {}, "/ 100"),
      ),
      stars(result.stars),
      h(
        "p",
        { class: "review-moves" },
        `${result.moves} moves. ${result.reference_name.replace(/^./, (c) => c.toUpperCase())}: ${result.reference}.`,
      ),
    ),
    h("p", { class: "review-headline" }, result.headline),
    h(
      "table",
      { class: "score-parts" },
      h("caption", { class: "visually-hidden" }, "How the score is made"),
      h(
        "tbody",
        {},
        ...result.parts.map((part) =>
          h(
            "tr",
            {},
            h("th", { scope: "row" }, part.label),
            h("td", { class: "points" }, `${part.points} / ${part.max}`),
            h("td", { class: "rule" }, part.rule),
          ),
        ),
      ),
    ),
    result.notes.length
      ? h(
          "ul",
          { class: "review-notes" },
          ...result.notes.map((note) => h("li", {}, note)),
        )
      : null,
    h(
      "ol",
      {
        class: "chips review-trace",
        "aria-label": "Every move, colored by the coach's verdict",
      },
      ...result.reports.map((report) =>
        h("li", { class: `chip mark-${report.verdict}` }, report.move),
      ),
    ),
    h("p", { class: "legend" }, ...legendFor(result)),
    h(
      "p",
      { class: "fine-print" },
      "Speed never counts. This scores this game, not you.",
    ),
  );
  return showDialog(host, {
    title: result.stars === 3 ? "Perfect" : "Solved",
    body,
    actions: [
      { value: "menu", label: "Menu" },
      { value: "again", label: "Play again" },
      ...(next
        ? [{ value: "next", label: next.label, tone: "primary" as const }]
        : []),
    ],
  });
}

/** The legend for the verdicts that appear in this game */
function legendFor(result: Review): (HTMLElement | string)[] {
  const names: Record<string, string> = {
    best: result.reference_name === "fewest moves" ? "Best" : "On the route",
    detour: "Detour",
    off: "Own way",
    undo: "Took back",
    far: "Out of reach",
  };
  const seen = new Set(result.reports.map((report) => report.verdict));
  return Object.entries(names)
    .filter(([verdict]) => seen.has(verdict as never))
    .flatMap(([verdict, name]) => [
      h("span", { class: `mark mark-${verdict}` }),
      ` ${name} `,
    ]);
}
