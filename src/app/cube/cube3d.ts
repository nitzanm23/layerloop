/**
 * LayerLoop: the 3D view, drawn with Three.js.
 *
 * 26 rounded cubies with glossy stickers, lit by a soft room light, with a shadow on the
 * floor. A turn gathers the cubies and stickers of one layer under a pivot, rotates it, then
 * puts every piece back in its resting place and recolors the stickers from the engine's cube,
 * so rounding errors never build up. Dragging a sticker turns its layer, dragging the background
 * turns the camera. The screens load this file only when a player picks 3D, and the scene
 * renders only when something moves.
 */

import {
  CanvasTexture,
  Color,
  ConeGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  Scene,
  ShadowMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  COLORS,
  FACES,
  FRAMES,
  cellOf,
  faceOf,
  inLayer,
  moveFromDrag,
  pointOf,
  quarters,
  SOLVED,
  type Vec,
} from "./geometry";
import { ease, type CubeView } from "./view";

const STICKER = 0.84;
// Just outside the cubie's face (at 1.49), so the sticker and the plastic never fight for a pixel.
const SURFACE = 1.497;

/** What an unlit sticker fades toward while the coach points at some pieces. */
const DIM = new Color("#1f232a");
const BODY = "#16191F";

const vec = ([x, y, z]: Vec): Vector3 => new Vector3(x, y, z);

/** A square with rounded corners, the shape of a sticker. */
function roundedSquare(size: number, radius: number): ShapeGeometry {
  const h = size / 2;
  const shape = new Shape();
  shape.moveTo(-h + radius, -h);
  shape.lineTo(h - radius, -h);
  shape.quadraticCurveTo(h, -h, h, -h + radius);
  shape.lineTo(h, h - radius);
  shape.quadraticCurveTo(h, h, h - radius, h);
  shape.lineTo(-h + radius, h);
  shape.quadraticCurveTo(-h, h, -h, h - radius);
  shape.lineTo(-h, -h + radius);
  shape.quadraticCurveTo(-h, -h, -h + radius, -h);
  return new ShapeGeometry(shape, 6);
}

