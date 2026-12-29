// The worm: the preloader's own Inchworm (src/preloader/engine.js) in colour. It is the curved
// half of the mark as one thick line: laid flat it is a worm, bent all the way it is the logo's
// own shape. It draws its tail up under a high back, then reaches out with its head, and the
// dash of the mark is still the thing it is always after.

import { MARK_A } from "@/lib/mark";
import { BLUE, INK, SUN, TEAL, clamp, clock, ease, make, mix, n, put, span, spring, swing, type Character, type Group, type Pose, type Spot } from "../rig";

type P = [number, number];
// In the preloader's units: a straight run, a bend of 131.5 degrees, a straight run.
const HALF = { TAIL: 47.7, BEND: 91.8, NECK: 47.6, LONG: 187.1, FAT: 80, TURN: (131.5 * Math.PI) / 180 };
/** From those units to its own. */
const S = 0.4;
const STEP = HALF.LONG * 0.45;
const COUNT = 26;
const FLOOR = (-HALF.FAT / 2) * S;
const easeIO = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const over = (k: number) => 1 + 2.70158 * (clamp(k) - 1) ** 3 + 1.70158 * (clamp(k) - 1) ** 2;

/** Tail down, front bent up and back by `bent` of the whole turn. Point 0 is the tail. */
const curl = (bent: number): P[] => {
  const turn = bent * HALF.TURN;
  return Array.from({ length: COUNT }, (_, index) => {
    const along = (index / (COUNT - 1)) * HALF.LONG;
    let x = Math.min(along, HALF.TAIL);
    let y = 0;
    const inBend = clamp(along - HALF.TAIL, 0, HALF.BEND);
    if (inBend > 0) {
      if (Math.abs(turn) < 0.01) x += inBend;
      else {
        const round = HALF.BEND / turn;
        const angle = inBend / round;
        x += round * Math.sin(angle);
        y -= round - round * Math.cos(angle);
      }
    }
    const rest = Math.max(0, along - HALF.TAIL - HALF.BEND);
    return [(x + rest * Math.cos(turn) - HALF.LONG / 2) * S, FLOOR + (y - rest * Math.sin(turn)) * S];
  });
};
/** One step of the crawl. What is on the ground stays exactly where it is while the rest moves. */
const inch = (at: number): P[] => {
  const k = ((at % 1) + 1) % 1;
  const drawn = STEP * k;
  const head = HALF.LONG / 2 + (k < 0.5 ? 0 : STEP * easeIO(k * 2 - 1)) - drawn;
  const tail = -HALF.LONG / 2 + (k < 0.5 ? STEP * easeIO(k * 2) : STEP) - drawn;
  const wide = head - tail;
  const arch = (0.42 * Math.sqrt(Math.max(HALF.LONG ** 2 - wide ** 2, 0))) / 0.75;
  return Array.from({ length: COUNT }, (_, index) => {
    const q = index / (COUNT - 1);
    const a = (1 - q) ** 3;
    const b = 3 * (1 - q) ** 2 * q;
    const c = 3 * (1 - q) * q * q;
    const d = q ** 3;
    return [(a * tail + b * (tail + wide * 0.25) + c * (head - wide * 0.25) + d * head) * S, FLOOR - (b + c) * arch * S];
  });
};
let drawn = 0;

