/**
 * LayerLoop: the product page's script.
 *
 * Runs the cube that solves itself in the hero and the Menu button on narrow screens, and points
 * the main download button at the installer for this computer. Without JavaScript the page still works: the hero says what the
 * cube would show, and the button goes to the download section.
 */

import "@fontsource-variable/unbounded/wght.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/cube.css";
import "../styles/site.css";

import { startTour } from "../app/cube/tour";
import { startMenu } from "./menu";
import { platformOf, type Platform } from "./platform";

const RELEASES =
  "https://github.com/nitzanm23/layerloop/releases/latest/download/";

const DOWNLOADS: Record<
  Exclude<Platform, "other">,
  { file: string; label: string; note: string }
> = {
  mac: {
    file: "LayerLoop-macOS-AppleSilicon.dmg",
    label: "Download for Mac",
    note: "For Apple silicon. Intel Macs and Windows are in the download section.",
  },
  windows: {
    file: "LayerLoop-Windows-Setup.exe",
    label: "Download for Windows",
    note: "Windows 10 or 11, 64-bit. The Mac version is in the download section.",
  },
};

/** Starts the self-solving cube in the hero, in place of the still picture */
function startCube(): void {
  const host = document.querySelector<HTMLElement>("[data-tour]");
  if (!host) return;
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  host.replaceChildren(startTour(motion).element);
}

/** Points the main button at this computer's installer, when there is one */
function startDownload(): void {
  const platform = platformOf(navigator.userAgent, navigator.maxTouchPoints);
  const button = document.querySelector<HTMLAnchorElement>(
    "[data-download-main]",
  );
  const note = document.querySelector<HTMLElement>("[data-download-note]");
  document.documentElement.dataset.platform = platform;
  if (platform === "other" || !button || !note) return;
  const download = DOWNLOADS[platform];
  button.href = RELEASES + download.file;
  button.textContent = download.label;
  note.textContent = download.note;
}

startCube();
startDownload();
const header = document.querySelector<HTMLElement>(".site-header");
if (header) startMenu(header, "(max-width: 640px)");
for (const year of document.querySelectorAll("[data-year]"))
  year.textContent = String(new Date().getFullYear());
