// The chameleon: colour is the job. It takes the colour of whatever it stands in front of,
// and its two eyes have never once agreed on where to look.

import { BLUE, HOOD, INK, SUN, TEAL, clamp, clock, ease, eyes, footfall, light, mix, n, span, spring, type Character, type Group, type Pose, type Spot } from "../rig";

const TURNS = [TEAL, SUN, HOOD, BLUE, "#e3568f"];

export default function chameleon(stage: Group): Character {
  const body = stage.group();
  const tail = body.line(TEAL, 8.5);
  const hips = [[-19, 1], [15, 1], [-9, 0], [23, 0]] as const;
  const limbs = hips.map(([, far]) => ({ far, leg: body.line(TEAL, 7.5), foot: body.line(TEAL, 6) }));
  const skin = light(stage.over, TEAL);
  body.fill("path", skin.url, { d: "M-26 -38L-23 -50L-16 -46L-12 -56L-5 -51L1 -60L7 -53L13 -59L17 -50Z" });
  body.fill("path", skin.url, { d: "M-31 -24C-36 -44 -12 -56 8 -53C28 -51 36 -34 27 -23C12 -14 -22 -12 -31 -24Z" });
  const spots = body.mark("path", { d: "M-19 -40q5 7 0 15M-7 -46q6 10 0 24M6 -46q6 10 0 24", fill: "none", stroke: "#fff", "stroke-width": 3.6, "stroke-linecap": "round", opacity: 0.38 });
  const head = stage.group();
  const farTurret = head.fill("circle", skin.url, { cx: 41, cy: -63, r: 8.6 });
  const farEye = eyes(head, [[41, -64]], 5.6, TEAL);
  const skull = head.fill("path", skin.url, { d: "M10 -44C10 -66 22 -78 31 -72C43 -66 60 -56 58 -44C56 -33 30 -27 17 -31Z" });
  const jaw = head.mark("path", { stroke: INK, "stroke-width": 2, "stroke-linecap": "round", fill: "none" });
  const turret = head.mark("circle", { cx: 33, cy: -54, r: 11.4, fill: "#fff", opacity: 0.28 });
  const nearEye = eyes(head, [[33, -54]], 7.6, TEAL);
  const tongue = stage.line("#e3568f", 4.5);
  const tip = stage.fill("circle", "#e3568f", { r: 4.6 });
  // What it is after when nobody is looking.
  const fly = stage.group();
  fly.fill("ellipse", INK, { rx: 3.4, ry: 2.6 });
  const wings = fly.mark("path", { fill: "#dfeaf5", stroke: INK, "stroke-width": 0.5 });
  const tick = clock();
  const curls = spring(45, 5);
  const nods = spring(80, 10);
  // The colour it is now, on its way to the colour it is going to be.
  let now = [63, 182, 178];

  const draw = (raw: Pose) => {
    let p = raw;
    const hunts = raw.act === "own";
    const caught = hunts && raw.k > 0.72;
    const fx = 78 + Math.sin(raw.t * 5.1) * 16;
    const fy = -62 + Math.sin(raw.t * 7.7) * 13;
    if (hunts) p = { ...raw, look: [0.95, caught ? 0.1 : -0.3 + Math.sin(raw.t * 7.7) * 0.4], lick: [fx, fy, raw.k > 0.6 && raw.k < 0.84 ? Math.sin(Math.PI * span(raw.k, 0.6, 0.84)) : 0], mood: raw.k > 0.86 ? "happy" : raw.mood };
    const seen = hunts && !caught;
    fly.over.setAttribute("display", seen ? "inline" : "none");
    fly.under.setAttribute("display", seen ? "inline" : "none");
    if (seen) {
      fly.move(`translate(${n(fx)} ${n(fy)})`);
      wings.d(Math.sin(raw.t * 90) > 0 ? "M-1 -2Q-7 -9 -8 -4ZM1 -2Q5 -10 8 -5Z" : "M-1 -1Q-8 -3 -7 1ZM1 -1Q8 -4 8 0Z");
    }
    const dt = tick(p);
    const want = p.act === "trick" ? TURNS[Math.floor(p.t * 5) % TURNS.length] : p.mood === "scared" ? "#d3dee8" : p.mood === "cross" ? "#167f7a" : p.tint;
    const rgb = want.startsWith("#") ? [1, 3, 5].map((at) => Number.parseInt(want.slice(at, at + 2), 16)) : (want.match(/[\d.]+/g) ?? []).map(Number);
    now = now.map((one, index) => (dt < 0 ? rgb[index] : mix(one, rgb[index], 1 - Math.exp(-dt * (p.act === "trick" ? 14 : 4)))));
    const c = `rgb(${now.map(Math.round).join(" ")})`;
    skin.set(c);
    // It rocks forward and back before it trusts a step, like a leaf in the wind.
    const rock = Math.sin(4 * Math.PI * p.beat) * 4.5 * p.walk + (p.act === "look" || p.act === "scratch" ? Math.sin(p.t * 6) * 4 : 0) + p.sway * 7;
    const sink = p.hide * 12 + Math.max(p.sit * 9, p.mood === "asleep" ? 9 : 0) + p.crouch * 8 - (p.act === "stretch" ? 6 * Math.sin(Math.PI * p.k) : 0) - (p.act === "hop" ? Math.abs(Math.sin(p.k * 3 * Math.PI)) * 7 : 0);
    const breathe = Math.sin(p.t * 1.8) * 0.6;
    // Only the eyes, to begin with.
    body.fade(p.there);
    for (const one of [farTurret, skull, turret]) {
      one.over.setAttribute("opacity", ((one === turret ? 0.28 : 1) * p.there).toFixed(2));
      one.under?.setAttribute("opacity", p.there.toFixed(2));
    }
    body.move(`translate(${n(rock)} ${n(sink + breathe)})`);
    tail.over.setAttribute("stroke", c);
    const curl = curls(Math.sin(p.t * 1.7) * 4 + (p.air ? 12 : 0) - p.sway * 20 - p.heave * 10, dt);
    tail.d(`M-26 -27C-45 -24 -62 ${n(-33 - curl)} -58 ${n(-48 - curl)}C-54 ${n(-61 - curl)} -37 ${n(-58 - curl)} -39 ${n(-46 - curl)}C-41 ${n(-39 - curl)} -49 ${n(-41 - curl)} -48 ${n(-46 - curl)}`);
    limbs.forEach(({ far, leg, foot }, index) => {
      const hip = hips[index][0];
      const turn = footfall(p.beat + (index === 0 || index === 3 ? 0 : 0.5), 12, 9);
      // Drawn inside the body, which rocks: a planted foot does not.
      let x = hip - rock + turn.x * p.walk;
      let y = -2 + turn.y * p.walk - sink - breathe;
      if (p.held || p.air) {
        x = hip + Math.sin(p.t * 13 + index * 1.7) * 7;
        y = -5 + Math.cos(p.t * 11 + index) * 5;
      } else if (index === 3 && (p.act === "wave" || p.act === "job")) {
        x = hip + 15;
        y = -26 + Math.sin(p.t * 9) * 5;
      }
      const shade = far ? `color-mix(in srgb, ${c} 76%, ${INK})` : c;
      leg.over.setAttribute("stroke", shade);
      foot.over.setAttribute("stroke", shade);
      leg.d(`M${hip} -24Q${n(hip + (index % 2 ? 6 : -6))} ${n(-13 + y / 2)} ${n(x)} ${n(y)}`);
      foot.d(`M${n(x - 4)} ${n(y + 1)}L${n(x + 5)} ${n(y + 1)}`);
    });
    const nod = nods(p.look[1] * 9 + p.talk * -4 + p.sway * 10 + (p.mood === "asleep" ? 12 : 0) + p.heave * 8, dt);
    head.move(`translate(${n(rock * 1.4)} ${n(sink * 0.9 + breathe * 1.4)}) rotate(${n(nod)} 14 -40)`);
    jaw.set({ opacity: p.there.toFixed(2) });
    const smile = p.mood === "cross" ? -5 : p.mood === "happy" ? 6 : 3;
    jaw.d(`M56 -42Q${n(46)} ${n(-38 + smile * 0.5 + p.talk * 8)} 34 ${n(-37 - smile * 0.5)}`);
    const roam: [number, number] = [Math.sin(p.t * 0.9) * 0.95, Math.cos(p.t * 1.37) * 0.8];
    nearEye(p, c);
    farEye(p, c, [roam]);
    const [lx, ly, out] = p.lick;
    const shown = out > 0.02;
    tongue.set({ opacity: shown ? 1 : 0 });
    tip.set({ opacity: shown ? 1 : 0 });
    if (shown) {
      const x = mix(55, lx, out);
      const y = mix(-41, ly, out);
      tongue.d(`M55 -41Q${n((55 + x) / 2)} ${n((y - 41) / 2 + 8 * (1 - out))} ${n(x)} ${n(y)}`);
      tip.set({ cx: n(x), cy: n(y) });
    }
    spots.set({ "stroke-dashoffset": 0 });
  };

  return {
    tall: 80, half: 48, pace: 62, stride: 1 / 40, hand: [56, -26], tongue: true, draw,
    enter(t: number, at: Spot) {
      const x = mix(at.head.left, at.head.right, 0.62);
      const up = at.ground - at.head.top;
      // It has been on the card the whole time.
      const there = clamp(span(t, 2, 2.9));
      const look: [number, number] = t < 1.1 ? [-1, 0.3] : t < 1.7 ? [1, 0.3] : [0, 0.6];
      if (t < 4.2) return { x, up, size: at.size * mix(1.8, 1, ease(span(t, 1.9, 2.6))), pose: { there, look, lids: t < 0.4 ? 1 - span(t, 0.2, 0.4) : t > 1.75 && t < 1.88 ? 1 : 0, act: t > 3 ? "wave" : "", tint: "#4aa3bd" } };
      return null;
    },
  };
}
