/**
 * LayerLoop: puts the Python runtime in public/python/ before "vite dev", "vite build" and the
 * tests.
 *
 * Pyodide (Python compiled to WebAssembly) is copied from node_modules, so the page never loads
 * Python from a CDN, with its shared memory made on first use (scripts/lazy-memory.mjs). The
 * layerloop package needs only the standard library, so no other package is copied. The package
 * itself is not copied either: the worker imports its .py files straight from python/src/.
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { lazySharedMemory } from "./lazy-memory.mjs";

const OUT = "public/python/pyodide";
const PYODIDE = "node_modules/pyodide";

const FILES = ["pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

mkdirSync(OUT, { recursive: true });
for (const file of FILES) {
  const from = `${PYODIDE}/${file}`;
  const to = `${OUT}/${file}`;
  // Copy only what is missing or older than node_modules, so "npm test" stays quick.
  if (
    !existsSync(to) ||
    statSync(to).size !== statSync(from).size ||
    statSync(to).mtimeMs < statSync(from).mtimeMs
  )
    copyFileSync(from, to);
}

// Pyodide's JavaScript is copied through the change, and written only when it differs.
const loader = lazySharedMemory(
  readFileSync(`${PYODIDE}/pyodide.asm.mjs`, "utf8"),
);
if (!loader.changed)
  console.warn("Pyodide's shared memory code changed: copied it unchanged");
const asm = `${OUT}/pyodide.asm.mjs`;
if (!existsSync(asm) || readFileSync(asm, "utf8") !== loader.code)
  writeFileSync(asm, loader.code);
console.log("Python runtime ready in public/python/");
