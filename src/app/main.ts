/**
 * LayerLoop: the game's entry point, for the web app and the desktop app.
 *
 * Loads the fonts and styles, then starts the App with its screens. The Academy route opens the
 * lesson list, or a lesson when the URL names one. The new route makes a fresh scramble.
 */

import "@fontsource-variable/unbounded/wght.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "@fontsource-variable/fredoka/wght.css";
import "@fontsource-variable/assistant/wght.css";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/cube.css";
import "../styles/app/screens.css";
import "../styles/app/play.css";
import "../styles/app/dialogs.css";
import "../styles/app/narrow.css";
import { App } from "./app";
import { homeScreen } from "./screens/home";
import { lessonScreen } from "./screens/lesson";
import {
  academyScreen,
  newScreen,
  playScreen,
  puzzlesScreen,
} from "./screens/menus";

const root = document.querySelector<HTMLElement>("#app")!;
const app = new App(root, {
  home: homeScreen,
  new: newScreen,
  puzzles: puzzlesScreen,
  academy: (app, root, path) =>
    path[0] ? lessonScreen(app, root, path) : academyScreen(app, root, path),
  play: playScreen,
});
document.documentElement.classList.toggle("desktop", __DESKTOP__);
void app.start();
