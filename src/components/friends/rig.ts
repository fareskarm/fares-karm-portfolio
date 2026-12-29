// What the characters are drawn with. A character is a tree of groups and shapes, each kept
// twice: once in its colours, and once under all of them in white and a little fatter. That
// second copy is the white line around the whole figure, the same line that is around his
// own photograph on the page, and it keeps a figure readable over anything it stands on.
//
// A character draws itself from a pose: a plain description of the moment (how fast it is
// walking, where it looks, whether it is held). The engine (engine.ts) works the pose out and
// knows nothing of the drawing.

export type Mood = "calm" | "happy" | "cross" | "scared" | "dizzy" | "asleep";
/** What a character can be asked to do for a moment. "job" is its own trade, "trick" its own game. */
export type Act = "" | "job" | "trick" | "pose" | "tools" | "cup" | "mail" | "wave" | "hop" | Idle;
/** What it does by itself when nothing is going on. "own" is different for each of them. */
export type Idle = "look" | "stretch" | "scratch" | "sit" | "own";

export interface Pose {
  /** Seconds, for whatever sways by itself. */
  t: number;
  /** 0 standing, 1 at full speed; and how many strides in. */
  walk: number;
  beat: number;
  /** Off the ground, and whether on the way up (1) or down (-1). */
  air: boolean;
  rise: number;
  held: boolean;
  /** Holding on to an edge at its chin, 0 to 1. */
  hang: number;
  /** Where it looks, -1 to 1 each way, already turned to the way it faces. */
  look: [number, number];
  /** 0 wide open, 1 shut. */
  lids: number;
  mood: Mood;
  /** How open the mouth is, 0 to 1. */
  talk: number;
  /** Gone into its shell, 0 to 1. */
  hide: number;
  act: Act;
  /** How far into the act, 0 to 1. */
  k: number;
  /** For the one that stretches: how far its front has been pulled, in its own units. */
  pull: [number, number];
  /** 1 facing right, -1 facing left: what is written on a figure turns back by it. */
  face: 1 | -1;
  /** How much of it is there yet, 0 to 1. */
  there: number;
  /** The colour of what it stands in front of. */
  tint: string;
  /** How many times it has been thrown. */
  thrown: number;
  /** Where a tongue is after, in its own units, and how far out it is. */
  lick: [number, number, number];
  /** What the weight does: thrown forward (1) or back (-1) as it speeds up and stops, and
   *  up (-1) or down (1) as it leaves the ground and lands. Whatever hangs loose follows these. */
  sway: number;
  heave: number;
  /** Knees bent, before a jump and after one, 0 to 1. */
  crouch: number;
  /** Sitting down, 0 to 1, and whether there is an edge to let the legs hang over. */
  sit: number;
  perch: boolean;
  /** Rolled up small, in the middle of a flip, 0 to 1. */
  tuck: number;
  /** For the worm: how far it is bent into the mark, where the mark's dash is (0 on the ground, 1 in its place), and how much of the dash shows. */
  mark: [number, number, number] | null;
}

export const REST: Pose = {
  t: 0, walk: 0, beat: 0, air: false, rise: 0, held: false, hang: 0, look: [0.3, 0], lids: 0, mood: "calm", talk: 0,
  hide: 0, act: "", k: 0, pull: [0, 0], face: 1, there: 1, tint: "#3fb6b2", thrown: 0, lick: [0, 0, 0],
  sway: 0, heave: 0, crouch: 0, sit: 0, perch: false, tuck: 0, mark: null,
};

/** Where an entrance happens, in pixels of the stage. */
export interface Spot {
  wide: number;
  ground: number;
  /** The headline of the film's last card, and the logo over it. */
  head: { left: number; right: number; top: number; bottom: number };
  logo: { left: number; right: number; top: number; bottom: number };
  /** The size the character is drawn at. */
  size: number;
}
/** One moment of an entrance: where it is, and what of the pose is special to it. */
export interface Moment {
  x: number;
  /** Off the ground, in pixels. */
  up: number;
  turn?: number;
  size?: number;
  face?: 1 | -1;
  pose?: Partial<Pose>;
  /** How far the card has been dragged, and turned: only one of them does that. */
  card?: [number, number, number];
  /** The logo on the card is not drawn: it is out for a walk. */
  noLogo?: boolean;
  /** A white flash over the stage, 0 to 1. */
  flash?: number;
  /** Behind an edge: whatever of it is lower than this, in pixels off the ground, is not seen. */
  cut?: number;
}

