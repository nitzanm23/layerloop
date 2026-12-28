/**
 * LayerLoop: the engine of the desktop app, which calls Python through pywebview.
 *
 * pywebview puts each public method of DesktopApi (layerloop/desktop/api.py) on
 * window.pywebview.api, as a function that returns a promise. call() runs the same Engine the
 * web app runs in Pyodide, in the computer's own Python. A problem comes back as { error }
 * instead of an exception, which this class turns into a rejected promise, so the screens
 * handle it the same way as in the browser.
 */

import type { CallName, Calls, Engine, Versions } from "./types";

type Saved = "progress" | "settings";

/** The methods of DesktopApi the page calls. */
export interface DesktopApi {
  call(name: string, args: string): Promise<string | { error: string }>;
  load(kind: Saved): Promise<string | null>;
  save(kind: Saved, json: string): Promise<{ error: string } | null>;
  versions(): Promise<Versions>;
}

declare global {
  interface Window {
    pywebview?: { api: DesktopApi };
  }
}

/** Whether pywebview has finished putting the API's functions on the window. */
const complete = (): boolean =>
  typeof window.pywebview?.api?.versions === "function";

/**
 * pywebview's API, once every function is on it. pywebview creates window.pywebview.api first
 * and adds the functions a moment later, so an early check can find the object still empty. The
 * pywebviewready event usually marks the moment, and a short poll covers a load that missed it.
 */
export function desktopApi(): Promise<DesktopApi> {
  return new Promise((resolve) => {
    const check = () => {
      if (!complete()) return false;
      window.removeEventListener("pywebviewready", onReady);
      clearInterval(poll);
      resolve(window.pywebview!.api);
      return true;
    };
    const onReady = () => void check();
    window.addEventListener("pywebviewready", onReady);
    const poll = setInterval(check, 50);
    check();
  });
}

/** The engine of the desktop app: the computer's own Python, through pywebview. */
export class DesktopEngine implements Engine {
  readonly kind = "desktop";
  readonly ready: Promise<Versions>;

  constructor(private api: Promise<DesktopApi> = desktopApi()) {
    this.ready = api.then((found) => found.versions());
  }

  async call<K extends CallName>(
    name: K,
    ...args: Calls[K][0]
  ): Promise<Calls[K][1]> {
    const answer = await (await this.api).call(name, JSON.stringify(args));
    if (typeof answer !== "string") throw new Error(answer.error);
    return JSON.parse(answer) as Calls[K][1];
  }
}
