/**
 * LayerLoop: Pyodide tests.
 *
 * Runs the layerloop package inside Pyodide, in Node, the way the web app's worker does, and
 * checks that the answers have the shapes the page reads (src/app/engine/types.ts). The rules
 * themselves are tested with pytest, in python/tests/.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { applyMove, SOLVED } from "../src/app/cube/geometry";
import { BrowserEngine, type WorkerLike } from "../src/app/engine/browser";
import type { Reply, Request } from "../src/app/engine/protocol";
import { callPython, PythonEngine, startPython } from "./python-engine";

const engine = new PythonEngine();

beforeAll(async () => {
  await startPython();
});

describe("the package in Pyodide", () => {
  it("starts and names its versions", async () => {
    const versions = await engine.ready;
    expect(versions.Engine).toMatch(/^\d+\.\d+\.\d+$/);
    expect(versions.Python).toMatch(/^3\.\d+/);
  });

  it("lists the puzzles and the daily puzzle for a date", async () => {
    const catalog = await engine.call("catalog", "2026-12-20");
    expect(catalog.puzzles).toHaveLength(12);
    expect(catalog.puzzles[0]).toEqual({
      id: "puzzle-1",
      title: "Puzzle 1: Two turns",
      note: "Solve it in the fewest moves. The coach knows the exact number.",
      coach: "exact",
      guided: false,
      goal: null,
      start: "DDDUUULLLURLURLURLFFFFFFFFFRRRDDDUUURLDRLDRLDBBBBBBBBB",
      reference: 2,
    });
    expect(catalog.daily).toMatchObject({
      id: "daily-2026-12-20",
      coach: "exact",
      reference: 7,
    });
  });

  it("agrees with the page's own replay of every move, sticker for sticker", async () => {
    // The page animates a turn from its own copy of the geometry, so it must match Python's.
    const started = (await engine.call("start", "puzzle-1"))!;
    let cube = started.state.cube;
    for (const move of ["R", "U'", "F2", "D", "L'", "B", "U2", "R'"]) {
      const { state } = await engine.call("turn", started.session, move);
      cube = applyMove(cube, move);
      expect(cube).toBe(state.cube);
    }
    const catalog = await engine.call("catalog", "2026-12-20");
    expect(catalog.puzzles[0]!.start).toBe(
      ["F", "B2"].reduce(applyMove, SOLVED),
    );
  });

  it("plays a turn and reports it with the coach's verdict", async () => {
    const started = (await engine.call("start", "puzzle-1"))!;
    expect(started.state).toMatchObject({ moves: 0, left: 2, solved: false });
    const first = await engine.call("turn", started.session, "B2");
    expect(first.report).toEqual({
      move: "B2",
      verdict: "best",
      extra: 0,
      left: 1,
      message: "Best move. 1 move left.",
    });
    const { state } = await engine.call("turn", started.session, "F'");
    expect(state).toMatchObject({ moves: 2, left: 0, solved: true });
    expect(state.cube).toBe(SOLVED);
  });

  it("guides a fresh solve with the next step's moves and pieces", async () => {
    const id = await engine.call("new_solve", true);
    expect(id).toMatch(/^guided-\d+$/);
    const started = (await engine.call("start", id))!;
    const guide = started.state.guide!;
    expect(guide.step[0]).toBe(guide.move);
    expect(guide.stickers.length).toBeGreaterThan(0);
    const { report } = await engine.call("turn", started.session, guide.move);
    expect(report.verdict).toBe("best");
  });

  it("sends the eight stages and the lessons with their demonstrations", async () => {
    const stages = await engine.call("stages");
    expect(stages.map((stage) => stage.id)).toEqual([
      "daisy",
      "cross",
      "corners",
      "middle",
      "yellow-cross",
      "yellow-edges",
      "corner-places",
      "corner-turns",
    ]);
    const lessons = await engine.call("lessons");
    expect(lessons.map((lesson) => lesson.id)).toEqual([
      "loop",
      "pieces",
      "cross",
      "corners",
      "middle",
      "yellow-cross",
      "yellow-top",
      "finish",
    ]);
    const watch = lessons[0]!.steps.find((step) => step.kind === "watch");
    expect(watch?.kind === "watch" && watch.segments).toHaveLength(6);
  });

  it("turns a Python error into a message the page can show", async () => {
    await expect(callPython("turn", 999, "R")).rejects.toThrow(
      "This game is closed",
    );
    await expect(callPython("exec", "[]")).rejects.toThrow("Unknown call");
  });
});

describe("the browser engine", () => {
  it("matches each answer to its request, and rejects on an error", async () => {
    const sent: Request[] = [];
    const worker: WorkerLike = {
      onmessage: null,
      postMessage: (message) => sent.push(message),
    };
    const browser = new BrowserEngine(worker);
    const reply = (data: Reply) =>
      worker.onmessage!({ data } as MessageEvent<Reply>);
    reply({ kind: "ready", versions: { Engine: "1.0.0" } });
    await expect(browser.ready).resolves.toEqual({ Engine: "1.0.0" });
    const first = browser.call("game", "puzzle-1");
    const second = browser.call("game", "nothing");
    expect(sent.map((message) => message.args)).toEqual([
      '["puzzle-1"]',
      '["nothing"]',
    ]);
    reply({ kind: "error", id: sent[1]!.id, message: "No such game" });
    reply({ kind: "result", id: sent[0]!.id, value: '{"id":"puzzle-1"}' });
    await expect(first).resolves.toEqual({ id: "puzzle-1" });
    await expect(second).rejects.toThrow("No such game");
  });

  it("fails to start when the worker does", async () => {
    const worker: WorkerLike = { onmessage: null, postMessage: () => {} };
    const browser = new BrowserEngine(worker);
    worker.onmessage!({
      data: { kind: "failed", message: "No WebAssembly" },
    } as MessageEvent<Reply>);
    await expect(browser.ready).rejects.toThrow("No WebAssembly");
  });
});