export interface Character {
  /** Height of its head over the ground, half its width, in its own units. */
  tall: number;
  half: number;
  /** Pixels a second at a walk, and strides a pixel. */
  pace: number;
  stride: number;
  /** Where its hand is when it holds something out. */
  hand: [number, number];
  /** Pulled rather than lifted, for the first stretch. */
  elastic?: boolean;
  /** Runs from the mouse. */
  shy?: boolean;
  /** Licks at it. */
  tongue?: boolean;
  /** Flips, rolls and wall kicks: it never lands on anything but its feet. */
  parkour?: boolean;
  /** Low and long: it does not topple over when it is thrown. */
  low?: boolean;
  draw: (pose: Pose) => void;
  /** The entrance, `t` seconds in. Null when it is over. */
  enter: (t: number, spot: Spot) => Moment | null;
}
export type Make = (stage: Group) => Character;

const NS = "http://www.w3.org/2000/svg";
export type Attrs = Record<string, string | number>;
export const put = (el: Element, attrs: Attrs) => {
  for (const key in attrs) el.setAttribute(key, String(attrs[key]));
};
export const make = (tag: string, attrs: Attrs, parent: Element, text?: string) => {
  const el = document.createElementNS(NS, tag);
  put(el, attrs);
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
};
export const n = (value: number) => value.toFixed(1);
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, k: number) => from + (to - from) * k;
export const ease = (k: number) => 1 - (1 - clamp(k)) ** 3;
export const swing = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(k));
/** How far `t` is between two moments, 0 to 1. */
export const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));

export const INK = "#0c1d3a";
export const TEAL = "#3fb6b2";
export const BLUE = "#2f6fb3";
export const SUN = "#f5d33a";
export const RED = "#e3262b";
export const HOOD = "#7466c9";
export const PAPER = "#f3f6f8";

// ---- Things with weight ----
/** Seconds since a drawing was last drawn. Below zero: this is the first, or a still one, and everything is simply where it belongs. */
export function clock() {
  let last = -1;
  return (p: Pose) => {
    const dt = p.t === 0 || last < 0 || p.t < last ? -1 : Math.min(0.05, p.t - last);
    last = p.t;
    return dt;
  };
}
/** Something on a spring: it follows where it is sent, late, and a little too far. */
export function spring(stiff: number, damp: number) {
  let at = 0;
  let speed = 0;
  return (to: number, dt: number) => {
    if (dt < 0) {
      at = to;
      speed = 0;
      return at;
    }
    // Two small steps for a long frame keep it from shaking itself apart.
    const steps = Math.max(1, Math.ceil(dt / 0.017));
    for (let i = 0; i < steps; i++) {
      speed += ((to - at) * stiff - speed * damp) * (dt / steps);
      at += speed * (dt / steps);
    }
    return at;
  };
}

// ---- Light ----
const lights = new WeakMap<Element, Map<string, string>>();
let lit = 0;
const STOPS = [
  [0, "#fff", 26],
  [0.5, "#fff", 0],
  [1, "#050a18", 30],
] as const;
/** One colour with light falling on it from the upper left. `set` changes the colour. */
const rootOf = (on: Element) => (on as SVGElement).ownerSVGElement ?? on;
export function light(on: Element, colour: string) {
  const root = rootOf(on);
  const id = `fk-light-${++lit}`;
  const all = make("radialGradient", { id, cx: 0.36, cy: 0.2, r: 0.95 }, root);
  const stops = STOPS.map(([offset]) => make("stop", { offset }, all) as SVGStopElement);
  const set = (next: string) => stops.forEach((stop, index) => (stop.style.stopColor = STOPS[index][2] ? `color-mix(in srgb, ${next}, ${STOPS[index][1]} ${STOPS[index][2]}%)` : next));
  set(colour);
  return { url: `url(#${id})`, set };
}
const litBy = (on: Element, colour: string) => {
  if (!colour.startsWith("#")) return colour;
  const root = rootOf(on);
  let known = lights.get(root);
  if (!known) lights.set(root, (known = new Map()));
  let url = known.get(colour);
  if (!url) known.set(colour, (url = light(on, colour).url));
  return url;
};

/** How far the white line reaches beyond a shape. */
const LINE = 3.2;

