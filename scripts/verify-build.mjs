/**
 * LayerLoop: build check.
 *
 * Runs after "vite build" (npm run build) and fails the build if dist/ is missing a page (the
 * product page in English and Hebrew, and the game), the brand files, icons, screenshots,
 * fonts, the manifest or sitemap, the Pyodide runtime, or the layerloop package inside the
 * worker, or if Three.js or Python ended up in the product page's download.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

/** @typedef {{ purpose?: string }} ManifestIcon */

// --- Static files ---
const required = [
  "index.html",
  "he/index.html",
  "app/index.html",
  "manifest.webmanifest",
  "favicon.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "web-app-manifest-192x192.png",
  "web-app-manifest-512x512.png",
  "web-app-manifest-maskable-512x512.png",
  "og-image.jpg",
  "sitemap.xml",
  "brand/logo.svg",
  "brand/logo-dark.svg",
  "brand/mark.svg",
  "screens/play-2d.webp",
  "screens/play-3d.webp",
];
for (const file of required)
  assert.ok(existsSync(`dist/${file}`), `Missing build asset: ${file}`);

// --- Manifest and page heads ---
const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
assert.ok(
  manifest.icons.some(
    (/** @type {ManifestIcon} */ icon) => icon.purpose === "maskable",
  ),
  "The manifest needs a maskable icon",
);
for (const page of ["index.html", "he/index.html", "app/index.html"]) {
  const html = readFileSync(`dist/${page}`, "utf8");
  assert.ok(html.includes("og:image"), `${page} lost its social preview`);
  assert.ok(
    html.includes("manifest.webmanifest"),
    `${page} lost its manifest link`,
  );
}

// --- The Hebrew page: right to left, sharing the English page's script and styles ---
const hebrew = readFileSync("dist/he/index.html", "utf8");
assert.ok(
  /<html lang="he" dir="rtl">/.test(hebrew),
  "he/index.html is not a right to left Hebrew page",
);
const scriptOf = (/** @type {string} */ page) =>
  page.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1];
const english = readFileSync("dist/index.html", "utf8");
assert.ok(
  scriptOf(english) && scriptOf(english) === scriptOf(hebrew),
  "The Hebrew page does not load the built script",
);
assert.ok(
  !/\sdata-i18n(-attr)?="/.test(english + hebrew),
  "A page still carries its translation markers",
);

// --- Scripts: Three.js lives in its own chunk, which only the 3D view loads ---
const assets = readdirSync("dist/assets");
const scripts = assets.filter((file) => file.endsWith(".js"));
const threeChunk = scripts.filter((file) =>
  readFileSync(`dist/assets/${file}`, "utf8").includes("WebGLRenderer"),
);
assert.equal(threeChunk.length, 1, "Three.js should be in exactly one chunk");
const appHtml = readFileSync("dist/app/index.html", "utf8");
assert.ok(
  !appHtml.includes(threeChunk[0] ?? ""),
  "The game page loads Three.js up front instead of on demand",
);

// --- Python: Pyodide on the site itself, and the package bundled into the worker ---
for (const file of [
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
])
  assert.ok(
    existsSync(`dist/python/pyodide/${file}`),
    `Missing Pyodide file: ${file}`,
  );
const workers = scripts.filter((file) =>
  readFileSync(`dist/assets/${file}`, "utf8").includes(
    "from layerloop.engine import Engine",
  ),
);
assert.equal(
  workers.length,
  1,
  "The Python worker should be in exactly one chunk",
);
const worker = readFileSync(`dist/assets/${workers[0]}`, "utf8");
// Each module's first docstring line must be in the worker, so a module left out of the glob
// fails here instead of in a player's browser.
const PACKAGE = "python/src/layerloop";
for (const file of readdirSync(PACKAGE).filter((name) =>
  name.endsWith(".py"),
)) {
  const first = readFileSync(`${PACKAGE}/${file}`, "utf8").split("\n")[0] ?? "";
  assert.ok(
    worker.includes(first.replace(/^"""/, "").slice(0, 40)),
    `The worker is missing layerloop/${file}`,
  );
}
const siteHtml = readFileSync("dist/index.html", "utf8");
assert.ok(
  !siteHtml.includes(workers[0] ?? "") && !siteHtml.includes("pyodide"),
  "The product page loads Python, which only the game needs",
);

// --- Fonts ---
for (const font of [
  "unbounded",
  "hanken-grotesk",
  "fredoka-hebrew",
  "assistant-hebrew",
])
  assert.ok(
    assets.some((file) => file.startsWith(font) && file.endsWith(".woff2")),
    `Missing font: ${font}`,
  );

console.log(
  "Build verified: pages, assets, screenshots, fonts, Pyodide, the Python worker, and Three.js in its own chunk.",
);
