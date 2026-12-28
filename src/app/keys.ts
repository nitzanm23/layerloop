/**
 * LayerLoop: keyboard shortcuts on the play screen, as a pure function.
 *
 * commandFor turns a key event into a command, or null for a key the game doesn't use. The six
 * face letters turn their face, Shift turns it back, and the rest are actions. Keeping it apart
 * from the screen means the tests can check every shortcut without a page.
 */

import { t } from "../i18n";

/** What a key asks for. */
export type Command =
  | { kind: "turn"; move: string }
  | { kind: "undo" }
  | { kind: "redo" }
  | { kind: "hint" }
  | { kind: "next" }
  | { kind: "restart" }
  | { kind: "view" }
  | { kind: "help" };

/** The parts of a keyboard event that commandFor reads. */
export interface KeyInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

const FACE_KEYS = "urfdlb";

/** Returns the command for a key, or null for a key the game doesn't use. */
export function commandFor(event: KeyInput): Command | null {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const command = event.ctrlKey || event.metaKey;
  if (event.altKey) return null;
  if (command && key === "z") return { kind: event.shiftKey ? "redo" : "undo" };
  if (command && key === "y") return { kind: "redo" };
  if (command) return null;
  if (FACE_KEYS.includes(key) && key.length === 1)
    return {
      kind: "turn",
      move: key.toUpperCase() + (event.shiftKey ? "'" : ""),
    };
  switch (key) {
    case "Backspace":
      return { kind: "undo" };
    case "h":
      return { kind: "hint" };
    case "Enter":
      return { kind: "next" };
    case "n":
      return { kind: "restart" };
    case "v":
      return { kind: "view" };
    case "?":
      return { kind: "help" };
    default:
      return null;
  }
}

/** The shortcuts for the help dialog, in the order they are listed, in the game's language. */
export const shortcuts = (): readonly [string, string][] => t().help.keys;
