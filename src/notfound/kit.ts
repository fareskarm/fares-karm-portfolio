// What every scene of the "page not found" page is drawn with: SVG made by hand, the
// pointer in the scene's own measure, and a few bits of arithmetic.

import { BRIDLE, HOLES, RUNNER, STANDING, hairOf, limb, reinOf, tailOf } from "@/lib/horse";
import { MARK_A, MARK_B } from "@/lib/mark";

export { MARK_A, MARK_B };

const SVG = "http://www.w3.org/2000/svg";
export type Attrs = Record<string, string | number>;

/** Every scene is drawn in a box 1000 wide and 560 tall, standing on its bottom edge. */
export const VIEW = "0 0 1000 560";
export const FIT = "xMidYMax meet";
/** Where the ground is in that box. */
export const GROUND = 470;

export const DEG = Math.PI / 180;
export const n = (value: number) => value.toFixed(1);
export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(value, high));
export const mix = (from: number, to: number, k: number) => from + (to - from) * k;
/** How much of the way to go in this frame, for something that follows at `rate` a second. */
export const toward = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const ease = (k: number) => {
  const at = clamp(k);
  return at < 0.5 ? 2 * at * at : 1 - (-2 * at + 2) ** 2 / 2;
};

export function set(el: Element, attrs: Attrs) {
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, typeof value === "number" ? String(Math.round(value * 100) / 100) : value);
  return el;
}

export function S<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element, text?: string): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag);
  set(el, attrs);
  if (text !== undefined) el.textContent = text;
  parent?.append(el);
  return el;
}

/** Something on a spring: where it is and how fast it is going. */
export interface Spring {
  at: number;
  speed: number;
}
export function pull(spring: Spring, to: number, stiff: number, damp: number, dt: number) {
  spring.speed += ((to - spring.at) * stiff - spring.speed * damp) * dt;
  spring.at += spring.speed * dt;
  return spring.at;
}

/** The pointer, in the scene's measure: where it is, and how fast it moves a second. */
export interface Pointer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Over the page right now. False before it has been seen and after it has left. */
  on: boolean;
  /** Has been over the page at least once. */
  seen: boolean;
  down: boolean;
}

export interface Stage {
  root: HTMLElement;
  svg: SVGSVGElement;
  button: HTMLAnchorElement;
  p: Pointer;
  /** The middle of something on the page, in the scene's measure. */
  where(el: Element): { x: number; y: number };
}

/** What a scene gives back: what to do on every frame, and when the pointer is pressed and let go. */
export interface Play {
  tick(t: number, dt: number): void;
  down?(): void;
  up?(): void;
}
export type Scene = (stage: Stage) => Play;

// ---- What several scenes draw -------------------------------------------------------

let made = 0;
/** A name nothing else on the page has, for what a scene cuts or fills with. */
export const name = (kind: string) => `nf-${kind}-${++made}`;

export function floor(parent: Element) {
  return S("line", { class: "nf-floor", x1: 40, y1: GROUND, x2: 960, y2: GROUND }, parent);
}

/** The three figures of 404, each on its own, standing on the line `y`. */
export function digits(parent: Element, kind: string, size = 300, y = GROUND - 14) {
  return ["4", "0", "4"].map((figure, index) =>
    S("text", { class: `nf-num ${kind}`, x: 500 + (index - 1) * size * 0.64, y, "font-size": size, "text-anchor": "middle" }, parent, figure),
  );
}

export function label(parent: Element, x: number, y: number, text: string, anchor = "middle") {
  return S("text", { class: "nf-mono", x, y, "text-anchor": anchor }, parent, text);
}

/**
 * Where the dash of the mark goes when it is a blade: its hand at x, y, pointing along `turn`
 * (degrees, 0 to the right, -90 up), `size` times its own size, `long` and `thin` along and
 * across itself.
 */
export const blade = (x: number, y: number, turn: number, size: number, long = 1, thin = 1) =>
  `translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${(size * long).toFixed(3)} ${(size * thin).toFixed(3)}) rotate(51.3) translate(-74 -275)`;

