/**
 * LayerLoop: one Academy lesson, step by step.
 *
 * A lesson is a short run of steps from the engine (layerloop/lessons.py): reading (with the
 * cube and the pieces it talks about lit), watching a demonstration, working a cube with the
 * coach, and answering a question. A demonstration comes in segments, each a few moves with
 * a caption, and plays one move at a time with its moves as chips, so an algorithm reads like a
 * sentence. The first answer to the question and finishing the task within the coach's number
 * of moves earn the lesson's stars.
 */

import type { App, Screen } from "../app";
import { applyMove } from "../cube/geometry";
import { Net2D } from "../cube/net2d";
import { TURN_MS, type CubeView } from "../cube/view";
import { h, icon, stars } from "../dom";
import type {
  Cube,
  Lesson,
  QuizStep,
  ReadStep,
  TaskStep,
  WatchStep,
} from "../engine/types";
import { PlayScreen } from "./play";

/** The cube view the settings ask for, falling back to 2D where WebGL is missing */
async function viewFor(app: App): Promise<CubeView> {
  if (app.settings.view === "3d") {
    try {
      const { Cube3D } = await import("../cube/cube3d");
      return new Cube3D();
    } catch {
      // No WebGL: the flat net works everywhere
    }
  }
  return new Net2D();
}

class LessonPlayer {
  readonly element: HTMLElement;
  private app: App;
  private lesson: Lesson;
  private index = 0;
  private body: HTMLElement;
  private dots: HTMLElement;
  private back: HTMLButtonElement;
  private next: HTMLButtonElement;
  private cleanups: (() => void)[] = [];
  private firstAnswer: boolean | null = null;
  private answered = false;
  private solved = false;
  private fewest = false;

  constructor(app: App, lesson: Lesson) {
    this.app = app;
    this.lesson = lesson;
    const number = app.lessons.indexOf(lesson) + 1;
    this.body = h("div", { class: "lesson-body" });
    this.dots = h("ol", { class: "step-dots", "aria-label": "Steps" });
    this.back = h(
      "button",
      {
        class: "button",
        type: "button",
        onclick: () => this.go(this.index - 1),
      },
      icon("back"),
      "Back",
    );
    this.next = h("button", {
      class: "button primary",
      type: "button",
      onclick: () => this.forward(),
    });
    this.element = h(
      "main",
      { class: "lesson" },
      h(
        "header",
        { class: "list-header" },
        h(
          "a",
          { class: "bar-button labelled", href: "#/academy" },
          icon("back"),
          h("span", {}, "Academy"),
        ),
        h(
          "div",
          {},
          h(
            "p",
            { class: "lesson-kicker" },
            `Lesson ${number} of ${app.lessons.length}`,
          ),
          h("h1", { tabindex: -1 }, lesson.title),
        ),
        this.dots,
      ),
      this.body,
      h(
        "nav",
        { class: "lesson-nav", "aria-label": "Lesson steps" },
        this.back,
        this.next,
      ),
    );
    this.go(0);
  }

  destroy(): void {
    this.clear();
  }

  private clear(): void {
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups = [];
  }

  private go(index: number): void {
    if (index < 0 || index >= this.lesson.steps.length) return;
    this.clear();
    this.index = index;
    const step = this.lesson.steps[index]!;
    this.body.replaceChildren();
    if (step.kind === "read") this.read(step);
    else if (step.kind === "watch") this.watch(step);
    else if (step.kind === "task") this.task(step);
    else this.quiz(step);
    this.dots.replaceChildren(
      ...this.lesson.steps.map((s, i) =>
        h(
          "li",
          {
            class: i === index ? "current" : i < index ? "seen" : "",
            "aria-current": i === index ? "step" : undefined,
          },
          h("span", { class: "visually-hidden" }, `Step ${i + 1}: ${s.kind}`),
        ),
      ),
    );
    this.back.disabled = index === 0;
    this.updateNext();
    this.body.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }

  private updateNext(): void {
    const last = this.index === this.lesson.steps.length - 1;
    const step = this.lesson.steps[this.index]!;
    const blocked =
      (step.kind === "task" && !this.solved) ||
      (step.kind === "quiz" && !this.answered);
    this.next.replaceChildren(
      last ? "Finish" : step.kind === "task" && !this.solved ? "Skip" : "Next",
      icon(last ? "check" : "next"),
    );
    // The task can be skipped, but a lesson only finishes with its task solved and its
    // question answered
    this.next.disabled = last && (blocked || !this.solved);
  }

  private forward(): void {
    if (this.index < this.lesson.steps.length - 1) this.go(this.index + 1);
    else void this.finish();
  }

