// "The knight is on his way": the knight gallops along the foot of the coming-soon page, over
// fences and past signs, and never arrives. The horse is the site's one drawing of it
// (lib/horse.ts), posed here the way the offline games pose it.

import { BRIDLE, HOLES, RUNNER, gallop, hairOf, limb, reinOf, tailOf } from "@/lib/horse";
import { MARK_A, MARK_B } from "@/lib/mark";

const NS = "http://www.w3.org/2000/svg";
type Attrs = Record<string, string | number>;
const set = (el: Element, attrs: Attrs) => {
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
};
const S = (tag: string, attrs: Attrs, parent: Element, text?: string) => {
  const el = document.createElementNS(NS, tag);
  set(el, attrs);
  if (text) el.textContent = text;
  parent.append(el);
  return el;
};
const n = (value: number) => value.toFixed(1);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, k: number) => from + (to - from) * k;

/** The horse with its rider, the mark, in the saddle. */
function steed(stage: Element) {
  const dust = [0, 1, 2, 3, 4, 5].map(() => ({ el: S("circle", { class: "ride-soft", r: 0 }, stage), x: 0, y: 0, age: 9 }));
  const horse = S("g", { class: "ride-ink" }, stage);
  const tail = S("path", {}, horse);
  const far = [S("path", { class: "ride-far" }, horse), S("path", { class: "ride-far" }, horse)];
  const trunk = S("g", {}, horse);
  S("path", { d: RUNNER.body }, trunk);
  const neck = S("g", {}, trunk);
  S("path", { class: "ride-far", d: RUNNER.farEar }, neck);
  const mane = S("path", {}, neck);
  for (const part of [RUNNER.neck, RUNNER.head, RUNNER.ear]) S("path", { d: part }, neck);
  for (const [cx, cy, r] of HOLES) S("circle", { class: "ride-hole", cx, cy, r }, neck);
  S("path", { class: "ride-tack", d: BRIDLE }, neck);
  const lock = S("path", {}, neck);
  S("path", { class: "ride-acc", d: RUNNER.cloth }, trunk);
  const near = [S("path", {}, horse), S("path", {}, horse)];
  const rein = S("path", { class: "ride-tack" }, horse);
  // The rider is the mark itself, small, in the saddle, with the dash as his sword.
  const rider = S("g", {}, stage);
  S("path", { class: "ride-acc", d: MARK_A, transform: "translate(249.7 163) rotate(-105) scale(0.75 0.34) rotate(51.3) translate(-74 -275)" }, rider);
  S("path", { class: "ride-ink", d: MARK_B }, rider);
  S("line", { class: "ride-visor", x1: 346, y1: 316, x2: 412, y2: 316 }, rider);
  const stood = [false, false, false, false];
  let puff = 0;
  let last = performance.now();
  // Hind and fore pairs land almost together, the way a gallop goes.
  const PHASE = [0.09, 0.57, 0, 0.46];
  const REST = [10, -7, -6, 5];

  /** Draws them at x on the ground: `up` off it, rising at `rise`, `beat` of the way through a stride, `much` of a gallop. */
  return (x: number, ground: number, size: number, up: number, rise: number, beat: number, much: number) => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const air = up !== 0;
    const reach = air ? clamp(rise / 600, -1, 1) * -0.6 : Math.cos(2 * Math.PI * (beat - 0.4)) * much;
    const bob = air ? 0 : -11 * much * (0.5 - 0.5 * reach);
    const pitch = air ? clamp(-rise * 0.014, -11, 11) : -3.2 * reach * much;
    const stands = `translate(${n(x)} ${n(ground - up + bob * size)}) scale(${size.toFixed(3)}) rotate(${n(pitch)} 0 -150)`;
    horse.setAttribute("transform", stands);
    trunk.setAttribute("transform", `scale(${(1 + 0.022 * reach).toFixed(3)} ${(1 - 0.016 * reach).toFixed(3)})`);
    [far[0], far[1], near[0], near[1]].forEach((leg, index) => {
      const fore = index % 2 === 1;
      let upper: number;
      let fold: number;
      let open: number;
      let down: boolean;
      if (air) {
        // Over a fence: fore legs tucked on the way up and reaching on the way down, hind legs the other way.
        const k = (clamp(rise / 700, -1, 1) + 1) / 2;
        const lead = index < 2 ? 6 : 0;
        upper = fore ? mix(44, 26, k) + lead : mix(10, -52, k) - lead;
        fold = fore ? mix(0.12, 0.9, k) : mix(0.75, 0.1, k);
        open = fore ? 0 : k;
        down = false;
      } else {
        const g = gallop(fore, beat + PHASE[index]);
        const rest = fore ? REST[index] : REST[index] - 20;
        upper = mix(rest, g.upper, much);
        fold = g.fold * much;
        open = mix(0, g.open, much);
        down = g.down;
      }
      const drawn = limb(fore, upper, fold, open);
      leg.setAttribute("d", drawn.d);
      if (down && !stood[index] && much > 0.5 && !air) {
        const cloud = dust[puff++ % dust.length];
        cloud.x = x + drawn.foot[0] * size;
        cloud.y = ground - 3;
        cloud.age = 0;
      }
      stood[index] = down;
    });
    for (const cloud of dust) {
      cloud.age += dt;
      const k = cloud.age / 0.45;
      set(cloud.el, { cx: n(cloud.x - k * 34), cy: n(cloud.y - k * 9), r: k < 1 ? n((3 + 9 * k) * size * 1.3) : 0, opacity: Math.max(0, 0.4 * (1 - k)).toFixed(2) });
    }
    const nod = air ? 4 - clamp(rise / 870, -1, 1) * 5 : much * (3 + 5 * reach);
    neck.setAttribute("transform", `rotate(${n(nod)} 70 -165)`);
    const wave = 10 * much * Math.sin(2 * Math.PI * (beat * 2 + 0.1));
    tail.setAttribute("d", tailOf(much, wave));
    const hair = hairOf(much, wave);
    mane.setAttribute("d", hair.mane);
    lock.setAttribute("d", hair.lock);
    rein.setAttribute("d", reinOf(nod));
    rider.setAttribute("transform", `${stands} translate(-111 -372) scale(0.3)`);
  };
}

