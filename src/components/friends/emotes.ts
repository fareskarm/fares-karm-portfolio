// What it feels, without a word: a small sign that pops up beside its head, floats off, and is
// gone in a second or so. Asleep, it lets out a z now and then.

import { BLUE, RED, SUN, TEAL, HOOD, clamp, make, n, put } from "./rig";

export type Feeling = "heart" | "spark" | "mark" | "ask" | "note" | "sweat" | "stars" | "cross" | "z";

const STAR = "M0 -6L1.8 -1.8L6 0L1.8 1.8L0 6L-1.8 1.8L-6 0L-1.8 -1.8Z";
/** Each one drawn about 0,0, some 20 across: the shape, its colour, and whether it is a line. */
const SHAPES: Record<Feeling, readonly [string, string, boolean]> = {
  heart: ["M0 8C-11 0 -9 -9 -4 -8.6C-1.6 -8.4 -0.4 -6.6 0 -5.4C0.4 -6.6 1.6 -8.4 4 -8.6C9 -9 11 0 0 8Z", RED, false],
  spark: ["M0 -11L2.8 -2.8L11 0L2.8 2.8L0 11L-2.8 2.8L-11 0L-2.8 -2.8Z", SUN, false],
  mark: ["M0 -9V2M0 8.4V8.5", RED, true],
  ask: ["M-5 -5C-5 -11 6 -11 5 -4C4.4 -0.6 0 -0.8 0 3.4M0 9V9.1", BLUE, true],
  note: ["M-3 7V-8L7 -10V4M-3 7A3 2.4 0 1 1 -3.1 6.6M7 4A3 2.4 0 1 1 6.9 3.6", HOOD, true],
  sweat: ["M0 -9C5 -2 6 1 6 4A6 6 0 1 1 -6 4C-6 1 -5 -2 0 -9Z", "#6cc4ea", false],
  stars: [STAR, SUN, false],
  cross: ["M-7 -3C-3 -3 -3 -3 -3 -7M3 -7C3 -3 3 -3 7 -3M7 3C3 3 3 3 3 7M-3 7C-3 3 -3 3 -7 3", RED, true],
  z: ["M-5 -6H5L-5 6H5", TEAL, true],
};
const LONG = 1.5;

export function emotes(svg: SVGSVGElement) {
  const all = make("g", { class: "friend-signs" }, svg);
  const live: { el: Element; what: Feeling; at: number; turn: number }[] = [];
  let dozed = -9;

  const add = (what: Feeling, t: number, turn = 0) => {
    const [d, colour, line] = SHAPES[what];
    const el = make("g", {}, all);
    const both = { d, "stroke-linecap": "round", "stroke-linejoin": "round" };
    if (line) {
      make("path", { ...both, fill: "none", stroke: "#fff", "stroke-width": 9 }, el);
      make("path", { ...both, fill: "none", stroke: colour, "stroke-width": 3.8 }, el);
    } else {
      make("path", { ...both, fill: "#fff", stroke: "#fff", "stroke-width": 5.4 }, el);
      make("path", { d, fill: colour }, el);
    }
    live.push({ el, what, at: t, turn });
  };

  return {
    /** One at a time: a new one takes the place of the last. */
    show(what: Feeling, t: number) {
      for (const one of live.splice(0)) one.el.remove();
      if (what === "stars") for (let i = 0; i < 3; i++) add(what, t, (i / 3) * Math.PI * 2);
      else add(what, t);
    },
    doze(t: number) {
      if (t - dozed < 1.9) return;
      dozed = t;
      add("z", t);
    },
    busy: (t: number) => live.some((one) => t - one.at < LONG),
    draw(t: number, x: number, y: number, size: number, wide: number) {
      for (let i = live.length - 1; i >= 0; i--) {
        const { el, what, at, turn } = live[i];
        const k = (t - at) / (what === "z" ? 2.6 : LONG);
        if (k >= 1 || k < 0) {
          el.remove();
          live.splice(i, 1);
          continue;
        }
        // Out with a bounce, up a little, and away.
        const out = clamp(k * 6);
        const pop = 1 + 2.70158 * (out - 1) ** 3 + 1.70158 * (out - 1) ** 2;
        let dx = what === "z" ? 6 + k * 16 + Math.sin(k * 9) * 3 : Math.sin(k * 7) * 2.5;
        let dy = what === "z" ? -k * 34 : -k * 16;
        let scale = pop * (what === "z" ? 0.55 + k * 0.6 : 1);
        if (what === "stars") {
          const a = turn + t * 6;
          dx = Math.cos(a) * 21;
          dy = Math.sin(a) * 6;
          scale *= 0.85 + Math.sin(a) * 0.2;
        }
        const shake = what === "cross" || what === "mark" ? Math.sin(t * 40) * 9 * (1 - k) : Math.sin(k * 9) * 8;
        put(el, {
          transform: `translate(${n(clamp(x + dx * size, 14, wide - 14))} ${n(Math.max(16, y + dy * size))}) rotate(${n(shake)}) scale(${(scale * size).toFixed(3)})`,
          opacity: clamp((1 - k) * 4).toFixed(2),
        });
      }
    },
  };
}
