/**
 * LayerLoop: the app around the screens, with progress, settings, sound, and routing.
 *
 * Screens are addressed by the URL hash, so the browser's back button works and a link can open
 * a game: #/ (home), #/puzzles, #/academy, #/academy/<lesson>, and #/play/<game>, where a game is
 * puzzle-4, daily-2026-12-20, guided-<seed>, or solve-<seed>. Each screen is a function that
 * fills the root and returns a cleanup, which runs before the next screen opens.
 *
 * The game's rules, its content, and the checks on saved data all come from the Python engine.
 * The App starts it first, then loads what every screen lists: the puzzles, today's daily
 * puzzle, the lessons, and the method's stages.
 *
 * The game runs in English or Hebrew (i18n/). The App picks the language as it starts, from the
 * address, the saved settings, the product page's pick or the browser, tells the engine, and
 * builds every screen in it. Switching in Settings loads the lists again and rebuilds the open
 * screen, without starting Python again.
 */

import {
  type Lang,
  applyLanguage,
  browserStorage,
  gameLanguage,
  rememberLanguage,
  t,
} from "../i18n";
import { startTour } from "./cube/tour";
import { h, icon } from "./dom";
import { createEngine } from "./engine";
import type {
  Catalog,
  Engine,
  HistoryEntry,
  Lesson,
  Progress,
  Settings,
  Stage,
} from "./engine/types";
import { Sound } from "./sound";
import { createStore, type Store } from "./store";
import { credit } from "./ui/credit";
import { showDialog } from "./ui/dialog";

/** A screen fills the root, and returns what to undo when it closes. */
export type Screen = (
  app: App,
  root: HTMLElement,
  path: string[],
) => (() => void) | void;

/** Today's date where the player is, as the engine's daily puzzles name it. */
export function dayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** What App needs from outside, so the tests can give it an engine and a store of their own. */
export interface AppParts {
  engine?: Engine | Promise<Engine>;
  store?: Store;
}

/** Settings until the engine has checked the saved ones: the same as Python's defaults. */
const STARTING_SETTINGS: Settings = {
  view: "3d",
  sound: true,
  volume: 0.6,
  motion: "system",
  coach: true,
  letters: true,
  speed: "normal",
  language: "auto",
};

/** The website's localStorage, where the product page's language pick is kept. Not on desktop. */
const pageStorage = () => (__DESKTOP__ ? null : browserStorage());

/** The game app: starts the engine, routes between screens, and keeps settings and progress. */
export class App {
  progress: Progress = { best: {}, lessons: {}, history: [] };
  settings: Settings = { ...STARTING_SETTINGS };
  /** The puzzles and today's daily puzzle. */
  catalog!: Catalog;
  lessons: Lesson[] = [];
  /** The method's eight stages, in order. */
  stages: Stage[] = [];
  engine!: Engine;
  /** The language the screens and the engine use. */
  lang: Lang = "en";
  readonly sound = new Sound();
  readonly store: Store;
  readonly root: HTMLElement;
  private screens: Record<string, Screen>;
  private parts: AppParts;
  private cleanup: (() => void) | void = undefined;
  private listeners = new Set<() => void>();
  private day = "";

  constructor(
    root: HTMLElement,
    screens: Record<string, Screen>,
    parts: AppParts = {},
  ) {
    this.root = root;
    this.screens = screens;
    this.parts = parts;
    this.store = parts.store ?? createStore();
  }

  /** Starts Python, loads the saves and the content, and opens the screen in the URL. */
  async start(): Promise<void> {
    // A first guess, so the wait screen is already in the right language. The saved settings
    // can still change it once the engine has read them.
    applyLanguage(
      document,
      gameLanguage(location.search, "auto", pageStorage(), navigator.languages),
    );
    // On a first visit Python takes a few seconds to start. Meanwhile the cube plays the
    // coach's recorded tour, which needs no engine, so the wait already shows the game.
    let tour: ReturnType<typeof startTour> | null = null;
    const showBoot = setTimeout(() => {
      tour = startTour(this.motion);
      this.root.replaceChildren(
        h(
          "main",
          { class: "boot" },
          h("img", {
            class: "boot-logo",
            src: brandUrl("logo.svg"),
            width: 248,
            height: 44,
            alt: "LayerLoop",
          }),
          tour.element,
          h(
            "p",
            { class: "boot-status", role: "status" },
            h("span", { class: "boot-ring", "aria-hidden": "true" }),
            t().boot.starting,
          ),
        ),
      );
    }, 250);
    const stopBoot = () => {
      clearTimeout(showBoot);
      (tour as ReturnType<typeof startTour> | null)?.stop();
    };
    try {
      this.engine = await (this.parts.engine ?? createEngine());
      await this.engine.ready;
      const [saved, savedSettings] = await Promise.all([
        this.store.load("progress"),
        this.store.load("settings"),
      ]);
      const settings = await this.engine.call("read_settings", savedSettings);
      await this.pickLanguage(settings);
      const [progress, lessons, stages] = await Promise.all([
        this.engine.call("read_progress", saved),
        this.engine.call("lessons"),
        this.engine.call("stages"),
        this.refreshDay(),
      ]);
      this.progress = progress;
      this.lessons = lessons;
      this.stages = stages;
      this.applySettings(this.settings);
    } catch (error) {
      stopBoot();
      this.root.replaceChildren(
        h(
          "main",
          { class: "boot failed" },
          h("h1", {}, t().boot.failed),
          h(
            "p",
            { class: "boot-detail" },
            error instanceof Error ? error.message : String(error),
          ),
          h(
            "button",
            {
              class: "button primary",
              type: "button",
              onclick: () => location.reload(),
            },
            t().boot.retry,
          ),
        ),
      );
      return;
    }
    stopBoot();
    window.addEventListener("hashchange", () => void this.route());
    await this.route();
  }

