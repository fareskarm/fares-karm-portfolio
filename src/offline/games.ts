// The games of the offline page. Each is drawn in SVG, by hand, in the site's own colours,
// and is played with a finger, a mouse or a few keys. A game is given a table to draw on
// (its size differs: wide on a screen, tall on a phone) and gives back what to do on every
// frame and on a press.

import type { GameId } from "@/content/offline";
import { BRIDLE, HOLES, RUNNER, gallop, hairOf, limb, reinOf, tailOf } from "@/lib/horse";
import { MARK_A, MARK_B } from "@/lib/mark";
import { S, clamp, mix, n, set, toward, type Pointer } from "@/notfound/kit";
import type { Sfx } from "./sound";

export interface Table {
  svg: SVGSVGElement;
  /** The table's size, in the measure everything is drawn in. */
  W: number;
  H: number;
  p: Pointer;
  /** The keys held down, by their code ("ArrowLeft"). */
  keys: Set<string>;
  /** Adds to the score, and gives the new score back. */
  add(points?: number): number;
  /** Ends the game, with what there is to say about it. `won` is for a game that can be finished. */
  over(line: string, won?: boolean): void;
  /** Makes a sound; `pitch` raises or lowers it. */
  sound(name: Sfx, pitch?: number): void;
}

export interface Game {
  tick(t: number, dt: number): void;
  /** A tap, a click, or Space. The pointer is already where it was pressed. */
  press?(): void;
  /** Any other key. */
  key?(code: string): void;
  /** Every frame once the game is over, for whatever is still falling. */
  after?(t: number, dt: number): void;
}
type Maker = (table: Table) => Game;

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

// ---- 1. Hungry worm -------------------------------------------------------------------
// A worm that eats and grows. It goes where the pointer is, or where the arrow keys
// say, and the one thing that ends it is its own tail.
const worm: Maker = ({ svg, W, H, p, keys, add, over, sound }) => {
  const R = 15;
  const STEP = 6;
  const MENU = ["1 kb", "a cookie", "a typo", "lorem", "ipsum", "a pixel", "the cache", "a bug", "spam", "a gif"];
  const crumb = S("g", {}, svg);
  S("circle", { class: "g-yel", r: 10 }, crumb);
  const tag = S("text", { class: "g-mono", y: -20, "text-anchor": "middle" }, crumb, "");
  const body = S("path", { class: "g-worm" }, svg);
  const whites = [0, 1].map(() => S("circle", { class: "g-white", r: 7.5 }, svg));
  const pupils = [0, 1].map(() => S("circle", { class: "g-pupil", r: 3.4 }, svg));
  const says = S("text", { class: "g-say", "text-anchor": "middle" }, svg, "");

  let hx = W / 2;
  let hy = H / 2;
  let heading = 0;
  let long = 110;
  let eaten = 0;
  let spoke = -9;
  // Where it has been, newest first.
  const trail = Array.from({ length: Math.ceil(long / STEP) }, (_, index) => ({ x: hx - index * STEP, y: hy }));
  const food = { x: 0, y: 0 };
  const serve = () => {
    do {
      food.x = 50 + Math.random() * (W - 100);
      food.y = 70 + Math.random() * (H - 120);
    } while (Math.hypot(food.x - hx, food.y - hy) < 150);
    tag.textContent = MENU[eaten % MENU.length];
    crumb.setAttribute("transform", `translate(${n(food.x)} ${n(food.y)})`);
  };
  serve();

  const draw = (t: number) => {
    body.setAttribute("d", trail.map((at, index) => `${index ? "L" : "M"}${n(at.x)},${n(at.y)}`).join(""));
    const fx = Math.cos(heading);
    const fy = Math.sin(heading);
    const look = Math.atan2(food.y - hy, food.x - hx);
    [-1, 1].forEach((side, index) => {
      const ex = hx + fx * 2 - fy * side * 7.5;
      const ey = hy + fy * 2 + fx * side * 7.5;
      set(whites[index], { cx: ex, cy: ey });
      set(pupils[index], { cx: ex + Math.cos(look) * 2.6, cy: ey + Math.sin(look) * 2.6 });
    });
    set(says, { x: clamp(hx, 60, W - 60), y: Math.max(30, hy - 28 - (t - spoke) * 30), opacity: clamp(1.4 - (t - spoke) * 1.6) });
    crumb.setAttribute("opacity", n(0.75 + 0.25 * Math.sin(t * 5)));
  };
  draw(0);

  return {
    tick(t, dt) {
      const kx = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
      const ky = (keys.has("ArrowDown") ? 1 : 0) - (keys.has("ArrowUp") ? 1 : 0);
      let want = heading;
      // It comes to the pointer and waits there, so a hand that rests does not send it round
      // in a ring into its own tail. On the keys, or left alone, it keeps going.
      let pace = 1;
      if (kx || ky) want = Math.atan2(ky, kx);
      else if (p.on) {
        const far = Math.hypot(p.x - hx, p.y - hy);
        if (far > 6) want = Math.atan2(p.y - hy, p.x - hx);
        pace = clamp((far - 6) / 60);
      }
      const off = Math.atan2(Math.sin(want - heading), Math.cos(want - heading));
      heading += clamp(off, -6 * dt, 6 * dt);
      const speed = Math.min(220 + eaten * 5, 380) * pace;
      hx = clamp(hx + Math.cos(heading) * speed * dt, R, W - R);
      hy = clamp(hy + Math.sin(heading) * speed * dt, R, H - R);
      if (Math.hypot(hx - trail[0].x, hy - trail[0].y) >= STEP) trail.unshift({ x: hx, y: hy });
      while (trail.length > long / STEP) trail.pop();

      if (Math.hypot(food.x - hx, food.y - hy) < R + 13) {
        eaten = add();
        sound("eat", 1 + (eaten % 5) * 0.06);
        long += 30;
        spoke = t;
        says.textContent = eaten % 5 ? "nom." : "burp.";
        serve();
      }
      // The part just behind the head is its neck, not something to bite.
      for (let index = 14; index < trail.length; index++) {
        if (Math.hypot(trail[index].x - hx, trail[index].y - hy) < R * 1.1) {
          spoke = t;
          says.textContent = "ow!";
          over("It bit its own tail. Classic.");
          break;
        }
      }
      draw(t);
    },
  };
};

// ---- The knight and his horse, as two of the games draw them ----------------------------
/** The horse with its rider, the mark, in the saddle. `SIZE` is how large against its own drawing. */
const steed = (stage: Element, SIZE: number) => {
  const dust = [0, 1, 2, 3, 4, 5].map(() => ({ el: S("circle", { class: "g-soft", r: 0 }, stage), x: 0, y: 0, age: 9 }));
  const horse = S("g", { class: "g-ink" }, stage);
  const tail = S("path", {}, horse);
  const far = [S("path", { class: "g-far" }, horse), S("path", { class: "g-far" }, horse)];
  const trunk = S("g", {}, horse);
  S("path", { d: RUNNER.body }, trunk);
  const neck = S("g", {}, trunk);
  S("path", { class: "g-far", d: RUNNER.farEar }, neck);
  const mane = S("path", {}, neck);
  for (const part of [RUNNER.neck, RUNNER.head, RUNNER.ear]) S("path", { d: part }, neck);
  for (const [cx, cy, r] of HOLES) S("circle", { class: "g-hole", cx, cy, r }, neck);
  S("path", { class: "g-tack", d: BRIDLE }, neck);
  const lock = S("path", {}, neck);
  S("path", { class: "g-acc", d: RUNNER.cloth }, trunk);
  const near = [S("path", {}, horse), S("path", {}, horse)];
  const rein = S("path", { class: "g-tack" }, horse);
  // The rider is the mark itself, small, in the saddle, with the dash as his sword.
  const rider = S("g", {}, stage);
  S("path", { class: "g-acc", d: MARK_A, transform: "translate(249.7 163) rotate(-105) scale(0.75 0.34) rotate(51.3) translate(-74 -275)" }, rider);
  S("path", { class: "g-ink", d: MARK_B }, rider);
  S("line", { class: "g-visor", x1: 346, y1: 316, x2: 412, y2: 316 }, rider);
  const ow = S("text", { class: "g-say", "text-anchor": "middle", opacity: 0 }, stage, "ow.");
  // The rider once he has left the saddle.
  const thrown = { on: false, x: 0, y: 0, vx: 0, vy: 0, spin: 0, down: false };
  /** Which legs were on the ground a frame ago, for the dust and the sound of a hoof. */
  const stood = [false, false, false, false];
  let puff = 0;
  let last = performance.now();
  // Hind and fore pairs land almost together, the way a gallop goes.
  const PHASE = [0.09, 0.57, 0, 0.46];

  return {
    /** Set by the game: called when a hoof comes down, with which of the four it is. */
    step: null as ((leg: number) => void) | null,
    /**
     * Draws them at x on the ground: `up` off it (under it, once they are falling), rising at
     * `rise`, `beat` of the way through a stride, and `much` of a gallop (0 is standing).
     */
    pose(x: number, ground: number, up: number, rise: number, beat: number, much: number) {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const air = up !== 0;
      // How stretched out the horse is: 1 with the fore legs reaching and the hind legs behind, -1 gathered.
      const reach = air ? clamp(rise / 600, -1, 1) * -0.6 : Math.cos(2 * Math.PI * (beat - 0.4)) * much;
      const bob = air ? 0 : -11 * much * (0.5 - 0.5 * reach);
      const pitch = air ? clamp(-rise * 0.014, -11, 11) : -3.2 * reach * much;
      const stands = `translate(${n(x)} ${n(ground - up + bob * SIZE)}) scale(${SIZE}) rotate(${n(pitch)} 0 -150)`;
      horse.setAttribute("transform", stands);
      // The back stretches a little in the reach and bunches in the gather.
      trunk.setAttribute("transform", `translate(0 0) scale(${(1 + 0.022 * reach).toFixed(3)} ${(1 - 0.016 * reach).toFixed(3)})`);
      const legs = [far[0], far[1], near[0], near[1]];
      const REST = [10, -7, -6, 5];
      legs.forEach((leg, index) => {
        const fore = index % 2 === 1;
        let upper: number;
        let fold: number;
        let open: number;
        let down: boolean;
        if (air) {
          // Over a jump: fore legs tucked on the way up and reaching on the way down, hind legs the other way.
          const k = clamp(rise / 700, -1, 1);
          const lead = index < 2 ? 6 : 0;
          upper = fore ? mix(44, 26, (k + 1) / 2) + lead : mix(10, -52, (k + 1) / 2) - lead;
          fold = fore ? mix(0.12, 0.9, (k + 1) / 2) : mix(0.75, 0.1, (k + 1) / 2);
          open = fore ? 0 : (k + 1) / 2;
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
          this.step?.(index);
          const cloud = dust[puff++ % dust.length];
          cloud.x = x + drawn.foot[0] * SIZE;
          cloud.y = ground - 3;
          cloud.age = 0;
        }
        stood[index] = down;
      });
      for (const cloud of dust) {
        cloud.age += dt;
        const k = cloud.age / 0.45;
        set(cloud.el, { cx: cloud.x - k * 34, cy: cloud.y - k * 9, r: k < 1 ? (3 + 9 * k) * SIZE * 2 : 0, opacity: Math.max(0, 0.7 * (1 - k)) });
      }
      // The neck goes out and down in the reach and comes up in the gather.
      const nod = air ? 4 - clamp(rise / 870, -1, 1) * 5 : much * (3 + 5 * reach);
      neck.setAttribute("transform", `rotate(${n(nod)} 70 -165)`);
      // Tail and mane stream out behind at the gallop, and fall when the horse stands.
      const wave = 10 * much * Math.sin(2 * Math.PI * (beat * 2 + 0.1));
      tail.setAttribute("d", tailOf(much, wave));
      const hair = hairOf(much, wave);
      mane.setAttribute("d", hair.mane);
      lock.setAttribute("d", hair.lock);
      // One rein, from the bit back to the rider's hand; it follows the neck.
      rein.setAttribute("d", reinOf(nod));
      if (thrown.on) {
        rider.setAttribute("transform", `translate(${n(thrown.x)} ${n(thrown.y)}) rotate(${n(thrown.spin)}) scale(${SIZE * 0.3}) translate(-250 -330)`);
        set(ow, { x: thrown.x + 10, y: thrown.y - 44, opacity: thrown.down ? 1 : 0 });
        rein.setAttribute("opacity", "0");
      } else {
        rider.setAttribute("transform", `${stands} translate(-111 -372) scale(0.3)`);
        ow.setAttribute("opacity", "0");
        rein.setAttribute("opacity", "1");
      }
    },
    /** The rider leaves the saddle, the way he was going. */
    toss(x: number, ground: number, up: number, speed: number) {
      thrown.on = true;
      thrown.down = false;
      thrown.spin = 0;
      thrown.x = x - 36 * SIZE;
      thrown.y = ground - up - 280 * SIZE;
      thrown.vx = speed * 0.5;
      thrown.vy = -420;
    },
    /** He flies, and lands on his back. */
    fly(dt: number, ground: number) {
      if (!thrown.on || thrown.down) return;
      thrown.vy += 2000 * dt;
      thrown.x += thrown.vx * dt;
      thrown.y += thrown.vy * dt;
      thrown.spin += 520 * dt;
      if (thrown.y >= ground - 52 * SIZE) {
        thrown.y = ground - 52 * SIZE;
        thrown.spin = -90;
        thrown.down = true;
      }
    },
    /** Back in the saddle. */
    seat() {
      thrown.on = thrown.down = false;
    },
    /** Hides or shows the two of them (the road has stretches where they are not to be seen). */
    show(on: boolean) {
      horse.setAttribute("opacity", on ? "1" : "0");
      rider.setAttribute("opacity", on ? "1" : "0");
    },
  };
};

