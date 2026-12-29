// Hoodie: a small somebody inside a purple hoodie. Nobody has seen more of him than two eyes.

import { HOOD, INK, SUN, arms, clamp, ease, eyes, legs, mix, mouth, n, span, spring, swing, torso, turned, type Character, type Group, type Pose, type Spot } from "../rig";
import { MARK_A, MARK_B } from "@/lib/mark";

const DARK = "#14122b";

export default function hood(stage: Group): Character {
  const walk = legs(stage, [-8, 8], -19, INK, "#e8ebf3", 8);
  const top = stage.group();
  const hands = arms(top, [[-18, -41], [18, -41]], "#6558b8", DARK, 9.5, 19, 5);
  top.fill("path", "#6558b8", { d: "M-19 -48Q-23 -22 -19 -17H19Q23 -22 19 -48Z" });
  top.mark("path", { d: "M-10 -17L-8 -27H8L10 -17Z", fill: DARK, opacity: 0.22 });
  const badge = top.group();
  badge.mark("path", { d: MARK_A, fill: "#fff" });
  badge.mark("path", { d: MARK_B, fill: "#fff" });
  const head = top.group();
  head.fill("path", HOOD, { d: "M-4 -101C-25 -100 -32 -81 -30 -61C-28 -46 -15 -41 0 -41C15 -41 28 -46 30 -61C32 -80 22 -96 -4 -101Z" });
  const face = head.group();
  face.mark("ellipse", { cx: 3, cy: -66, rx: 21, ry: 20, fill: DARK });
  const inside = face.group();
  const sees = eyes(inside, [[-5, -67], [12, -67]], 6.8, DARK, DARK, "#fff");
  const says = mouth(inside, 4, -55, 7, "#fff");
  const lace = [head.mark("path", { stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round", fill: "none" }), head.mark("path", { stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round", fill: "none" })];
  // The ruler he measures everything with.
  const ruler = top.group();
  ruler.fill("rect", SUN, { x: 0, y: -4, width: 46, height: 9, rx: 1.5 });
  ruler.mark("path", { d: "M6 -4V0M12 -4V-1M18 -4V0M24 -4V-1M30 -4V0M36 -4V-1M42 -4V0", stroke: INK, "stroke-width": 1.4 });

  // And the laptop he is never far from.
  const laptop = top.group();
  laptop.fill("path", "#cfd6e4", { d: "M9 -21H33L35 -17H7Z" });
  laptop.fill("path", INK, { d: "M31 -20L40 -40L43.5 -39L35 -19Z" });
  const glow = laptop.mark("path", { d: "M29 -21L37 -40L8 -46L-4 -24Z", fill: "#8fd6e8", opacity: 0.2 });
  const carry = torso(19);
  const nods = spring(130, 11);
  const lags = spring(140, 9);

  const draw = (raw: Pose) => {
    // His own idle: down on the ground with the work on his knees, typing.
    const works = raw.act === "own";
    const open = works ? Math.min(ease(raw.k * 7), ease((1 - raw.k) * 8)) : 0;
    const p: Pose = works ? { ...raw, sit: open, act: "", look: [0.7 + 0.2 * Math.sin(raw.t * 3), 0.75], lids: Math.max(raw.lids, 0.2) } : raw;
    const body = carry(p, works ? 8 : 0);
    walk(p, body, 12);
    top.move(body.at);
    hands(works && open > 0.6 ? { ...p, act: "mail", sit: 0, t: raw.t * 4 } : p, body);
    laptop.fade(open);
    laptop.over.setAttribute("display", works ? "inline" : "none");
    laptop.under.setAttribute("display", works ? "inline" : "none");
    glow.set({ opacity: (0.16 + 0.08 * Math.sin(raw.t * 11)).toFixed(2) });
    // The mark is never mirrored.
    badge.move(`translate(9 -41) scale(${(p.face * 0.021).toFixed(4)} 0.021) translate(-250 0)`);
    head.move(`rotate(${n(nods(p.look[0] * 6 + p.look[1] * 5 - p.sway * 12 + (p.mood === "asleep" ? 17 : 0) + (p.held ? 8 * Math.sin(p.t * 10) : 0) + (p.act === "scratch" ? 7 : 0), body.dt))} 0 -45)`);
    // Pulls the laces and is gone.
    const shut = 1 - 0.86 * ease(p.hide);
    face.move(`translate(${n(3 * (1 - shut))} ${n(-66 * (1 - shut))}) scale(${shut.toFixed(3)})`);
    inside.move(turned(p, 3.4));
    inside.fade(clamp(1 - p.hide * 1.6));
    sees(p);
    says(p);
    const pull = 9 + 7 * p.hide + Math.sin(p.t * 2 + p.beat * 6) * 0.8;
    const loose = lags(-p.sway * 13 + p.walk * 4 * Math.sin(4 * Math.PI * p.beat) - (p.air ? p.rise * 5 : 0), body.dt);
    lace[0].d(`M-6 -45q${n(-2 + loose * 0.4)} ${n(pull * 0.6)} ${n(loose)} ${n(pull - Math.abs(loose) * 0.3)}`);
    lace[1].d(`M9 -45q${n(2 + loose * 0.4)} ${n(pull * 0.6)} ${n(loose)} ${n(pull - Math.abs(loose) * 0.3)}`);
    const out = p.act === "job" ? Math.sin(Math.PI * clamp(p.k * 1.2)) ** 0.3 || 0 : 0;
    ruler.fade(out > 0.05 ? 1 : 0);
    ruler.move(`translate(22 -44) rotate(${n(-14 + 10 * Math.sin(p.t * 3))}) scale(${out.toFixed(2)})`);
  };

  return {
    tall: 102, half: 30, pace: 105, stride: 1 / 40, hand: [30, -34], parkour: true, draw,
    enter(t: number, at: Spot) {
      const z = at.size;
      const low = at.ground - at.head.top;
      const high = at.ground - at.logo.top;
      // Never so high over the logo that it leaves the picture.
      const room = Math.max(24 * z, at.logo.top - 66 * z);
      const from = at.head.left + 34 * z;
      const rolled = from + 74 * z;
      const wall = Math.max(rolled + 10, at.logo.left - 34 * z);
      // The top of the logo is the round end of its dash.
      const top = mix(at.logo.left, at.logo.right, 0.4);
      const off = Math.max(top + 60 * z, at.head.right - 40 * z);
      const runs = clamp((wall - rolled) / (330 * z), 0.12, 0.8);
      const fly = (k: number, a: number, b: number, over: number) => mix(a, b, k) + 4 * over * k * (1 - k);
      const tuck = (k: number) => Math.sin(Math.PI * span(k, 0.12, 0.88)) ** 0.6 || 0;
      const roll = (k: number) => 0.5 * k + 0.5 * swing(k);
      let s = t - 0.35;
      // In from outside the picture, over in the air, and into a roll along the headline.
      if (s < 0.8) {
        const k = clamp(s / 0.8);
        return { x: mix(-60, from, k), up: fly(k, low + 30, low, 95 * z), turn: 360 * roll(k), face: 1, pose: { air: true, rise: 1 - 2 * k, tuck: tuck(k) } };
      }
      if ((s -= 0.8) < 0.42) {
        const k = s / 0.42;
        return { x: mix(from, rolled, k), up: low - Math.sin(Math.PI * k) * 12 * z, turn: 360 * roll(k), pose: { tuck: Math.sin(Math.PI * k) ** 0.4 || 0, crouch: 1 - k } };
      }
      // A run at the logo, and up over it with a flip.
      if ((s -= 0.42) < runs) return { x: mix(rolled, wall, s / runs), up: low, turn: 0, pose: { walk: 1, beat: ((s / runs) * (wall - rolled)) / 40 / z, look: [0.8, -0.6], sway: -0.3 } };
      if ((s -= runs) < 0.13) return { x: wall, up: low, pose: { crouch: ease(s / 0.13), look: [0.6, -0.9] } };
      if ((s -= 0.13) < 0.66) {
        const k = s / 0.66;
        return { x: mix(wall, top, k), up: fly(k, low, high, Math.min(105 * z, room)), turn: 360 * roll(k), pose: { air: true, rise: 1 - 2 * k, tuck: tuck(k) } };
      }
      // Stands on top of it as if that were nothing.
      if ((s -= 0.66) < 1.15) {
        const wobble = Math.exp(-s * 5) * Math.sin(s * 22) * 7;
        return { x: top, up: high, turn: wobble, pose: { crouch: Math.max(1 - s * 3.2, ease(span(s, 0.98, 1.15))), heave: Math.max(0, 1 - s * 4), act: s > 0.35 && s < 0.95 ? "wave" : "", look: [s < 0.7 ? 0.1 : 0.9, 0.5], mood: s > 0.35 ? "happy" : "calm" } };
      }
      // Off it backwards, the slow way round.
      if ((s -= 1.15) < 0.82) {
        const k = s / 0.82;
        return { x: mix(top, off, k), up: fly(k, high, low, Math.min(80 * z, room)), turn: -360 * roll(k), pose: { air: true, rise: 1 - 2 * k, tuck: tuck(k) * 0.85 } };
      }
      if ((s -= 0.82) < 0.42) return { x: off, up: low, turn: 0, pose: { crouch: s < 0.2 ? 1 - s * 4 : 0.2 + (s - 0.2) * 3.6, heave: Math.max(0, 1 - s * 5), look: [0.7, 0.8] } };
      return null;
    },
  };
}
