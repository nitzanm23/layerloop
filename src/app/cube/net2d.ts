/**
 * LayerLoop: the 2D view, the cube unfolded into a net, drawn in SVG.
 *
 * The net lays the faces out the way cube.py numbers them: U above F, then L F R B in a row,
 * and D below F. Each face is drawn as seen from outside, so a sticker's right and down on
 * screen are its face's right and down in space, which is what lets a drag on a sticker become
 * a turn (geometry.moveFromDrag). A turn rotates the face's nine stickers and fades the strips
 * around it to their new colors, then the net redraws from the engine's cube.
 */

import { t } from "../../i18n";
import {
  COLORS,
  COLOR_NAMES,
  FACES,
  cellOf,
  faceOf,
  inLayer,
  moveFromDrag,
  quarters,
} from "./geometry";
import { ease, type CubeView } from "./view";

const SVG = "http://www.w3.org/2000/svg";
const CELL = 40;
const GAP = 4;
const FACE = CELL * 3;
const SPACE = 10;

/** Where each face sits in the net, in face widths. */
const PLACES: Record<string, [number, number]> = {
  U: [1, 0],
  L: [0, 1],
  F: [1, 1],
  R: [2, 1],
  B: [3, 1],
  D: [1, 2],
};

const WIDTH = 4 * FACE + 3 * SPACE;
const HEIGHT = 3 * FACE + 2 * SPACE;

const el = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] => {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes))
    node.setAttribute(name, String(value));
  return node;
};

/** The top-left corner of a face in the net. */
const origin = (face: string): [number, number] => {
  const [x, y] = PLACES[face]!;
  return [x * (FACE + SPACE), y * (FACE + SPACE)];
};

/** The 2D view, drawn in SVG. */
export class Net2D implements CubeView {
  readonly element: HTMLElement;
  onMove: ((move: string) => void) | null = null;
  private svg: SVGSVGElement;
  private faces = new Map<string, SVGGElement>();
  private stickers: SVGRectElement[] = [];
  private letters: SVGTextElement[] = [];
  private overlay: SVGGElement;
  private cube = "";
  private speed = 250;
  private drag: { id: number; sticker: number; x: number; y: number } | null =
    null;

  constructor() {
    this.element = document.createElement("div");
    this.element.className = "cube-view net-view";
    this.svg = el("svg", {
      viewBox: `-6 -6 ${WIDTH + 12} ${HEIGHT + 12}`,
      role: "img",
      "aria-label": t().cube.net,
    });
    for (const face of FACES) {
      const [x, y] = origin(face);
      const group = el("g", {
        class: "net-face",
        transform: `translate(${x} ${y})`,
        "data-face": face,
      });
      group.append(
        el("rect", {
          class: "net-plate",
          x: -3,
          y: -3,
          width: FACE + 6,
          height: FACE + 6,
          rx: 12,
        }),
      );
      const spin = el("g", { class: "net-spin" });
      for (let cell = 0; cell < 9; cell++) {
        const sticker = FACES.indexOf(face) * 9 + cell;
        const { row, col } = cellOf(sticker);
        const rect = el("rect", {
          class: "net-sticker",
          x: col * CELL + GAP / 2,
          y: row * CELL + GAP / 2,
          width: CELL - GAP,
          height: CELL - GAP,
          rx: 7,
          "data-sticker": sticker,
        });
        this.stickers[sticker] = rect;
        spin.append(rect);
      }
      const letter = el("text", {
        class: "net-letter",
        x: FACE / 2,
        y: FACE / 2 + 1,
        "text-anchor": "middle",
        "dominant-baseline": "central",
      });
      letter.textContent = face;
      this.letters.push(letter);
      spin.append(letter);
      group.append(spin);
      this.faces.set(face, group);
      this.svg.append(group);
    }
    this.overlay = el("g", { class: "net-overlay" });
    this.svg.append(this.overlay);
    this.element.append(this.svg);
    this.svg.addEventListener("pointerdown", (event) =>
      this.pointerDown(event),
    );
    this.svg.addEventListener("pointermove", (event) =>
      this.pointerMove(event),
    );
    this.svg.addEventListener("pointerup", () => (this.drag = null));
    this.svg.addEventListener("pointercancel", () => (this.drag = null));
  }

  show(cube: string): void {
    this.cube = cube;
    cube.split("").forEach((face, sticker) => {
      const rect = this.stickers[sticker]!;
      rect.setAttribute("fill", COLORS[face]!);
      rect.dataset.color = COLOR_NAMES[face]!;
    });
  }