/** A flat label with a letter or a move, drawn on a canvas. */
function label(text: string, color: string, size = 128): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.fillStyle = color;
  context.font = `700 ${size * 0.5}px "Unbounded Variable", sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, size / 2, size / 2 + size * 0.03);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The 3D view, drawn with Three.js and rendered only when something moves. */
export class Cube3D implements CubeView {
  readonly element: HTMLElement;
  onMove: ((move: string) => void) | null = null;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(26, 1, 0.1, 100);
  private controls: OrbitControls;
  private world = new Group();
  private cubies: Mesh[] = [];
  private stickers: Mesh<ShapeGeometry, MeshPhysicalMaterial>[] = [];
  private cube = SOLVED;
  private lit = new Set<number>();
  private letters: Mesh[] = [];
  private arrowGroup = new Group();
  private speed = 250;
  private raycaster = new Raycaster();
  private drag: { id: number; sticker: number; x: number; y: number } | null =
    null;
  private frame = 0;
  private resizeObserver: ResizeObserver;

  constructor() {
    this.element = document.createElement("div");
    this.element.className = "cube-view cube-view-3d";
    // Throws where WebGL is missing, and the screen falls back to 2D with a note.
    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    this.element.append(this.renderer.domElement);

    const environment = new PMREMGenerator(this.renderer);
    this.scene.environment = environment.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    environment.dispose();
    this.scene.add(new HemisphereLight("#ffffff", "#b9c0cc", 0.9));
    const key = new DirectionalLight("#ffffff", 1.6);
    key.position.set(4, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -4,
      right: 4,
      top: 4,
      bottom: -4,
      near: 1,
      far: 30,
    });
    key.shadow.radius = 6;
    this.scene.add(key);
    const floor = new Mesh(
      new PlaneGeometry(14, 14),
      new ShadowMaterial({ color: "#1b1f27", opacity: 0.16 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.35;
    floor.receiveShadow = true;
    this.scene.add(floor, this.world, this.arrowGroup);

    this.build();
    this.camera.position.set(5.6, 4.6, 7.4);
    this.camera.lookAt(0, 0, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, {
      enablePan: false,
      enableZoom: false,
      enableDamping: true,
      dampingFactor: 0.12,
      rotateSpeed: 0.8,
      minPolarAngle: 0.15,
      maxPolarAngle: Math.PI - 0.15,
    });
    this.controls.addEventListener("change", () => this.render());
    const canvas = this.renderer.domElement;
    // A press on a sticker turns a layer, anywhere else turns the camera.
    canvas.addEventListener("pointerdown", (event) => this.pointerDown(event), {
      capture: true,
    });
    canvas.addEventListener("pointermove", (event) => this.pointerMove(event));
    canvas.addEventListener("pointerup", () => this.endDrag());
    canvas.addEventListener("pointercancel", () => this.endDrag());
    canvas.addEventListener("dblclick", () => this.frameCamera());
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.element);
  }

  show(cube: string): void {
    this.reset();
    this.cube = cube;
    this.paint();
  }

  async turn(move: string, after: string): Promise<void> {
    const face = move[0]!;
    const normal = vec(FRAMES[face]!.normal);
    const pivot = new Object3D();
    this.world.add(pivot);
    for (const cubie of this.cubies)
      if (cubie.position.dot(normal) > 0.5) pivot.attach(cubie);
    this.stickers.forEach((mesh, sticker) => {
      if (inLayer(sticker, face)) pivot.attach(mesh);
    });
    this.letters.forEach((letter, index) => {
      if (FACES[index] === face) pivot.attach(letter);
    });
    const angle = -(Math.PI / 2) * [0, 1, 2, -1][quarters(move)]!;
    const duration = this.speed * (quarters(move) === 2 ? 1.5 : 1);
    if (duration > 0) {
      await new Promise<void>((resolve) => {
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          pivot.quaternion.setFromAxisAngle(normal, angle * ease(t));
          this.render();
          if (t < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });
    }
    for (const child of [...pivot.children]) this.world.attach(child);
    this.world.remove(pivot);
    this.show(after);
  }

  highlight(stickers: number[]): void {
    const fresh = stickers.some((sticker) => !this.lit.has(sticker));
    this.lit = new Set(stickers);
    this.paint();
    if (fresh) this.lookAt(stickers);
  }

  /** Colors the stickers, dimming all but the lit ones while any are lit. */
  private paint(): void {
    const dim = this.lit.size > 0;
    this.stickers.forEach((mesh, sticker) => {
      const back = dim && !this.lit.has(sticker);
      const color = mesh.material.color.set(COLORS[this.cube[sticker]!]!);
      // Colors mix in linear light, where 0.8 of the way to dark looks about half as bright.
      if (back) color.lerp(DIM, 0.8);
      // A dark sticker that still shines shows the room's light more than its color, so the
      // ones stepping back lose their gloss too.
      mesh.material.clearcoat = back ? 0 : 0.6;
      mesh.material.envMapIntensity = back ? 0.15 : 1;
      mesh.material.roughness = back ? 0.8 : 0.28;
    });
    this.render();
  }

  arrow(move: string | null): void {
    this.arrowGroup.clear();
    if (move) {
      const face = move[0]!;
      const { normal, right } = FRAMES[face]!;
      const radius = 1.15;
      const arc = Math.PI * 1.35;
      const material = new MeshBasicMaterial({ color: "#FF6A1F" });
      const ring = new Mesh(
        new TorusGeometry(radius, 0.05, 10, 64, arc),
        material,
      );
      const head = new Mesh(new ConeGeometry(0.14, 0.34, 18), material);
      head.position.set(radius * Math.cos(arc), radius * Math.sin(arc), 0);
      head.rotation.z = arc;
      const turnSign = new Group();
      turnSign.add(ring, head);
      // The torus runs counterclockwise seen from its front, so a clockwise turn mirrors it.
      if (!move.endsWith("'")) turnSign.scale.x = -1;
      turnSign.rotation.z = Math.PI * 0.15;
      const holder = new Group();
      holder.add(turnSign);
      holder.position.copy(vec(normal).multiplyScalar(1.62));
      holder.quaternion.copy(
        new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), vec(normal)),
      );
      // Spin the arrow so its gap sits at the same place on every face.
      const up = new Vector3(0, 1, 0).applyQuaternion(holder.quaternion);
      const want = vec(right);
      holder.rotateZ(
        Math.atan2(up.clone().cross(want).dot(vec(normal)), up.dot(want)),
      );
      this.arrowGroup.add(holder);
    }
    this.render();
  }

  setLetters(on: boolean): void {
    for (const letter of this.letters) letter.visible = on;
    this.render();
  }

  setSpeed(milliseconds: number): void {
    this.speed = milliseconds;
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.element.remove();
  }

  // --- Building ---
  private build(): void {
    const body = new MeshStandardMaterial({
      color: BODY,
      roughness: 0.42,
      metalness: 0.05,
    });
    const box = new RoundedBoxGeometry(0.98, 0.98, 0.98, 4, 0.13);
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;
          const cubie = new Mesh(box, body);
          cubie.position.set(x, y, z);
          cubie.castShadow = true;
          cubie.userData.home = cubie.position.clone();
          this.cubies.push(cubie);
          this.world.add(cubie);
        }
    const shape = roundedSquare(STICKER, 0.13);
    for (let sticker = 0; sticker < 54; sticker++) {
      const mesh = new Mesh(
        shape,
        new MeshPhysicalMaterial({
          color: COLORS[faceOf(sticker)]!,
          roughness: 0.28,
          clearcoat: 0.6,
          clearcoatRoughness: 0.25,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      mesh.userData.sticker = sticker;
      this.stickers.push(mesh);
      this.world.add(mesh);
    }
    for (const face of FACES) {
      const letter = new Mesh(
        new PlaneGeometry(0.5, 0.5),
        new MeshBasicMaterial({
          map: label(face, "rgba(20, 22, 28, 0.55)"),
          transparent: true,
        }),
      );
      this.letters.push(letter);
      this.world.add(letter);
    }
    this.reset();
  }

  /** Puts every cubie, sticker, and letter back in its resting place. */
  private reset(): void {
    for (const cubie of this.cubies) {
      cubie.position.copy(cubie.userData.home as Vector3);
      cubie.quaternion.identity();
    }
    this.stickers.forEach((mesh, sticker) =>
      this.place(mesh, sticker, SURFACE),
    );
    this.letters.forEach((letter, face) =>
      this.place(letter, face * 9 + 4, SURFACE + 0.01),
    );
  }

  /** Lays a flat mesh on a sticker's spot, facing out of its face, upright. */
  private place(mesh: Object3D, sticker: number, out: number): void {
    const { normal, right, down } = FRAMES[faceOf(sticker)]!;
    const { row, col } = cellOf(sticker);
    mesh.position
      .copy(vec(normal).multiplyScalar(out))
      .addScaledVector(vec(right), col - 1)
      .addScaledVector(vec(down), row - 1);
    // The mesh's x runs along the face's right and its y along the face's up.
    const x = vec(right);
    const y = vec(down).negate();
    const z = vec(normal);
    const basis = new Object3D();
    basis.matrix.makeBasis(x, y, z);
    mesh.quaternion.setFromRotationMatrix(basis.matrix);
  }

  // --- Input ---
  private stickerAt(clientX: number, clientY: number): number | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointer = new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(pointer, this.camera);
    const hits = this.raycaster.intersectObjects(
      [...this.stickers, ...this.cubies],
      false,
    );
    const sticker = hits[0]?.object.userData.sticker as number | undefined;
    if (sticker !== undefined) return sticker;
    // A press on a cubie's edge still counts for the sticker closest to it.
    const point = hits[0]?.point;
    if (!point) return null;
    let best: number | null = null;
    let distance = 0.6;
    this.stickers.forEach((mesh, index) => {
      const d = mesh.position.distanceTo(point);
      if (d < distance) [best, distance] = [index, d];
    });
    return best;
  }

  private pointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const sticker = this.stickerAt(event.clientX, event.clientY);
    this.controls.enabled = sticker === null;
    if (sticker === null) return;
    this.drag = {
      id: event.pointerId,
      sticker,
      x: event.clientX,
      y: event.clientY,
    };
  }

  private pointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 14) return;
    this.drag = null;
    // The face's right and down directions, as they look on the screen right now.
    const { right, down } = FRAMES[faceOf(drag.sticker)]!;
    const at = vec(pointOf(drag.sticker)).multiplyScalar(0.5);
    const screen = (point: Vector3) => {
      const p = point.clone().project(this.camera);
      return new Vector2(p.x, -p.y);
    };
    const origin = screen(at);
    const r = screen(at.clone().add(vec(right).multiplyScalar(0.5)))
      .sub(origin)
      .normalize();
    const d = screen(at.clone().add(vec(down).multiplyScalar(0.5)))
      .sub(origin)
      .normalize();
    const pull = new Vector2(dx, dy).normalize();
    const move = moveFromDrag(drag.sticker, pull.dot(r), pull.dot(d));
    if (move) this.onMove?.(move);
  }

  private endDrag(): void {
    this.drag = null;
    this.controls.enabled = true;
  }

  // --- Camera and drawing ---
  private frameCamera(): void {
    const distance = this.camera.position.length();
    this.camera.position.set(5.6, 4.6, 7.4).setLength(distance);
    this.camera.lookAt(0, 0, 0);
    this.controls.update();
    this.render();
  }

  /**
   * Turns the camera around the cube until the lit stickers face it, when none of them does.
   * It keeps the height, unless the stickers sit on the top or bottom, so the turn reads as
   * walking around the cube.
   */
  private lookAt(stickers: number[]): void {
    if (!stickers.length || this.drag) return;
    // A face turned less than about 65 degrees from the camera shows its stickers well enough.
    const reach = this.camera.position.length() * 0.4;
    const seen = (sticker: number) =>
      vec(FRAMES[faceOf(sticker)]!.normal).dot(this.camera.position) > reach;
    if (stickers.some(seen)) return;
    const toward = new Vector3();
    for (const sticker of stickers) toward.add(vec(pointOf(sticker)));
    const distance = this.camera.position.length();
    const from = this.camera.position.clone().normalize();
    const flat = Math.hypot(toward.x, toward.z);
    const turn =
      flat > 0.01 ? Math.atan2(toward.x, toward.z) : Math.atan2(from.x, from.z);
    // The usual view looks down from about 26 degrees, and a top or bottom sticker sets the sign.
    const lift =
      Math.abs(toward.y) > flat
        ? Math.sign(toward.y) * 0.45
        : Math.asin(from.y);
    // Seen from straight in front of a face, the neighbors hide, so the view keeps a corner.
    const corner =
      turn + (Math.abs(Math.sin(turn * 2)) < 0.3 ? Math.PI / 5 : 0);
    const start = Math.atan2(from.x, from.z);
    const startLift = Math.asin(from.y);
    let delta = corner - start;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    const place = (t: number) => {
      const angle = start + delta * t;
      const height = startLift + (lift - startLift) * t;
      this.camera.position
        .set(
          Math.sin(angle) * Math.cos(height),
          Math.sin(height),
          Math.cos(angle) * Math.cos(height),
        )
        .multiplyScalar(distance);
      this.camera.lookAt(0, 0, 0);
      this.render();
    };
    const duration = this.speed * 2.4;
    if (duration <= 0) return place(1);
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      place(ease(t));
      if (t < 1 && !this.drag) requestAnimationFrame(step);
      else this.controls.update();
    };
    requestAnimationFrame(step);
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.element;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // A narrow view steps the camera back, so the whole cube stays in the frame.
    const fit = Math.max(1, 1 / this.camera.aspect);
    this.camera.position.setLength(10.6 * fit);
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private render(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      if (this.controls.update()) this.render();
      this.arrowGroup.children.forEach((child) => {
        if (child instanceof Mesh && child.geometry instanceof PlaneGeometry)
          child.quaternion.copy(this.camera.quaternion);
      });
      this.renderer.render(this.scene, this.camera);
    });
  }
}
