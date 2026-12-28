/**
 * LayerLoop: Vite config, for the website and for the desktop app.
 *
 * The website (vite build) has the product page at / and in Hebrew at /he/ (made from the same
 * index.html by scripts/hebrew-page.ts), and the game at /app/.
 * DEPLOY_BASE sets the base path, such as /layerloop/ on GitHub Pages. Three.js is split into its
 * own chunk by the dynamic import in the 3D view, so the 2D game never downloads it.
 *
 * The desktop build (vite build --mode desktop) builds only the game, with relative paths, into
 * the Python package (python/src/layerloop/desktop/ui/), where pywebview serves it. It sets
 * __DESKTOP__, which makes the page call the computer's own Python instead of starting Pyodide,
 * and save to the app's save files. "npm run dev:desktop" serves that same game with hot reload,
 * for layerloop-desktop --ui http://localhost:5174/.
 */

import { cpSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import { hebrewPage } from "./scripts/hebrew-page.ts";
import { PAGE_HE } from "./src/i18n/page-he.ts";

const DESKTOP_UI = resolve("python/src/layerloop/desktop/ui");
const { version } = JSON.parse(readFileSync("package.json", "utf8")) as {
  version: string;
};

/** Removes the head tags only the website needs, between the "Website only" comments. */
const websiteOnly = (): Plugin => ({
  name: "layerloop-website-only",
  transformIndexHtml: (html) =>
    html.replace(/\s*<!-- Website only[\s\S]*?<!-- \/Website only -->/, ""),
});

/** Copies the brand files the game shows into the desktop build. */
const desktopAssets = (): Plugin => ({
  name: "layerloop-desktop-assets",
  closeBundle() {
    cpSync(resolve("public/brand"), resolve(DESKTOP_UI, "brand"), {
      recursive: true,
    });
  },
});

export default defineConfig(({ mode, command }) => {
  const desktop = mode === "desktop";
  return {
    root: desktop ? "app" : ".",
    base: desktop ? "./" : process.env.DEPLOY_BASE || "/",
    // The desktop dev server (npm run dev:desktop) still serves public/, for the brand files.
    publicDir: desktop
      ? command === "build"
        ? false
        : resolve("public")
      : "public",
    define: {
      __DESKTOP__: JSON.stringify(desktop),
      __APP_VERSION__: JSON.stringify(version),
    },
    plugins: desktop ? [websiteOnly(), desktopAssets()] : [hebrewPage(PAGE_HE)],
    // Pyodide loads its own files at run time, so Vite must leave it as it is.
    optimizeDeps: { exclude: ["pyodide"] },
    worker: { format: "es" },
    build: {
      target: "es2022",
      sourcemap: false,
      // Three.js is about 600 kB, in its own chunk that only the 3D view loads.
      chunkSizeWarningLimit: 700,
      outDir: desktop ? DESKTOP_UI : "dist",
      emptyOutDir: true,
      rollupOptions: {
        input: desktop
          ? resolve("app/index.html")
          : { site: resolve("index.html"), app: resolve("app/index.html") },
      },
    },
    // Vitest reads this file too. Page tests opt into a simulated browser per file.
    test: {
      include: ["tests/**/*.test.ts"],
      environment: "node",
      restoreMocks: true,
      // Starting Pyodide takes a few seconds.
      testTimeout: 60_000,
      hookTimeout: 60_000,
    },
  };
});