// ---- 2. Knight's run ------------------------------------------------------------------
// The knight and his horse. They gallop by themselves. What a dead connection left
// on the road is jumped with a press; what flies over it is passed under, by not pressing.
const ROAD = [
  { text: "404", w: 92, h: 56 },
  { text: "ERR", w: 78, h: 44 },
  { text: "NO WIFI", w: 136, h: 38 },
  { text: "LAG", w: 72, h: 66 },
  { text: "…", w: 52, h: 78 },
];
const knight: Maker = ({ svg, W, H, add, over, sound }) => {
  const GROUND = H - 70;
  const SIZE = W < 800 ? 0.44 : 0.5;
  const X = W < 800 ? W * 0.24 : W * 0.2;
  /** How high the rider's helmet is, and so how low anything can fly over him. */
  const HEAD = 372 * SIZE;
  S("line", { class: "g-line", x1: 0, y1: GROUND, x2: W, y2: GROUND }, svg);
  const marks = Array.from({ length: 8 }, (_, index) => ({
    x: ((index + Math.random() * 0.6) / 8) * W,
    el: S("line", { class: "g-line", y1: GROUND + 14 + (index % 3) * 13, y2: GROUND + 14 + (index % 3) * 13 }, svg),
    w: 12 + Math.random() * 30,
  }));
  const road = S("g", {}, svg);
  const rig = steed(svg, SIZE);
  rig.step = (leg) => sound("hoof", leg % 2 ? 1.15 : 0.85);

  interface Block {
    x: number;
    w: number;
    h: number;
    /** How far off the ground it flies; 0 stands on the road. */
    lift: number;
    el: SVGGElement;
    wings: SVGPathElement[];
  }
  const blocks: Block[] = [];
  let until = 520;
  let speed = 400;
  let ran = 0;
  let beat = 0;
  let up = 0;
  let rise = 0;
  let asked = -9;
  let much = 1;
  let flown = 0;
  let last: "road" | "air" = "road";

  const pose = (t: number) => {
    rig.pose(X, GROUND, up, rise, beat, much);
    for (const block of blocks) {
      block.el.setAttribute("transform", `translate(${n(block.x)} ${n(GROUND - block.lift + (block.lift ? 5 * Math.sin(t * 5 + block.w) : 0))})`);
      const flap = 0.2 + 0.8 * Math.abs(Math.sin(t * 13));
      block.wings.forEach((wing, side) => wing.setAttribute("transform", `translate(${side ? block.w - 8 : 8} ${-block.h + 6}) scale(${side ? 1 : -1} ${flap.toFixed(2)})`));
    }
    for (const mark of marks) set(mark.el, { x1: mark.x, x2: mark.x + mark.w });
  };
  const roll = (dt: number) => {
    for (const mark of marks) {
      mark.x -= speed * dt;
      if (mark.x + mark.w < 0) mark.x += W + mark.w + Math.random() * 40;
    }
    for (const block of blocks) block.x -= speed * dt;
    while (blocks.length && blocks[0].x + blocks[0].w < -40) blocks.shift()!.el.remove();
  };
  /** Something on the road, to be jumped. */
  const stand = () => {
    const kind = pick(ROAD);
    const el = S("g", {}, road);
    S("rect", { class: "g-crate", y: -kind.h, width: kind.w, height: kind.h, rx: 9 }, el);
    S("text", { class: "g-sign", x: kind.w / 2, y: -kind.h / 2 + 7, "text-anchor": "middle" }, el, kind.text);
    blocks.push({ x: W + 20, w: kind.w, h: kind.h, lift: 0, el, wings: [] });
  };
  /** A letter that was never sent, flying at the height of a jump: it is passed by staying down. */
  const fly = () => {
    const w = 78;
    const h = 50;
    const el = S("g", {}, road);
    const wings = [0, 1].map(() => S("path", { class: "g-ink", d: "M0,0C16,-30,44,-38,66,-30C50,-24,40,-12,34,4C22,4,10,4,0,0Z" }, el));
    S("rect", { class: "g-crate", y: -h, width: w, height: h, rx: 8 }, el);
    S("path", { class: "g-line g-open", d: `M4,${-h + 5}L${w / 2},${-h / 2 + 4}L${w - 4},${-h + 5}` }, el);
    // The first ones say what to do about them.
    if (flown < 2) S("text", { class: "g-mono", x: w / 2, y: 28, "text-anchor": "middle" }, el, "stay down");
    flown += 1;
    blocks.push({ x: W + 20, w, h, lift: HEAD + 20, el, wings });
  };
  pose(0);

  return {
    press() {
      asked = performance.now();
    },
    tick(t, dt) {
      speed = Math.min(400 + t * 7, 780);
      beat += dt * (1.5 + speed / 560);
      // A press a moment before landing still counts.
      if (up <= 0 && performance.now() - asked < 140) {
        rise = 870;
        up = 0.01;
        asked = -9;
        sound("jump");
      }
      if (up > 0) {
        rise -= 2500 * dt;
        up += rise * dt;
        if (up <= 0) {
          up = rise = 0;
          sound("land");
        }
      }
      roll(dt);
      until -= speed * dt;
      if (until <= 0) {
        // Nothing flies until the road itself has been learned, and never twice in a row at first.
        const air = t > 7 && Math.random() < (last === "air" ? 0.25 : 0.42);
        if (air) fly();
        else stand();
        // After something on the road there has to be room to come down before the next thing.
        until = speed * (0.85 + Math.random() * 0.85) + 130 + (air !== (last === "air") ? speed * 0.12 : 0);
        last = air ? "air" : "road";
      }
      ran += speed * dt;
      while (ran > 60) {
        ran -= 60;
        add();
      }
      for (const block of blocks) {
        if (block.x > X + 92 * SIZE || block.x + block.w < X - 70 * SIZE) continue;
        const hit = block.lift ? up + HEAD > block.lift + 12 : up < block.h - 10;
        if (!hit) continue;
        rig.toss(X, GROUND, up, speed);
        sound("hit");
        over(block.lift ? "He jumped into the mail. The horse had said to stay down." : "The knight fell. The horse is fine.");
        break;
      }
      pose(t);
    },
    after(t, dt) {
      // The horse pulls up; its rider keeps going, and lands on his back.
      speed = mix(speed, 0, toward(5, dt));
      much = mix(much, 0, toward(5, dt));
      beat += dt * much * 2;
      if (up > 0) {
        rise -= 2500 * dt;
        up = Math.max(0, up + rise * dt);
      }
      roll(dt);
      rig.fly(dt, GROUND);
      pose(t);
    },
  };
};

