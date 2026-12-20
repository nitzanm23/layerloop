/**
 * LayerLoop: the play screen, for every game and for the Academy's tasks.
 *
 * It joins a game session in the Python engine (the cube, the method and the coach) to a cube
 * view (2D or 3D) and to the input: drag a sticker, press a face key, or tap the move pad. Each
 * turn goes to Python, and the screen draws the state Python sends back. Turns run one at a
 * time, in order, so a quick second key waits for the first turn to land.
 *
 * Beside the cube sits the coach. For a whole solve, a rail shows the method's eight stages and
 * the pieces done in the current one. A step card shows the coach's next step: its reason, and
 * its moves as chips that light up as the player plays them, which is how an algorithm is read.
 * In a guided solve the step card is always there. Otherwise it appears when the player asks
 * for a hint. Under the coach line, the trace grows by one mark per move, colored by verdict.
 */

import type { App } from "../app";
import { inverse, quarters } from "../cube/geometry";
import { Net2D } from "../cube/net2d";
import { TURN_MS, type CubeView } from "../cube/view";
import { h, icon } from "../dom";
import type { Game, Hint, MoveReport, Review, State } from "../engine/types";
import { commandFor } from "../keys";
import { celebrate } from "../ui/confetti";
import { showHelp } from "../ui/help";
import { showReview } from "../ui/review";

/** How the play screen is used */
export interface PlayOptions {
  /** A lesson task: no top bar, no record, and the lesson hears about the finish */
  lesson?: boolean;
  /** Called on a finish. watched is true when "Show me" finished it, which doesn't count */
  onSolved?: (result: Review, watched: boolean) => void;
  /** Where the review's Next button goes, or nothing for no Next button */
  next?: { label: string; path: string } | null;
}

const VERDICT_TEXT: Record<MoveReport["verdict"], string> = {
  best: "Best move",
  detour: "Detour",
  undo: "Took back",
  far: "Out of reach",
  off: "Own way",
};

const ROUTE_VERDICT: Partial<Record<MoveReport["verdict"], string>> = {
  best: "On the route",
};

/** Formats seconds as m:ss */
const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The state of a game before its first move, while Python opens the session */
const opening = (game: Game): State => ({
  cube: game.start,
  moves: 0,
  left: game.reference,
  solved: false,
  canUndo: false,
  canRedo: false,
  hints: 0,
  undos: 0,
  watched: false,
  stage: { index: 0, done: 0, total: 4 },
  guide: null,
});

/** The play screen: one game, its cube, the coach and the controls */
export class PlayScreen {
  readonly element: HTMLElement;
  readonly game: Game;
  /** The last state Python sent */
  state: State;
  private app: App;
  private options: PlayOptions;
  private view: CubeView;
  private stage: HTMLElement;
  private rail: HTMLElement | null = null;
  private railSteps: HTMLElement[] = [];
  private stageLine: HTMLElement;
  private coachLine: HTMLElement;
  private stepCard: HTMLElement;
  private trace: HTMLOListElement;
  private stats: Record<"moves" | "left" | "time", HTMLElement>;
  private actions: Record<
    "undo" | "redo" | "hint" | "show" | "restart",
    HTMLButtonElement
  >;
  private pad: HTMLButtonElement[] = [];
  private viewButtons: HTMLButtonElement[] = [];
  private session: Promise<number>;
  /** Every call to Python, chained so they run in the order they were made */
  private chain: Promise<void>;
  /** Turns waiting in the chain, kept short so mashing a key doesn't pile up moves */
  private waiting = 0;
  private busy = false;
  private watching = false;
  private finished = false;
  private closed = false;
  private seconds = 0;
  private timer = 0;
  /** The hint the step card shows, and how many of its moves have been played */
  private shown: { hint: Hint; total: number } | null = null;
  private stopSettings: () => void;
  private onKey: (event: KeyboardEvent) => void;