// The mark's curved half as one thick line: a straight run, a bend of 131.5 degrees, a straight
// run. Laid flat it is a worm; bent all the way it is the mark's own shape at half its size.
// The same figures as the preloader's Inchworm (src/preloader/engine.js).
const HALF = { TAIL: 47.7, BEND: 91.8, NECK: 47.6, LONG: 187.1, TURN: 131.5 * DEG };
export interface Pose {
  d: string;
  head: [number, number];
  way: [number, number];
}
/** The half with its tail at `tail` on the line `y`, its front bent up and back by `bent` of the whole turn. */
export function curl(tail: number, y: number, bent: number): Pose {
  const at = tail - HALF.TAIL;
  const turn = bent * HALF.TURN;
  let d = `M${n(tail)},${n(y)} L${n(at)},${n(y)}`;
  if (turn < 0.01) return { d: `${d} L${n(tail - HALF.LONG)},${n(y)}`, head: [tail - HALF.LONG, y], way: [-1, 0] };
  const round = HALF.BEND / turn;
  let x = at;
  let up = y;
  for (let i = 1; i <= 16; i++) {
    const angle = (turn * i) / 16;
    x = at - round * Math.sin(angle);
    up = y - round + round * Math.cos(angle);
    d += ` L${n(x)},${n(up)}`;
  }
  const way: [number, number] = [-Math.cos(turn), -Math.sin(turn)];
  const head: [number, number] = [x + HALF.NECK * way[0], up + HALF.NECK * way[1]];
  return { d: `${d} L${n(head[0])},${n(head[1])}`, head, way };
}
/** Two eyes on the head of a pose, turned with it. `look` slides them along the way it faces. */
export function eyesOn(pose: Pose, look: number, open: number, lids: Element[], glints: Element[]) {
  const [fx, fy] = pose.way;
  const places = [
    [pose.head[0] + fx * (15 + look) - fy * 10, pose.head[1] + fy * (15 + look) + fx * 10],
    [pose.head[0] + fx * (-13 + look) - fy * 14, pose.head[1] + fy * (-13 + look) + fx * 14],
  ];
  places.forEach(([x, y], index) => {
    set(lids[index], { cx: x, cy: y, ry: 11 * open });
    set(glints[index], { cx: x + 3.2, cy: y - 4, opacity: open < 0.5 ? 0 : 1 });
  });
}

/**
 * The horse, standing at x on the ground with an empty saddle (lib/horse.ts is the drawing).
 * `nod` turns its neck, and the rein lying on it follows; `swish` swings its tail.
 */
export function horse(parent: Element, x: number) {
  const all = S("g", { class: "nf-ink", transform: `translate(${x} ${GROUND})` }, parent);
  const tail = S("path", {}, all);
  S("path", { class: "nf-far", d: limb(false, STANDING[0], 0).d + limb(true, STANDING[1], 0).d }, all);
  S("path", { d: RUNNER.body }, all);
  const neck = S("g", {}, all);
  S("path", { class: "nf-far", d: RUNNER.farEar }, neck);
  const hair = hairOf(0, 0);
  S("path", { d: hair.mane }, neck);
  for (const part of [RUNNER.neck, RUNNER.head, RUNNER.ear]) S("path", { d: part }, neck);
  for (const [cx, cy, r] of HOLES) S("circle", { class: "nf-hole", cx, cy, r }, neck);
  S("path", { class: "nf-tack", d: BRIDLE }, neck);
  S("path", { d: hair.lock }, neck);
  S("path", { class: "nf-acc", d: RUNNER.cloth }, all);
  S("path", { d: limb(false, STANDING[2], 0).d + limb(true, STANDING[3], 0).d }, all);
  // Nobody holds the rein: it lies over the front of the saddle.
  const rein = S("path", { class: "nf-tack" }, all);
  const nod = (turn: number) => {
    neck.setAttribute("transform", `rotate(${n(turn)} 70 -165)`);
    rein.setAttribute("d", reinOf(turn, 14, -204));
  };
  /** The tail hangs, and swings by `swing`. */
  const swish = (swing: number) => tail.setAttribute("d", tailOf(0, 0, swing));
  nod(0);
  swish(0);
  return { nod, swish };
}