export default function worm(stage: Group): Character {
  const dash = stage.group(3.2 / 0.2);
  dash.fill("path", SUN, { d: MARK_A });
  const body = stage.line(TEAL, HALF.FAT * S);
  // Light along the back and shade along the belly make a round body of one line.
  const id = `fk-worm-${++drawn}`;
  const tint = make("linearGradient", { id, gradientUnits: "userSpaceOnUse", y1: 0, y2: 0 }, stage.over);
  const tones = [0, 0.55, 1].map((offset) => make("stop", { offset }, tint) as SVGStopElement);
  const both = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
  const belly = stage.mark("path", { ...both, stroke: "#050a18", opacity: 0.17 });
  const shine = stage.mark("path", { ...both, stroke: "#fff", opacity: 0.3 });
  const eyes = [0, 1].map(() => ({
    ball: stage.mark("ellipse", { fill: INK, rx: 11 * S }),
    glint: stage.mark("circle", { fill: "#fff", r: 3.6 * S }),
    shut: stage.mark("path", { ...both, stroke: INK, "stroke-width": 2.1 }),
  }));

  const tick = clock();
  const line: P[] = curl(0.2);
  const speed: P[] = line.map(() => [0, 0]);
  const bends = spring(120, 13);

  const draw = (p: Pose) => {
    const dt = tick(p);
    let to: P[];
    let fat = HALF.FAT * S;
    const breath = Math.sin(p.t * (p.mood === "asleep" ? 1.5 : 2.2));
    const trick = p.act === "trick" ? clamp(p.k) : -1;
    // Its game: the dash hops up, the worm curls under it, and there is the logo.
    const form: [number, number, number] | null =
      p.mark ?? (trick >= 0 ? [trick < 0.78 ? over(span(trick, 0.2, 0.42)) : mix(1, 0.2, ease(span(trick, 0.78, 0.92))), trick < 0.78 ? over(span(trick, 0.2, 0.42)) : 1 - ease(span(trick, 0.78, 0.88)), Math.min(ease(trick * 9), 1 - span(trick, 0.9, 1))] : null);
    if (form) to = curl(bends(form[0], dt < 0 || p.mark ? -1 : dt));
    else if (p.held) {
      // Hangs from the hand by its head, and the rest swings after it.
      to = line.map((_, index) => {
        const q = index / (COUNT - 1);
        const loose = 1 - q;
        return [Math.sin(p.t * 8 - loose * 3.2) * 9 * loose - p.sway * 34 * loose * loose, -86 + loose * 78];
      });
    } else if (p.air) {
      const k = (p.rise + 1) / 2;
      to = curl(mix(0.62, 0.12, k)).map(([x, y], index) => [x * 0.94, y - Math.sin((index / (COUNT - 1)) * Math.PI) * mix(0, 13, k) + Math.sin(p.t * 16 + index * 0.5) * 1.4]);
    } else if (p.walk > 0.06) to = inch(p.beat);
    else {
      let bent = 0.24 + breath * 0.018 - p.look[1] * 0.12 + p.sway * -0.2;
      if (p.act === "look" || p.act === "own" || p.act === "pose") bent = 0.44 + Math.sin(p.t * 2.4) * 0.05;
      if (p.act === "stretch") bent = mix(0.24, 0.72, Math.sin(Math.PI * p.k));
      if (p.act === "job") bent = 0.3 + 0.24 * Math.abs(Math.sin(p.k * 3 * Math.PI));
      if (p.act === "wave" || p.mood === "happy") bent = 0.38 + Math.sin(p.t * 13) * 0.09;
      if (p.act === "cup" || p.act === "mail" || p.act === "tools") bent = 0.3 + Math.sin(p.t * 5) * 0.03;
      if (p.mood === "cross") bent = 0.1;
      if (p.sit > 0.4 || p.mood === "asleep") bent = 0.015;
      if (p.hide > 0.4) bent = 1;
      bent -= p.crouch * 0.2;
      to = curl(bends(bent, dt));
      if (p.act === "hop" || p.act === "scratch") {
        const wag = Math.sin(p.t * 15);
        to = to.map(([x, y], index) => [x, y - Math.max(0, Math.sin(p.t * 15 + index * 0.24)) * 6 * (wag > -2 ? 1 : 0)]);
      }
      if (p.act === "stretch") to = to.map(([x, y], index) => [x * (1 + 0.12 * Math.sin(Math.PI * p.k)), y - (index / COUNT) * 4 * Math.sin(Math.PI * p.k)]);
      fat *= 1 + breath * (p.mood === "asleep" ? 0.035 : 0.012) + p.crouch * 0.1;
    }
    // Pulled by the head it runs out like elastic, thinner as it goes.
    const far = Math.hypot(...p.pull);
    const pulled = far > 1;
    if (pulled) {
      const k = clamp(far / 40);
      const from = to[0];
      const end = to[COUNT - 1];
      const head: P = [end[0] + p.pull[0], end[1] + p.pull[1]];
      to = to.map(([x, y], index) => {
        const q = index / (COUNT - 1);
        return [mix(x, mix(from[0], head[0], q), k), mix(y, mix(from[1], head[1], q) + Math.sin(q * Math.PI) * 5, k)];
      });
      fat *= clamp(1 - far / 460, 0.5, 1);
    }
    // Every point of it goes to its place in its own time, the tail last.
    const direct = dt < 0 || p.walk > 0.06 || p.mark !== null;
    line.forEach((at, index) => {
      const v = speed[index];
      if (dt < 0) {
        [at[0], at[1], v[0], v[1]] = [to[index][0], to[index][1], 0, 0];
        return;
      }
      if (direct || pulled) {
        const k = 1 - Math.exp(-dt * (pulled ? 60 : 34));
        at[0] = mix(at[0], to[index][0], k);
        at[1] = mix(at[1], to[index][1], k);
        v[0] = v[1] = 0;
        return;
      }
      const stiff = mix(190, 420, index / COUNT);
      for (let axis = 0; axis < 2; axis++) {
        for (let half = 0; half < 2; half++) {
          v[axis] += ((to[index][axis] - at[axis]) * stiff - v[axis] * 22) * (dt / 2);
          at[axis] += v[axis] * (dt / 2);
        }
      }
      // The ground is the ground.
      if (!p.held && !p.air && at[1] > FLOOR) at[1] = FLOOR;
    });

    const path = `M${line.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`;
    body.d(path);
    body.over.setAttribute("stroke-width", n(fat));
    body.under!.setAttribute("stroke-width", n(fat + 6.4));
    body.over.setAttribute("stroke", `url(#${id})`);
    belly.set({ d: path, "stroke-width": n(fat * 0.42), transform: `translate(0 ${n(fat * 0.27)})` });
    shine.set({ d: path, "stroke-width": n(fat * 0.17), transform: `translate(0 ${n(-fat * 0.27)})`, opacity: n(0.35 * p.there) });
    const tail = line[0];
    const head = line[COUNT - 1];
    put(tint, { x1: n(tail[0] - 16), x2: n(Math.max(head[0], tail[0] + 30) + 16) });
    const ink = (colour: string) => (p.there >= 1 ? colour : `color-mix(in srgb, ${colour} ${Math.round(p.there * 100)}%, #fff)`);
    [BLUE, "#3993b4", p.mood === "cross" ? "#2c8f8b" : TEAL].forEach((colour, index) => (tones[index].style.stopColor = ink(colour)));
    belly.set({ opacity: (0.17 * p.there).toFixed(2) });

    // Two eyes on the head, turned with it: one near the nose, one a little behind and higher.
    const neck = line[COUNT - 5];
    const long = Math.hypot(head[0] - neck[0], head[1] - neck[1]) || 1;
    const way: P = [(head[0] - neck[0]) / long, (head[1] - neck[1]) / long];
    const lids = p.mood === "asleep" ? 1 : Math.max(p.lids, p.hide);
    const glad = p.mood === "happy" && lids < 0.5;
    const wide = p.mood === "scared" ? 1.35 : p.mood === "cross" ? 0.62 : p.mood === "dizzy" ? 0.7 : 1;
    const slide = p.look[0] * 7;
    ([[15, 10], [-13, 14]] as const).forEach(([on, off], index) => {
      const eye = eyes[index];
      const x = head[0] + (way[0] * (on + slide) + way[1] * off) * S;
      const y = head[1] + (way[1] * (on + slide) - way[0] * off) * S + p.look[1] * 2;
      const open = glad ? 0 : Math.max(0, wide * (1 - lids));
      eye.ball.set({ cx: n(x), cy: n(y), rx: n(11 * S * (wide > 1 ? 1.15 : 1)), ry: n(11 * S * open), opacity: open > 0.12 ? 1 : 0 });
      eye.glint.set({ cx: n(x + (1.2 + p.look[0] * 1.2) * p.face), cy: n(y - 1.7 + p.look[1]), opacity: open > 0.5 ? 1 : 0 });
      eye.shut.set({ d: open > 0.12 ? "" : glad ? `M${n(x - 4)} ${n(y + 1.6)}Q${n(x)} ${n(y - 5)} ${n(x + 4)} ${n(y + 1.6)}` : `M${n(x - 4)} ${n(y)}Q${n(x)} ${n(y + 3.4)} ${n(x + 4)} ${n(y)}` });
    });

    const seen = form ? form[2] : 0;
    dash.fade(seen);
    if (form && seen > 0.01) {
      // From lying in front of its nose to its own place over the curve.
      const k = form[1];
      const x = mix(128, 53.95, clamp(k, 0, 1.1)) * S;
      const y = FLOOR + mix(0, -157.6, k) * S - 40 * S * Math.sin(Math.PI * clamp(k));
      const s = 0.4988 * S;
      dash.move(`translate(${n(x)} ${n(y)}) scale(-1 1) rotate(${n(51.3 * (1 - k))}) scale(${s.toFixed(4)}) translate(-124 -212.9)`);
      dash.over.firstElementChild!.setAttribute("fill", ink(SUN));
    }
  };

  return {
    tall: 58, half: 54, pace: 92, stride: 1 / (STEP * S), hand: [58, -34], elastic: true, low: true, draw,
    enter(t: number, at: Spot) {
      // The size at which it is the very logo on the card.
      const px = (at.logo.bottom - at.logo.top) / 303.8;
      const big = px / S;
      const x0 = (at.logo.left + at.logo.right) / 2 - 8.9 * px;
      const up0 = at.ground - at.logo.bottom;
      const up1 = at.ground - at.head.top;
      const x1 = mix(at.head.left, at.head.right, 0.4);
      const x2 = at.head.right - 46 * at.size;
      // The curve of the logo opens its eyes, and looks round.
      if (t < 1.35) return { x: x0, up: up0, size: big, face: -1, noLogo: true, pose: { there: 0, mark: [1, 1, 1], look: t < 0.7 ? [0, 0] : t < 1 ? [0.9, 0.3] : [-0.6, 0.5], lids: 1 - ease(span(t, 0.25, 0.45)) + (t > 0.98 && t < 1.06 ? 1 : 0) } };
      // It lets go of its place, uncurls, and the dash is left hanging there for a moment.
      if (t < 2.1) {
        const k = span(t, 1.35, 1.85);
        return { x: x0, up: up0, size: big, face: -1, noLogo: true, pose: { there: ease(k), mark: [mix(1, 0.16, over(k)), t < 1.6 ? 1 : 1 - span(t, 1.6, 1.95) ** 2, 1 - span(t, 1.95, 2.1)], look: [0.4, 0.2], mood: "happy" } };
      }
      // Down onto the headline.
      const hop = span(t, 2.1, 2.65);
      if (hop < 1) return { x: mix(x0, x1, swing(hop)), up: mix(up0, up1, hop) + Math.sin(Math.PI * hop) * 46, size: mix(big, at.size, ease(hop)), face: 1, noLogo: true, pose: { air: true, rise: 0.8 - hop * 1.6, mood: "happy" } };
      // Inches along the letters, and has a look over the end of them.
      const crawl = span(t, 2.85, 5.1);
      if (crawl < 1) return { x: mix(x1, x2, crawl), up: up1, face: 1, noLogo: t < 3.2, pose: { walk: crawl > 0 ? 1 : 0, beat: (crawl * (x2 - x1)) / (STEP * S) / at.size, look: [0.8, 0.1], crouch: 1 - span(t, 2.65, 2.85) } };
      if (t < 6) return { x: x2, up: up1, face: 1, pose: { act: "look", look: [t < 5.5 ? 0.9 : -0.8, 0.8] } };
      return null;
    },
  };
}