// ---- 3. Smash "OFFLINE" ---------------------------------------------------------------
// The bad news is a wall of bricks. A bar, a dot, and it comes apart. Then there is more bad
// news behind it: six words in all, and nobody is told how many until they get there. Some
// bricks drop something on the way down, most of it a help.
const LETTERS: Record<string, string[]> = {
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "4": ["10010", "10010", "10010", "11111", "00010", "00010", "00010"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
};
/** The words, in the order they come: as one line on a wide table, as two on a tall one. */
const WORDS = [
  { wide: ["OFFLINE"], tall: ["OFF", "LINE"] },
  { wide: ["NO WIFI"], tall: ["NO", "WIFI"] },
  { wide: ["TIMEOUT"], tall: ["TIME", "OUT"] },
  { wide: ["ERROR"], tall: ["ERROR"] },
  { wide: ["RETRY"], tall: ["RETRY"] },
  { wide: ["404"], tall: ["404"] },
];
/** What is said when a word is gone and the next one arrives. It never says how many are left. */
const NEXT = ["…there is more.", "it keeps coming.", "the router is thinking.", "you again.", "this one is stubborn."];
/** What a brick may drop: its name on the capsule, what is said when it is caught, and how often it comes. */
const DROPS = [
  { id: "two", text: "×2", says: "two for one.", fill: "g-yel", odds: 3 },
  { id: "wide", text: "WIDE", says: "a wider bar.", fill: "g-acc", odds: 3 },
  { id: "slow", text: "SLOW", says: "slow motion.", fill: "g-blue", odds: 2 },
  { id: "fire", text: "FIRE", says: "straight through.", fill: "g-red", odds: 2 },
  { id: "life", text: "+1", says: "one more try.", fill: "g-red", odds: 1 },
  // The one that is not a help. It looks like what lies on the knight's road, as a warning.
  { id: "lag", text: "LAG", says: "lag. a smaller bar.", fill: "", odds: 2 },
] as const;
type DropId = (typeof DROPS)[number]["id"];
const smash: Maker = ({ svg, W, H, p, keys, add, over, sound }) => {
  const tall = W < 800;
  const TOP = 62;
  const wall = S("g", {}, svg);
  interface Brick {
    x: number;
    y: number;
    w: number;
    h: number;
    el: SVGRectElement;
    /** How many more hits it takes. */
    hits: number;
    fill: string;
  }
  let bricks: Brick[] = [];
  let level = 0;
  const build = () => {
    wall.replaceChildren();
    bricks = [];
    const lines = tall ? WORDS[level].tall : WORDS[level].wide;
    const cols = Math.max(...lines.map((line) => line.length * 6 - 1));
    const cell = Math.min((W - 70) / cols, level === 5 ? 44 : 30);
    const high = cell * 0.7;
    lines.forEach((line, row) => {
      const left = (W - (line.length * 6 - 1) * cell) / 2;
      [...line].forEach((letter, at) => {
        (LETTERS[letter] ?? []).forEach((bits, r) => {
          [...bits].forEach((bit, c) => {
            if (bit !== "1") return;
            const x = left + (at * 6 + c) * cell;
            const y = TOP + row * high * 8.4 + r * high;
            // Later words have bricks that take two hits: their edges first, then every other one, then all.
            const hard = level === 5 || (level >= 4 && (r + c) % 2 === 0) || (level >= 2 && (r === 0 || r === 6));
            const fill = at % 2 ? "g-acc" : "g-ink";
            S("rect", { class: "g-ghost", x: x + 1.5, y: y + 1.5, width: cell - 3, height: high - 3, rx: 3 }, wall);
            const el = S("rect", { class: hard ? "g-red" : fill, x: x + 1.5, y: y + 1.5, width: cell - 3, height: high - 3, rx: 3 }, wall);
            bricks.push({ x, y, w: cell, h: high, hits: hard ? 2 : 1, fill, el });
          });
        });
      });
    });
  };
  build();

  const PW = tall ? 120 : 150;
  const PY = H - 44;
  const falling = S("g", {}, svg);
  const bar = S("rect", { class: "g-ink", y: PY, height: 14, rx: 7 }, svg);
  const dots = S("g", {}, svg);
  const hearts = [0, 1, 2, 3, 4].map((index) => S("circle", { class: "g-red", cx: 26 + index * 22, cy: H - 20, r: 6 }, svg));
  const says = S("text", { class: "g-say", x: W / 2, y: PY - 60, "text-anchor": "middle", opacity: 0 }, svg, "");
  interface Ball {
    x: number;
    y: number;
    vx: number;
    vy: number;
    el: SVGCircleElement;
  }
  interface Capsule {
    x: number;
    y: number;
    kind: (typeof DROPS)[number];
    el: SVGGElement;
  }
  let balls: Ball[] = [];
  let caps: Capsule[] = [];
  let px = W / 2;
  let wide = PW;
  let lives = 3;
  let held = 0.5;
  let spoke = -9;
  let combo = 0;
  /** When a brick was last hit. The last few bricks of a word are not to take for ever. */
  let struck = 0;
  /** Until when each thing that was caught lasts. */
  const until: Partial<Record<DropId, number>> = {};
  const on = (id: DropId, t: number) => (until[id] ?? 0) > t;
  const speed = () => Math.min(470 + level * 34, 660);
  const ball = (x: number, y: number, lean: number): Ball => ({ x, y, vx: speed() * Math.sin(lean), vy: -speed() * Math.cos(lean), el: S("circle", { class: "g-yel", r: 9 }, dots) });
  const serve = () => {
    for (const one of balls) one.el.remove();
    balls = [ball(px, PY - 10, 0)];
    held = 0.8;
    combo = 0;
  };
  serve();
  held = 0.5;
  const say = (text: string, t: number) => {
    says.textContent = text;
    spoke = t;
  };
  const spill = (brick: Brick) => {
    if (caps.length >= 2 || Math.random() > 0.17) return;
    let kinds = DROPS.filter((kind) => kind.id !== "life" || lives < hearts.length);
    // The first word is a welcome: nothing bad falls out of it.
    if (level === 0) kinds = kinds.filter((kind) => kind.id !== "lag");
    let roll = Math.random() * kinds.reduce((sum, kind) => sum + kind.odds, 0);
    const kind = kinds.find((one) => (roll -= one.odds) < 0) ?? kinds[0];
    const el = S("g", {}, falling);
    S("rect", { class: kind.fill || "g-crate", x: -30, y: -13, width: 60, height: 26, rx: 13 }, el);
    S("text", { class: kind.fill ? "g-cap" : "g-cap g-cap-ink", y: 5.5, "text-anchor": "middle" }, el, kind.text);
    caps.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h, kind, el });
  };
  const take = (kind: (typeof DROPS)[number], t: number) => {
    say(kind.says, t);
    sound(kind.id === "lag" ? "bad" : "power");
    if (kind.id === "two") {
      // Every dot in play becomes two, up to six.
      for (const one of [...balls]) {
        if (balls.length >= 6) break;
        const twin = ball(one.x, one.y, 0);
        twin.vx = -one.vx || speed() * 0.4;
        twin.vy = held > 0 ? -speed() : one.vy;
        balls.push(twin);
      }
      if (held > 0) held = 0.01;
    } else if (kind.id === "life") {
      lives = Math.min(hearts.length, lives + 1);
    } else {
      until[kind.id] = t + (kind.id === "wide" ? 14 : kind.id === "fire" ? 7 : 9);
      if (kind.id === "wide") until.lag = 0;
      if (kind.id === "lag") until.wide = 0;
    }
  };
  const draw = (t: number) => {
    set(bar, { x: px - wide / 2, width: wide, class: on("lag", t) ? "g-red" : on("wide", t) ? "g-acc" : "g-ink" });
    for (const one of balls) set(one.el, { cx: one.x, cy: one.y, class: on("fire", t) ? "g-red" : "g-yel" });
    for (const cap of caps) cap.el.setAttribute("transform", `translate(${n(cap.x)} ${n(cap.y)})`);
    hearts.forEach((heart, index) => heart.setAttribute("opacity", index < lives ? "1" : index < 3 ? "0.18" : "0"));
    says.setAttribute("opacity", n(clamp(1.8 - (t - spoke))));
  };
  draw(0);

  return {
    tick(t, dt) {
      wide = mix(wide, PW * (on("wide", t) ? 1.6 : on("lag", t) ? 0.62 : 1), toward(10, dt));
      const steer = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
      if (steer) px += steer * 760 * dt;
      else if (p.on) px = mix(px, p.x, toward(28, dt));
      px = clamp(px, wide / 2 + 6, W - wide / 2 - 6);

      for (let index = caps.length - 1; index >= 0; index--) {
        const cap = caps[index];
        cap.y += 170 * dt;
        const caught = cap.y + 13 >= PY && cap.y - 13 <= PY + 14 && Math.abs(cap.x - px) <= wide / 2 + 30;
        if (!caught && cap.y < H + 30) continue;
        cap.el.remove();
        caps.splice(index, 1);
        if (caught) take(cap.kind, t);
      }

      if (held > 0) {
        // The dot waits on the bar for a moment, then leaves by itself.
        held -= dt;
        balls[0].x = px;
        balls[0].y = PY - 10;
        if (held <= 0) {
          const lean = (Math.random() - 0.5) * 1.1;
          balls[0].vx = speed() * Math.sin(lean);
          balls[0].vy = -speed() * Math.cos(lean);
        }
        draw(t);
        return;
      }
      const pace = on("slow", t) ? 0.62 : 1;
      const through = on("fire", t);
      for (const one of balls) {
        // Two short steps a frame, so the dot never passes through a brick.
        for (let part = 0; part < 2; part++) {
          one.x += (one.vx * pace * dt) / 2;
          one.y += (one.vy * pace * dt) / 2;
          if (one.x < 9 || one.x > W - 9) {
            one.x = clamp(one.x, 9, W - 9);
            one.vx = -one.vx;
            sound("wall");
          }
          if (one.y < 9) {
            one.y = 9;
            one.vy = Math.abs(one.vy);
            sound("wall");
          }
          if (one.vy > 0 && one.y + 9 >= PY && one.y + 9 <= PY + 22 && Math.abs(one.x - px) <= wide / 2 + 9) {
            let lean = clamp((one.x - px) / (wide / 2), -1, 1) * 1.05;
            // Nothing hit for a while: the bar sends this one at a brick that is still there.
            const left = t - struck > 3.5 ? bricks.filter((brick) => brick.hits > 0) : [];
            if (left.length) {
              const aim = pick(left);
              lean = clamp(Math.atan2(aim.x + aim.w / 2 - one.x, one.y - (aim.y + aim.h / 2)), -1.2, 1.2);
            }
            one.vx = speed() * Math.sin(lean);
            one.vy = -speed() * Math.cos(lean);
            one.y = PY - 9;
            combo = 0;
            sound("bar");
          }
          for (const brick of bricks) {
            if (brick.hits <= 0) continue;
            const nx = clamp(one.x, brick.x, brick.x + brick.w);
            const ny = clamp(one.y, brick.y, brick.y + brick.h);
            if (Math.hypot(one.x - nx, one.y - ny) > 9) continue;
            brick.hits = through ? 0 : brick.hits - 1;
            struck = t;
            if (brick.hits > 0) {
              // Cracked: one more.
              brick.el.setAttribute("class", brick.fill);
              brick.el.setAttribute("opacity", "0.72");
              sound("tough");
            } else {
              brick.el.remove();
              add();
              combo += 1;
              sound("brick", 1 + Math.min(combo, 14) * 0.05);
              spill(brick);
            }
            if (through) continue;
            const across = Math.abs(one.x - (brick.x + brick.w / 2)) / brick.w;
            const along = Math.abs(one.y - (brick.y + brick.h / 2)) / brick.h;
            if (across > along) one.vx = -one.vx;
            else one.vy = -one.vy;
            break;
          }
        }
      }
      for (let index = balls.length - 1; index >= 0; index--) {
        if (balls[index].y <= H + 20) continue;
        balls[index].el.remove();
        balls.splice(index, 1);
      }
      if (!bricks.some((brick) => brick.hits > 0)) {
        if (level === WORDS.length - 1) {
          draw(t);
          over("Six words of bad news, all in pieces. Still offline, mind you.", true);
          return;
        }
        say(NEXT[level], t);
        level += 1;
        add(10);
        sound("level");
        build();
        struck = t;
        for (const cap of caps) cap.el.remove();
        caps = [];
        serve();
        held = 1.1;
      } else if (!balls.length) {
        lives -= 1;
        if (lives <= 0) {
          draw(t);
          over(`“${WORDS[level].wide[0]}” won. It usually does.`);
          return;
        }
        sound("bad");
        serve();
        say(pick(["oops.", "it happens.", "gravity."]), t);
      }
      draw(t);
    },
  };
};