  constructor(app: App, game: Game, options: PlayOptions = {}) {
    this.app = app;
    this.options = options;
    this.game = game;
    this.state = opening(game);
    this.session = app.engine.call("start", game.id).then((started) => {
      if (!started) throw new Error(`There is no game ${game.id}.`);
      this.state = started.state;
      return started.session;
    });
    this.chain = this.session.then(
      () => this.refresh(),
      (error: unknown) => this.failed(error),
    );
    this.view = new Net2D();
    this.stage = h("div", { class: "stage" });
    this.stageLine = h("p", { class: "stage-line" });
    this.coachLine = h("p", { class: "coach-line", "aria-live": "polite" });
    this.stepCard = h("div", { class: "step-card", hidden: true });
    this.trace = h("ol", {
      class: "trace",
      "aria-label": "Your moves, colored by the coach's verdict",
    });
    this.stats = {
      moves: h("strong", {}, "0"),
      left: h("strong", {}, String(game.reference)),
      time: h("strong", {}, "0:00"),
    };
    const action = (
      name: Parameters<typeof icon>[0],
      label: string,
      onclick: () => void,
      key?: string,
    ) =>
      h(
        "button",
        { class: "action", type: "button", onclick, "aria-keyshortcuts": key },
        icon(name),
        h("span", {}, label),
      );
    this.actions = {
      undo: action("undo", "Undo", () => void this.undo(), "Backspace"),
      redo: action("redo", "Redo", () => void this.redo()),
      hint: action("hint", "Hint", () => void this.hint(), "H"),
      show: action("play", "Show me", () => void this.showMe()),
      restart: action("restart", "Start over", () => void this.restart(), "N"),
    };
    const route = game.coach === "route";
    if (route) this.rail = this.buildRail();
    this.element = h(
      "section",
      {
        class: `play play-${game.coach}${game.guided ? " guided" : ""}${options.lesson ? " in-lesson" : ""}`,
        "aria-label": game.title,
      },
      options.lesson ? null : this.topBar(game),
      h(
        "div",
        { class: "play-main" },
        this.stage,
        h(
          "aside",
          { class: "coach", "aria-label": "Coach" },
          this.rail,
          this.stageLine,
          this.coachLine,
          this.stepCard,
          this.trace,
          h(
            "div",
            { class: "coach-actions" },
            this.actions.hint,
            this.actions.show,
            this.actions.restart,
          ),
        ),
      ),
      h(
        "div",
        { class: "controls" },
        this.buildPad(),
        h("div", { class: "actions" }, this.actions.undo, this.actions.redo),
      ),
    );
    this.stage.append(this.view.element);
    this.view.onMove = (move) => void this.turn(move);
    // Keys work wherever focus is, since a click on the cube leaves it on the page body
    this.onKey = (event) => this.key(event);
    document.addEventListener("keydown", this.onKey);
    this.stopSettings = app.onSettings(() => void this.applySettings());
    this.view.show(this.state.cube);
    void this.applySettings();
    this.say(this.opening());
    this.refresh();
  }

  /** Stops the timer and listeners when the screen closes, and lets Python forget the game */
  destroy(): void {
    clearInterval(this.timer);
    this.closed = true;
    this.watching = false;
    document.removeEventListener("keydown", this.onKey);
    this.stopSettings();
    this.view.destroy();
    void this.chain.then(async () => {
      await this.app.engine.call("close", await this.session);
    });
  }

  /** Runs a step after every step before it, and shows what went wrong if Python refuses */
  private queue(step: (session: number) => Promise<void>): Promise<void> {
    this.chain = this.chain.then(async () => {
      if (this.closed) return;
      try {
        await step(await this.session);
      } catch (error) {
        this.failed(error);
      }
    });
    return this.chain;
  }

  private failed(error: unknown): void {
    this.busy = false;
    this.watching = false;
    this.say(error instanceof Error ? error.message : String(error), "far");
  }

  private opening(): string {
    const game = this.game;
    if (this.options.lesson)
      return "Your turn. Drag a sticker, press a face key or use the pad below.";
    if (game.coach === "exact")
      return `Solve it in ${game.reference} moves, the fewest possible. The coach knows the exact count after every turn.`;
    if (game.guided)
      return "The coach shows each step below: why it's next, and its moves. Play them and watch the pieces go home.";
    return "Solve it your own way. The coach tracks the stages, and H shows the next step when you want it.";
  }

  // --- Layout ---

