/**
 * LayerLoop: the keyboard shortcuts and the ways to move, in a dialog.
 */

import { SHORTCUTS } from "../keys";
import { h } from "../dom";
import { showDialog } from "./dialog";

/** Opens the shortcuts dialog */
export async function showHelp(host: HTMLElement): Promise<void> {
  const body = h(
    "div",
    { class: "help" },
    h(
      "p",
      {},
      "Hold the cube with yellow on top and green facing you. A letter names a face: U up, D down, F front, B back, R right, L left. A letter alone turns that face clockwise, as you look at it. An apostrophe turns it counterclockwise, and a 2 turns it twice. Drag a sticker, tap the pad under the cube, or use the keys.",
    ),
    h(
      "table",
      { class: "shortcuts" },
      h("caption", { class: "visually-hidden" }, "Keyboard shortcuts"),
      h(
        "tbody",
        {},
        ...SHORTCUTS.map(([keys, action]) =>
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
    title: "How to move",
    body,
    actions: [{ value: "close", label: "Close", tone: "primary" }],
  });
}