export class Shape {
  readonly over: Element;
  readonly under: Element | null;
  constructor(over: Element, under: Element | null) {
    this.over = over;
    this.under = under;
  }
  set(attrs: Attrs) {
    put(this.over, attrs);
    if (!this.under) return;
    for (const key in attrs) if (key !== "fill" && key !== "stroke" && key !== "stroke-width") this.under.setAttribute(key, String(attrs[key]));
  }
  d(path: string) {
    this.set({ d: path });
  }
}

export class Group {
  readonly over: Element;
  readonly under: Element;
  /** The white line, for a group whose units are not the figure's. */
  readonly edge: number;
  constructor(over: Element, under: Element, edge = LINE) {
    this.over = over;
    this.under = under;
    this.edge = edge;
  }
  group(edge = this.edge) {
    return new Group(make("g", {}, this.over), make("g", {}, this.under), edge);
  }
  move(transform: string) {
    this.over.setAttribute("transform", transform);
    this.under.setAttribute("transform", transform);
  }
  fade(opacity: number) {
    this.over.setAttribute("opacity", opacity.toFixed(2));
    this.under.setAttribute("opacity", opacity.toFixed(2));
  }
  /** A filled shape with the white line round it. */
  fill(tag: string, colour: string, attrs: Attrs = {}) {
    return new Shape(
      make(tag, { fill: litBy(this.over, colour), ...attrs }, this.over),
      make(tag, { ...attrs, fill: "#fff", stroke: "#fff", "stroke-width": this.edge * 2, "stroke-linejoin": "round" }, this.under),
    );
  }
  /** A thick line, for a limb, with the white line round it. */
  line(colour: string, wide: number, attrs: Attrs = {}) {
    const both = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs };
    return new Shape(
      make("path", { ...both, stroke: colour, "stroke-width": wide }, this.over),
      make("path", { ...both, stroke: "#fff", "stroke-width": wide + this.edge * 2 }, this.under),
    );
  }
  /** Something drawn on the figure, inside its line. */
  mark(tag: string, attrs: Attrs, text?: string) {
    return new Shape(make(tag, attrs, this.over, text), null);
  }
}

/** A pair of eyes (or one, or three). `skin` is the colour of the lids. */
export function eyes(on: Group, spots: readonly [number, number][], r: number, skin: string, ink = INK, closed = ink) {
  const all = spots.map(([x, y]) => {
    const at = on.group();
    at.move(`translate(${x} ${y})`);
    const ball = at.mark("circle", { r, fill: "#fff" });
    const pupil = at.mark("circle", { r: n(r * 0.52), fill: ink });
    const shine = at.mark("circle", { r: n(r * 0.17), fill: "#fff" });
    const lid = at.mark("path", { fill: skin });
    const shut = at.mark("path", { fill: "none", stroke: closed, "stroke-width": n(Math.max(1.6, r * 0.26)), "stroke-linecap": "round" });
    return { ball, pupil, shine, lid, shut };
  });
  /** `skinNow` and `lookAt` for the one that changes colour and squints two ways. */
  return (p: Pose, skinNow = skin, lookAt?: [number, number][]) => {
    all.forEach((eye, index) => {
      const [lx, ly] = lookAt?.[index] ?? p.look;
      const shut = p.mood === "asleep" || p.lids > 0.92;
      const glad = p.mood === "happy" && !shut;
      const size = p.mood === "scared" ? 0.34 : 0.52;
      eye.pupil.set({ cx: n(lx * r * 0.42), cy: n(ly * r * 0.42), r: n(r * size) });
      eye.shine.set({ cx: n(lx * r * 0.42 - r * 0.18), cy: n(ly * r * 0.42 - r * 0.2) });
      const low = shut || glad ? 1 : Math.max(p.lids, p.mood === "cross" ? 0.36 : p.mood === "dizzy" ? 0.45 : 0);
      const R = r + 0.7;
      const y = -R + 2 * R * low;
      const x = Math.sqrt(Math.max(0, R * R - y * y));
      eye.lid.set({ fill: skinNow });
      if (low >= 1) eye.lid.d(`M${n(-R)} 0A${n(R)} ${n(R)} 0 1 1 ${n(R)} 0A${n(R)} ${n(R)} 0 1 1 ${n(-R)} 0Z`);
      else if (low <= 0.02) eye.lid.d("");
      else eye.lid.d(`M${n(-x)} ${n(y)}A${n(R)} ${n(R)} 0 ${y > 0 ? 1 : 0} 1 ${n(x)} ${n(y)}Z`);
      const lean = p.mood === "cross" ? (spots.length > 1 && index === 0 ? 16 : -16) : 0;
      eye.lid.set({ transform: `rotate(${lean})` });
      eye.shut.d(glad ? `M${n(-r * 0.75)} ${n(r * 0.3)}Q0 ${n(-r * 0.95)} ${n(r * 0.75)} ${n(r * 0.3)}` : shut ? `M${n(-r * 0.75)} 0Q0 ${n(r * 0.75)} ${n(r * 0.75)} 0` : "");
    });
  };
}