// ---- 4. Client feedback ---------------------------------------------------------------
// A design under review. The client's comments land on it faster and faster; each one is a
// bubble with a tick on it, and a tap on it resolves it. Resolving one does what it asked, so
// the design gets worse as the score gets better. Ten left open at once is the end, and the
// row of ten dots under the design says how near that is.
const NOTES = [
  "Make it pop.",
  "Bigger logo.",
  "Can it be more blue?",
  "My nephew has ideas.",
  "Less white space.",
  "More white space.",
  "Jazz it up.",
  "Is this final?",
  "Not feeling it.",
  "One small change…",
  "ASAP, no rush.",
  "Make it viral.",
  "Like the first one.",
  "Can it move?",
];
const pins: Maker = ({ svg, W, H, p, add, over, sound }) => {
  const M = 26;
  const LIMIT = 10;
  /** On a phone the table is drawn small, so a comment is drawn larger there: it has to be read, and hit with a thumb. */
  const K = W < 800 ? 1.3 : 1;
  // The score is written over the table's top corner, so the artboard starts under it.
  const top = M + (W < 800 ? 44 : 24);
  const tall = H - top - M - 30;
  const board = S("rect", { class: "g-card", x: M, y: top, width: W - 2 * M, height: tall, rx: 14 }, svg);
  // What is being reviewed: a page with a logo, a menu, a picture, two lines and three cards.
  const page = S("g", {}, svg);
  const left = M + 28;
  const wide = W - 2 * M - 56;
  const logo = S("rect", { class: "g-soft", x: left, y: top + 24, height: 14, rx: 7 }, page);
  [0, 1, 2].forEach((index) => S("rect", { class: "g-soft", x: left + wide - 46 - index * 58, y: top + 26, width: 46, height: 10, rx: 5 }, page));
  const hero = S("rect", { class: "g-soft", x: left, y: top + 60, width: wide, height: tall * 0.34, rx: 10 }, page);
  const lines = [0.62, 0.4].map((part, index) => ({ part, el: S("rect", { class: "g-soft", x: left, y: top + 78 + index * 24 + tall * 0.34, height: 14, rx: 7 }, page) }));
  const cards = [0, 1, 2].map((index) =>
    S("rect", { class: "g-soft", x: left + index * (wide / 3 + 5), y: top + 136 + tall * 0.34, width: wide / 3 - 10, height: Math.max(30, tall * 0.66 - 166), rx: 10 }, page),
  );
  // How full the inbox is: ten dots, one for each comment that is still open.
  const gauge = S("g", {}, svg);
  const GY = H - M - 4;
  S("text", { class: "g-mono", x: W / 2 - 96, y: GY + 5, "text-anchor": "end" }, gauge, "open");
  const dots = Array.from({ length: LIMIT }, (_, index) => S("circle", { class: "g-soft", cx: W / 2 - 81 + index * 18, cy: GY, r: 6 }, gauge));
  const count = S("text", { class: "g-mono", x: W / 2 + 104, y: GY + 5 }, gauge, "");
  const layer = S("g", {}, svg);
  // Shown until the first comment has been resolved: what to do with one.
  const ring = S("circle", { class: "g-ghost", r: 19, opacity: 0 }, svg);
  const hint = S("text", { class: "g-say", "text-anchor": "middle", opacity: 0 }, svg, "tap a comment to resolve it");

  // What the client has had his way with, so far.
  let big = 1;
  let space = 0;
  let jazz = 0;
  let moves = false;
  let pop = -9;
  const APPLY: Record<string, () => void> = {
    "Bigger logo.": () => (big = Math.min(big + 0.45, 3.2)),
    "Can it be more blue?": () => hero.setAttribute("class", "g-blue"),
    "Make it pop.": () => (pop = now),
    "Jazz it up.": () => (jazz += 1),
    "Less white space.": () => (space = Math.max(space - 1, -2)),
    "More white space.": () => (space = Math.min(space + 1, 2)),
    "Can it move?": () => (moves = true),
    // Everything he asked for, undone.
    "Like the first one.": () => {
      big = 1;
      space = jazz = 0;
      moves = false;
      hero.setAttribute("class", "g-soft");
    },
  };

  interface Pin {
    x: number;
    y: number;
    /** How far its bubble reaches, left and right of the pin. */
    from: number;
    to: number;
    /** Where its tick is, from the pin. */
    tick: number;
    note: string;
    born: number;
    gone: number;
    el: SVGGElement;
    bubble: SVGRectElement;
    words: SVGTextElement;
    mark: SVGCircleElement;
  }
  let open: Pin[] = [];
  const closing: Pin[] = [];
  let made = 0;
  let solved = 0;
  let streak = 0;
  let next = 0.4;
  let now = 0;
  const drop = (t: number) => {
    const note = NOTES[made % NOTES.length];
    made += 1;
    // The words, and room at their end for the tick.
    const width = note.length * (W < 800 ? 10.2 : 8.4) + 24 + 30;
    let x = 0;
    let y = 0;
    let side = 1;
    // A place where neither the pin nor its bubble covers a comment that is still open.
    for (let tries = 0; tries < 24; tries++) {
      x = M + 44 + Math.random() * (W - 2 * M - 88);
      y = top + 40 * K + Math.random() * (tall - 80 * K);
      // The bubble goes on the side that has room for it.
      side = x + (26 + width) * K > W - M ? -1 : 1;
      const from = side > 0 ? x - 20 * K : x - (26 + width) * K;
      const to = side > 0 ? x + (26 + width) * K : x + 20 * K;
      if (!open.some((pin) => Math.abs(pin.y - y) < 40 * K && from < pin.to + 8 && to > pin.from - 8)) break;
    }
    const el = S("g", {}, layer);
    const bubble = S("rect", { class: "g-note", x: side > 0 ? 24 : -24 - width, y: -16, width, height: 32, rx: 16 }, el);
    const words = S("text", { class: "g-note-text", x: side > 0 ? 38 : -38 - 30, y: 5, "text-anchor": side > 0 ? "start" : "end" }, el, note);
    // The tick at the end of the bubble: this is a thing to press.
    const tick = side > 0 ? 24 + width - 18 : -24 - 18;
    const mark = S("circle", { class: "g-check", cx: tick, cy: 0, r: 10 }, el);
    S("path", { class: "g-check", d: `M${tick - 4.5},0.5l3.2,3.4l5.6,-6.6` }, el);
    S("circle", { class: "g-acc", r: 17 }, el);
    S("text", { class: "g-pin", y: 5, "text-anchor": "middle" }, el, String(made));
    open.push({ x, y, from: side > 0 ? x - 20 * K : x - (26 + width) * K, to: side > 0 ? x + (26 + width) * K : x + 20 * K, tick: tick * K, note, born: t, gone: 0, el, bubble, words, mark });
    sound("pin", 0.9 + Math.random() * 0.25);
  };
  const draw = (t: number) => {
    for (const pin of open) {
      const size = 1 + 0.25 * Math.max(0, 1 - (t - pin.born) / 0.2) * Math.sin(((t - pin.born) / 0.2) * Math.PI);
      pin.el.setAttribute("transform", `translate(${n(pin.x)} ${n(pin.y)}) scale(${(size * K).toFixed(3)})`);
    }
    for (let index = closing.length - 1; index >= 0; index--) {
      const pin = closing[index];
      const k = (t - pin.gone) / 0.5;
      if (k >= 1) {
        pin.el.remove();
        closing.splice(index, 1);
        continue;
      }
      pin.el.setAttribute("transform", `translate(${n(pin.x)} ${n(pin.y - k * 18)}) scale(${((1 + k * 0.12) * K).toFixed(3)})`);
      pin.el.setAttribute("opacity", n(Math.min(1, 2.2 * (1 - k))));
    }
    // The design, as the client has left it.
    const bump = 1 + 0.035 * Math.max(0, 1 - (t - pop) / 0.4) * Math.sin(((t - pop) / 0.4) * Math.PI);
    page.setAttribute("transform", `translate(${W / 2} ${top + tall / 2}) scale(${bump.toFixed(4)}) translate(${-W / 2} ${-(top + tall / 2)})`);
    set(logo, { width: wide * 0.2 * big, height: 14 * Math.min(big, 2), class: big > 1 ? "g-ink" : "g-soft" });
    lines.forEach((line, index) => set(line.el, { width: wide * clamp(line.part + space * -0.14, 0.12, 1), x: left + Math.max(0, space) * 26 * (index + 1) }));
    cards.forEach((card, index) => {
      card.setAttribute("class", jazz ? ["g-yel", "g-acc", "g-red"][(index + jazz) % 3] : "g-soft");
      card.setAttribute("transform", moves ? `translate(0 ${n(7 * Math.sin(t * 6 + index * 1.4))})` : "");
    });
    // The inbox.
    const near = open.length >= LIMIT - 3;
    dots.forEach((dot, index) => dot.setAttribute("class", index < open.length ? (near ? "g-red" : "g-acc") : "g-soft"));
    count.textContent = `${open.length} / ${LIMIT}`;
    board.setAttribute("class", near && Math.sin(t * 9) > 0 ? "g-card g-alarm" : "g-card");
    // Until one has been resolved: a ring around the first tick, and what it is for.
    const first = solved ? undefined : open[0];
    if (first && t - first.born > 0.5) {
      set(ring, { cx: first.x + first.tick, cy: first.y, r: (16 + 5 * Math.abs(Math.sin(t * 4))) * K, opacity: 1 });
      set(hint, { x: clamp((first.from + first.to) / 2, 190, W - 190), y: first.y + (first.y > top + tall - 80 ? -34 * K : 48 * K), opacity: 1 });
    } else {
      ring.setAttribute("opacity", "0");
      hint.setAttribute("opacity", "0");
    }
  };
  draw(0);

  return {
    press() {
      // On the pin or anywhere on its bubble, with a finger's width to spare. The newest is on top.
      const hit = [...open].reverse().find((pin) => Math.abs(pin.y - p.y) < 26 * K && p.x > pin.from - 8 && p.x < pin.to + 8);
      if (!hit) {
        streak = 0;
        return;
      }
      open = open.filter((pin) => pin !== hit);
      hit.gone = now;
      hit.bubble.setAttribute("class", "g-yel");
      hit.words.setAttribute("class", "g-note-text g-done");
      hit.words.textContent = "Resolved";
      hit.mark.setAttribute("class", "g-pupil");
      closing.push(hit);
      APPLY[hit.note]?.();
      solved += 1;
      streak += 1;
      sound("done", 1 + Math.min(streak, 10) * 0.045);
      add();
    },
    tick(t) {
      now = t;
      if (t >= next) {
        drop(t);
        // The first one gets a moment to itself, so that it can be understood.
        next = t + (made === 1 ? 2.4 : Math.max(0.34, 1.15 - made * 0.02) * (0.7 + Math.random() * 0.6));
      }
      draw(t);
      if (open.length >= LIMIT) over(`Ten open comments. You resolved ${solved}, and the deadline was yesterday.`);
    },
  };
};

