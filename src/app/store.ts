/**
 * LayerLoop: where progress and settings are kept.
 *
 * On the website that is localStorage. In the desktop app it is one JSON file per kind in the
 * user's app data folder, written by the Python side (layerloop/desktop/store.py) through
 * pywebview, so a save survives reinstalling the app. Both hand back the raw JSON, and the
 * engine checks it (layerloop/progress.py) before the game uses it.
 */

import { desktopApi, type DesktopApi } from "./engine/desktop";

/** The two things that are saved. */
export type SaveKind = "progress" | "settings";

/** The localStorage keys, with a version so a future format can move old saves over. */
export const STORAGE_KEYS: Record<SaveKind, string> = {
  progress: "layerloop:progress:v1",
  settings: "layerloop:settings:v1",
};

/** Where saves go: localStorage or the desktop app's files. */
export interface Store {
  load(kind: SaveKind): Promise<unknown>;
  save(kind: SaveKind, data: unknown): Promise<void>;
}

/** Saves in localStorage. Private windows can refuse storage, and then the game still runs. */
export class BrowserStore implements Store {
  async load(kind: SaveKind): Promise<unknown> {
    try {
      const text = localStorage.getItem(STORAGE_KEYS[kind]);
      return text ? JSON.parse(text) : null;
    } catch {
      return null;
    }
  }

  async save(kind: SaveKind, data: unknown): Promise<void> {
    try {
      localStorage.setItem(STORAGE_KEYS[kind], JSON.stringify(data));
    } catch {
      // Storage is full or blocked: the game goes on without saving.
    }
  }
}

/** Saves through the desktop app's Python side, which pywebview exposes once it is ready. */
export class DesktopStore implements Store {
  constructor(private api: Promise<DesktopApi> = desktopApi()) {}

  async load(kind: SaveKind): Promise<unknown> {
    try {
      const text = await (await this.api).load(kind);
      return text ? JSON.parse(text) : null;
    } catch {
      return null;
    }
  }

  async save(kind: SaveKind, data: unknown): Promise<void> {
    await (await this.api).save(kind, JSON.stringify(data));
  }
}

/** The store for where the game runs. */
export const createStore = (): Store =>
  __DESKTOP__ ? new DesktopStore() : new BrowserStore();
