// The client: somebody else's pointer in your file, with a tie on. Red, so that it is never
// taken for the visitor's own.

import { INK, RED, SUN, arms, clamp, clock, eyes, legs, mix, mouth, n, span, spring, swing, torso, turned, type Character, type Group, type Pose, type Spot } from "../rig";

const NAMES = ["Client", "Client (final)", "Client (final) v2", "Client v2 REAL", "Client LAST v7"];

export default function client(stage: Group): Character {
  const walk = legs(stage, [-9, 2], -31, INK, INK);
  const top = stage.group();
  const hands = arms(top, [[-17, -47], [7, -46]], "#b81b20", INK, 5.4, 19);
  top.line(RED, 9, { fill: RED, d: "M-18 -90L23 -52L2 -45L-9 -28Z" });
  const tie = top.group();
  tie.mark("path", { d: "M-5.2 -41L-1.6 -42.2L0 -32L-4.6 -27L-8 -32Z", fill: SUN });
  top.mark("path", { d: "M-7 -44L-2.5 -46L-1 -42.5L-5 -41Z", fill: SUN });
  const front = top.group();
  const sees = eyes(front, [[-11, -65], [3, -61]], 6.2, "#c81f24");
  const says = mouth(front, -5, -52, 9);
  const tag = top.group();
  const carry = torso(31);
  const flaps = spring(150, 9);
  const tags = spring(120, 8);
  const tick = clock();
  const plate = tag.fill("rect", RED, { height: 15, y: -7.5, rx: 4 });
  const name = tag.mark("text", { fill: "#fff", "font-size": 8.6, "font-weight": 700, "text-anchor": "middle", y: 3 });

  const draw = (p: Pose) => {
    // Its own idle: it looks at the time, and its foot has something to say about it.
    const waits = p.act === "own";
    const now: Pose = waits ? { ...p, act: "look", look: [0.7, 0.7], mood: "cross" } : p;
    const body = carry(now, p.act === "job" ? 5 : 0);
    walk(waits ? { ...now, act: "scratch" } : now, body, 15);
    top.move(body.at);
    hands(now, body);
    front.move(turned(now, 2.2));
    // The tie and the tag hang loose, and get there after it does.
    tie.move(`rotate(${n(flaps(p.sway * 46 + p.walk * 14 * Math.sin(4 * Math.PI * p.beat) + (p.air ? p.rise * -50 : 0) + (p.held ? p.sway * 40 : 0), body.dt))} -4 -42)`);
    const swings = tags(clamp(-p.sway * 30 + p.heave * 18, -40, 40), tick(p));
    sees({ ...now, lids: Math.max(p.lids, p.hide) });
    says(p);
    const word = NAMES[Math.min(p.thrown, NAMES.length - 1)];
    const wide = word.length * 4.7 + 13;
    if (name.over.textContent !== word) name.over.textContent = word;
    plate.set({ width: n(wide), x: n(-wide / 2) });
    // The tag hangs clear of the tip whichever way it faces, and is always read left to right.
    tag.move(`translate(${n(wide / 2 + 1)} -86) scale(${p.face} 1) rotate(${n(swings)})`);
  };

  return {
    tall: 100, half: 27, pace: 135, stride: 1 / 50, hand: [26, -38], shy: true, draw,
    enter(t: number, at: Spot) {
      const up = at.ground - at.head.bottom;
      const grab = at.head.right + 24 * at.size;
      const from = at.wide + 60;
      // Comes in, takes the card by its edge, drags it crooked, steps back to admire it.
      const walkIn = span(t, 0.2, 1.7);
      if (walkIn < 1) return { x: mix(from, grab, walkIn), up, face: -1, pose: { walk: 1, beat: t * 2.3, look: [1, 0] } };
      const drag = swing(span(t, 2, 2.9));
      const card: [number, number, number] = [-22 * drag, 9 * drag, -2.4 * drag];
      if (t < 2.9) return { x: grab - 22 * drag, up: up - 9 * drag, face: -1, card, pose: { walk: drag > 0 ? 0.7 : 0, beat: t * 2, act: "job", k: 0.5, look: [1, -0.2] } };
      const away = swing(span(t, 3, 3.7));
      const x = grab - 22 + 46 * away;
      if (t < 5) return { x, up: up - 9, face: -1, card, pose: { walk: away < 1 ? 0.6 : 0, beat: -t * 2, act: away < 1 ? "" : "pose", mood: t > 3.8 ? "happy" : "calm", look: [1, -0.4] } };
      // The card has opinions too: it springs back to where it was.
      const spring = t - 5;
      const left = Math.exp(-spring * 6) * Math.cos(spring * 22);
      if (t < 6.2) return { x, up: up - 9, face: -1, card: [-22 * left, 9 * left, -2.4 * left], pose: { mood: spring < 0.5 ? "scared" : "cross", look: [1, -0.4] } };
      return null;
    },
  };
}