  private topBar(game: Game): HTMLElement {
    const stat = (label: string, value: HTMLElement, name: string) =>
      h("div", { class: `stat stat-${name}` }, h("span", {}, label), value);
    this.viewButtons = (["2d", "3d"] as const).map((view) =>
      h(
        "button",
        {
          type: "button",
          class: "view-choice",
          "aria-pressed": String(this.app.settings.view === view),
          onclick: () => this.app.updateSettings({ view }),
        },
        icon(view === "2d" ? "square" : "cube"),
        view.toUpperCase(),
      ),
    );
    const reference =
      game.coach === "exact"
        ? `Fewest moves: ${game.reference}`
        : `The coach's route: ${game.reference} moves`;
    return h(
      "header",
      { class: "play-bar" },
      h(
        "a",
        {
          class: "bar-button labelled",
          href: "#/",
          "aria-label": "Back to the menu",
        },
        icon("back"),
        h("span", {}, "Menu"),
      ),
      h(
        "div",
        { class: "play-title" },
        h("h1", { tabindex: -1 }, game.title),
        h("p", {}, reference),
      ),
      h(
        "div",
        { class: "stats" },
        stat("Moves", this.stats.moves, "moves"),
        stat(
          game.coach === "exact" ? "Left" : "Route",
          this.stats.left,
          "left",
        ),
        stat("Time", this.stats.time, "time"),
      ),
      h(
        "div",
        { class: "view-switch", role: "group", "aria-label": "View" },
        ...this.viewButtons,
      ),
      h(
        "button",
        {
          class: "bar-button",
          type: "button",
          "aria-label": "Keyboard shortcuts",
          onclick: () => void showHelp(this.app.root),
        },
        h("span", { class: "key-glyph", "aria-hidden": "true" }, "?"),
      ),
      h(
        "button",
        {
          class: "bar-button",
          type: "button",
          "aria-label": "Settings",
          onclick: () => void this.app.openSettings(),
        },
        icon("settings"),
      ),
    );
  }

  /** The method's eight stages as a rail, the current one marked */
  private buildRail(): HTMLElement {
    const names = this.app.stages.map((stage) => stage.name);
    this.railSteps = names.map((name, index) =>
      h(
        "li",
        { class: "rail-step", title: name },
        h("span", { class: "rail-bar" }),
        h("span", { class: "rail-name" }, `${index + 1}. ${name}`),
      ),
    );
    return h(
      "ol",
      { class: "rail", "aria-label": "The method's stages" },
      ...this.railSteps,
    );
  }

  /** Eighteen buttons, three for each face: clockwise, counterclockwise and a half turn */
  private buildPad(): HTMLElement {
    const groups = [..."URFDLB"].map((face) => {
      const buttons = [face, `${face}'`, `${face}2`].map((move) => {
        const button = h(
          "button",
          {
            type: "button",
            class: "pad-move",
            "data-move": move,
            "aria-label": `Turn ${move}`,
            onclick: () => void this.turn(move),
          },
          move,
        );
        this.pad.push(button);
        return button;
      });
      return h(
        "div",
        {
          class: `pad-face pad-${face}`,
          role: "group",
          "aria-label": `${face} face`,
        },
        ...buttons,
      );
    });
    return h("div", { class: "pad", "aria-label": "Turns" }, ...groups);
  }

  private async applySettings(): Promise<void> {
    const speed = TURN_MS[this.app.settings.speed];
    this.view.setSpeed(
      this.app.motion ? (this.watching ? speed * 1.4 : speed) : 0,
    );
    this.view.setLetters(this.app.settings.letters);
    const wanted = this.app.settings.view;
    this.viewButtons.forEach((button, index) =>
      button.setAttribute(
        "aria-pressed",
        String((index === 0 ? "2d" : "3d") === wanted),
      ),
    );
    const current = this.view instanceof Net2D ? "2d" : "3d";
    if (wanted !== current) await this.switchView(wanted);
  }

  /** Swaps the cube view, keeping the game, the lit pieces and the arrow as they are */
  private async switchView(view: "2d" | "3d"): Promise<void> {
    let next: CubeView;
    if (view === "3d") {
      try {
        const { Cube3D } = await import("../cube/cube3d");
        next = new Cube3D();
      } catch {
        this.say(
          "3D needs WebGL, which this browser doesn't offer, so the cube stays in 2D.",
        );
        this.app.updateSettings({ view: "2d" });
        return;
      }
    } else next = new Net2D();
    if ((this.view instanceof Net2D ? "2d" : "3d") === view) return;
    this.view.destroy();
    this.view = next;
    this.stage.prepend(next.element);
    next.onMove = (move) => void this.turn(move);
    next.setSpeed(this.app.motion ? TURN_MS[this.app.settings.speed] : 0);
    next.setLetters(this.app.settings.letters);
    next.show(this.state.cube);
    this.showGuide();
  }

