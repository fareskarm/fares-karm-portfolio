// The knight's horse: the one drawing the whole site shares (lib/horse.ts), small, with a
// real eye, and sure that the film was about him.

import { BRIDLE, HOLES, RUNNER, STANDING, gallop, hairOf, limb, tailOf } from "@/lib/horse";
import { INK, SUN, TEAL, clamp, clock, ease, eyes, mix, n, span, spring, swing, type Character, type Group, type Pose, type Spot } from "../rig";

const SCALE = 0.285;
const MANE = "#24508a";
const PHASE = [0.09, 0.57, 0, 0.46];

export default function horse(stage: Group): Character {
  const all = stage.group(3.2 / SCALE);
  const tail = all.fill("path", MANE);
  const far = [all.fill("path", "#081429"), all.fill("path", "#081429")];
  const trunk = all.group();
  trunk.fill("path", INK, { d: RUNNER.body });
  const neck = trunk.group();
  neck.fill("path", "#081429", { d: RUNNER.farEar });
  const mane = neck.fill("path", MANE);
  const ear = neck.group();
  ear.fill("path", INK, { d: RUNNER.ear });
  for (const part of [RUNNER.neck, RUNNER.head]) neck.fill("path", INK, { d: part });
  neck.mark("path", { d: BRIDLE, stroke: SUN, "stroke-width": 7, fill: "none" });
  const lock = neck.mark("path", { fill: MANE });
  const eye = neck.group();
  eye.move(`translate(${HOLES[0][0] - 5} ${HOLES[0][1] + 1})`);
  const sees = eyes(eye, [[0, 0]], 18, INK, INK, "#fff");
  neck.mark("circle", { cx: HOLES[1][0], cy: HOLES[1][1], r: 4, fill: "#fff", opacity: 0.8 });
  const grin = neck.mark("path", { stroke: "#fff", "stroke-width": 5, "stroke-linecap": "round", fill: "none" });
  trunk.mark("path", { d: RUNNER.cloth, fill: TEAL });
  const near = [all.fill("path", INK), all.fill("path", INK)];

  const tick = clock();
  const nods = spring(90, 12);
  const pitches = spring(160, 15);
  const tails = spring(60, 6);
  let flick = 0;

  const draw = (p: Pose) => {
    const dt = tick(p);
    // Its own idle: head down, and whatever grows at the foot of a website.
    const grazes = p.act === "own" || p.act === "sit" ? Math.min(ease(p.k * 4), ease((1 - p.k) * 5)) : 0;
    const much = p.held ? 0.9 : p.act === "trick" ? 0.25 : p.walk;
    const beat = p.held ? p.t * 2.6 : p.beat;
    const reach = Math.cos(2 * Math.PI * (beat - 0.4)) * much;
    const pitch = p.air ? -p.rise * 13 : p.act === "job" || p.act === "hop" ? -13 * Math.sin(Math.PI * p.k) : p.act === "stretch" ? 7 * Math.sin(Math.PI * p.k) : -5 * reach * much;
    const breath = 1 + Math.sin(p.t * (p.mood === "asleep" ? 1.4 : 2)) * 0.011;
    all.move(`translate(0 ${n(p.air ? 0 : -20 * SCALE * much * (0.5 - 0.5 * reach) + p.crouch * 5)}) scale(${SCALE} ${(SCALE * breath * (1 - p.crouch * 0.08)).toFixed(4)}) rotate(${n(pitches(pitch + p.sway * 8, dt))} 0 -150)`);
    [far[0], far[1], near[0], near[1]].forEach((leg, index) => {
      const fore = index % 2 === 1;
      let upper = STANDING[index] as number;
      let fold = 0;
      let open = 0;
      if (p.air && !p.held) {
        const k = (p.rise + 1) / 2;
        upper = fore ? mix(44, 26, k) : mix(10, -52, k);
        fold = fore ? mix(0.12, 0.9, k) : mix(0.75, 0.1, k);
        open = fore ? 0 : k;
      } else if (much > 0.02) {
        const g = gallop(fore, beat + PHASE[index]);
        upper = mix(upper, g.upper, much);
        fold = g.fold * much;
        open = g.open * much;
      } else if (index === 3 && (p.act === "wave" || p.act === "pose" || p.mood === "cross")) {
        // Paws the ground, or shows off a knee.
        upper = 52 + Math.sin(p.t * 8) * (p.act === "pose" ? 2 : 12);
        fold = 0.75;
      }
      leg.d(limb(fore, upper, fold, open).d);
    });
    const nod = grazes > 0 ? 62 * grazes + (grazes > 0.9 ? 4 * Math.sin(p.t * 7) : 0) : p.act === "scratch" ? 16 * Math.sin(p.t * 17) : p.mood === "asleep" ? 34 + Math.sin(p.t * 1.4) * 3 : p.hide > 0.5 ? 40 : p.air ? 4 - p.rise * 5 : much * (4 + 9 * reach) + p.look[0] * -4 + p.look[1] * 7 + p.talk * 9 + Math.sin(p.t * 1.6) * 1.4 + (p.act === "cup" || p.act === "tools" ? 12 : 0);
    const held = nods(nod + p.sway * 14 + p.heave * 9, dt);
    neck.move(`rotate(${n(p.act === "scratch" ? nod : held)} 70 -165)`);
    // An ear turns to a sound now and then.
    flick = Math.sin(p.t * 0.9) > 0.93 ? Math.sin(p.t * 26) * 14 : 0;
    ear.move(`rotate(${n(p.mood === "cross" || p.mood === "scared" ? -34 : -much * 20 + flick)} 128 -294)`);
    const wave = much > 0.05 ? 10 * much * Math.sin(2 * Math.PI * (beat * 2 + 0.1)) : 0;
    tail.d(tailOf(much, wave, tails(Math.sin(p.t * 2.4) * 14 * (1 - much) + (Math.sin(p.t * 0.7) > 0.8 ? 46 * Math.sin(p.t * 9) : 0) - p.sway * 40, dt)));
    const hair = hairOf(much, wave);
    mane.d(hair.mane);
    lock.d(hair.lock);
    sees(p);
    const smile = p.mood === "cross" ? -6 : p.mood === "happy" ? 12 : 5;
    grin.d(`M152 -219Q${n(164)} ${n(-214 + smile * 0.6 + p.talk * 10)} 178 -222`);
  };

  return {
    tall: 98, half: 46, pace: 250, stride: 1 / 118, hand: [62, -44], draw,
    enter(t: number, at: Spot) {
      const up = at.ground - at.head.top;
      const from = at.head.left - 170;
      const past = at.head.right + 60;
      const stop = at.head.right - 60 * at.size;
      // Gallops the length of the headline, brakes too late, and comes back in reverse.
      const run = span(t, 0.2, 1.7);
      if (run < 1) {
        const x = mix(from, past, run);
        return { x, up: up + (x < at.head.left - 30 ? Math.sin(Math.PI * span(x, from, at.head.left - 30)) * 26 : 0), face: 1, pose: { walk: 1, beat: t * 2.4, look: [1, 0], mood: "happy" } };
      }
      if (t < 2.5) return { x: past, up, turn: -7 * Math.sin(Math.PI * span(t, 1.7, 2.1)), pose: { mood: "scared", look: [t < 2.1 ? 1 : -0.6, 1] } };
      const back = span(t, 2.5, 4);
      if (back < 1) return { x: mix(past, stop, swing(back)), up, face: 1, pose: { walk: 0.35, beat: -t * 1.5, look: [-1, 0.1], lids: 0.3 } };
      if (t < 4.7) return { x: stop, up, pose: { act: "pose", k: clamp(t - 4), mood: "calm", look: [0.8, -0.3], lids: 0.3 } };
      return null;
    },
  };
}