/** A mouth `wide` across at x, y. */
export function mouth(on: Group, x: number, y: number, wide: number, ink = INK) {
  const lips = on.mark("path", { stroke: ink, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", transform: `translate(${x} ${y})` });
  return (p: Pose) => {
    const w = wide / 2;
    const open = Math.max(p.talk, p.mood === "scared" ? 0.7 : 0);
    if (open > 0.12) {
      const h = open * wide * 0.62;
      lips.set({ fill: ink, d: `M${n(-w * 0.7)} 0Q0 ${n(-h * 0.35)} ${n(w * 0.7)} 0Q${n(w * 0.6)} ${n(h)} 0 ${n(h)}Q${n(-w * 0.6)} ${n(h)} ${n(-w * 0.7)} 0Z` });
      return;
    }
    const bend = p.mood === "happy" ? 0.75 : p.mood === "cross" ? -0.45 : p.mood === "dizzy" ? -0.2 : p.mood === "asleep" ? 0.12 : 0.4;
    lips.set({ fill: "none", d: `M${n(-w)} 0Q0 ${n(wide * bend)} ${n(w)} 0` });
  };
}

/** Where the joint between two bones of the same length is: `way` 1 or -1 is the side it bends to. */
const joint = (ax: number, ay: number, bx: number, by: number, bone: number, way: number) => {
  const dx = bx - ax;
  const dy = by - ay;
  const far = Math.hypot(dx, dy) || 0.01;
  const out = Math.sqrt(Math.max(0, bone * bone - (far * far) / 4)) * way;
  return [(ax + bx) / 2 + (dy / far) * out, (ay + by) / 2 - (dx / far) * out] as const;
};

/** One foot `at` strides in: planted and carried back under the body, then lifted and swung forward. */
export const footfall = (at: number, reach: number, lift: number) => {
  const part = ((at % 1) + 1) % 1;
  if (part < 0.6) {
    const k = part / 0.6;
    return { x: mix(reach, -reach, k), y: 0, toe: k < 0.18 ? -22 * (1 - k / 0.18) : k > 0.78 ? 34 * ((k - 0.78) / 0.22) : 0 };
  }
  const k = (part - 0.6) / 0.4;
  return { x: mix(-reach, reach, swing(k)), y: -Math.sin(Math.PI * k) * lift, toe: mix(34, -22, k) };
};

/** How a body on two legs carries itself at one moment. */
export interface Body {
  /** How far it has risen or sunk, and how much of that takes the feet with it. */
  y: number;
  lift: number;
  lean: number;
  /** For everything above the hips. */
  at: string;
  dt: number;
}
/** The body over the legs: `hip` is how high the hips are, `stride` as the character has it. */
export function torso(hip: number) {
  const tick = clock();
  const leans = spring(170, 15);
  const rises = spring(420, 26);
  return (p: Pose, extra = 0): Body => {
    const dt = tick(p);
    const free = !p.air && !p.held && p.hang < 0.3;
    const step = 4 * Math.PI * p.beat;
    const beat = p.act === "trick" ? p.t * 9 : 0;
    let lift = 0;
    if (free && p.act === "hop") lift = -Math.abs(Math.sin(p.k * 3 * Math.PI)) * 15 * (1 - p.k * 0.4);
    if (free && p.act === "trick") lift = -Math.max(0, Math.sin(beat)) * 5;
    const breath = Math.sin(p.t * (p.mood === "asleep" ? 1.5 : p.mood === "scared" ? 9 : 2.1));
    const up = p.act === "stretch" ? Math.sin(Math.PI * clamp(p.k * 1.15)) : 0;
    let y = free ? -(0.5 - 0.5 * Math.cos(step)) * 5.5 * p.walk : 0;
    y += p.crouch * hip * 0.34 + p.sit * (hip - 5) + p.hide * 5 + clamp(p.heave, -1, 1) * 3;
    y = rises(y, dt);
    let lean = p.tuck * 12 + p.walk * 7 + p.sway * 13 + extra + p.crouch * 7;
    if (p.act === "trick") lean += 8 * Math.sin(beat / 2);
    if (p.act === "stretch") lean -= up * 6;
    if (p.act === "scratch") lean -= 5;
    if (p.sit > 0.1) lean += p.mood === "asleep" ? 9 + breath * 1.6 : -5 * p.sit;
    lean = leans(lean, dt);
    // The step turns the shoulders a little, breath fills the chest, a stretch makes it longer.
    const sx = 1 - 0.035 * Math.abs(Math.sin(2 * Math.PI * p.beat)) * p.walk + p.crouch * 0.07 - breath * 0.006 - up * 0.04;
    const sy = 1 - p.crouch * 0.1 - p.tuck * 0.13 + breath * (p.mood === "asleep" ? 0.028 : 0.014) + up * 0.09 - clamp(p.heave, -1, 1) * 0.05;
    return { y, lift, lean, dt, at: `translate(0 ${n(y + lift)}) rotate(${n(lean)} 0 ${-hip}) translate(0 ${-hip}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 ${hip})` };
  };
}
/** The face turns with the look: what is on the front of a figure slides a little that way. */
export const turned = (p: Pose, much = 2.6) => `translate(${n(p.look[0] * much)} ${n(p.look[1] * much * 0.7)})`;

/** Two legs with knees and shoes. A foot on the ground stays where it was put. */
export function legs(on: Group, hips: [number, number], hipY: number, colour: string, shoe: string, wide = 6.5) {
  const pair = hips.map(() => ({ leg: on.line(colour, wide), foot: on.fill("path", shoe), x: spring(900, 48), y: spring(900, 48), toe: spring(500, 34) }));
  const bone = -hipY * 0.512;
  return (p: Pose, body: Body, reach = 12) => {
    const hipAt = hipY + body.y;
    pair.forEach((one, index) => {
      const hip = hips[index];
      const step = footfall(p.beat + index * 0.5, reach, 11);
      let x = mix(hip, hip * 0.55 + step.x, p.walk);
      let y = -3 + step.y * p.walk;
      let toe = step.toe * p.walk;
      if (p.held || p.hang > 0.3) {
        const kick = Math.sin(p.t * (p.held ? 15 : 7) + index * Math.PI);
        x = hip + kick * 9 - p.sway * 12;
        y = -1 - Math.abs(kick) * 5;
        toe = 18 + kick * 24;
      } else if (p.air) {
        // Pushed off behind it on the way up, reaching for the ground on the way down.
        x = hip + (p.rise > 0 ? -7 + index * 5 : 5 + index * 7);
        y = p.rise > 0 ? -2 - index * 6 : -5 + index * 3;
        toe = p.rise > 0 ? 42 : -16;
      } else if (p.act === "trick") y -= Math.max(0, Math.sin(p.t * 9 + index * Math.PI)) * 8;
      else if (p.act === "scratch" && index) toe = -14 * Math.max(0, Math.sin(p.t * 14));
      if (p.sit > 0.02) {
        const dangle = Math.sin(p.t * 2.6 + index * 2.2);
        const long = -hipY * 0.96;
        const sx = hip + (p.perch ? 9 + dangle * 5 : long * 0.82 + 5);
        const sy = p.perch ? hipAt + long * 0.92 + 4 : -3;
        x = mix(x, sx, p.sit);
        y = mix(y, sy, p.sit);
        toe = mix(toe, p.perch ? 8 + dangle * 12 : -58 + dangle * 6, p.sit);
      }
      if (p.tuck > 0.01) {
        x = mix(x, hip * 0.5 + 9, p.tuck);
        y = mix(y, hipAt + 9, p.tuck);
        toe = mix(toe, 30, p.tuck);
      }
      // Off the ground nothing is planted, so the shoes come along late.
      const dt = p.walk > 0.05 && !p.air ? -1 : body.dt;
      x = one.x(x, dt);
      y = one.y(y + body.lift, dt);
      const [kx, ky] = joint(hip, hipAt + body.lift, x, y, bone, 1);
      one.leg.d(`M${n(hip)} ${n(hipAt + body.lift)}L${n(kx)} ${n(ky)}L${n(x)} ${n(y)}`);
      one.foot.set({ d: "M-5 2.6L-5 -1.5Q-4.6 -4.6 0 -4.4Q8.6 -3.6 9.6 0.6Q9.8 2.6 8 2.6Z", transform: `translate(${n(x)} ${n(y)}) rotate(${n(one.toe(toe, dt))})` });
    });
  };
}

/** Two arms with elbows and round hands. The hands are on springs: they arrive late and settle. */
export function arms(on: Group, shoulders: [number, number][], colour: string, hand: string, wide = 6, long = 22, grip = wide * 0.72) {
  const pair = shoulders.map(() => ({ arm: on.line(colour, wide), hand: on.fill("circle", hand, { r: grip }), x: spring(330, 21), y: spring(330, 21), bend: spring(200, 28) }));
  const bone = long * 0.55;
  return (p: Pose, body: Body) => {
    pair.forEach((one, index) => {
      const [sx, sy] = shoulders[index];
      const side = index ? 1 : -1;
      const step = -Math.cos(2 * Math.PI * (p.beat + index * 0.5)) * p.walk;
      let x = side * 4 + step * 14;
      let y = long * 0.94 - Math.abs(step) * 4;
      let way = 1;
      const up = Math.sin(Math.PI * clamp(p.k * 1.15));
      if (p.hang > 0.3) [x, y, way] = [side * 9, -11, side];
      else if (p.held) [x, y, way] = [side * (15 + 6 * Math.sin(p.t * 17 + index * 2)), -10 + 13 * Math.cos(p.t * 15 + index * 2), side];
      else if (p.air) [x, y, way] = [side * (p.rise > 0 ? 13 : 19), p.rise > 0 ? 13 : -11, side];
      else if (p.mood === "scared") [x, y, way] = [side * 8, -15 + Math.sin(p.t * 30) * 2, side];
      else if (p.act === "wave" && index) [x, y, way] = [15 + 9 * Math.sin(p.t * 12), -18, 1];
      else if (p.act === "trick") [x, y, way] = [side * (12 + 6 * Math.sin(p.t * 9)), -4 + 16 * Math.sin(p.t * 9 + index * Math.PI), side];
      else if (p.act === "hop") [x, y, way] = [side * 13, -17 + 3 * Math.sin(p.t * 20), side];
      else if (p.act === "cup" || p.act === "mail" || p.act === "tools") [x, y, way] = [index ? 15 : 25, 7 + Math.sin(p.t * (p.act === "cup" ? 24 : 6)) * 1.6, 1];
      else if (p.act === "pose") [x, y, way] = [index ? -11 : 13, 10, side];
      else if (p.act === "job") [x, y, way] = index ? [17, -5, 1] : [-6, 13, 1];
      else if (p.act === "stretch") [x, y, way] = [side * (6 + 6 * up) * up + side * 4 * (1 - up), mix(long * 0.94, -long * 1.05, up), side];
      else if (p.act === "scratch" && index) [x, y, way] = [-3 + Math.sin(p.t * 22) * 3.4, -21, 1];
      else if (p.act === "look" && index && p.k > 0.12 && p.k < 0.88) [x, y, way] = [-2, -19, 1];
      else if (p.sit > 0.3) [x, y, way] = p.mood === "asleep" ? [side * 3 + 5, long * 0.62, 1] : [side * 9 - 4, long * 0.86, 1];
      if (p.tuck > 0.01) {
        x = mix(x, side * 5 + 9, p.tuck);
        y = mix(y, long * 0.8, p.tuck);
        way = 1;
      }
      x -= p.sway * 11;
      y += clamp(p.heave, -1, 1) * -7;
      x = one.x(x, body.dt);
      y = one.y(y, body.dt);
      const far = Math.hypot(x, y);
      const most = bone * 1.99;
      if (far > most) [x, y] = [(x / far) * most, (y / far) * most];
      // `joint` bends to the right of the way it goes: for a hanging arm that is the back.
      const [ex, ey] = joint(sx, sy, sx + x, sy + y, bone, -one.bend(way, body.dt));
      one.arm.d(`M${n(sx)} ${n(sy)}L${n(ex)} ${n(ey)}L${n(sx + x)} ${n(sy + y)}`);
      one.hand.set({ cx: n(sx + x), cy: n(sy + y) });
    });
  };
}