  /** Opens a screen by its hash path, such as "play/puzzle-2". */
  go(path: string): void {
    const hash = `#/${path}`;
    if (location.hash === hash) this.route();
    else location.hash = hash;
  }

  /** Records a finished game through the engine, which keeps the better result, and saves. */
  async recordGame(entry: HistoryEntry): Promise<void> {
    await this.saveProgress(
      await this.engine.call("record_game", this.progress, entry),
    );
  }

  /** Records a finished lesson's stars, keeping the best, and saves. */
  async recordLesson(lesson: string, stars: number): Promise<void> {
    await this.saveProgress(
      await this.engine.call("record_lesson", this.progress, lesson, stars),
    );
  }

  private async saveProgress(progress: Progress): Promise<void> {
    this.progress = progress;
    await this.store.save("progress", progress);
  }

  /**
   * Opens the game in another language: the engine and the screens switch, the lists are loaded
   * again in it, and the open screen is built again. A game in progress starts over.
   */
  async switchLanguage(lang: Lang): Promise<void> {
    if (lang === this.lang) return;
    this.updateSettings({ language: lang });
    rememberLanguage(pageStorage(), lang);
    await this.useLanguage(lang);
    const [progress, lessons, stages] = await Promise.all([
      this.engine.call("read_progress", this.progress),
      this.engine.call("lessons"),
      this.engine.call("stages"),
    ]);
    this.progress = progress;
    this.lessons = lessons;
    this.stages = stages;
    this.day = "";
    await this.route();
  }

  /** Changes settings, saves them, and tells the open screen. */
  updateSettings(change: Partial<Settings>): void {
    this.applySettings({ ...this.settings, ...change });
    void this.store.save("settings", this.settings);
  }

