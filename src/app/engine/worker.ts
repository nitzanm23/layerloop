/**
 * LayerLoop: the Python worker of the web app.
 *
 * Starts Pyodide (Python compiled to WebAssembly), writes the layerloop package into Python's file
 * system from the repository's own .py files, and runs each call the page sends. The package
 * needs only the standard library, so nothing else is installed. It all runs in a Web Worker,
 * so the board keeps animating while Python searches.
 */

import { loadPyodide, type PyodideAPI } from "pyodide";
import { GLUE } from "./glue";
import type { Reply, Request } from "./protocol";

// The package's source files, bundled as text. The desktop/ folder is left out: it needs a
// window, which the browser does not have.
const sources = import.meta.glob<string>("../../../python/src/layerloop/*.py", {
  query: "?raw",
  import: "default",
  eager: true,
});

const root = new URL(`${import.meta.env.BASE_URL}python/`, self.location.href);

const post = (reply: Reply) => self.postMessage(reply);

async function start(): Promise<PyodideAPI> {
  const python = await loadPyodide({
    indexURL: new URL("pyodide/", root).href,
  });
  python.FS.mkdirTree("/home/pyodide/layerloop");
  for (const [path, text] of Object.entries(sources)) {
    const name = path.split("/").pop() ?? "";
    python.FS.writeFile(`/home/pyodide/layerloop/${name}`, text);
  }
  python.runPython(GLUE);
  const versions = python.globals.get("call")("versions", "[]") as string;
  post({
    kind: "ready",
    versions: JSON.parse(versions) as Record<string, string>,
  });
  return python;
}

const ready = start();
ready.catch((error: unknown) =>
  post({
    kind: "failed",
    message: error instanceof Error ? error.message : String(error),
  }),
);

self.onmessage = async (event: MessageEvent<Request>) => {
  const { id, call, args } = event.data;
  const python = await ready;
  try {
    const value = python.globals.get("call")(call, args) as string;
    post({ kind: "result", id, value });
  } catch (error) {
    // Python errors carry the whole traceback. The page shows only its last line, which is the
    // message the engine wrote, such as "This game is closed. Open it again from the menu.".
    const text = error instanceof Error ? error.message : String(error);
    const lines = text.trim().split("\n");
    const last = lines[lines.length - 1] ?? text;
    post({ kind: "error", id, message: last.replace(/^\w+Error: /, "") });
  }
};