  // --- Input ---

  private key(event: KeyboardEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("dialog, input, a, button")) {
      // Enter and Space belong to the focused control, the face letters still turn
      if (event.key === "Enter" || event.key === " ") return;
    }
    if (this.app.root.querySelector("dialog[open]")) return;
    const command = commandFor(event);
    if (!command) return;
    event.preventDefault();
    if (this.watching) return;
    switch (command.kind) {
      case "turn":
        void this.turn(command.move);
        break;
      case "undo":
        void this.undo();
        break;
      case "redo":
        void this.redo();
        break;
      case "hint":
        void this.hint();
        break;
      case "next":
        void this.showMe(1);
        break;
      case "restart":
        void this.restart();
        break;
      case "view":
        if (!this.options.lesson)
          this.app.updateSettings({
            view: this.app.settings.view === "2d" ? "3d" : "2d",
          });
        break;
      case "help":
        void showHelp(this.app.root);
        break;
    }
  }

  // --- Game ---

  /** Plays one turn from a drag, a key or the pad */
  private turn(move: string): Promise<void> {
    if (this.finished || this.watching || this.waiting >= 4)
      return Promise.resolve();
    this.waiting++;
    return this.queue(async (session) => {
      this.waiting--;
      if (this.finished || this.watching) return;
      const { report, state } = await this.app.engine.call(
        "turn",
        session,
        move,
      );
      await this.played(report, state);
    });
  }

  /** Animates a turn Python has made, then lets the coach speak */
  private async played(report: MoveReport, state: State): Promise<void> {
    this.startClock();
    this.view.arrow(null);
    await this.animate(report.move, state);
    this.app.sound.turn(quarters(report.move));
    this.addTrace(report);
    if (this.app.settings.coach || this.options.lesson || this.game.guided)
      this.say(report.message, report.verdict);
    else this.say(`${report.move}.`);
    this.refresh();
    if (state.solved) await this.finish();
  }

  /** Turns the cube on screen to match the state, with the buttons locked meanwhile */
  private async animate(move: string, state: State): Promise<void> {
    this.busy = true;
    this.refresh();
    await this.view.turn(move, state.cube);
    this.state = state;
    this.busy = false;
  }

  private undo(): Promise<void> {
    if (this.busy || this.watching || this.finished) return Promise.resolve();
    return this.queue(async (session) => {
      const { report, state } = await this.app.engine.call("undo", session);
      if (report) {
        await this.animate(inverse(report.move), state);
        this.trace.lastElementChild?.remove();
        this.say(`Undone: ${report.move} taken back. Undo is free.`);
      }
      this.state = state;
      this.refresh();
    });
  }

  private redo(): Promise<void> {
    if (this.busy || this.watching || this.finished) return Promise.resolve();
    return this.queue(async (session) => {
      const { report, state } = await this.app.engine.call("redo", session);
      if (!report) return;
      await this.animate(report.move, state);
      this.addTrace(report);
      this.say(`Redone: ${report.move}.`);
      this.refresh();
      if (state.solved) await this.finish();
    });
  }

  private hint(): Promise<void> {
    if (this.busy || this.watching || this.finished) return Promise.resolve();
    return this.queue(async (session) => {
      const { hint, state } = await this.app.engine.call("hint", session);
      this.state = state;
      if (hint) {
        this.shown = { hint, total: hint.step.length };
        this.app.sound.hint();
        this.say(
          this.game.coach === "exact"
            ? hint.reason
            : `Next: ${hint.move}. Here's the step it starts.`,
          "hint",
        );
      }
      this.refresh();
    });
  }

  private restart(): Promise<void> {
    if (this.busy) return Promise.resolve();
    // Stop "Show me" now, so its loop ends and the restart, queued behind it, can run
    this.watching = false;
    return this.queue(async (session) => {
      const { state } = await this.app.engine.call("restart", session);
      this.state = state;
      this.finished = false;
      this.shown = null;
      this.view.show(state.cube);
      this.trace.replaceChildren();
      clearInterval(this.timer);
      this.timer = 0;
      this.seconds = 0;
      this.stats.time.textContent = clock(0);
      this.say("Starting over. The count is back to zero.");
      this.refresh();
    });
  }

  /** Plays the coach's moves with their reasons, until done, stopped, or a number of moves */
  private showMe(limit = Infinity): Promise<void> {
    if (this.watching) {
      this.watching = false;
      return Promise.resolve();
    }
    if (this.busy || this.finished) return Promise.resolve();
    this.watching = limit > 1;
    void this.applySettings();
    this.refresh();
    return this.queue(async (session) => {
      let played = 0;
      while (
        (this.watching || played < limit) &&
        !this.state.solved &&
        !this.closed
      ) {
        const { hint, report, state } = await this.app.engine.call(
          "demo_step",
          session,
        );
        if (!hint || !report) break;
        this.shown = {
          hint,
          total: Math.max(this.shown?.total ?? 0, hint.step.length),
        };
        if (this.shown.hint.reason !== hint.reason)
          this.shown.total = hint.step.length;
        // In a guided solve the step card already shows the reason, so the line can wait
        if (!this.game.guided) this.say(hint.reason, "hint");
        this.refresh();
        await pause(this.app.motion && limit > 1 ? 380 : 0);
        this.view.arrow(null);
        await this.animate(report.move, state);
        this.app.sound.turn(quarters(report.move));
        this.addTrace(report);
        if (this.game.guided) this.say(report.message, report.verdict);
        this.refresh();
        played++;
        if (played >= limit) break;
        // Pressing Stop ends the loop after the turn on screen, so the cube and Python agree
      }
      const wasWatching = this.watching;
      this.watching = false;
      void this.applySettings();
      if (this.state.solved) await this.finish();
      else if (!this.closed && wasWatching)
        this.say("Stopped. Carry on from here.");
      this.refresh();
    });
  }

  /** Records the finish, celebrates, and opens the review (or tells the lesson) */
  private async finish(): Promise<void> {
    this.finished = true;
    clearInterval(this.timer);
    this.view.highlight([]);
    this.view.arrow(null);
    const result = await this.app.engine.call("review", await this.session);
    this.refresh();
    if (this.state.watched) {
      this.say(
        "Finished by the coach. Start over to try it yourself, and it will count.",
      );
      if (this.options.lesson) this.options.onSolved?.(result, true);
      return;
    }
    this.app.sound.solve(result.stars === 3);
    if (this.app.motion) celebrate(this.stage);
    this.say(result.headline, result.stars === 3 ? "best" : undefined);
    if (this.options.lesson) {
      this.options.onSolved?.(result, false);
      return;
    }
    await this.app.recordGame({
      id: this.game.id,
      title: this.game.title,
      date: new Date().toISOString().slice(0, 10),
      moves: result.moves,
      reference: result.reference,
      score: result.score,
      stars: result.stars,
    });
    await pause(this.app.motion ? 900 : 200);
    if (this.closed) return;
    // The review waits outside the chain, so "Again" can queue the restart behind it
    void this.offerReview(result);
  }

  private async offerReview(result: Review): Promise<void> {
    const answer = await showReview(
      this.app.root,
      result,
      this.options.next ?? null,
    );
    if (answer === "again") await this.restart();
    else if (answer === "next" && this.options.next)
      this.app.go(this.options.next.path);
    else if (answer === "menu") this.app.go("");
  }

  // --- Display ---

  private startClock(): void {
    if (this.timer) return;
    this.timer = window.setInterval(() => {
      if (document.hidden || this.app.root.querySelector("dialog[open]"))
        return;
      this.seconds++;
      this.stats.time.textContent = clock(this.seconds);
    }, 1000);
  }

  private say(text: string, tone?: MoveReport["verdict"] | "hint"): void {
    let badge: HTMLElement | null = null;
    if (tone) {
      const label =
        tone === "hint"
          ? "Hint"
          : ((this.game.coach === "route" ? ROUTE_VERDICT[tone] : undefined) ??
            VERDICT_TEXT[tone]);
      badge = h("span", { class: `verdict verdict-${tone}` }, label);
    }
    this.coachLine.replaceChildren(...(badge ? [badge, " "] : []), text);
  }

  private addTrace(report: MoveReport): void {
    const label = `${report.move}, ${VERDICT_TEXT[report.verdict].toLowerCase()}`;
    this.trace.append(
      h(
        "li",
        { class: `mark mark-${report.verdict}`, title: label },
        h("span", { class: "visually-hidden" }, label),
      ),
    );
    this.trace.scrollLeft = this.trace.scrollWidth;
  }

  /** The hint to show: the guided solve's own, or the one the player asked for */
  private currentHint(): Hint | null {
    if (this.state.solved) return null;
    const guide = this.state.guide;
    if (guide) {
      if (!this.shown || this.shown.hint.reason !== guide.reason)
        this.shown = { hint: guide, total: guide.step.length };
      else this.shown = { hint: guide, total: this.shown.total };
      return guide;
    }
    return this.shown?.hint ?? null;
  }

  /** Shows the step card, the lit pieces and the arrow for the coach's next move */
  private showGuide(): void {
    const hint = this.currentHint();
    if (!hint || this.finished) {
      this.stepCard.hidden = true;
      this.view.highlight([]);
      this.view.arrow(null);
      return;
    }
    const total = this.shown?.total ?? hint.step.length;
    const done = Math.max(0, total - hint.step.length);
    const all = [...Array.from({ length: done }, () => ""), ...hint.step];
    const stageName =
      hint.stage < this.app.stages.length
        ? this.app.stages[hint.stage]!.name
        : "";
    // An exact hint is one move, which the coach line and the arrow already show
    this.stepCard.hidden = this.game.coach === "exact";
    this.stepCard.replaceChildren(
      ...(stageName ? [h("span", { class: "step-stage" }, stageName)] : []),
      h("p", { class: "step-reason" }, hint.reason),
      h(
        "ol",
        { class: "chips", "aria-label": "The step's moves" },
        ...all.map((move, index) =>
          h(
            "li",
            {
              class: `chip${index < done ? " done" : index === done ? " now" : ""}`,
            },
            index < done ? "✓" : move,
          ),
        ),
      ),
    );
    this.view.highlight(hint.stickers);
    this.view.arrow(this.busy ? null : hint.move);
  }

  /** Updates the numbers, the rail, the buttons and the step card after anything changes */
  private refresh(): void {
    const { state } = this;
    this.stats.moves.textContent = String(state.moves);
    this.stats.left.textContent =
      this.game.coach === "exact" && state.left > 8 ? "8+" : String(state.left);
    const locked = this.busy || this.finished;
    this.actions.undo.disabled = this.watching || locked || !state.canUndo;
    this.actions.redo.disabled = this.watching || locked || !state.canRedo;
    this.actions.hint.disabled = this.watching || locked || state.solved;
    this.actions.restart.disabled = this.busy;
    // While watching, the button is Stop, which stays usable through each move
    this.actions.show.disabled =
      (!this.watching && locked) || (state.solved && !this.watching);
    this.actions.show.replaceChildren(
      icon(this.watching ? "stop" : "play"),
      h("span", {}, this.watching ? "Stop" : "Show me"),
    );
    for (const button of this.pad)
      button.disabled = this.watching || this.finished;
    if (this.rail) {
      const { index, done, total } = state.stage;
      this.railSteps.forEach((step, i) => {
        step.classList.toggle("done", i < index);
        step.classList.toggle("now", i === index);
        step.toggleAttribute("aria-current", i === index);
      });
      const stage = this.app.stages[index];
      this.stageLine.replaceChildren(
        ...(stage
          ? [h("strong", {}, stage.name), ` ${done} of ${total}. ${stage.goal}`]
          : [h("strong", {}, "Solved")]),
      );
    } else this.stageLine.hidden = true;
    // A hint the player asked for stays until it has been played or the cube changes course
    if (this.shown && !this.state.guide) {
      const step = this.shown.hint.step;
      const last = this.trace.lastElementChild
        ?.getAttribute("title")
        ?.split(",")[0];
      if (last && step.length && last === step[0] && this.state.moves > 0) {
        this.shown = {
          hint: {
            ...this.shown.hint,
            step: step.slice(1),
            move: step[1] ?? "",
          },
          total: this.shown.total,
        };
        if (!this.shown.hint.step.length) this.shown = null;
      }
    }
    this.showGuide();
  }
}
