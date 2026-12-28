/**
 * LayerLoop: the keyboard shortcuts and the ways to move, in a dialog.
 */

import { t } from "../../i18n";
import { shortcuts } from "../keys";
import { h } from "../dom";
import { showDialog } from "./dialog";

/** Opens the shortcuts dialog. */
export async function showHelp(host: HTMLElement): Promise<void> {
  const words = t().help;
  const body = h(
    "div",
    { class: "help" },
    h("p", {}, words.text),
    h(
      "table",
      { class: "shortcuts" },
      h("caption", { class: "visually-hidden" }, words.caption),
      h(
        "tbody",
        {},
        ...shortcuts().map(([keys, action]) =>
          h(
            "tr",
            {},
            h("th", { scope: "row" }, h("kbd", {}, keys)),
            h("td", {}, action),
          ),
        ),
      ),
    ),
  );
  await showDialog(host, {
    title: words.title,
    body,
    actions: [{ value: "close", label: words.close, tone: "primary" }],
  });
}
