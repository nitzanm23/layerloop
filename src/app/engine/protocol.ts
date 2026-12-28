/**
 * LayerLoop: the messages between the page and the Python worker.
 *
 * A request names an engine call and carries its arguments as JSON text. The worker answers
 * with the same id, so the page knows which promise to settle.
 */

import type { CallName, Versions } from "./types";

/** A call the page sends to the worker. */
export interface Request {
  id: number;
  call: CallName;
  /** The arguments as a JSON array. */
  args: string;
}

/** What the worker sends back: ready, failed, or the answer to one call. */
export type Reply =
  | { kind: "ready"; versions: Versions }
  | { kind: "failed"; message: string }
  | { kind: "result"; id: number; value: string }
  | { kind: "error"; id: number; message: string };
