// @vitest-environment happy-dom
/**
 * LayerLoop: app tests, in a simulated browser.
 *
 * The screens open from the URL, a puzzle is played to the end, the coach and the trace follow
 * each turn, the review opens with the score, and progress is saved. Turns are instant here
 * (reduced motion), and the cube is the flat 2D net, since happy-dom has no WebGL. The App plays
 * against the real Python engine, running in Pyodide (tests/python-engine.ts).
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../src/app/app";
import { homeScreen } from "../src/app/screens/home";
import {
  academyScreen,
  newScreen,
  playScreen,
  puzzlesScreen,
} from "../src/app/screens/menus";
import { lessonScreen } from "../src/app/screens/lesson";
import { STORAGE_KEYS } from "../src/app/store";
import { PythonEngine } from "./python-engine";

const engine = new PythonEngine();

/** happy-dom has no ResizeObserver or matchMedia, which the views use. */
class Observer {
  observe() {}
  disconnect() {}
}

const tick = (milliseconds = 0) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function startApp(hash = ""): Promise<App> {
  location.hash = hash;
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  const app = new App(
    root,
    {
      home: homeScreen,
      new: newScreen,
      puzzles: puzzlesScreen,
      academy: (a, r, path) =>
        path[0] ? lessonScreen(a, r, path) : academyScreen(a, r, path),
      play: playScreen,
    },
    { engine },
  );
  await app.start();
  // Setting the hash above fires hashchange a moment later, which opens the screen again.
  await tick(5);
  return app;
}

/** Waits until the screen shows something, since every screen change goes through Python. */
async function until(check: () => boolean, limit = 3000): Promise<void> {
  const end = Date.now() + limit;
  while (!check()) {
    if (Date.now() > end) throw new Error("The screen never got there");
    await tick(5);
  }
}

const press = (key: string, shiftKey = false) =>
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key, shiftKey, bubbles: true }),
  );

const tap = (move: string) =>
  document.querySelector<HTMLButtonElement>(`[data-move="${move}"]`)!.click();

const text = (selector: string) =>
  document.querySelector(selector)?.textContent ?? "";