  async turn(move: string, after: string): Promise<void> {
    const face = move[0]!;
    const spin = this.faces.get(face)!.querySelector<SVGGElement>(".net-spin")!;
    const angle = [0, 90, 180, -90][quarters(move)]!;
    const duration = this.speed * (quarters(move) === 2 ? 1.5 : 1);
    // The stickers around the face change color too: the strips of its neighbors.
    const strips = this.stickers.filter(
      (_, sticker) => faceOf(sticker) !== face && inLayer(sticker, face),
    );
    if (duration > 0) {
      const center = `${FACE / 2} ${FACE / 2}`;
      await this.animate(duration, (t) => {
        spin.setAttribute("transform", `rotate(${angle * ease(t)} ${center})`);
        const fade = 1 - 0.65 * Math.sin(Math.PI * t);
        for (const rect of strips) rect.style.opacity = String(fade);
        if (t >= 0.5 && this.cube !== after) {
          for (const rect of strips) {
            const sticker = Number(rect.dataset.sticker);
            rect.setAttribute("fill", COLORS[after[sticker]!]!);
          }
        }
      });
      spin.removeAttribute("transform");
      for (const rect of strips) rect.style.opacity = "";
    }
    this.show(after);
  }

  highlight(stickers: number[]): void {
    const lit = new Set(stickers);
    this.element.classList.toggle("has-lit", lit.size > 0);
    this.stickers.forEach((rect, sticker) =>
      rect.classList.toggle("lit", lit.has(sticker)),
    );
  }

  arrow(move: string | null): void {
    this.overlay.replaceChildren();
    if (!move) return;
    const face = move[0]!;
    const [x, y] = origin(face);
    const cx = x + FACE / 2;
    const cy = y + FACE / 2;
    // A three-quarter ring over the face's middle stickers, its head pointing the way the face
    // turns. In the SVG, angles grow clockwise, since y points down.
    const r = FACE * 0.3;
    const back = move.endsWith("'");
    const start = -45;
    const end = back ? start - 270 : start + 270;
    const point = (deg: number, radius = r): [number, number] => [
      cx + radius * Math.cos((deg * Math.PI) / 180),
      cy + radius * Math.sin((deg * Math.PI) / 180),
    ];
    const [sx, sy] = point(start);
    // The ring stops short of the head, so the head's tip lands where the ring would end.
    const [ex, ey] = point(back ? end + 14 : end - 14);
    const d = `M${sx} ${sy} A${r} ${r} 0 1 ${back ? 0 : 1} ${ex} ${ey}`;
    const halo = el("path", { class: "net-arrow-halo", d });
    const path = el("path", { class: "net-arrow", d });
    const [tx, ty] = point(end);
    const tangent = ((back ? end - 90 : end + 90) * Math.PI) / 180;
    const along = [Math.cos(tangent), Math.sin(tangent)] as const;
    const side = [-along[1], along[0]] as const;
    const head = el("path", {
      class: "net-arrow-head",
      d: `M${tx + along[0] * 6} ${ty + along[1] * 6} L${tx - along[0] * 10 + side[0] * 9} ${ty - along[1] * 10 + side[1] * 9} L${tx - along[0] * 10 - side[0] * 9} ${ty - along[1] * 10 - side[1] * 9} Z`,
    });
    this.overlay.append(halo, path, head);
    this.overlay.setAttribute(
      "aria-label",
      t().cube.arrow(t().faces[face] ?? face, move),
    );
  }

  setLetters(on: boolean): void {
    for (const letter of this.letters) letter.style.display = on ? "" : "none";
  }

  setSpeed(milliseconds: number): void {
    this.speed = milliseconds;
  }

  destroy(): void {
    this.element.remove();
  }

  private pointerDown(event: PointerEvent): void {
    const target = event.target as Element;
    const sticker = target.closest<SVGRectElement>(".net-sticker");
    if (!sticker || event.button !== 0) return;
    event.preventDefault();
    this.svg.setPointerCapture(event.pointerId);
    this.drag = {
      id: event.pointerId,
      sticker: Number(sticker.dataset.sticker),
      x: event.clientX,
      y: event.clientY,
    };
  }

  private pointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    // A short drag is a slip, not a turn.
    if (Math.hypot(dx, dy) < 18) return;
    this.drag = null;
    const move = moveFromDrag(drag.sticker, dx, dy);
    if (move) this.onMove?.(move);
  }

  private animate(duration: number, frame: (t: number) => void): Promise<void> {
    return new Promise((resolve) => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        frame(t);
        if (t < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
  }
}