/**
 * Starts the ride in an svg that fills its box and returns what stops it. `words` is what
 * the signs by the road say. A press anywhere on it is a jump.
 */
export function startRide(svg: SVGSVGElement, words: string, still: boolean): () => void {
  svg.replaceChildren();
  const road = S("g", {}, svg);
  const line = S("line", { class: "ride-line" }, road);
  const marks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => S("line", { class: "ride-mark" }, road));
  // A sign by the road, and a fence across it: one of the two comes along at a time.
  const post = S("g", {}, svg);
  const pole = S("line", { class: "ride-line" }, post);
  const board = S("rect", { class: "ride-acc", rx: 6 }, post);
  const label = S("text", { class: "ride-word", "text-anchor": "middle" }, post, `${words.toUpperCase()} →`);
  const fence = S("g", {}, svg);
  const rails = [S("line", { class: "ride-rail" }, fence), S("line", { class: "ride-rail" }, fence), S("line", { class: "ride-rail" }, fence), S("line", { class: "ride-rail" }, fence)];
  const pose = steed(svg);

  let wide = 0;
  let high = 0;
  let size = 0.4;
  let ground = 0;
  const measure = () => {
    wide = svg.clientWidth || 1;
    high = svg.clientHeight || 1;
    svg.setAttribute("viewBox", `0 0 ${wide} ${high}`);
    ground = high - 22;
    size = clamp((high - 34) / 430, 0.2, 0.62);
    set(line, { x1: 0, y1: ground, x2: wide, y2: ground });
  };
  measure();

  let travelled = 0;
  let beat = 0;
  let up = 0;
  let rise = 0;
  /** What is coming down the road, and how far off its middle is. */
  let thing: "fence" | "sign" = "sign";
  let away = wide * 0.72;
  const jump = () => {
    if (up === 0) rise = 950 * size;
  };

  const draw = (much: number) => {
    const x = wide < 640 ? wide * 0.42 : wide * 0.26;
    marks.forEach((mark, index) => {
      const gap = 150;
      const at = ((index * gap - (travelled % gap)) % (gap * marks.length)) - 40;
      set(mark, { x1: n(at), y1: ground + 9, x2: n(at + 34), y2: ground + 9 });
    });
    const tall = 150 * size;
    const broad = Math.max(74, label.textContent!.length * 8.2 + 22);
    post.setAttribute("opacity", thing === "sign" ? "1" : "0");
    set(pole, { x1: n(away), y1: ground, x2: n(away), y2: n(ground - tall) });
    set(board, { x: n(away - broad / 2), y: n(ground - tall - 30), width: n(broad), height: 30 });
    set(label, { x: n(away), y: n(ground - tall - 10) });
    fence.setAttribute("opacity", thing === "fence" ? "1" : "0");
    const top = ground - 78 * size;
    const half = 26 * size + 8;
    set(rails[0], { x1: n(away - half), y1: ground, x2: n(away - half), y2: n(top) });
    set(rails[1], { x1: n(away + half), y1: ground, x2: n(away + half), y2: n(top) });
    set(rails[2], { x1: n(away - half - 6), y1: n(top + 8), x2: n(away + half + 6), y2: n(top + 8) });
    set(rails[3], { x1: n(away - half - 6), y1: n(top + 8 + 26 * size), x2: n(away + half + 6), y2: n(top + 8 + 26 * size) });
    pose(x, ground, size, up, rise / (size * 1.6), beat, much);
    return x;
  };

  // A visitor who asked for less motion gets the two of them standing by a sign.
  if (still) {
    draw(0);
    const sized = new ResizeObserver(() => {
      measure();
      draw(0);
    });
    sized.observe(svg);
    return () => sized.disconnect();
  }

  let frame = 0;
  let last = performance.now();
  const tick = (time: number) => {
    const dt = Math.min(time - last, 50) / 1000;
    last = time;
    const speed = 1000 * size;
    travelled += speed * dt;
    beat += 2.3 * dt;
    away -= speed * dt;
    if (away < -220) {
      thing = thing === "sign" ? "fence" : "sign";
      away = wide + 140 + Math.random() * wide * 0.5;
    }
    if (up > 0 || rise > 0) {
      rise -= 3000 * size * dt;
      up = Math.max(0, up + rise * dt);
      if (up === 0) rise = 0;
    }
    const x = draw(1);
    // He takes off so that the top of the jump is over the fence.
    if (thing === "fence" && up === 0 && away > x && away - x < speed * 0.32) jump();
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  const sized = new ResizeObserver(measure);
  sized.observe(svg);
  svg.addEventListener("pointerdown", jump);

  return () => {
    cancelAnimationFrame(frame);
    sized.disconnect();
    svg.removeEventListener("pointerdown", jump);
  };
}
