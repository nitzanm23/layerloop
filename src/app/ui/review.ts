/**
 * LayerLoop: the review after a solve.
 *
 * The score and stars first, then the four parts of the score with the rule beside each, the
 * coach's notes from this game, and every move as a chip colored by the coach's verdict. It
 * settles with "next", "again" or "menu", or null when closed with Escape.
 */

import { t } from "../../i18n";
import type { Review } from "../engine/types";
import { h, stars } from "../dom";
import { showDialog } from "./dialog";

/** Opens the review and settles with the button that closed it. */
export function showReview(
  host: HTMLElement,
  result: Review,
  next: { label: string } | null,
): Promise<string | null> {
  const words = t().review;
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
        h("span", {}, words.outOf),
      ),
      stars(result.stars),
      h(
        "p",
        { class: "review-moves" },
        words.line(result.moves, result.reference_name, result.reference),
      ),
    ),
    h("p", { class: "review-headline" }, result.headline),
    h(
      "table",
      { class: "score-parts" },
      h("caption", { class: "visually-hidden" }, words.parts),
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
        "aria-label": words.trace,
      },
      ...result.reports.map((report) =>
        h("li", { class: `chip mark-${report.verdict}` }, report.move),
      ),
    ),
    h("p", { class: "legend" }, ...legendFor(result)),
    h("p", { class: "fine-print" }, words.finePrint),
  );
  return showDialog(host, {
    title: result.stars === 3 ? words.perfect : words.solved,
    body,
    actions: [
      { value: "menu", label: words.menu },
      { value: "again", label: words.again },
      ...(next
        ? [{ value: "next", label: next.label, tone: "primary" as const }]
        : []),
    ],
  });
}

/** The legend for the verdicts that appear in this game. */
function legendFor(result: Review): (HTMLElement | string)[] {
  const legend = t().review.legend;
  const names: Record<string, string> = {
    ...legend,
    best: result.coach === "exact" ? legend.best : t().onRoute,
  };
  const seen = new Set(result.reports.map((report) => report.verdict));
  return Object.entries(names)
    .filter(([verdict]) => seen.has(verdict as never))
    .flatMap(([verdict, name]) => [
      h("span", { class: `mark mark-${verdict}` }),
      ` ${name} `,
    ]);
}
