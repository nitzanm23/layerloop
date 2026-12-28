/**
 * LayerLoop: the product page's script.
 *
 * Runs the cube that solves itself in the hero and the Menu button on narrow screens, and points
 * the main download button at the installer for this computer. Without JavaScript the page still
 * works: the hero says what the cube would show, and the button goes to the download section. The
 * page is in English at / and in Hebrew at /he/, and the script writes in the page's language.
 */

import "@fontsource-variable/unbounded/wght.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "@fontsource-variable/fredoka/wght.css";
import "@fontsource-variable/assistant/wght.css";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/cube.css";
import "../styles/site.css";

import { startTour } from "../app/cube/tour";
import { browserStorage, pageLang, rememberLanguagePicks } from "../i18n/lang";
import { SITE } from "../i18n/site";
import { startMenu } from "./menu";
import { platformOf, type Platform } from "./platform";

const RELEASES =
  "https://github.com/nitzanm23/layerloop/releases/latest/download/";

const FILES: Record<Exclude<Platform, "other">, string> = {
  mac: "LayerLoop-macOS-AppleSilicon.dmg",
  windows: "LayerLoop-Windows-Setup.exe",
};

/** Starts the self-solving cube in the hero, in place of the still picture. */
function startCube(): void {
  const host = document.querySelector<HTMLElement>("[data-tour]");
  if (!host) return;
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  host.replaceChildren(startTour(motion).element);
}

/** Points the main button at this computer's installer, when there is one. */
function startDownload(): void {
  const platform = platformOf(navigator.userAgent, navigator.maxTouchPoints);
  const button = document.querySelector<HTMLAnchorElement>(
    "[data-download-main]",
  );
  const note = document.querySelector<HTMLElement>("[data-download-note]");
  document.documentElement.dataset.platform = platform;
  if (platform === "other" || !button || !note) return;
  const words = SITE[pageLang(document)][platform];
  button.href = RELEASES + FILES[platform];
  button.textContent = words.label;
  note.textContent = words.note;
}

startCube();
startDownload();
rememberLanguagePicks(document, browserStorage());
const header = document.querySelector<HTMLElement>(".site-header");
if (header) startMenu(header, "(max-width: 941px)");
for (const year of document.querySelectorAll("[data-year]"))
  year.textContent = String(new Date().getFullYear());
