/**
 * LayerLoop: a short burst of confetti in the six sticker colors when a game is solved.
 *
 * It draws on a canvas laid over the cube for about a second and a half, then removes it. The
 * play screen skips it when motion is reduced.
 */

import { COLORS } from "../cube/geometry";

const TONES = Object.values(COLORS);

/** Celebrates over an element. */
export function celebrate(over: HTMLElement): void {
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  canvas.setAttribute("aria-hidden", "true");
  const { width, height } = over.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  over.append(canvas);
  const context = canvas.getContext("2d");
  if (!context) return canvas.remove();
  context.scale(ratio, ratio);
  const pieces = Array.from({ length: 120 }, (_, index) => ({
    x: width / 2 + (Math.random() - 0.5) * width * 0.3,
    y: height * 0.55,
    vx: (Math.random() - 0.5) * 9,
    vy: -6 - Math.random() * 9,
    spin: Math.random() * Math.PI,
    turn: (Math.random() - 0.5) * 0.3,
    size: 6 + Math.random() * 6,
    color: TONES[index % TONES.length]!,
  }));
  const began = performance.now();
  const frame = (now: number) => {
    const age = (now - began) / 1500;
    context.clearRect(0, 0, width, height);
    context.globalAlpha = Math.max(1 - age, 0);
    for (const piece of pieces) {
      piece.vy += 0.32;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.spin += piece.turn;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.spin);
      context.fillStyle = piece.color;
      context.fillRect(
        -piece.size / 2,
        -piece.size / 4,
        piece.size,
        piece.size / 2,
      );
      context.restore();
    }
    if (age < 1) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