beforeEach(() => {
  Object.assign(globalThis, { ResizeObserver: Observer });
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce"),
  })) as typeof window.matchMedia;
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  localStorage.clear();
  localStorage.setItem(
    STORAGE_KEYS.settings,
    JSON.stringify({ view: "2d", motion: false, sound: false }),
  );
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("routing", () => {
  it("opens a game from its id, and sends a made-up one home", async () => {
    await startApp("#/play/puzzle-3");
    await until(() => !!document.querySelector(".play-title h1"));
    expect(text(".play-title h1")).toBe("Puzzle 3: Half turns");
    expect(text(".play-title p")).toBe("Fewest moves: 3");
    location.hash = "#/play/cheat";
    await until(() => location.hash === "#/");
  });

  it("shows the home screen with the five ways to play", async () => {
    await startApp("#/");
    expect(text("h1")).toBe("Solve the cube, one layer at a time.");
    expect(document.querySelectorAll(".mode")).toHaveLength(5);
    expect(text(".home-footer")).toContain("Portfolio demonstration");
  });

  it("makes a fresh scramble for a guided solve", async () => {
    await startApp("#/new/guided");
    await until(() => /^#\/play\/guided-\d+$/.test(location.hash));
    await until(() => !!document.querySelector(".play-title h1"));
    expect(text(".play-title h1")).toBe("Guided solve");
  });

  it("lists the puzzles and the lessons with their status", async () => {
    await startApp("#/puzzles");
    expect(document.querySelectorAll(".tile")).toHaveLength(13);
    expect(document.querySelectorAll(".tile .iso-cube")).toHaveLength(13);
    location.hash = "#/academy";
    await until(() => document.querySelectorAll(".lesson-card").length === 8);
  });
});

describe("playing", () => {
  it("solves a puzzle with the move pad, then reviews and saves it", async () => {
    await startApp("#/play/puzzle-1");
    await until(() => !!document.querySelector(".pad-move:not(:disabled)"));
    tap("B2");
    await until(() => !!document.querySelector(".trace .mark"));
    tap("F'");
    await until(() => !!document.querySelector("dialog[open]"));
    expect(document.querySelectorAll(".play .trace .mark-best")).toHaveLength(
      2,
    );
    expect(text(".stat-moves strong")).toBe("2");
    const dialog = document.querySelector("dialog")!;
    expect(dialog.textContent).toContain("A perfect solve");
    expect(dialog.querySelector(".score strong")?.textContent).toBe("100");
    expect(
      [...dialog.querySelectorAll(".review-trace .chip")].map(
        (chip) => chip.textContent,
      ),
    ).toEqual(["B2", "F'"]);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.progress)!);
    expect(saved.best["puzzle-1"]).toEqual({ stars: 3, moves: 2, score: 100 });
  });

  it("calls a turn off the shortest path a detour, and taking it back the best move", async () => {
    await startApp("#/play/puzzle-1");
    await until(() => !!document.querySelector(".pad-move:not(:disabled)"));
    press("r");
    await until(() => !!document.querySelector(".trace .mark-detour"));
    expect(text(".coach-line")).toContain("That adds 2 moves");
    expect(text(".stat-left strong")).toBe("3");
    press("R", true);
    await until(() => !!document.querySelector(".trace .mark-best"));
    expect(text(".stat-left strong")).toBe("2");
  });

  it("gives a hint with an arrow on the cube, and undoes for free", async () => {
    await startApp("#/play/puzzle-1");
    await until(() => !!document.querySelector(".play"));
    press("h");
    await until(() => text(".coach-line").includes("Hint"));
    expect(document.querySelector(".net-arrow")).not.toBeNull();
    expect(
      document.querySelector(".net-overlay")?.getAttribute("aria-label"),
    ).toMatch(/^Next: turn the (back|front) face, (B2|F')$/);
    press("u");
    await until(() => !!document.querySelector(".trace .mark"));
    press("Backspace");
    await until(() => text(".coach-line").includes("Undo is free"));
    expect(text(".stat-moves strong")).toBe("0");
  });

  it("keeps at most four turns waiting, so mashing a key doesn't pile them up", async () => {
    await startApp("#/play/puzzle-1");
    await until(() => !!document.querySelector(".play"));
    for (let i = 0; i < 10; i++) press("r");
    await tick(300);
    expect(document.querySelectorAll(".trace .mark").length).toBeLessThan(6);
  });

  it("shows a guided solve's next step, and plays it with Enter", async () => {
    await startApp("#/new/guided");
    await until(() => !!document.querySelector(".step-card:not([hidden])"));
    expect(document.querySelectorAll(".rail-step")).toHaveLength(8);
    expect(document.querySelector(".rail-step.now")).not.toBeNull();
    expect(document.querySelector(".step-card .chip.now")).not.toBeNull();
    expect(document.querySelectorAll(".net-view.has-lit")).toHaveLength(1);
    press("Enter");
    await until(() => !!document.querySelector(".trace .mark-best"));
    expect(text(".stat-moves strong")).toBe("1");
  });

  it("labels the eighteen pad buttons for screen readers", async () => {
    await startApp("#/play/puzzle-1");
    await until(() => !!document.querySelector(".pad-move"));
    const labels = [...document.querySelectorAll(".pad-move")].map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(labels).toHaveLength(18);
    expect(labels.slice(0, 3)).toEqual(["Turn U", "Turn U'", "Turn U2"]);
  });

  it("opens a lesson and reads its first step", async () => {
    await startApp("#/academy/corners");
    await until(() => !!document.querySelector(".lesson h1"));
    expect(text(".lesson h1")).toBe("White corners: R U R' U'");
    expect(text(".lesson-kicker")).toBe("Lesson 4 of 8");
    expect(document.querySelector(".lesson-body h2")?.textContent).toBe(
      "Above, then in",
    );
  });
});

describe("in Hebrew", () => {
  const hebrew = () =>
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ view: "2d", motion: "reduced", language: "he" }),
    );

  afterEach(() => {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  });

  it("opens in the language saved in the settings, right to left, engine included", async () => {
    hebrew();
    const app = await startApp("#/");
    expect(document.documentElement.dir).toBe("rtl");
    expect(text("h1")).toBe("פותרים את הקובייה, שכבה אחרי שכבה.");
    expect(app.catalog.puzzles[2]?.title).toBe("חידה 3: חצאי סיבובים");
    expect(app.lessons[0]?.title).toBe("סיבובים והלולאה");
    expect(app.stages[0]?.name).toBe("חיננית");
    expect(text(".home-footer")).toContain("הדגמה לתיק עבודות");
  });

  it("has the coach speak Hebrew in a game, with the moves kept in notation", async () => {
    hebrew();
    await startApp("#/play/puzzle-1");
    await until(() => !!document.querySelector(".pad-move:not(:disabled)"));
    expect(text(".play-title p")).toBe("הכי מעט מהלכים: 2");
    press("r");
    await until(() => !!document.querySelector(".trace .mark-detour"));
    expect(text(".coach-line")).toContain("עיקוף");
    expect(
      document.querySelector('[data-move="R\'"]')?.getAttribute("aria-label"),
    ).toBe("סיבוב R'");
  });

  it("switches language from Settings, and remembers it for the product page", async () => {
    const app = await startApp("#/academy");
    await until(() => document.querySelectorAll(".lesson-card").length === 8);
    await app.switchLanguage("he");
    await until(() => text("h1") === "האקדמיה");
    expect(text(".lesson-card .lesson-title")).toBe("סיבובים והלולאה");
    expect(app.settings.language).toBe("he");
    expect(localStorage.getItem("layerloop:lang:v1")).toBe("he");
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEYS.settings)!).language,
    ).toBe("he");
    expect(app.homePage).toMatch(/\/he\/$/);
  });
});
