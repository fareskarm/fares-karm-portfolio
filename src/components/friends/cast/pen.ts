// The pen tool: a nib that stands on its own feet. Its arms are the two handles of a curve,
// and it cannot leave a line alone until the line is right.

import { BLUE, INK, SUN, TEAL, arms, clamp, eyes, legs, mix, n, span, swing, torso, turned, type Character, type Group, type Pose, type Spot } from "../rig";

const NIB = "M0 -103C3 -84 23 -70 21 -49L13 -31H-13L-21 -49C-23 -70 -3 -84 0 -103Z";

export default function pen(stage: Group): Character {
  const body = stage.group();
  const walk = legs(body, [-6, 6], -24, INK, INK, 5.6);
  const top = body.group();
  const hands = arms(top, [[-17, -44], [17, -44]], TEAL, "#cfe0f2", 2.8, 20, 4.4);
  top.fill("path", BLUE, { d: NIB });
  top.mark("path", { d: "M0 -103C3 -84 23 -70 21 -49L13 -31H4C14 -52 10 -78 0 -103Z", fill: "#fff", opacity: 0.14 });
  top.mark("path", { d: "M0 -100V-75", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" });
  top.fill("rect", SUN, { x: -14.5, y: -33, width: 29, height: 9.5, rx: 3 });
  const front = top.group();
  const sees = eyes(front, [[-8, -60], [8, -60]], 6.8, BLUE);
  // Its mouth is the breather hole every nib has.
  const hole = front.mark("circle", { cx: 0, cy: -44, r: 3, fill: INK });
  const line = make1(stage);
  const carry = torso(24);

  const draw = (p: Pose) => {
    body.fade(p.there >= 1 ? 1 : clamp((p.there - 0.8) * 5));
    line.set({ opacity: p.there < 1 ? 1 : 0, "stroke-dashoffset": (1 - clamp(p.there / 0.8)).toFixed(3) });
    // Its own idle: up on its toes and once round, like the compass it never was.
    const spins = p.act === "own" ? swing(span(p.k, 0.15, 0.75)) * 2 : 0;
    const frame = carry(p.act === "own" ? { ...p, act: p.k > 0.12 && p.k < 0.8 ? "hop" : "", k: 0.17 } : p, p.act === "job" ? 14 * Math.sin(p.t * 7) : 0);
    walk(p, frame, 12.6);
    const about = Math.cos(2 * Math.PI * spins);
    top.move(`${frame.at} scale(${n(Math.sign(about || 1) * Math.max(0.12, Math.abs(about)))} 1)`);
    hands(p.act === "own" ? { ...p, act: "hop" } : p, frame);
    front.move(turned(p));
    sees({ ...p, lids: Math.max(p.lids, p.hide) });
    hole.set({ r: n(2.6 + p.talk * 3.4 + (p.mood === "scared" ? 2.4 : 0)), cy: n(-44 + p.talk) });
  };

  return {
    tall: 104, half: 24, pace: 115, stride: 1 / 42, hand: [28, -36], draw,
    enter(t: number, at: Spot) {
      const x = mix(at.head.left, at.head.right, 0.5);
      const up = at.ground - at.head.top;
      // Draws itself in one stroke, then checks the work.
      if (t < 2.6) return { x, up, pose: { there: clamp(swing(span(t, 0.2, 1.7)) * 0.8 + span(t, 1.8, 2.2) * 0.2), look: [0, 0.8] } };
      if (t < 3.3) return { x, up, pose: { look: [-0.9, 0.7], act: "pose" } };
      if (t < 4) return { x, up, pose: { look: [0.9, 0.7], mood: "happy" } };
      return null;
    },
  };
}

const make1 = (stage: Group) =>
  stage.mark("path", { d: `${NIB}M-13 -31V-24H13V-31M-6 -24V-2H2M6 -24V-2H14`, fill: "none", stroke: SUN, "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1, opacity: 0 });