  /** Runs a function whenever settings change, until the returned function is called. */
  onSettings(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** True when moves should animate: the setting, or the system's reduced motion. */
  get motion(): boolean {
    if (this.settings.motion === "full") return true;
    if (this.settings.motion === "reduced") return false;
    return !matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /** The link back to the product page in the game's language, which only the website has. */
  get homePage(): string | null {
    if (__DESKTOP__) return null;
    return new URL(this.lang === "he" ? "../he/" : "../", location.href).href;
  }

  // --- Shared dialogs ---
  /** The settings dialog: view, coach, letters, speed, sound, motion, and language. */
  async openSettings(): Promise<void> {
    const current = this.settings;
    const words = t().settings;
    const label = (name: string) =>
      (
        ({
          coach: words.coach,
          letters: words.letters,
          sound: words.sound,
          view: words.view,
          speed: words.speed,
          motion: words.motion,
          language: words.language,
        }) as Record<string, string>
      )[name] ?? name;
    const row = (label: string, control: HTMLElement, note?: string) =>
      h(
        "div",
        { class: "setting" },
        h(
          "div",
          { class: "setting-text" },
          h("span", {}, label),
          note ? h("small", {}, note) : null,
        ),
        control,
      );
    const toggle = (name: keyof Settings, checked: boolean) =>
      h("input", {
        type: "checkbox",
        class: "switch",
        name,
        checked,
        "aria-label": label(name),
      });
    const segmented = (
      name: string,
      value: string,
      options: [string, string][],
    ) =>
      h(
        "div",
        { class: "segmented", role: "radiogroup", "aria-label": label(name) },
        ...options.map(([key, text]) =>
          h(
            "label",
            {},
            h("input", {
              type: "radio",
              name,
              value: key,
              checked: value === key,
            }),
            h(
              "span",
              { lang: key === "en" || key === "he" ? key : null },
              text,
            ),
          ),
        ),
      );
    const volume = h("input", {
      type: "range",
      name: "volume",
      min: 0,
      max: 1,
      step: 0.05,
      value: current.volume,
      "aria-label": words.volume,
    });
    const body = h(
      "div",
      { class: "settings" },
      row(
        words.view,
        segmented("view", current.view, [
          ["2d", "2D"],
          ["3d", "3D"],
        ]),
        words.viewNote,
      ),
      row(words.coach, toggle("coach", current.coach), words.coachNote),
      row(words.letters, toggle("letters", current.letters), words.lettersNote),
      row(
        words.speed,
        segmented("speed", current.speed, [
          ["slow", words.slow],
          ["normal", words.normal],
          ["fast", words.fast],
        ]),
      ),
      row(words.sound, toggle("sound", current.sound)),
      row(words.volume, volume),
      row(
        words.motion,
        segmented("motion", current.motion, [
          ["system", words.system],
          ["full", words.full],
          ["reduced", words.reduced],
        ]),
      ),
      // Each language is named in itself, so it can be found by someone who can't read the other.
      row(
        words.language,
        segmented("language", this.lang, [
          ["en", "English"],
          ["he", "עברית"],
        ]),
        words.languageNote,
      ),
    );
    // Changes apply as they are made, so the board behind the dialog shows them at once.
    body.addEventListener("input", () => {
      const read = (name: string) =>
        body.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
      const radio = (name: string) =>
        body.querySelector<HTMLInputElement>(`[name="${name}"]:checked`)!.value;
      this.updateSettings({
        view: radio("view") as Settings["view"],
        motion: radio("motion") as Settings["motion"],
        speed: radio("speed") as Settings["speed"],
        coach: read("coach").checked,
        letters: read("letters").checked,
        sound: read("sound").checked,
        volume: Number(read("volume").value),
      });
    });
    await showDialog(this.root, {
      title: words.title,
      body,
      actions: [{ value: "done", label: words.done, tone: "primary" }],
    });
    // The language changes once the dialog is closed, since the screens are built again.
    const picked = body.querySelector<HTMLInputElement>(
      '[name="language"]:checked',
    )?.value;
    if (picked === "en" || picked === "he") await this.switchLanguage(picked);
  }

  /** About: versions, the source code, and the credit lines. */
  async openAbout(): Promise<void> {
    const versions = {
      LayerLoop: __APP_VERSION__,
      ...(await this.engine.ready),
    };
    const body = h(
      "div",
      { class: "about" },
      h("img", {
        class: "about-logo",
        src: brandUrl("logo.svg"),
        width: 248,
        height: 44,
        alt: "",
      }),
      h("p", {}, t().about.text),
      h(
        "dl",
        { class: "versions" },
        ...Object.entries(versions).flatMap(([name, version]) => [
          h("dt", {}, name),
          h("dd", {}, version),
        ]),
      ),
      h(
        "a",
        {
          class: "text-link",
          href: "https://github.com/nitzanm23/layerloop",
          target: "_blank",
          rel: "noopener noreferrer",
        },
        t().about.source,
        icon("external"),
      ),
      credit("about-credit"),
    );
    await showDialog(this.root, {
      title: t().about.title,
      body,
      actions: [{ value: "close", label: t().about.close, tone: "primary" }],
    });
  }

  /** Starts a fresh scramble, guided by the coach or on your own. */
  async newSolve(guided: boolean): Promise<void> {
    this.go(`play/${await this.engine.call("new_solve", guided)}`);
  }

  // --- Internals ---
  /**
   * Settles the language from the saved settings and tells the engine. A ?lang= link counts as
   * a pick: it is saved like one, and taken out of the address.
   */
  private async pickLanguage(settings: Settings): Promise<void> {
    const lang = gameLanguage(
      location.search,
      settings.language,
      pageStorage(),
      navigator.languages,
    );
    this.settings = settings;
    if (new URLSearchParams(location.search).has("lang")) {
      this.settings = { ...settings, language: lang };
      void this.store.save("settings", this.settings);
      rememberLanguage(pageStorage(), lang);
      history.replaceState(null, "", location.pathname + location.hash);
    }
    await this.useLanguage(lang);
  }

  private async useLanguage(lang: Lang): Promise<void> {
    this.lang = await this.engine.call("set_language", lang);
    applyLanguage(document, this.lang);
  }

  private applySettings(settings: Settings): void {
    this.settings = settings;
    this.sound.enabled = settings.sound;
    this.sound.setVolume(settings.volume);
    document.documentElement.classList.toggle("reduce-motion", !this.motion);
    for (const listener of this.listeners) listener();
  }

  /** Loads the catalog again when the date has changed, for a new daily puzzle. */
  private async refreshDay(): Promise<void> {
    const today = dayKey(new Date());
    if (today === this.day) return;
    this.catalog = await this.engine.call("catalog", today);
    this.day = today;
  }

  private async route(): Promise<void> {
    await this.refreshDay();
    const path = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const screen = this.screens[path[0] ?? "home"] ?? this.screens.home!;
    if (typeof this.cleanup === "function") this.cleanup();
    this.listeners.clear();
    this.root.replaceChildren();
    this.cleanup = screen(this, this.root, path.slice(1));
    // Moving focus to the new screen's heading tells screen readers the page changed.
    this.root
      .querySelector<HTMLElement>("h1, h2")
      ?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

/** The URL of a brand file, which works on the website and in the desktop build. */
export const brandUrl = (file: string): string =>
  `${import.meta.env.BASE_URL}brand/${file}`;
