/**
 * LayerLoop: the language of the product page and the game.
 *
 * The product page is in English at / and in Hebrew at /he/, both built from index.html, so a
 * page's language is its <html lang>. The game is one page for both languages and picks one as
 * it starts (gameLanguage), then asks the engine to answer in it too. A language picked in
 * Settings is saved with the settings, and on the website also under the key the product
 * page's first visit script reads. lang.ts holds what the product page needs too, and this file
 * adds the game's messages.
 */

import type { Lang } from "./lang";
import { MESSAGES, type Messages } from "./messages";

export * from "./lang";
export type { Messages };

let current: Messages = MESSAGES.en;

/** The game's messages in the language it runs in. */
export const t = (): Messages => current;

/** Switches the messages t() returns. */
export function useLanguage(lang: Lang): void {
  current = MESSAGES[lang];
}

/** Sets a page's language and direction, for the game, which builds itself in either. */
export function applyLanguage(doc: Document, lang: Lang): void {
  doc.documentElement.lang = lang;
  doc.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  useLanguage(lang);
}
