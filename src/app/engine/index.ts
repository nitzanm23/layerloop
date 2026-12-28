/**
 * LayerLoop: the engine for where the game runs.
 *
 * The desktop build calls the computer's own Python. The web build starts Pyodide in a Web
 * Worker, loaded with a dynamic import so the desktop build leaves Pyodide out of its bundle.
 */

import { DesktopEngine } from "./desktop";
import type { Engine } from "./types";

/** The engine for this build: pywebview on the desktop, Pyodide in a Worker on the web. */
export async function createEngine(): Promise<Engine> {
  if (__DESKTOP__) return new DesktopEngine();
  const { startBrowserEngine } = await import("./browser");
  return startBrowserEngine();
}

export type * from "./types";
