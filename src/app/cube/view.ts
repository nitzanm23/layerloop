/**
 * LayerLoop: what the screens ask of a cube view, in 2D or 3D.
 *
 * A screen owns the game and the input it sends to the engine. A view only draws: it shows a
 * cube, animates a turn, lights up the pieces the coach talks about, marks the next turn, and
 * reports a drag on a sticker as a turn. Both views take the same calls, so switching between
 * 2D and 3D in the middle of a game keeps everything as it is.
 */

/** What a screen needs from a cube view, so 2D and 3D can swap mid-game. */
export interface CubeView {
  /** The element the view draws into. */
  readonly element: HTMLElement;
  /** Draws a cube at once, with no animation. */
  show(cube: string): void;
  /** Animates one move, then shows the cube after it. Resolves when the turn lands. */
  turn(move: string, after: string): Promise<void>;
  /** Lights up some stickers, by position, or none. */
  highlight(stickers: number[]): void;
  /** Marks the next turn on its face, or clears the mark. */
  arrow(move: string | null): void;
  /** Shows or hides the face letters on the centers. */
  setLetters(on: boolean): void;
  /** Sets how long a quarter turn takes, in milliseconds (0 with reduced motion). */
  setSpeed(milliseconds: number): void;
  /** Called with a turn when the player drags across a sticker. */
  onMove: ((move: string) => void) | null;
  destroy(): void;
}

/** How long a quarter turn takes at each speed setting, in milliseconds. */
export const TURN_MS = { slow: 420, normal: 250, fast: 140 } as const;

/** A smooth start and end for animations. */
export const ease = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