  /** A flat cube that doesn't move, with some stickers lit, for reading steps */
  private still(cube: Cube, stickers: number[]): HTMLElement {
    const view = new Net2D();
    view.setSpeed(0);
    view.setLetters(this.app.settings.letters);
    view.show(cube);
    view.highlight(stickers);
    view.element.classList.add("still");
    this.cleanups.push(() => view.destroy());
    return view.element;
  }

  private read(step: ReadStep): void {
    this.body.append(
      h(
        "article",
        { class: `lesson-read${step.cube ? " with-cube" : ""}` },
        h(
          "div",
          { class: "lesson-text" },
          h("h2", { tabindex: -1 }, step.title),
          ...step.paragraphs.map((text) => h("p", {}, text)),
        ),
        step.cube ? this.still(step.cube, step.stickers ?? []) : null,
      ),
    );
  }

  private watch(step: WatchStep): void {
    const holder = h("div", { class: "watch-cube" });
    const list = h("ol", { class: "segments" });
    const caption = h("p", { class: "watch-caption", "aria-live": "polite" });
    const play = h("button", { class: "button primary", type: "button" });
    const one = h(
      "button",
      { class: "button", type: "button" },
      icon("next"),
      "One move",
    );
    const again = h(
      "button",
      { class: "button", type: "button" },
      icon("restart"),
      "Again",
    );
    const moves = step.segments.flatMap((segment, index) =>
      segment.moves.map((move) => ({ move, segment: index })),
    );
    let view: CubeView | null = null;
    let cube = step.cube;
    let at = 0;
    let running = false;
    let turning = false;
    let stopped = false;
    const segmentAt = () =>
      at < moves.length ? moves[at]!.segment : step.segments.length - 1;
    const draw = () => {
      const current = segmentAt();
      const finished = at >= moves.length;
      let start = 0;
      list.replaceChildren(
        ...step.segments.map((segment, index) => {
          const first = start;
          start += segment.moves.length;
          const state =
            finished || index < current
              ? "done"
              : index === current
                ? "now"
                : "";
          return h(
            "li",
            {
              class: `segment ${state}`,
              "aria-current": state === "now" ? "step" : undefined,
            },
            h("p", {}, segment.caption),
            segment.moves.length
              ? h(
                  "ol",
                  { class: "chips", "aria-label": "Moves" },
                  ...segment.moves.map((move, i) =>
                    h(
                      "li",
                      {
                        class: `chip${first + i < at ? " done" : first + i === at ? " now" : ""}`,
                      },
                      move,
                    ),
                  ),
                )
              : null,
          );
        }),
      );
      caption.textContent = finished
        ? "That's the whole demonstration. Play it again, or go on to try it yourself."
        : step.segments[current]!.caption;
      play.replaceChildren(
        icon(running ? "stop" : "play"),
        running ? "Pause" : finished ? "Done" : at ? "Play on" : "Play",
      );
      play.disabled = finished;
      one.disabled = finished || running;
    };
    const advance = async () => {
      if (!view || turning || at >= moves.length) return;
      turning = true;
      const { move } = moves[at]!;
      cube = applyMove(cube, move);
      await view.turn(move, cube);
      this.app.sound.turn(move.endsWith("2") ? 2 : 1);
      at++;
      turning = false;
      draw();
    };
    const run = async () => {
      running = !running;
      draw();
      while (running && at < moves.length && !stopped) {
        const segment = moves[at]!.segment;
        await advance();
        // A short breath between segments, so each caption can be read
        const gap = at < moves.length && moves[at]!.segment !== segment;
        await new Promise((resolve) =>
          setTimeout(resolve, gap ? 1200 : this.app.motion ? 160 : 700),
        );
      }
      running = false;
      draw();
    };
    play.addEventListener("click", () => void run());
    one.addEventListener("click", () => void advance());
    again.addEventListener("click", () => {
      running = false;
      at = 0;
      cube = step.cube;
      view?.show(cube);
      draw();
    });
    this.cleanups.push(() => {
      stopped = true;
      running = false;
      view?.destroy();
    });
    void viewFor(this.app).then((made) => {
      if (stopped) {
        made.destroy();
        return;
      }
      view = made;
      made.setSpeed(
        this.app.motion ? TURN_MS[this.app.settings.speed] * 1.6 : 0,
      );
      made.setLetters(this.app.settings.letters);
      made.show(cube);
      holder.append(made.element);
    });
    draw();
    this.body.append(
      h(
        "article",
        { class: "lesson-watch" },
        h(
          "div",
          { class: "lesson-text" },
          h("h2", { tabindex: -1 }, step.title),
          ...step.paragraphs.map((text) => h("p", {}, text)),
          caption,
        ),
        holder,
        h(
          "div",
          { class: "watch-panel" },
          list,
          h("div", { class: "watch-controls" }, play, one, again),
        ),
      ),
    );
  }