// ---- 5. Final_FINAL -------------------------------------------------------------------
// A stack of layers. One slides over the stack; a press drops it, and whatever does not sit on
// the layer below is cut off. Two guides rise from the layer below, the way a design tool
// draws them, so where to drop is plain to see. Every layer that lands saves the file under a
// worse name.
const FILES = [
  "poster",
  "poster_v2",
  "poster_final",
  "poster_final_2",
  "poster_FINAL",
  "poster_final_FINAL",
  "poster_final_FINAL_v2",
  "poster_USE_THIS_ONE",
  "poster_USE_THIS_ONE_real",
  "poster_ok_really_final",
  "poster_final_final_FINAL",
  "poster_send_this",
  "poster_send_this_v2",
  "poster_approved",
  "poster_approved_FINAL",
  "poster_DO_NOT_TOUCH",
];
const FILLS = ["g-acc", "g-blue", "g-yel", "g-red"];
const layers: Maker = ({ svg, W, H, add, over, sound }) => {
  const TH = W < 800 ? 46 : 40;
  const FLOOR = H - 40;
  const world = S("g", {}, svg);
  S("line", { class: "g-line", x1: 0, y1: FLOOR, x2: W, y2: FLOOR }, world);
  const slabs = S("g", {}, world);
  // Where the sliding layer belongs, and the two guides it has to sit between.
  const ghost = S("rect", { class: "g-drop", height: TH - 3, rx: 6 }, world);
  const guides = [0, 1].map(() => S("line", { class: "g-guide" }, world));
  const hint = S("text", { class: "g-mono g-small", "text-anchor": "middle" }, world, "tap when it lines up");
  const mover = S("rect", { height: TH - 3, rx: 6 }, world);
  // The file, saved again by every layer that lands.
  // On the narrow table a long name would run into the score, so it sits a line lower.
  const file = S("text", { class: "g-file", x: W / 2, y: W < 800 ? 88 : 40, "text-anchor": "middle" }, svg, "untitled.psd");
  const says = S("text", { class: "g-say", x: W / 2, y: W < 800 ? 132 : 84, "text-anchor": "middle", opacity: 0 }, svg, "");
  interface Slab {
    x: number;
    w: number;
  }
  const first = Math.min(320, W * 0.48);
  const stack: Slab[] = [];
  const falling: { el: SVGRectElement; x: number; y: number; vy: number; spin: number; w: number }[] = [];
  const lay = (slab: Slab) => {
    const index = stack.length;
    S("rect", { class: index ? FILLS[index % FILLS.length] : "g-ink", x: slab.x, y: FLOOR - (index + 1) * TH + 1.5, width: slab.w, height: TH - 3, rx: 6 }, slabs);
    stack.push(slab);
  };
  lay({ x: W / 2 - first / 2, w: first });
  let mx = 20;
  let mw = first;
  let way = 1;
  let speed = 230;
  let shift = 0;
  let spoke = -9;
  let streak = 0;
  let done = false;
  const draw = (t: number, dt: number) => {
    const index = stack.length;
    const below = stack[index - 1];
    const y = FLOOR - (index + 1) * TH + 1.5;
    const seen = done ? 0 : 1;
    const fits = Math.abs(mx - below.x) < 7;
    set(mover, { class: FILLS[index % FILLS.length], x: mx, y, width: mw, opacity: seen });
    set(ghost, { x: below.x, y, width: below.w, opacity: seen });
    guides.forEach((guide, side) => {
      const x = below.x + side * below.w;
      // The guides light up while the layer sits right: that is the moment to press.
      set(guide, { class: fits ? "g-guide g-fits" : "g-guide", x1: x, x2: x, y1: y + TH - 3, y2: y - TH * 1.4, opacity: seen });
    });
    set(hint, { x: below.x + below.w / 2, y: y - TH * 1.4 - 12, opacity: index < 3 ? seen : 0 });
    // The stack sinks as it grows, so the top of it stays in view.
    shift = mix(shift, Math.max(0, (index + 2) * TH - H * 0.52), toward(6, dt));
    world.setAttribute("transform", `translate(0 ${n(shift)})`);
    says.setAttribute("opacity", n(clamp(1.5 - (t - spoke) * 1.4)));
    for (let at = falling.length - 1; at >= 0; at--) {
      const piece = falling[at];
      piece.vy += 1900 * dt;
      piece.y += piece.vy * dt;
      piece.el.setAttribute("transform", `translate(${n(piece.x)} ${n(piece.y)}) rotate(${n(piece.spin * piece.vy * 0.02)} ${n(piece.w / 2)} 15)`);
      if (piece.y > H + 200) {
        piece.el.remove();
        falling.splice(at, 1);
      }
    }
  };
  draw(0, 0);
  let now = 0;

  return {
    press() {
      if (done) return;
      const below = stack[stack.length - 1];
      const index = stack.length;
      const y = FLOOR - (index + 1) * TH + 1.5;
      const fill = FILLS[index % FILLS.length];
      const fall = (x: number, w: number, spin: number) => {
        if (w < 1) return;
        falling.push({ el: S("rect", { class: fill, width: w, height: TH - 3, rx: 6 }, world), x, y, vy: 0, spin, w });
      };
      // Close enough is exact: nothing is cut off.
      const exact = Math.abs(mx - below.x) < 7;
      if (exact) mx = below.x;
      streak = exact ? streak + 1 : 0;
      const from = Math.max(mx, below.x);
      const to = Math.min(mx + mw, below.x + below.w);
      spoke = now;
      if (to - from <= 0) {
        fall(mx, mw, mx < below.x ? -1 : 1);
        done = true;
        says.textContent = "not saved.";
        over("Missed the stack entirely. Ctrl + Z?");
        return;
      }
      fall(mx, from - mx, -1);
      fall(to, mx + mw - to, 1);
      sound("drop");
      sound(exact ? "perfect" : "cut", exact ? 1 + Math.min(streak, 8) * 0.06 : 1);
      // What it cost: the part that hung over, in the table's own measure.
      says.textContent = exact ? (streak > 2 ? "pixel perfect. again." : "pixel perfect.") : `−${Math.round(mw - (to - from))} px`;
      lay({ x: from, w: to - from });
      const saved = add();
      file.textContent = `${FILES[(saved - 1) % FILES.length]}${saved > FILES.length ? `_v${saved}` : ""}.psd`;
      mw = to - from;
      speed = Math.min(230 + stack.length * 11, 640);
      way = stack.length % 2 ? 1 : -1;
      mx = way > 0 ? 12 : W - 12 - mw;
    },
    tick(t, dt) {
      now = t;
      mx += way * speed * dt;
      if (mx < 12) {
        mx = 12;
        way = 1;
      }
      if (mx + mw > W - 12) {
        mx = W - 12 - mw;
        way = -1;
      }
      draw(t, dt);
    },
    after(t, dt) {
      draw(t, dt);
    },
  };
};

// ---- 6. Router says -------------------------------------------------------------------
// The router blinks its four lights, in the brand's four colours, one more each round. The
// visitor blinks them back in the same order.
const SAID: Record<number, string> = {
  3: "not bad.",
  5: "you could be a modem.",
  8: "have you tried turning me off and on?",
  12: "are you a router?",
};
const router: Maker = ({ svg, W, H, p, add, over, sound }) => {
  const cx = W / 2;
  const cy = H * 0.58;
  const BW = Math.min(W - 70, 520);
  const BH = BW * 0.3;
  const R = BW * 0.078;
  const aerials = [-1, 1].map((side) => {
    const line = S("line", { class: "g-stroke", x1: cx + side * BW * 0.34, y1: cy - BH / 2 + 6 }, svg);
    const tip = S("circle", { class: "g-ink", r: 7 }, svg);
    return { side, line, tip };
  });
  S("rect", { class: "g-box", x: cx - BW / 2, y: cy - BH / 2, width: BW, height: BH, rx: BH * 0.24 }, svg);
  [-1, 1].forEach((side) => S("rect", { class: "g-ink", x: cx + side * BW * 0.3 - 22, y: cy + BH / 2, width: 44, height: 10, rx: 4 }, svg));
  const lights = ["g-acc", "g-blue", "g-yel", "g-red"].map((fill, index) => {
    const x = cx + (index - 1.5) * (BW / 4.6);
    const glow = S("circle", { class: `${fill} g-glow`, cx: x, cy, r: R * 1.5, opacity: 0 }, svg);
    const lamp = S("circle", { class: fill, cx: x, cy, r: R }, svg);
    S("text", { class: "g-mono g-small", x, y: cy + BH / 2 + 38, "text-anchor": "middle" }, svg, String(index + 1));
    return { x, glow, lamp, lit: -9 };
  });
  const says = S("text", { class: "g-say g-big", x: cx, y: cy - BH / 2 - 118, "text-anchor": "middle" }, svg, "watch.");
  let order = [Math.floor(Math.random() * 4)];
  let phase: "show" | "turn" | "rest" = "show";
  let from = 0.7;
  let at = 0;
  let shown = -1;
  let now = 0;
  let done = false;
  // Each light has its own note, so the order can be heard as well as seen.
  const flash = (index: number, t: number) => {
    lights[index].lit = t;
    sound("tone", [1, 1.26, 1.5, 2][index]);
  };
  const answer = (index: number) => {
    if (phase !== "turn" || done) return;
    flash(index, now);
    if (order[at] !== index) {
      done = true;
      says.textContent = "no.";
      over("That is not what the router said.");
      return;
    }
    at += 1;
    if (at < order.length) return;
    const round = add();
    says.textContent = SAID[round] ?? pick(["good.", "yes.", "correct.", "and again."]);
    phase = "rest";
    from = now + 0.95;
  };
  const draw = (t: number) => {
    lights.forEach((light) => {
      const on = clamp(1 - (t - light.lit) / 0.26);
      light.lamp.setAttribute("opacity", n(0.26 + 0.74 * on));
      light.glow.setAttribute("opacity", n(0.3 * on));
    });
    aerials.forEach(({ side, line, tip }) => {
      const lean = side * 16 + 5 * Math.sin(t * 2.2 + side);
      const x = cx + side * BW * 0.34 + Math.sin(lean * 0.01745) * 92;
      const y = cy - BH / 2 + 6 - Math.cos(lean * 0.01745) * 92;
      set(line, { x2: x, y2: y });
      set(tip, { cx: x, cy: y });
    });
  };
  draw(0);

  return {
    press() {
      const index = lights.findIndex((light) => Math.hypot(light.x - p.x, cy - p.y) < R * 1.45);
      if (index >= 0) answer(index);
    },
    key(code) {
      const index = ["1", "2", "3", "4"].indexOf(code.replace(/^(Digit|Numpad)/, ""));
      if (index >= 0) answer(index);
    },
    tick(t) {
      now = t;
      if (phase === "rest" && t >= from) {
        order = [...order, Math.floor(Math.random() * 4)];
        phase = "show";
        shown = -1;
        from = t + 0.25;
        says.textContent = "watch.";
      }
      if (phase === "show" && t >= from) {
        // Longer orders are blinked faster.
        const beat = Math.max(0.36, 0.62 - order.length * 0.022);
        const step = Math.floor((t - from) / beat);
        if (step >= order.length) {
          phase = "turn";
          at = 0;
          says.textContent = "your turn.";
        } else if (step !== shown) {
          shown = step;
          flash(order[step], t);
        }
      }
      draw(t);
    },
    after(t) {
      draw(t);
    },
  };
};

