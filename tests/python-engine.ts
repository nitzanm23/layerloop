/**
 * LayerLoop: the Python engine for the tests, running in Pyodide under Node.
 *
 * It does what the web app's worker does, without the Worker: the same Pyodide files from
 * public/python/, the layerloop package's .py files written into Python's file system, and the
 * worker's own glue code. So the app tests play against the real rules, not a stand-in. Needs
 * public/python/ (npm test prepares it first).
 */

import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { loadPyodide, type PyodideAPI } from "pyodide";
import { GLUE } from "../src/app/engine/glue";
import type {
  CallName,
  Calls,
  Engine,
  Versions,
} from "../src/app/engine/types";

const PACKAGE = "python/src/layerloop";

let started: Promise<PyodideAPI> | null = null;

/** Pyodide with the layerloop package and the glue loaded, started once per test file. */
export function startPython(): Promise<PyodideAPI> {
  started ??= (async () => {
    const python = await loadPyodide({
      indexURL: resolve("public/python/pyodide") + "/",
    });
    python.FS.mkdirTree("/home/pyodide/layerloop");
    for (const name of readdirSync(PACKAGE).filter((file) =>
      file.endsWith(".py"),
    ))
      python.FS.writeFile(
        `/home/pyodide/layerloop/${name}`,
        readFileSync(`${PACKAGE}/${name}`, "utf8"),
      );
    python.runPython(GLUE);
    return python;
  })();
  return started;
}

/** Runs one engine call the way the worker does: JSON text in, JSON text out. */
export async function callPython(
  name: string,
  ...args: unknown[]
): Promise<string> {
  const python = await startPython();
  return python.globals.get("call")(name, JSON.stringify(args)) as string;
}

/** An Engine for App, backed by Pyodide. */
export class PythonEngine implements Engine {
  readonly kind = "test";
  readonly ready: Promise<Versions> = callPython("versions").then(
    (text) => JSON.parse(text) as Versions,
  );

  async call<K extends CallName>(
    name: K,
    ...args: Calls[K][0]
  ): Promise<Calls[K][1]> {
    return JSON.parse(await callPython(name, ...args)) as Calls[K][1];
  }
}