  private task(step: TaskStep): void {
    const note = h("p", { class: "task-note", "aria-live": "polite" });
    const screen = new PlayScreen(this.app, step.game, {
      lesson: true,
      onSolved: (result, watched) => {
        if (watched) {
          note.textContent =
            "The coach finished it. Start over and do it yourself to complete the task.";
          return;
        }
        this.solved = true;
        this.fewest = this.fewest || result.moves <= result.reference;
        note.textContent = step.fewest
          ? result.moves <= result.reference
            ? `Done in ${result.moves} moves, within the coach's ${result.reference}. Task complete.`
            : `Done in ${result.moves} moves. The coach needed ${result.reference}: start over to try for it, or go on.`
          : `Done in ${result.moves} moves. Task complete.`;
        this.updateNext();
      },
    });
    this.cleanups.push(() => screen.destroy());
    this.body.append(
      h(
        "article",
        { class: "lesson-task" },
        h(
          "div",
          { class: "lesson-text" },
          h("h2", { tabindex: -1 }, step.title),
          h("p", { class: "task-prompt" }, step.prompt),
          note,
        ),
        screen.element,
      ),
    );
  }

  private quiz(step: QuizStep): void {
    const feedback = h("p", { class: "quiz-feedback", "aria-live": "polite" });
    const options = step.options.map((option, index) =>
      h(
        "button",
        {
          class: "quiz-option",
          type: "button",
          onclick: () => {
            const right = index === step.answer;
            if (this.firstAnswer === null) this.firstAnswer = right;
            options[index]!.classList.add(right ? "right" : "wrong");
            if (right) {
              this.answered = true;
              options.forEach((button) => (button.disabled = true));
            }
            feedback.replaceChildren(
              h("strong", {}, right ? "Right. " : "Not quite. "),
              right
                ? step.explanation
                : "Look at the rule again and try another answer.",
            );
            this.updateNext();
          },
        },
        option,
      ),
    );
    if (this.answered) {
      options.forEach((button, index) => {
        button.disabled = true;
        if (index === step.answer) button.classList.add("right");
      });
      feedback.textContent = step.explanation;
    }
    this.body.append(
      h(
        "article",
        { class: "lesson-quiz" },
        h("h2", { tabindex: -1 }, step.question),
        h("div", { class: "quiz-options" }, ...options),
        feedback,
      ),
    );
  }

  private async finish(): Promise<void> {
    this.next.disabled = true;
    const earned = await this.app.engine.call(
      "lesson_stars",
      this.firstAnswer === true,
      this.fewest,
    );
    await this.app.recordLesson(this.lesson.id, earned);
    this.clear();
    const lessons = this.app.lessons;
    const index = lessons.indexOf(this.lesson);
    const following = lessons[index + 1];
    this.body.replaceChildren(
      h(
        "article",
        { class: "lesson-done" },
        h("h2", { tabindex: -1 }, "Lesson complete"),
        stars(earned),
        h(
          "ul",
          { class: "earned" },
          h("li", {}, "One star for finishing the lesson."),
          h(
            "li",
            {},
            this.firstAnswer
              ? "One star for getting the question right the first time."
              : "The first answer was wrong, so no star for the question. Retake the lesson to earn it.",
          ),
          h(
            "li",
            {},
            this.fewest
              ? "One star for doing the task within the coach's number of moves."
              : "No star for the task: it took more moves than the coach's.",
          ),
        ),
        h(
          "div",
          { class: "hero-actions" },
          following
            ? h(
                "a",
                { class: "button primary", href: `#/academy/${following.id}` },
                `Lesson ${index + 2}: ${following.title}`,
                icon("next"),
              )
            : h(
                "a",
                { class: "button primary", href: "#/new/guided" },
                "Put it to work: a guided solve",
                icon("next"),
              ),
          h("a", { class: "button", href: "#/academy" }, "All lessons"),
        ),
      ),
    );
    this.back.disabled = true;
    this.next.disabled = true;
    this.body.querySelector<HTMLElement>("h2")?.focus();
  }
}

/** One lesson, from the id in the URL */
export const lessonScreen: Screen = (app, root, path) => {
  const lesson = app.lessons.find((item) => item.id === path[0]);
  if (!lesson) {
    app.go("academy");
    return;
  }
  const player = new LessonPlayer(app, lesson);
  root.append(player.element);
  return () => player.destroy();
};
