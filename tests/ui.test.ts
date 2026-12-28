/** LayerLoop: keyboard shortcut and cube geometry tests. */

import { describe, expect, it } from "vitest";
import {
  applyMove,
  cellOf,
  faceOf,
  inLayer,
  inverse,
  moveFromDrag,
  MOVES,
  quarters,
  SOLVED,
} from "../src/app/cube/geometry";
import type { Lesson, Progress } from "../src/app/engine/types";
import { commandFor, shortcuts } from "../src/app/keys";
import { mainAction } from "../src/app/screens/home";

const play = (cube: string, moves: string) =>
  moves.split(" ").reduce(applyMove, cube);

describe("keyboard shortcuts", () => {
  it("turn a face with its letter, and back with Shift", () => {
    expect(commandFor({ key: "r" })).toEqual({ kind: "turn", move: "R" });
    expect(commandFor({ key: "R", shiftKey: true })).toEqual({
      kind: "turn",
      move: "R'",
    });
    for (const face of "urfdlb")
      expect(commandFor({ key: face })).toMatchObject({ kind: "turn" });
  });

  it("undo with Backspace or Ctrl+Z, and redo with Shift+Ctrl+Z or Ctrl+Y", () => {
    expect(commandFor({ key: "Backspace" })).toEqual({ kind: "undo" });
    expect(commandFor({ key: "z", ctrlKey: true })).toEqual({ kind: "undo" });
    expect(commandFor({ key: "Z", metaKey: true, shiftKey: true })).toEqual({
      kind: "redo",
    });
    expect(commandFor({ key: "y", ctrlKey: true })).toEqual({ kind: "redo" });
  });

  it("ask the coach with H and Enter, and leave other keys to the browser", () => {
    expect(commandFor({ key: "h" })).toEqual({ kind: "hint" });
    expect(commandFor({ key: "Enter" })).toEqual({ kind: "next" });
    expect(commandFor({ key: "r", ctrlKey: true })).toBeNull();
    expect(commandFor({ key: "h", altKey: true })).toBeNull();
    expect(commandFor({ key: "q" })).toBeNull();
  });

  it("are all listed in the help, in words", () => {
    expect(shortcuts().map(([, action]) => action)).toContain(
      "Hint with a reason",
    );
    expect(shortcuts().flat().join(" ")).not.toMatch(/[\u2013\u2014;]/);
  });
});

describe("the cube on screen", () => {
  it("names the eighteen moves and how far each turns", () => {
    expect(MOVES).toHaveLength(18);
    expect(MOVES.map(quarters).slice(0, 3)).toEqual([1, 3, 2]);
    expect(inverse("R")).toBe("R'");
    expect(inverse("R'")).toBe("R");
    expect(inverse("U2")).toBe("U2");
  });

  it("brings the cube back after a face's four turns, and after the loop six times", () => {
    expect(play(SOLVED, "R R R R")).toBe(SOLVED);
    expect(play(SOLVED, "R U R' U' ".repeat(6).trim())).toBe(SOLVED);
    expect(play(SOLVED, "R U R' U' ".repeat(5).trim())).not.toBe(SOLVED);
    for (const move of MOVES)
      expect(applyMove(applyMove(SOLVED, move), inverse(move))).toBe(SOLVED);
  });

  it("turns the front's top row to the left under U, and the front up under R", () => {
    const afterU = applyMove(SOLVED, "U");
    // The left face's top row now shows the front's color.
    expect(afterU.slice(36, 39)).toBe("FFF");
    const afterR = applyMove(SOLVED, "R");
    // The up face's right column now shows the front's color.
    expect([2, 5, 8].map((i) => afterR[i]).join("")).toBe("FFF");
  });

  it("finds the stickers of a layer and the face and cell of each", () => {
    expect(faceOf(0)).toBe("U");
    expect(faceOf(53)).toBe("B");
    expect(cellOf(13)).toEqual({ row: 1, col: 1 });
    const layer = Array.from({ length: 54 }, (_, i) => i).filter((i) =>
      inLayer(i, "R"),
    );
    // A face's nine stickers and three on each of its four neighbors.
    expect(layer).toHaveLength(21);
  });

  it("turns a layer the way a sticker is dragged, and not a middle layer", () => {
    // On the front, the top right sticker dragged up turns R clockwise.
    const topRight = 18 + 2;
    expect(moveFromDrag(topRight, 0, -1)).toBe("R");
    expect(moveFromDrag(topRight, 0, 1)).toBe("R'");
    // Dragged left along the top row, it turns U clockwise.
    expect(moveFromDrag(topRight, -1, 0)).toBe("U");
    // The middle sticker belongs to no outer layer in either direction.
    expect(moveFromDrag(18 + 4, 1, 0)).toBeNull();
  });
});

describe("the home screen's main button", () => {
  const lessons = ["loop", "pieces", "cross"].map((id) => ({ id }) as Lesson);
  const done = (...ids: string[]) =>
    ({ lessons: Object.fromEntries(ids.map((id) => [id, 3])) }) as Progress;

  it("starts the Academy for a new player", () => {
    expect(mainAction(lessons, done())).toEqual({
      label: "Start learning",
      href: "#/academy/loop",
      icon: "book",
    });
  });

  it("leads to the first lesson not done yet", () => {
    expect(mainAction(lessons, done("loop", "cross"))).toMatchObject({
      label: "Next lesson",
      href: "#/academy/pieces",
    });
  });

  it("turns into a free solve once every lesson is done", () => {
    expect(mainAction(lessons, done("loop", "pieces", "cross"))).toEqual({
      label: "Free solve",
      href: "#/new/solve",
      icon: "sliders",
    });
  });
});
