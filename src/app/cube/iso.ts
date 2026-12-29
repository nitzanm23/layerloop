/**
 * LayerLoop: a light cube for the product page and the start screen, in isometric SVG.
 *
 * It shows the three faces a camera above the front right corner sees (U, F, and R) and
 * changes color as moves play, with no Three.js and no Python, so the product page stays
 * quick. The tour it plays was worked out by the Python method and saved in
 * src/content/tour.json (python/src/layerloop/content.py).
 */

import { COLORS, FRAMES, cellOf, faceOf, pointOf, type Vec } from "./geometry";

const SVG = "http://www.w3.org/2000/svg";
const VISIBLE = "UFR";
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

/** Where a point in space lands on the drawing, seen from above the front right corner. */
const project = ([x, y, z]: Vec): [number, number] => [
  (x - z) * COS,
  (x + z) * SIN - y,
];

/** An isometric cube that recolors as moves play. */
export class IsoCube {
  readonly element: SVGSVGElement;
  private stickers = new Map<number, SVGPathElement>();

  constructor(label = "A cube") {
    this.element = document.createElementNS(SVG, "svg");
    this.element.setAttribute("viewBox", "-5.6 -6.3 11.2 12.6");
    this.element.setAttribute("class", "iso-cube");
    this.element.setAttribute("role", "img");
    this.element.setAttribute("aria-label", label);
    // The cube's outline: a hexagon around the three visible faces.
    const outline: Vec[] = [
      [-3, 3, 3],
      [-3, 3, -3],
      [3, 3, -3],
      [3, -3, -3],
      [3, -3, 3],
      [-3, -3, 3],
    ];
    const body = document.createElementNS(SVG, "path");
    body.setAttribute(
      "d",
      `M${outline.map((point) => project(point).join(" ")).join(" L")} Z`,
    );
    body.setAttribute("class", "iso-body");
    this.element.append(body);
    for (let sticker = 0; sticker < 54; sticker++) {
      const face = faceOf(sticker);
      if (!VISIBLE.includes(face)) continue;
      const { right, down } = FRAMES[face]!;
      const center = pointOf(sticker);
      const corner = (r: number, dn: number): string =>
        project(
          center.map((v, i) => v + right[i]! * r + down[i]! * dn) as Vec,
        ).join(" ");
      const k = 0.82;
      const path = document.createElementNS(SVG, "path");
      path.setAttribute(
        "d",
        `M${corner(-k, -k)} L${corner(k, -k)} L${corner(k, k)} L${corner(-k, k)} Z`,
      );
      path.setAttribute("class", "iso-sticker");
      path.setAttribute("stroke-linejoin", "round");
      const { row, col } = cellOf(sticker);
      path.dataset.cell = `${face}${row}${col}`;
      this.stickers.set(sticker, path);
      this.element.append(path);
    }
  }

  /** Colors the visible stickers from a cube's 54 letters. */
  show(cube: string): void {
    for (const [sticker, path] of this.stickers)
      path.setAttribute("fill", COLORS[cube[sticker]!]!);
  }
}