// ---- 7. The road lies -------------------------------------------------------------------
// The knight has somewhere to be, and the road has other plans. Nothing on it is
// what it looks like. He falls, wakes at the start of the stretch that got him, and knows one
// thing more. Six roads, each ending at a gate, and nobody is told there is another one
// behind it. The first lies with its ground, the second with its signs, the third with its
// physics, the fourth with what is on the screen, the fifth with the button, and the last
// with everything.
const QUIPS = [
  "again.",
  "the floor was a rumour.",
  "who builds these roads?",
  "the horse is judging you.",
  "that one was on you.",
  "so close. not really.",
  "try trusting less.",
  "the road remembers. do you?",
];
/** What is said when a gate is behind him and there turns out to be more road. Never how much. */
const ONWARD = ["…the road goes on.", "another road. of course.", "this one looks different.", "you are still here?", "one more. probably."];
interface Stretch {
  len: number;
  /** What he is told the first time this stretch gets him. */
  why: string;
  /** The last stretch of a road: behind its gate there is another road, or the end. */
  gate?: boolean;
  /** On the very last stretch: where it all ends. */
  goal?: number;
  /** Sets its trick again; `tries` is how often it has got him. */
  reset(tries: number): void;
  /** One frame with the horse at x and `up` off the ground. True once the stretch itself has got him. */
  step(x: number, up: number, dt: number): boolean | void;
  /** A press, before the horse hears it. True when the stretch has taken it for itself. */
  tap?(x: number): boolean;
  /** Where there is no ground, right now. */
  holes(): (readonly [number, number])[];
  /** What cannot be ridden into, right now. `lift` is how high off the ground it hangs. */
  blocks(): { x: number; w: number; h: number; lift: number }[];
  /** Draws its trick; `on` while the horse is on this stretch. */
  draw(on: boolean): void;
}
const road: Maker = ({ svg, W, H, add, over, sound }) => {
  const small = W < 800;
  const GROUND = H - (small ? 200 : 120);
  const SIZE = small ? 0.4 : 0.46;
  /** How tall horse and rider stand. */
  const TALL = 300 * SIZE;
  /** How high a thing hangs that a standing horse passes under and a jumping one meets. */
  const OVER = TALL + 52;
  const X = W * 0.2;
  const SPEED = 340;
  // The world is what scrolls, and what one road turns upside down. Behind the horse: signs,
  // flags, gates. In front: the ground, so that a horse in a hole is in it, and whatever
  // stands on the ground. Over all of it, and never scrolled: what is put on the screen.
  const world = S("g", {}, svg);
  const far = S("g", {}, world);
  const rig = steed(world, SIZE);
  rig.step = (leg) => sound("hoof", leg % 2 ? 1.15 : 0.85);
  const near = S("g", {}, world);
  const soil = S("path", { class: "g-ground" }, near);
  const edge = S("path", { class: "g-line g-open" }, near);
  const hud = S("g", {}, svg);
  // On the narrow table the best score is written where the count would go, so it goes a line lower.
  const died = S("text", { class: "g-mono", x: W / 2, y: small ? 70 : 36, "text-anchor": "middle" }, svg, "");
  const says = S("text", { class: "g-say", x: W / 2, y: small ? 112 : 84, "text-anchor": "middle", opacity: 0 }, svg, "");

  let now = 0;
  let spoke = -9;
  /** The length of the frame being drawn, for what fades in and out. */
  let frame = 0.016;
  /** Lag: for this long nothing moves, and no press is heard. */
  let frozen = 0;
  /** Where the horse is on the whole road, and which stretch that is. */
  let wx = 0;
  let at = 0;
  let up = 0;
  let rise = 0;
  let falling = false;
  // What a stretch may bend for as long as he is on it: how fast he goes, how far the camera
  // has fallen behind him, whether the world is the right way up, and what to tell him if
  // this is what gets him.
  let pace = 1;
  let lagTo = 0;
  let turnTo = 0;
  let shift = 0;
  let turn = 0;
  let reason = "";
  const say = (text: string) => {
    says.textContent = text;
    spoke = now;
  };
  // Ground that gives way falls as three pieces.
  const rubble: { el: SVGRectElement; x: number; y: number; vy: number }[] = [];
  const crumble = (from: number, to: number) => {
    const wide = (to - from) / 3;
    for (let index = 0; index < 3; index++) {
      rubble.push({ el: S("rect", { class: "g-ground", width: wide - 3, height: 26, rx: 5 }, near), x: from + index * wide, y: GROUND, vy: 40 + index * 90 });
    }
    sound("crumble");
  };

  const post = (parent: Element, x: number, text: string, wide = text.length * 13 + 30) => {
    const el = S("g", { transform: `translate(${x} ${GROUND})` }, parent);
    S("line", { class: "g-stroke", x1: 0, y1: 0, x2: 0, y2: -92 }, el);
    S("rect", { class: "g-crate", x: -wide / 2, y: -138, width: wide, height: 46, rx: 9 }, el);
    return S("text", { class: "g-sign", x: 0, y: -108, "text-anchor": "middle" }, el, text);
  };
  const crate = (parent: Element, text: string, wide: number, high: number) => {
    const el = S("g", {}, parent);
    S("rect", { class: "g-crate", width: wide, height: high, rx: 9 }, el);
    S("text", { class: "g-sign", x: wide / 2, y: high / 2 + 7, "text-anchor": "middle" }, el, text);
    return el;
  };
  /** A gate to ride through, with what it promises written over it. */
  const gateway = (parent: Element, text: string) => {
    const el = S("g", {}, parent);
    for (const side of [-70, 70]) S("line", { class: "g-stroke", x1: side, y1: 0, x2: side, y2: -(TALL + 70) }, el);
    S("rect", { class: "g-crate", x: -86, y: -(TALL + 112), width: 172, height: 46, rx: 9 }, el);
    S("text", { class: "g-sign", x: 0, y: -(TALL + 82), "text-anchor": "middle" }, el, text);
    return el;
  };
  /** A pit that is only painted on the road. It looks exactly like one. */
  const painted = (front: Element, from: number, to: number) => S("rect", { class: "g-hole", x: from, y: GROUND - 1.5, width: to - from, height: H - GROUND + 30 }, front);
  /** A crate that waits above the road for a horse in the air, and comes down on it. */
  const swat = (front: Element, text: string, wide: number) => {
    const box = crate(front, text, wide, 58);
    let fall = -1;
    let bx = 0;
    let by = 0;
    return {
      reset() {
        fall = -1;
      },
      /** True once it has landed on him. It only stirs for a horse in the air between `from` and `to`. */
      step(x: number, high: number, dt: number, from: number, to: number) {
        if (fall < 0 && high > 24 && x > from && x < to) {
          fall = 0;
          sound("whoosh");
        }
        if (fall < 0) return false;
        fall = Math.min(1, fall + dt * 8);
        bx = x - wide / 2;
        by = mix(-80, GROUND - high - TALL - 40, fall);
        return fall >= 1;
      },
      draw() {
        box.setAttribute("transform", `translate(${n(bx)} ${n(by)})`);
        box.setAttribute("opacity", fall >= 0 ? "1" : "0");
      },
    };
  };
  /** Something put on the screen, fading in while `want` holds. Returns how much of it shows. */
  const fade = (el: Element, level: number, want: boolean, quick = 9) => {
    const next = mix(level, want ? 1 : 0, toward(quick, frame));
    el.setAttribute("opacity", next < 0.01 ? "0" : n(next));
    return next;
  };

  const stretches: Stretch[] = [];
  const starts: number[] = [];
  const groups: { far: SVGGElement; near: SVGGElement }[] = [];
  /** The sign at the head of each road after the first. It is not there until he has earned it. */
  const heads: { el: SVGGElement; index: number }[] = [];
  /** A stretch of road `len` long. `build` draws it (in its own measure, from 0) and says what its trick is. */
  const stretch = (len: number, why: string, build: (back: SVGGElement, front: SVGGElement, from: number) => Partial<Stretch>) => {
    const from = stretches.reduce((sum, one) => sum + one.len, 0);
    const group = { far: S("g", {}, far), near: S("g", {}, near) };
    if (stretches.length && stretches[stretches.length - 1].gate) {
      const el = S("g", { opacity: 0 }, group.far);
      post(el, 90, `ROAD ${heads.length + 2}`);
      heads.push({ el, index: stretches.length });
    }
    starts.push(from);
    groups.push(group);
    stretches.push({ len, why, reset: () => undefined, step: () => undefined, holes: () => [], blocks: () => [], draw: () => undefined, ...build(group.far, group.near, from) });
  };

  // ======== Road 1: the ground lies. ========
  // An honest pit, so that the next ones are believed.
  stretch(900, "that was the easy one.", (back) => {
    post(back, 300, "PIT AHEAD");
    return { holes: () => [[520, 650]] };
  });

  // Solid ground that is not.
  stretch(900, "solid, they said.", (back, front, from) => {
    post(back, 260, "SOLID GROUND");
    const crack = S("path", { class: "g-line g-open", d: `M524,${GROUND + 8}l12,9l-7,11M606,${GROUND + 6}l-9,11l10,9` }, front);
    let open = false;
    return {
      reset() {
        open = false;
      },
      step(x) {
        if (x < 470 || open) return;
        open = true;
        crumble(from + 500, from + 640);
      },
      holes: () => (open ? [[500, 640]] : []),
      draw() {
        crack.setAttribute("opacity", open ? "0" : "1");
      },
    };
  });

  // The gap closes by itself. What waits behind it does not.
  stretch(1000, "mind the spike, then.", (back, front) => {
    post(back, 210, "MIND THE GAP");
    const plank = S("rect", { class: "g-yel", y: GROUND - 1, width: 128, height: 11, rx: 4 }, front);
    const spike = S("path", { class: "g-red", d: "M0,0L13,-44L26,0Z" }, front);
    let shut = 0;
    let out = 0;
    return {
      reset() {
        shut = out = 0;
      },
      step(x, _up, dt) {
        if (x >= 300) shut = Math.min(1, shut + dt * 5);
        if (x >= 380) out = Math.min(1, out + dt * 9);
      },
      holes: () => (shut >= 1 ? [] : [[480, 600]]),
      blocks: () => (out > 0.5 ? [{ x: 690, w: 26, h: 44, lift: 0 }] : []),
      draw() {
        set(plank, { x: 476 - (1 - shut) * 128, opacity: shut > 0 ? 1 : 0 });
        spike.setAttribute("transform", `translate(690 ${GROUND}) scale(1 ${out.toFixed(2)})`);
      },
    };
  });

  // The gate, which moves off when he is nearly there and leaves a hole where it stood.
  stretch(1300, "the gate moved.", (back, _front, from) => {
    const gate = gateway(back, "ONLINE");
    let gx = 640;
    let moved = false;
    let open = false;
    return {
      gate: true,
      reset() {
        gx = 640;
        moved = open = false;
      },
      step(x, _up, dt) {
        if (x >= 430 && !moved) {
          moved = true;
          sound("whoosh");
          say("almost.");
        }
        if (moved) gx = Math.min(1060, gx + 1500 * dt);
        if (x >= 470 && !open) {
          open = true;
          crumble(from + 570, from + 700);
        }
      },
      holes: () => (open ? [[570, 700]] : []),
      draw() {
        gate.setAttribute("transform", `translate(${n(gx)} ${GROUND})`);
      },
    };
  });

  // ======== Road 2: the signs lie, and so does everything that looks helpful. ========
  // A sign that lies. Whatever it says, the other thing is the one to do; and it says the
  // other thing the next time round.
  stretch(900, "the sign lied.", (back, front, from) => {
    const words = post(back, 330, "JUMP!", 168);
    const box = swat(front, "404", 86);
    let lie = 0;
    let open = false;
    return {
      reset(tries) {
        lie = tries % 2;
        words.textContent = lie ? "DON’T JUMP" : "JUMP!";
        open = false;
        box.reset();
      },
      step(x, high, dt) {
        if (lie) {
          if (x >= 480 && !open) {
            open = true;
            crumble(from + 520, from + 640);
          }
          return;
        }
        // He jumped, as told: something heavy was waiting for that.
        return box.step(x, high, dt, 470, 640);
      },
      holes: () => (open ? [[520, 640]] : []),
      draw() {
        box.draw();
      },
    };
  });

  // Lag: the world stops for a moment, and takes the press with it.
  stretch(950, "lag.", (back) => {
    post(back, 270, "LAG");
    let where = 400;
    let done = false;
    return {
      reset() {
        where = 385 + Math.random() * 45;
        done = false;
      },
      step(x) {
        if (done || x < where) return;
        done = true;
        frozen = 0.6;
        sound("glitch");
        say("buffering…");
      },
      holes: () => [[540, 670]],
    };
  });

  // A 404 on the road that jumps when he does. Jump early: it is still up there, afraid,
  // while he rides under it.
  stretch(1000, "it jumped too.", (_back, front) => {
    const box = crate(front, "404", 92, 56);
    const BX = 600;
    let lift = 0;
    let mode = 0;
    let held = 0;
    return {
      reset() {
        lift = mode = held = 0;
      },
      step(x, high, dt) {
        if (mode === 0 && high > 20 && x > 330 && x < BX + 92) {
          mode = 1;
          held = 1.25;
          sound("boing");
        }
        if (mode === 1) {
          lift = Math.min(240, lift + 1100 * dt);
          held -= dt;
          if (held <= 0 && x > BX + 150) mode = 2;
        }
        if (mode === 2) lift = Math.max(0, lift - 900 * dt);
      },
      blocks: () => [{ x: BX, w: 92, h: 56, lift }],
      draw() {
        box.setAttribute("transform", `translate(${BX} ${n(GROUND - 56 - lift)})`);
      },
    };
  });

  // A place to save, which is a hole.
  stretch(900, "the save point was a hole.", (back, _front, from) => {
    const flag = S("g", {}, back);
    S("line", { class: "g-stroke", x1: 527, y1: GROUND, x2: 527, y2: GROUND - 150 }, flag);
    S("path", { class: "g-acc", d: `M530,${GROUND - 150}l64,22l-64,22Z` }, flag);
    S("text", { class: "g-mono", x: 527, y: GROUND - 166, "text-anchor": "middle" }, flag, "save");
    let open = false;
    let sunk = 0;
    return {
      reset() {
        open = false;
        sunk = 0;
      },
      step(x, _up, dt) {
        if (x >= 455 && !open) {
          open = true;
          crumble(from + 470, from + 585);
        }
        if (open) sunk += dt;
      },
      holes: () => (open ? [[470, 585]] : []),
      draw() {
        flag.setAttribute("transform", `translate(0 ${n(sunk * sunk * 1100)})`);
      },
    };
  });

  // A gate that does nothing at all. Whoever expects a trick by now, and jumps, meets its beam.
  stretch(1100, "it was just a gate. you jumped into it.", (back) => {
    gateway(back, "ONLINE").setAttribute("transform", `translate(640 ${GROUND})`);
    let told = false;
    return {
      gate: true,
      reset() {
        told = false;
      },
      step(x) {
        if (told || x < 770) return;
        told = true;
        say("that was just a gate.");
      },
      blocks: () => [{ x: 566, w: 148, h: 46, lift: TALL + 66 }],
    };
  });

  // ======== Road 3: the physics lie. ========
  // The same sign as the very first pit, and a pit that is only painted. The real one opens
  // where a jump over the painted one comes down.
  stretch(1050, "the pit was painted.", (back, front, from) => {
    post(back, 300, "PIT AHEAD");
    painted(front, 520, 650);
    let open = false;
    return {
      reset() {
        open = false;
      },
      step(x, high) {
        if (open || high < 24 || x < 400 || x > 660) return;
        open = true;
        crumble(from + 690, from + 830);
      },
      holes: () => (open ? [[690, 830]] : []),
    };
  });

  // Wind from behind, but only for a horse in the air: the jump that clears the first pit
  // carries him into the second.
  stretch(1250, "tailwind.", (back) => {
    post(back, 250, "WINDY");
    const gusts = [0, 1, 2, 3, 4, 5].map((index) => ({ el: S("line", { class: "g-line" }, hud), x: (index * 173) % W, y: GROUND - 60 - ((index * 71) % 190) }));
    let blows = 0;
    let told = false;
    return {
      reset() {
        told = false;
      },
      step(_x, high) {
        if (high <= 0) return;
        pace = 1.5;
        if (told) return;
        told = true;
        sound("whoosh");
        say("tailwind.");
      },
      holes: () => [
        [460, 540],
        [760, 860],
      ],
      draw(on) {
        blows = mix(blows, on && up > 0 && !falling ? 1 : 0, toward(8, frame));
        for (const gust of gusts) {
          gust.x = (gust.x + 1500 * frame) % (W + 120);
          set(gust.el, { x1: gust.x - 120, x2: gust.x - 120 + 70, y1: gust.y, y2: gust.y, opacity: blows });
        }
      },
    };
  });

  // A pad that throws him into what hangs over the road. Jumping it late meets the same thing
  // from below; only an early, low jump goes between the two.
  stretch(1100, "boost, it said.", (back, front) => {
    S("rect", { class: "g-yel", x: 500, y: GROUND - 7, width: 45, height: 9, rx: 4 }, front);
    S("text", { class: "g-mono", x: 522, y: GROUND + 30, "text-anchor": "middle" }, back, "boost");
    crate(front, "ERR", 120, 56).setAttribute("transform", `translate(640 ${GROUND - OVER - 56})`);
    return {
      step(x) {
        if (up > 0 || falling || x < 500 || x > 545) return;
        rise = 1250;
        up = 0.01;
        sound("boing");
      },
      blocks: () => [{ x: 640, w: 120, h: 56, lift: OVER }],
    };
  });

  // A gate that looks far away. It is not far away: it is small.
  stretch(1100, "it was a small gate.", (back) => {
    const el = S("g", { transform: `translate(640 ${GROUND})` }, back);
    for (const side of [-18, 18]) S("line", { class: "g-stroke", x1: side, y1: 0, x2: side, y2: -34 }, el);
    S("rect", { class: "g-crate", x: -27, y: -50, width: 54, height: 17, rx: 4 }, el);
    S("text", { class: "g-sign", x: 0, y: -37.5, "text-anchor": "middle" }, el, "ONLINE").style.fontSize = "9px";
    let told = false;
    return {
      gate: true,
      reset() {
        told = false;
      },
      step(x) {
        if (told || x < 740) return;
        told = true;
        say("it only looked far away.");
      },
      blocks: () => [{ x: 618, w: 44, h: 46, lift: 0 }],
    };
  });

  // ======== Road 4: the screen lies. ========
  // The lights go out, and the pits are where they were.
  stretch(1250, "it was dark.", (back) => {
    post(back, 320, "POWER SAVING");
    const dark = S("path", { class: "g-pupil", "fill-rule": "evenodd", opacity: 0 }, hud);
    let off = false;
    let level = 0;
    return {
      reset() {
        off = false;
      },
      step(x) {
        const was = off;
        off = x >= 380 && x < 1060;
        if (!off || was) return;
        sound("dark");
        say("lights out.");
      },
      holes: () => [
        [560, 650],
        [840, 930],
      ],
      draw(on) {
        level = fade(dark, level, on && off);
        if (level < 0.01) return;
        // All that is left is a lamp's worth of light around the horse.
        const cx = X + shift;
        const cy = GROUND - TALL * 0.5;
        const r = 130;
        dark.setAttribute("d", `M-20,-20H${W + 20}V${H + 20}H-20ZM${n(cx - r)},${n(cy)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`);
        dark.setAttribute("opacity", n(level * 0.97));
      },
    };
  });

  // The end of the game, on the screen, in the middle of the game. Whoever taps to try again
  // has just jumped, and too early.
  stretch(1100, "that was not the real one.", () => {
    const card = S("g", { opacity: 0 }, hud);
    S("rect", { class: "g-hole", x: -20, y: -20, width: W + 40, height: H + 40, opacity: 0.8 }, card);
    S("text", { class: "g-say g-big", x: W / 2, y: H * 0.42, "text-anchor": "middle" }, card, "Game over");
    S("text", { class: "g-mono", x: W / 2, y: H * 0.42 + 40, "text-anchor": "middle" }, card, "tap to try again");
    let shown = false;
    let gone = false;
    return {
      reset() {
        shown = gone = false;
      },
      step(x) {
        if (!shown && x >= 270) {
          shown = true;
          sound("over");
        }
        if (shown && x >= 500) gone = true;
      },
      tap() {
        if (shown && !gone) {
          gone = true;
          say("not yet.");
        }
        return false;
      },
      holes: () => [[520, 690]],
      draw(on) {
        card.setAttribute("opacity", on && shown && !gone ? "1" : "0");
      },
    };
  });

  // The camera stops keeping up, and he rides at the edge of the screen: what comes, comes late.
  stretch(1300, "the camera fell behind.", () => {
    let told = false;
    return {
      reset() {
        told = false;
      },
      step(x) {
        if (x < 150 || x >= 1060) return;
        lagTo = W - X - 150;
        if (told) return;
        told = true;
        say("the camera fell behind.");
      },
      holes: () => [
        [600, 690],
        [920, 1010],
      ],
    };
  });

  // A card that says he made it, over the road he has not finished.
  stretch(1350, "there was road under that.", (back) => {
    gateway(back, "ONLINE").setAttribute("transform", `translate(980 ${GROUND})`);
    const card = S("g", { opacity: 0 }, hud);
    const left = X + 150;
    const top = GROUND - TALL - 120;
    S("rect", { class: "g-card", x: left, y: top, width: W - left - 16, height: H - top - 12, rx: 18 }, card);
    S("text", { class: "g-say g-big", x: (left + W - 16) / 2, y: top + 78, "text-anchor": "middle" }, card, "You made it!");
    S("text", { class: "g-mono g-small", x: (left + W - 16) / 2, y: top + 116, "text-anchor": "middle" }, card, "internet: behind this card");
    let shown = false;
    let level = 0;
    return {
      gate: true,
      reset() {
        shown = false;
      },
      step(x) {
        const was = shown;
        shown = x >= 200 && x < 790;
        if (shown && !was) sound("level");
      },
      holes: () => [[600, 730]],
      draw(on) {
        level = fade(card, level, on && shown, 12);
        card.setAttribute("transform", `translate(0 ${n((1 - level) * 90)})`);
      },
    };
  });

  // ======== Road 5: the button lies. ========
  // The horse jumps by himself here, and a press is what stops him. The habit of pressing
  // before a pit is now the mistake; and the second jump is the one that has to be stopped.
  stretch(1250, "he jumps at everything.", (back, front) => {
    post(back, 320, "AUTO-JUMP");
    crate(front, "ERR", 100, 56).setAttribute("transform", `translate(900 ${GROUND - OVER - 56})`);
    const MARKS = [532, 820];
    let off = [false, false];
    let done = [false, false];
    let told = false;
    return {
      reset() {
        off = [false, false];
        done = [false, false];
        told = false;
      },
      step(x) {
        if (!told && x >= 200) {
          told = true;
          say("auto-jump is on. a press stops him.");
        }
        MARKS.forEach((mark, index) => {
          if (done[index] || x < mark) return;
          done[index] = true;
          if (off[index]) {
            if (index === 0) reason = "you told him not to.";
            return;
          }
          if (up > 0 || falling) return;
          rise = 870;
          up = 0.01;
          sound("jump");
          if (index === 1) reason = "he jumps at everything.";
        });
      },
      tap(x) {
        if (x > 1050) return false;
        const index = MARKS.findIndex((mark, which) => !done[which] && mark - x < 190);
        if (index >= 0) off[index] = true;
        sound("no");
        return true;
      },
      holes: () => [[550, 670]],
      blocks: () => [{ x: 900, w: 100, h: 56, lift: OVER }],
    };
  });

  // A second jump in the air, for a pit that one jump cannot cross. This one is honest.
  stretch(1250, "press again, in the air.", (back, front) => {
    const orb = S("circle", { class: "g-acc", cx: 330, cy: GROUND - TALL * 0.55, r: 12 }, back);
    const flash = S("ellipse", { class: "g-acc", rx: 44, ry: 7, opacity: 0 }, front);
    let has = false;
    let used = false;
    let lit = 0;
    let fx = 0;
    let fy = 0;
    return {
      reset() {
        has = used = false;
        lit = 0;
      },
      step(x, _up, dt) {
        lit = Math.max(0, lit - dt * 3);
        if (has || x < 330) return;
        has = true;
        sound("power");
        say("double jump. press again in the air.");
      },
      tap(x) {
        if (!has || used || up <= 0 || falling) return false;
        used = true;
        rise = 800;
        fx = x;
        fy = GROUND - up;
        lit = 1;
        sound("jump", 1.35);
        return true;
      },
      holes: () => [[470, 790]],
      draw() {
        set(orb, { r: 12 + 2 * Math.sin(now * 7), opacity: has ? 0 : 1 });
        set(flash, { cx: fx, cy: fy + 5, opacity: lit });
      },
    };
  });

  // The same gift again. It has run out, and says so in the air.
  stretch(1200, "the trial expired.", (back) => {
    const orb = S("circle", { class: "g-acc", cx: 300, cy: GROUND - TALL * 0.55, r: 12 }, back);
    let has = false;
    let told = false;
    return {
      reset() {
        has = told = false;
      },
      step(x) {
        if (has || x < 300) return;
        has = true;
        sound("power");
      },
      tap() {
        if (!has || told || up <= 0 || falling) return false;
        told = true;
        sound("no");
        say("double jump: trial expired.");
        return true;
      },
      holes: () => [
        [450, 570],
        [680, 800],
      ],
      draw() {
        set(orb, { r: 12 + 2 * Math.sin(now * 7), opacity: has ? 0 : 1 });
      },
    };
  });

  // A sign that tells the truth, after all the ones that did not: the pit is painted, and
  // what waits is waiting for whoever jumps.
  stretch(1300, "the sign was honest. for once.", (back, front) => {
    post(back, 290, "HUMANS: DON’T JUMP");
    painted(front, 520, 660);
    gateway(back, "ONLINE").setAttribute("transform", `translate(950 ${GROUND})`);
    const box = swat(front, "ROBOT", 124);
    return {
      gate: true,
      reset() {
        box.reset();
      },
      step: (x, high, dt) => box.step(x, high, dt, 430, 700),
      draw() {
        box.draw();
      },
    };
  });

  // ======== Road 6: everything lies. ========
  // The road turns over, with him on it.
  stretch(1250, "the road turned over.", (_back, front) => {
    S("path", { class: "g-red", d: "M0,0L13,-44L26,0Z", transform: `translate(900 ${GROUND})` }, front);
    let told = false;
    return {
      reset() {
        told = false;
      },
      step(x) {
        if (x < 160 || x >= 1040) return;
        turnTo = 1;
        if (told) return;
        told = true;
        sound("whoosh");
        say("the road turned over.");
      },
      holes: () => [[600, 720]],
      blocks: () => [{ x: 900, w: 26, h: 44, lift: 0 }],
    };
  });

  // The first sign once more, and a pit that does not wait to be reached.
  stretch(1100, "the pit came to you.", (back) => {
    post(back, 300, "PIT AHEAD");
    let slid = 0;
    let off = false;
    return {
      reset() {
        slid = 0;
        off = false;
      },
      step(x, _up, dt) {
        if (x < 330) return;
        if (!off) {
          off = true;
          sound("whoosh");
        }
        slid = Math.min(200, slid + 500 * dt);
      },
      holes: () => [[640 - slid, 770 - slid]],
    };
  });

  // The credits roll. The road has not finished, and one of the credits is standing on it.
  stretch(1300, "it is not the end.", (_back, front) => {
    crate(front, "FIN", 64, 50).setAttribute("transform", `translate(620 ${GROUND - 50})`);
    const roll = S("g", { opacity: 0 }, hud);
    S("rect", { class: "g-hole", x: -20, y: -20, width: W + 40, height: H + 40, opacity: 0.5 }, roll);
    const lines = ["THE END", "", "a road by nobody in particular", "the horse: himself", "the knight: a logo", "pits: all real, except two", "no internet was found", "in the making of this page"].map((text, index) =>
      S("text", { class: index ? "g-mono" : "g-say g-big", x: W / 2, "text-anchor": "middle" }, roll, text),
    );
    let live = false;
    let scroll = 0;
    let level = 0;
    return {
      reset() {
        live = false;
        scroll = 0;
      },
      step(x, _up, dt) {
        const was = live;
        live = x >= 180 && x < 1080;
        if (live && !was) sound("level");
        if (live) scroll += dt * 62;
      },
      holes: () => [[900, 1010]],
      blocks: () => [{ x: 620, w: 64, h: 50, lift: 0 }],
      draw(on) {
        level = fade(roll, level, on && live, 6);
        lines.forEach((line, index) => line.setAttribute("y", n(GROUND - TALL - 40 + index * 34 - scroll)));
      },
    };
  });

  // The last gate. It does not move away, it has no beam and no hole: it comes to meet him.
  stretch(1500, "", (back) => {
    const gate = gateway(back, "ONLINE");
    let gx = 1150;
    let came = false;
    return {
      gate: true,
      goal: 640,
      reset() {
        gx = 1150;
        came = false;
      },
      step(x, _up, dt) {
        if (x >= 300 && !came) {
          came = true;
          sound("whoosh");
          say("it came to meet you.");
        }
        if (came) gx = Math.max(580, gx - 900 * dt);
      },
      draw() {
        gate.setAttribute("transform", `translate(${n(gx)} ${GROUND})`);
      },
    };
  });

  const tries = stretches.map(() => 0);
  for (const one of stretches) one.reset(0);
  /** Which road he is on. He is only told once he is on it. */
  let roads = 1;
  /** Counting down to waking up; `hit` says he was thrown, not swallowed. */
  let dead = 0;
  let hit = false;
  let deaths = 0;
  let beat = 0;
  let much = 1;
  let asked = -9;
  let tapped = false;

  const paint = (dt: number) => {
    frame = dt || 0.016;
    const hx = X + shift;
    const cam = wx - hx;
    const gaps: [number, number][] = [];
    stretches.forEach((one, index) => {
      const x = starts[index] - cam;
      groups[index].far.setAttribute("transform", `translate(${n(x)} 0)`);
      groups[index].near.setAttribute("transform", `translate(${n(x)} 0)`);
      if (x > W + 100 || x + one.len < -W) return;
      one.draw(index === at && dead <= 0);
      for (const [a, b] of one.holes()) gaps.push([x + a, x + b]);
    });
    for (const head of heads) head.el.setAttribute("opacity", at >= head.index ? "1" : "0");
    // The ground is everything that is not a hole.
    gaps.sort((one, other) => one[0] - other[0]);
    gaps.push([W + 60, W + 60]);
    let from = -30;
    let d = "";
    let line = "";
    for (const [a, b] of gaps) {
      if (a > from) {
        d += `M${n(from)},${GROUND}H${n(a)}V${H + 20}H${n(from)}Z`;
        line += `M${n(from)},${GROUND}H${n(a)}`;
      }
      from = Math.max(from, b);
    }
    soil.setAttribute("d", d);
    edge.setAttribute("d", line);
    for (let index = rubble.length - 1; index >= 0; index--) {
      const piece = rubble[index];
      piece.vy += 2200 * dt;
      piece.y += piece.vy * dt;
      piece.el.setAttribute("transform", `translate(${n(piece.x - cam)} ${n(piece.y)})`);
      if (piece.y > H + 60) {
        piece.el.remove();
        rubble.splice(index, 1);
      }
    }
    rig.pose(hx, GROUND, up, rise, beat, much);
    world.setAttribute("transform", turn > 0.002 ? `rotate(${n(180 * turn)} ${W / 2} ${H / 2})` : "");
    died.textContent = `${roads > 1 ? `road ${roads}` : ""}${roads > 1 && deaths ? " · " : ""}${deaths ? `deaths ${deaths}` : ""}`;
    says.setAttribute("opacity", n(clamp(2.2 - (now - spoke))));
  };
  const die = (fell: boolean) => {
    deaths += 1;
    dead = 0.95;
    hit = !fell;
    if (hit) {
      rig.toss(X + shift, GROUND, up, SPEED);
      sound("hit");
    }
    // What it was, if the stretch says so; else what it is known for, the first time; after
    // that he knows, and gets a remark.
    say(reason || (tries[at] ? pick(QUIPS) : stretches[at].why));
    reason = "";
  };
  const wake = () => {
    tries[at] += 1;
    stretches[at].reset(tries[at]);
    wx = starts[at];
    up = rise = 0;
    falling = false;
    much = 1;
    shift = turn = 0;
    reason = "";
    rig.seat();
    for (const piece of rubble.splice(0)) piece.el.remove();
  };
  paint(0);

  return {
    press() {
      asked = performance.now();
      tapped = true;
    },
    tick(t, dt) {
      now = t;
      if (frozen > 0) {
        frozen -= dt;
        asked = -9;
        tapped = false;
        paint(0);
        return;
      }
      if (dead > 0) {
        dead -= dt;
        tapped = false;
        if (hit) {
          // The horse pulls up; its rider goes on without it.
          rig.fly(dt, GROUND);
          much = mix(much, 0, toward(6, dt));
          beat += dt * much * 2;
          wx += SPEED * much * dt * 0.4;
          if (up > 0) {
            rise -= 2500 * dt;
            up = Math.max(0, up + rise * dt);
          }
        } else {
          rise -= 2500 * dt;
          up += rise * dt;
          wx += SPEED * 0.2 * dt;
        }
        if (dead <= 0) wake();
        paint(dt);
        return;
      }
      beat += dt * 2.35;
      const one = stretches[at];
      pace = 1;
      lagTo = turnTo = 0;
      // The stretch hears a press first, and may keep it.
      if (tapped) {
        tapped = false;
        if (one.tap?.(wx - starts[at])) asked = -9;
      }
      // A press a moment before landing still counts.
      if (!falling && up <= 0 && performance.now() - asked < 140) {
        rise = 870;
        up = 0.01;
        asked = -9;
        sound("jump");
      }
      const got = one.step(wx - starts[at], Math.max(0, up), dt);
      wx += SPEED * pace * dt;
      shift = mix(shift, lagTo, toward(2.2, dt));
      turn = mix(turn, turnTo, toward(5, dt));
      const x = wx - starts[at];
      // A hole takes him once his middle is well over it, not at its very edge.
      const open = one.holes().some(([a, b]) => x > a + 14 && x < b - 14);
      if (up > 0 || falling) {
        rise -= 2500 * dt;
        up += rise * dt;
        if (up <= 0 && !falling) {
          if (open) falling = true;
          else {
            up = rise = 0;
            sound("land");
          }
        }
      } else if (open) {
        falling = true;
        rise = 0;
        up = -0.01;
      }
      if (falling && up < -46) {
        sound("fall");
        die(true);
      } else if (got || one.blocks().some((block) => x + 92 * SIZE > block.x && x - 70 * SIZE < block.x + block.w && up < block.lift + block.h - 10 && up + TALL > block.lift + 10)) die(false);
      else if (one.goal && x >= one.goal) {
        add(10);
        over(deaths ? `Six roads, ${deaths} ${deaths === 1 ? "death" : "deaths"}, and one gate that stayed. Still no internet behind it.` : "Six roads and not one death. You have ridden this before.", true);
      } else if (x >= one.len && at < stretches.length - 1) {
        at += 1;
        add();
        if (one.gate) {
          // Behind the gate there is another road. Now he is told.
          roads += 1;
          add(4);
          sound("level");
          say(ONWARD[roads - 2] ?? "…");
        }
      }
      paint(dt);
    },
    after(t, dt) {
      // At the gate: the horse pulls up.
      now = t;
      much = mix(much, 0, toward(4, dt));
      beat += dt * much * 2;
      wx += SPEED * much * dt;
      paint(dt);
    },
  };
};

export const PLAY: Record<GameId, Maker> = { worm, knight, road, smash, pins, layers, router };
