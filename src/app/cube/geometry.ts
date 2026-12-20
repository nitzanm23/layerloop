/**
 * LayerLoop: where each sticker sits in space, and which turn a drag means.
 *
 * The rules of the cube live in Python (python/src/layerloop/cube.py). The views need only the
 * same picture of space to draw the stickers and to read a drag: each face has an outward
 * normal and two in-face directions, right and down, exactly as cube.py defines them, so
 * sticker i here is sticker i there. Positions are doubled, so cubie centers sit at -2, 0 and 2
 * and stickers 3 out from the center.
 */

/** A point or a direction in space */
export type Vec = [number, number, number];

/** The faces in the order the 54 stickers go */
export const FACES = "URFDLB";

/** Each face's outward normal, right and down, as seen from outside the face */
export const FRAMES: Record<string, { normal: Vec; right: Vec; down: Vec }> = {
  U: { normal: [0, 1, 0], right: [1, 0, 0], down: [0, 0, 1] },
  R: { normal: [1, 0, 0], right: [0, 0, -1], down: [0, -1, 0] },
  F: { normal: [0, 0, 1], right: [1, 0, 0], down: [0, -1, 0] },
  D: { normal: [0, -1, 0], right: [1, 0, 0], down: [0, 0, -1] },
  L: { normal: [-1, 0, 0], right: [0, 0, 1], down: [0, -1, 0] },
  B: { normal: [0, 0, -1], right: [-1, 0, 0], down: [0, -1, 0] },
};

/** The color of each face letter, as the game holds the cube: yellow on top, green in front */
export const COLORS: Record<string, string> = {
  U: "#FFD23F",
  D: "#F4F5F0",
  F: "#18A957",
  B: "#2D6BE8",
  R: "#FF6A1F",
  L: "#E2264D",
};

/** The name of each face's color, for labels and screen readers */
export const COLOR_NAMES: Record<string, string> = {
  U: "yellow",
  D: "white",
  F: "green",
  B: "blue",
  R: "orange",
  L: "red",
};

/** The name of each face, for labels */
export const FACE_NAMES: Record<string, string> = {
  U: "up",
  D: "down",
  F: "front",
  B: "back",
  R: "right",
  L: "left",
};

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];

const add = (...vs: Vec[]): Vec =>
  vs.reduce<Vec>(
    (sum, v) => [sum[0] + v[0], sum[1] + v[1], sum[2] + v[2]],
    [0, 0, 0],
  );

/** The face letter of sticker i */
export const faceOf = (sticker: number): string =>
  FACES[Math.floor(sticker / 9)]!;

/** Sticker i's row and column on its face, as seen from outside */
export function cellOf(sticker: number): { row: number; col: number } {
  const cell = sticker % 9;
  return { row: Math.floor(cell / 3), col: cell % 3 };
}

/** Where sticker i sits, doubled: 3 out along its face's normal, 2 per step across */
export function pointOf(sticker: number): Vec {
  const { normal, right, down } = FRAMES[faceOf(sticker)]!;
  const { row, col } = cellOf(sticker);
  return add(
    scale(normal, 3),
    scale(right, 2 * (col - 1)),
    scale(down, 2 * (row - 1)),
  );
}

/** The cubie a sticker belongs to, as a whole-number position from -1 to 1 on each axis */
export function cubieOf(sticker: number): Vec {
  return pointOf(sticker).map((c) => Math.round(c / 3)) as Vec;
}

/** Whether a sticker turns with a face: it sits on that face's layer */
export function inLayer(sticker: number, face: string): boolean {
  return dot(pointOf(sticker), FRAMES[face]!.normal) > 0;
}

/** The face whose outward normal is a whole-axis direction, such as [0, 1, 0] for U */
function faceWithNormal(normal: Vec): string | null {
  for (const face of FACES)
    if (dot(FRAMES[face]!.normal, normal) === 1) return face;
  return null;
}

/**
 * The turn a drag on a sticker means, or null for the middle layer, which the game doesn't
 * turn. The drag is given in the sticker's own face directions: along right and along down.
 */
export function moveFromDrag(
  sticker: number,
  alongRight: number,
  alongDown: number,
): string | null {
  const { right, down, normal } = FRAMES[faceOf(sticker)]!;
  // The drag snaps to whichever face direction it follows more
  const pull: Vec =
    Math.abs(alongRight) >= Math.abs(alongDown)
      ? scale(right, Math.sign(alongRight))
      : scale(down, Math.sign(alongDown));
  // Dragging across a face turns the layer around the axis at right angles to both
  const axis = cross(normal, pull);
  const point = pointOf(sticker);
  const along = dot(point, axis);
  if (Math.abs(along) < 1) return null;
  const turning = faceWithNormal(scale(axis, Math.sign(along)));
  if (!turning) return null;
  // A clockwise turn of a face moves each point the way -normal x point points
  const clockwise = cross(scale(FRAMES[turning]!.normal, -1), point);
  return dot(clockwise, pull) > 0 ? turning : `${turning}'`;
}

/** How many quarter turns a move is, clockwise: 1, 2 or 3 */
export function quarters(move: string): number {
  return move.endsWith("2") ? 2 : move.endsWith("'") ? 3 : 1;
}

/** The move that undoes a move */
export function inverse(move: string): string {
  if (move.endsWith("2")) return move;
  return move.endsWith("'") ? move[0]! : `${move}'`;
}

/** All 18 moves, in the engine's order */
export const MOVES: string[] = [...FACES].flatMap((face) => [
  face,
  `${face}'`,
  `${face}2`,
]);

/** Sticker positions after a move, for animation-free updates: new[i] = old[perm[i]] */
export function applyMove(cube: string, move: string): string {
  const face = move[0]!;
  const { normal } = FRAMES[face]!;
  const turns = quarters(move);
  const positions = Array.from({ length: 54 }, (_, i) => pointOf(i));
  const index = new Map(positions.map((p, i) => [p.join(","), i]));
  let out = cube;
  for (let t = 0; t < turns; t++) {
    const next = out.split("");
    for (let i = 0; i < 54; i++) {
      const p = positions[i]!;
      if (dot(p, normal) <= 0) continue;
      // A clockwise quarter turn, seen from outside the face
      const q = rotate(p, normal);
      next[index.get(q.join(","))!] = out[i]!;
    }
    out = next.join("");
  }
  return out;
}

/** A point turned a quarter turn clockwise, as seen from the end of an axis */
function rotate([x, y, z]: Vec, axis: Vec): Vec {
  const key = axis.join(",");
  if (key === "1,0,0") return [x, z, -y];
  if (key === "-1,0,0") return [x, -z, y];
  if (key === "0,1,0") return [-z, y, x];
  if (key === "0,-1,0") return [z, y, -x];
  if (key === "0,0,1") return [y, -x, z];
  return [-y, x, z];
}

/** The solved cube */
export const SOLVED = [...FACES].map((face) => face.repeat(9)).join("");
