/**
 * LayerLoop: the shapes the Python engine answers in, and the calls it takes.
 *
 * Every rule of the game lives in the layerloop Python package (python/src/layerloop). The page
 * only draws and animates, so these types mirror the JSON that engine.py returns, field for
 * field. Calls maps each call's name to its arguments and its answer.
 */

/** The 54 stickers as face letters (U R F D L B), nine per face, in the order cube.py uses. */
export type Cube = string;

/** A move in notation: a face letter, then nothing, ' or 2. */
export type Move = string;

/** How the coach judged a move. */
export type Verdict = "best" | "detour" | "undo" | "far" | "off";

/** The coach's verdict on one move. */
export interface MoveReport {
  move: Move;
  verdict: Verdict;
  /** Moves the move added to the shortest way (puzzles), 0 on the route coach. */
  extra: number;
  /** Fewest moves left (puzzles) or moves left on the coach's route (solves). */
  left: number;
  message: string;
}

/** The coach's next move, the step it belongs to, and why. */
export interface Hint {
  move: Move;
  left: number;
  reason: string;
  /** The step's moves still to play, starting with this one. */
  step: Move[];
  /** The method's stage, or 8 for an exact puzzle hint. */
  stage: number;
  /** Sticker positions of the pieces the step is about, to light up. */
  stickers: number[];
}

/** A game to play. */
export interface Game {
  id: string;
  title: string;
  note: string;
  /** "exact" for puzzles, "route" for solves that follow the method. */
  coach: "exact" | "route";
  /** The coach shows its next step all the time. */
  guided: boolean;
  /** The stage to finish (a lesson task), or null for a solved cube. */
  goal: number | null;
  start: Cube;
  /** Fewest moves (exact) or the coach's route length (route) from the start. */
  reference: number;
}

/** Everything the play screen shows about a game in progress. */
export interface State {
  cube: Cube;
  moves: number;
  left: number;
  solved: boolean;
  canUndo: boolean;
  canRedo: boolean;
  hints: number;
  undos: number;
  /** "Show me" played some of it, so a solve doesn't count. */
  watched: boolean;
  /** The method's stage the solve is on, and its pieces done. */
  stage: { index: number; done: number; total: number };
  /** The coach's next step, shown all the time in a guided solve. */
  guide: Hint | null;
}

/** One line of the score, with its rule. */
export interface ScorePart {
  label: string;
  points: number;
  max: number;
  rule: string;
}

/** The review of a game: the score, stars, parts, and notes. */
export interface Review {
  score: number;
  stars: number;
  moves: number;
  reference: number;
  /** "fewest moves" or "the coach's route". */
  reference_name: string;
  /** Which coach the reference comes from, whatever the language. */
  coach: "exact" | "route";
  parts: ScorePart[];
  headline: string;
  notes: string[];
  /** Every move of the game, for the move list. */
  reports: MoveReport[];
}

/** Everything there is to play besides the lessons and solves. */
export interface Catalog {
  puzzles: Game[];
  daily: Game;
}

/** One stage of the method. */
export interface Stage {
  id: string;
  name: string;
  goal: string;
  algorithm: string;
}

/** A lesson step to read, sometimes with a cube to look at. */
export interface ReadStep {
  kind: "read";
  title: string;
  paragraphs: string[];
  cube?: Cube;
  stickers?: number[];
}

/** Part of a demonstration: some moves and what they do. */
export interface Segment {
  moves: Move[];
  caption: string;
}

/** A lesson step that plays moves on a cube, with captions. */
export interface WatchStep {
  kind: "watch";
  title: string;
  paragraphs: string[];
  cube: Cube;
  segments: Segment[];
}

/** A lesson step with a cube to solve or a stage to finish. */
export interface TaskStep {
  kind: "task";
  title: string;
  prompt: string;
  game: Game;
  /** The task asks for the coach's number of moves or fewer. */
  fewest: boolean;
}

/** A lesson step with one question. */
export interface QuizStep {
  kind: "quiz";
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

/** Any lesson step. */
export type Step = ReadStep | WatchStep | TaskStep | QuizStep;

/** One lesson of the Academy. */
export interface Lesson {
  id: string;
  title: string;
  summary: string;
  steps: Step[];
}

/** The best result on one game. */
export interface Best {
  stars: number;
  moves: number;
  score: number;
}

/** One finished game in the history. */
export interface HistoryEntry extends Best {
  id: string;
  title: string;
  date: string;
  reference: number;
}

/** Saved progress, as the engine checked it. */
export interface Progress {
  best: Record<string, Best>;
  lessons: Record<string, number>;
  history: HistoryEntry[];
}

/** Saved settings, as the engine checked them. */
export interface Settings {
  view: "2d" | "3d";
  sound: boolean;
  volume: number;
  motion: "system" | "full" | "reduced";
  coach: boolean;
  /** Face letters on the centers. */
  letters: boolean;
  /** How fast a turn animates. */
  speed: "slow" | "normal" | "fast";
  /** "auto" follows the browser or the system until the player picks a language. */
  language: "auto" | "en" | "he";
}

/** Version numbers by name, for About. */
export type Versions = Record<string, string>;

/** A started game: its session id, the game, and the first state. */
export interface Started {
  session: number;
  game: Game;
  state: State;
}

/** Each call by name: its arguments, then its answer. */
export interface Calls {
  versions: [[], Versions];
  catalog: [[day: string], Catalog];
  lessons: [[], Lesson[]];
  stages: [[], Stage[]];
  game: [[id: string], Game | null];
  new_solve: [[guided: boolean], string];
  start: [[id: string], Started | null];
  turn: [[session: number, move: Move], { report: MoveReport; state: State }];
  undo: [[session: number], { report: MoveReport | null; state: State }];
  redo: [[session: number], { report: MoveReport | null; state: State }];
  hint: [[session: number], { hint: Hint | null; state: State }];
  demo_step: [
    [session: number],
    { hint: Hint | null; report: MoveReport | null; state: State },
  ];
  restart: [[session: number], { state: State }];
  review: [[session: number], Review];
  close: [[session: number], null];
  read_progress: [[saved: unknown], Progress];
  read_settings: [[saved: unknown], Settings];
  set_language: [[lang: string], "en" | "he"];
  record_game: [[saved: Progress, entry: HistoryEntry], Progress];
  record_lesson: [[saved: Progress, lesson: string, stars: number], Progress];
  lesson_stars: [[firstAnswerRight: boolean, taskInFewest: boolean], number];
}

/** The name of any engine call. */
export type CallName = keyof Calls;

/** The Python engine, wherever it runs. */
export interface Engine {
  readonly kind: "browser" | "desktop" | "test";
  /** Settles once Python is running, with its versions. */
  readonly ready: Promise<Versions>;
  call<K extends CallName>(name: K, ...args: Calls[K][0]): Promise<Calls[K][1]>;
}
