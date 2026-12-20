/**
 * LayerLoop: the cube that solves itself, on the product page and the start screen.
 *
 * It scrambles, then plays the method's whole route, stage by stage, with the coach's reason
 * for each step as the caption and the eight stages along a rail below. The route was worked
 * out by the Python method and saved in src/content/tour.json, so this plays it without Python.
 */

import tour from "../../content/tour.json";
import { SOLVED, applyMove } from "./geometry";
import { IsoCube } from "./iso";

/** The method's stages, in the order the rail shows them */
export const STAGE_NAMES = [
  "Daisy",
  "White cross",
  "White corners",
  "Middle layer",
  "Yellow cross",
  "Yellow edges",
  "Corner places",
  "Corner turns",
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const div = (className: string): HTMLElement => {
  const node = document.createElement("div");
  node.className = className;
  return node;
};

/** A self-solving cube with its caption and stage rail, and a way to stop it */
export function startTour(motion: boolean): {
  element: HTMLElement;
  stop: () => void;
} {
  const element = document.createElement("figure");
  element.className = "tour";
  const cube = new IsoCube(
    "A cube that scrambles and then solves itself, stage by stage",
  );
  const rail = div("tour-rail");
  rail.setAttribute("aria-hidden", "true");
  const dots = STAGE_NAMES.map((name) => {
    const dot = div("tour-dot");
    dot.title = name;
    rail.append(dot);
    return dot;
  });
  const caption = document.createElement("figcaption");
  caption.className = "tour-caption";
  const stage = document.createElement("strong");
  const text = document.createElement("span");
  caption.append(stage, text);
  element.append(cube.element, rail, caption);
  let state = SOLVED;
  cube.show(state);
  let running = true;

  const play = async (move: string, ms: number) => {
    state = applyMove(state, move);
    cube.show(state);
    await wait(ms);
  };

  const mark = (index: number) =>
    dots.forEach((dot, i) => {
      dot.classList.toggle("done", i < index);
      dot.classList.toggle("now", i === index);
    });

  const loop = async () => {
    while (running) {
      state = SOLVED;
      cube.show(state);
      mark(-1);
      stage.textContent = "Scramble";
      text.textContent =
        "Twenty random turns. Now the coach solves it the way you'll learn to.";
      await wait(motion ? 1400 : 2400);
      for (const move of tour.scramble) {
        if (!running) return;
        await play(move, motion ? 110 : 40);
      }
      await wait(900);
      for (const step of tour.steps) {
        if (!running) return;
        mark(STAGE_NAMES.indexOf(step.stage));
        stage.textContent = step.stage;
        text.textContent = step.text;
        await wait(motion ? 1500 : 3200);
        for (const move of step.moves) {
          if (!running) return;
          await play(move, motion ? 300 : 60);
        }
      }
      mark(STAGE_NAMES.length);
      stage.textContent = "Solved";
      text.textContent = `${tour.steps.reduce((sum, s) => sum + s.moves.length, 0)} moves, one stage at a time.`;
      await wait(3200);
    }
  };
  void loop();
  return {
    element,
    stop: () => {
      running = false;
    },
  };
}
