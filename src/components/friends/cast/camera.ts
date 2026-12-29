// The camera: all eye. It takes everybody's picture and has never been in one.

import { INK, RED, SUN, TEAL, arms, clamp, ease, eyes, legs, mix, mouth, n, torso, type Character, type Group, type Pose, type Spot } from "../rig";

const BODY = "#24406e";

export default function camera(stage: Group): Character {
  const walk = legs(stage, [-12, 12], -26, INK, TEAL, 6.4);
  const top = stage.group();
  const hands = arms(top, [[-30, -46], [30, -46]], BODY, SUN, 5.8, 19, 4.6);
  top.fill("rect", SUN, { x: -25, y: -84, width: 13, height: 9, rx: 2.5 });
  top.fill("path", BODY, { d: "M-9 -76L-5 -87Q-4 -89 -2 -89H14Q16 -89 17 -87L21 -76Z" });
  const bulb = top.mark("rect", { x: -1, y: -85.5, width: 14, height: 6, rx: 1.5, fill: "#fff" });
  top.fill("rect", BODY, { x: -32, y: -77, width: 64, height: 53, rx: 10 });
  top.mark("rect", { x: -32, y: -37, width: 64, height: 3, fill: "#fff", opacity: 0.12 });
  const rec = top.mark("circle", { cx: 25, cy: -70, r: 2.6, fill: RED });
  // The lens is a barrel: the rings behind show when it turns, or comes out to zoom.
  const rings = [0, 1, 2].map((index) => top.mark("circle", { cx: 0, cy: -55, r: 18.5, fill: index % 2 ? "#2b8f8c" : "#1d5f66" }));
  const lens = top.group();
  lens.mark("circle", { cx: 0, cy: -55, r: 18.5, fill: TEAL });
  lens.mark("circle", { cx: 0, cy: -55, r: 15.6, fill: INK });
  const carry = torso(26);
  let zoom = 0;
  const sees = eyes(lens, [[0, -55]], 13.4, "#16305a", INK, "#fff");
  const says = mouth(top, 0, -31.5, 10, "#fff");
  const star = top.group();
  star.mark("path", { d: "M0 -22L4 -5L22 0L4 5L0 22L-4 5L-22 0L-4 -5Z", fill: "#fff" });

  const draw = (p: Pose) => {
    stage.fade(p.there);
    // Its own idle: something over there is worth a picture.
    const own = p.act === "own";
    const aims = p.act === "job" || p.act === "trick" || own ? 1 : 0;
    const as: Pose = aims ? { ...p, act: "job" } : p;
    const body = carry(as, -aims * 6);
    walk(as, body, 13.8);
    top.move(body.at);
    hands(as, body);
    const to = own ? Math.min(ease(p.k * 4), ease((1 - p.k) * 5)) : aims * 0.5;
    zoom = body.dt < 0 ? to : mix(zoom, to, 1 - Math.exp(-body.dt * 12));
    // Turned the way it looks, nearer rings further along.
    const sx = p.look[0] * (3 + zoom * 8);
    const sy = p.look[1] * (2 + zoom * 5);
    rings.forEach((ring, index) => ring.set({ transform: `translate(${n((sx * index) / 3)} ${n((sy * index) / 3)})` }));
    lens.move(`translate(${n(sx)} ${n(sy)}) translate(0 -55) scale(${(1 + zoom * 0.13).toFixed(3)}) translate(0 55)`);
    // The lens closes to focus just before it fires.
    const fires = aims && p.k > 0.55 && p.k < 0.78;
    sees({ ...p, lids: Math.max(p.lids, p.hide, aims && p.k > 0.35 && !fires ? 0.38 : 0) });
    says(p);
    rec.set({ opacity: Math.sin(p.t * 4) > 0 ? 1 : 0.25 });
    bulb.set({ fill: fires ? "#fff" : "#cfe0f2" });
    star.fade(fires ? 1 : 0);
    star.move(`translate(6 -84) scale(${n(fires ? 1.1 * Math.sin(Math.PI * clamp((p.k - 0.55) / 0.23)) : 0)}) rotate(${n(p.t * 60)})`);
  };

  return {
    tall: 98, half: 36, pace: 112, stride: 1 / 46, hand: [40, -34], draw,
    enter(t: number, at: Spot) {
      const x = mix(at.head.left, at.head.right, 0.76);
      const up = at.ground - at.head.top;
      // A flash, and when the eyes are used to it, there it stands.
      const flash = t < 0.35 ? 0 : Math.exp(-(t - 0.35) * 4.2);
      if (t < 0.38) return { x, up, flash, pose: { there: 0 } };
      if (t < 1.7) return { x, up, flash: flash * 0.95, face: -1, pose: { act: "job", k: 0.8, look: [0.4, 0.2] } };
      if (t < 2.7) return { x, up, face: -1, pose: { act: "wave", mood: "happy" } };
      return null;
    },
  };
}
