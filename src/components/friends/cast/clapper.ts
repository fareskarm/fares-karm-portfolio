// The clapperboard: runs the set. Its mouth is the part that claps, so it cannot say a word
// without making a scene.

import { INK, PAPER, SUN, TEAL, arms, eyes, legs, mix, n, span, torso, turned, type Character, type Group, type Pose, type Spot } from "../rig";

const STRIPES = "M-20 0L-13 -10H-5L-12 0ZM-4 0L3 -10H11L4 0ZM12 0L19 -10H27L20 0Z";

export default function clapper(stage: Group): Character {
  const walk = legs(stage, [-11, 11], -25, INK, SUN, 6.4);
  const top = stage.group();
  const hands = arms(top, [[-27, -44], [27, -44]], TEAL, TEAL, 5.4, 19, 4.6);
  top.fill("rect", INK, { x: -28, y: -67, width: 56, height: 44, rx: 5 });
  top.mark("path", { d: "M-24 -34H24", stroke: "#fff", "stroke-width": 1.2, opacity: 0.45 });
  const words = top.group();
  words.mark("text", { fill: "#fff", "font-size": 6.6, "font-weight": 700, "text-anchor": "middle", "letter-spacing": 0.8 }, "SCENE 8");
  const bar = (into: Group) => {
    into.fill("rect", PAPER, { x: -28, y: -10.5, width: 56, height: 10.5, rx: 2 });
    into.mark("path", { d: STRIPES, fill: INK });
  };
  const low = top.group();
  low.move("translate(0 -67)");
  bar(low);
  const stick = top.group();
  const hinge = stick.group();
  hinge.move("translate(0 0)");
  bar(hinge);
  stick.fill("circle", SUN, { cx: -24, cy: -4.5, r: 3.6 });
  const front = top.group();
  const sees = eyes(front, [[-10, -52], [10, -52]], 7.8, INK, INK, "#fff");

  const carry = torso(25);
  let snap = 0;
  let last = 0;
  const draw = (p: Pose) => {
    const body = carry(p, p.act === "job" || p.act === "own" ? -4 : 0);
    walk(p, body, 13.8);
    // It claps for its job: up, and down hard.
    // Its own idle: three claps, to see if anybody is awake.
    const three = p.act === "own" ? Math.max(0, Math.sin(p.k * 6 * Math.PI)) ** 0.6 : 0;
    const claps = three > 0 ? three : p.act === "job" || p.act === "trick" ? (p.k < 0.45 ? p.k / 0.45 : p.k < 0.52 ? 1 - (p.k - 0.45) / 0.07 : 0) : 0;
    const want = Math.max(p.talk * 0.75, claps, p.held ? 0.5 + 0.5 * Math.sin(p.t * 22) : 0, p.air ? 0.8 : 0, p.act === "stretch" ? Math.sin(Math.PI * p.k) : 0, p.walk * 0.22 * Math.abs(Math.sin(2 * Math.PI * p.beat)), p.mood === "scared" ? 0.9 : 0, p.mood === "asleep" ? 0.12 + 0.1 * Math.sin(p.t * 2) : 0);
    const dt = Math.min(0.1, Math.max(0, p.t - last));
    last = p.t;
    snap = p.t === 0 || claps ? want : mix(snap, want, 1 - Math.exp(-dt * 30));
    top.move(body.at);
    front.move(turned(p));
    words.move(`translate(0 -26.4) scale(${p.face} 1)`);
    stick.move(`translate(0 -78) rotate(${n(-34 * snap)} -24 -4.5)`);
    hands(p.act === "own" ? { ...p, act: "hop" } : p, body);
    sees({ ...p, lids: Math.max(p.lids, p.hide) });
  };

  return {
    tall: 94, half: 32, pace: 120, stride: 1 / 46, hand: [36, -34], draw,
    enter(t: number, at: Spot) {
      const x = mix(at.head.left, at.head.right, 0.5);
      const up = at.ground - at.head.top;
      // Runs on, finds the mark, and claps the scene in.
      const run = span(t, 0.2, 1.6);
      if (run < 1) {
        const at0 = mix(-60, x, run);
        const edge = at.head.left - 26;
        const jump = at0 < edge ? span(at0, edge - 160, edge) : 1;
        return { x: at0, up: up - (1 - jump) * 46 + Math.sin(Math.PI * jump) * 38, face: 1, pose: { walk: 1, beat: t * 3, look: [1, 0] } };
      }
      const k = span(t, 1.9, 3.1);
      if (t < 3.1) return { x, up, flash: k > 0.52 && k < 0.62 ? 0.35 : 0, pose: { act: "job", k, look: [0, 0], mood: k > 0.52 ? "happy" : "calm" } };
      if (t < 3.8) return { x, up, pose: { mood: "happy", act: "wave" } };
      return null;
    },
  };
}
