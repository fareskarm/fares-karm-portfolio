// The knight's horse, seen from its near side: the point on the ground under its middle is
// 0,0 and it is 190 tall at the shoulder. One drawing for every place it shows: the offline
// games, the "page not found" scene, and the knight preloader, which keeps a copy of these
// same shapes in plain JavaScript (src/preloader/engine.js is not part of the bundle, so it
// cannot import this file: a change here is made there too).

const n = (value: number) => value.toFixed(1);
const DEG = Math.PI / 180;

const spot = (x: number, y: number, r: number) => `M${n(x - r)},${n(y)}a${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0Z`;
const taper = (x1: number, y1: number, x2: number, y2: number, w1: number, w2: number, flat = false) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const far = Math.hypot(dx, dy) || 1;
  const nx = -dy / far;
  const ny = dx / far;
  const a = w1 / 2;
  const b = w2 / 2;
  const sides = `M${n(x1 + nx * a)},${n(y1 + ny * a)}L${n(x2 + nx * b)},${n(y2 + ny * b)}L${n(x2 - nx * b)},${n(y2 - ny * b)}L${n(x1 - nx * a)},${n(y1 - ny * a)}Z`;
  return flat ? sides : sides + spot(x1, y1, a) + spot(x2, y2, b);
};
const mix = (from: number, to: number, k: number) => from + (to - from) * k;
const easeIO = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
// Drawn to be looked at while it gallops: a deep chest, a waist, a round croup, a head with a
// jaw to it, and legs with some muscle on them. The same horse shows everywhere on the site.
export const RUNNER = {
  body: "M50,-205C24,-197,-18,-194,-44,-200C-68,-209,-94,-204,-107,-184C-117,-168,-117,-146,-105,-129C-95,-117,-79,-113,-62,-116C-30,-110,8,-96,44,-97C72,-98,94,-110,103,-134C109,-152,105,-176,93,-190C81,-202,66,-207,50,-205Z",
  neck: "M36,-196C56,-232,84,-268,116,-296L152,-258C134,-234,118,-204,106,-158C88,-148,58,-158,36,-196Z",
  head: "M110,-294C120,-305,138,-304,148,-294L189,-236C197,-224,198,-210,190,-203C183,-197,173,-198,168,-205L157,-219C156,-236,146,-250,130,-256L110,-266Z",
  ear: "M121,-296L128,-330L140,-292Z",
  farEar: "M110,-294L113,-322L125,-293Z",
  /** The cloth under the saddle. */
  cloth: "M-58,-203C-40,-198,-6,-196,22,-200L18,-166C-6,-160,-36,-162,-54,-168Z",
};
/**
 * One leg of the runner: its upper part `upper` degrees from straight down (forward is
 * positive), folded at the knee or hock by `fold` (0 straight, 1 all the way), and for a
 * hind leg `open` (0 to 1) is how far the hock has straightened in the push.
 */
export const limb = (fore: boolean, upper: number, fold: number, open = 0) => {
  const lower = fore ? upper - 112 * fold : upper + 28 - 16 * open + 70 * fold;
  const x = fore ? 66 : -72;
  const y = fore ? -137 : -142;
  const kx = x + (fore ? 62 : 66) * Math.sin(upper * DEG);
  const ky = y + (fore ? 62 : 66) * Math.cos(upper * DEG);
  const fx = kx + (fore ? 54 : 62) * Math.sin(lower * DEG);
  const fy = ky + (fore ? 54 : 62) * Math.cos(lower * DEG);
  // The hoof points a little ahead of the cannon when the leg is off the ground.
  const toe = lower + (fore ? 1 : -1) * 22 * fold;
  return {
    d:
      taper(x, y, kx, ky, fore ? 40 : 56, fore ? 21 : 23) +
      taper(kx, ky, fx, fy, fore ? 20 : 22, 14) +
      taper(fx, fy, fx + 18 * Math.sin(toe * DEG), fy + 18 * Math.cos(toe * DEG), 15, 24, true),
    /** Where the hoof is. */
    foot: [fx + 18 * Math.sin(toe * DEG), fy + 18 * Math.cos(toe * DEG)] as const,
  };
};
/** Where a leg is in a gallop, `at` strides in (the whole part is thrown away). */
export const gallop = (fore: boolean, at: number) => {
  const part = ((at % 1) + 1) % 1;
  const STANCE = 0.36;
  const ahead = fore ? 46 : 18;
  const behind = fore ? -40 : -58;
  if (part < STANCE) {
    // On the ground: straight, and swept back under the horse.
    const k = part / STANCE;
    return { upper: mix(ahead, behind, k), fold: 0, open: k, down: true };
  }
  // In the air: folded, and brought forward again.
  const k = (part - STANCE) / (1 - STANCE);
  return { upper: mix(behind, ahead, easeIO(k)), fold: Math.sin(Math.PI * Math.min(1, k * 1.12)) ** 0.8, open: 1 - k, down: false };
};

/** The eye and the nostril: where each is, and how large. */
export const HOLES = [
  [147, -271, 3.8],
  [187, -213, 2.2],
] as const;
/** The bridle: a band over the nose and one behind the jaw. */
export const BRIDLE = "M163,-272L181,-201M118,-292L142,-248";
/**
 * The tail: hanging at `much` 0, streaming out behind at 1. `wave` moves its end up and
 * down (the gallop), `swing` from side to side (a horse standing about).
 */
export const tailOf = (much: number, wave: number, swing = 0) => {
  const tx = mix(-128, -214, much) + swing;
  const ty = mix(-58, -176, much) + wave;
  const mx = (tx - 100) / 2 - mix(30, 4, much);
  const my = (ty - 186) / 2 - mix(4, 30, much);
  return `M-92,-200Q${n(mx - 4)},${n(my - 26 - wave * 0.4)} ${n(tx)},${n(ty)}Q${n(tx + 20)},${n(ty + 22)} ${n(tx + 34)},${n(ty + 44 - wave)}Q${n(mx + 22)},${n(my + 30)} -100,-158Z`;
};
/** The mane, three locks along the crest, and the forelock between the ears: lying at `much` 0, thrown back by the wind at 1. */
export const hairOf = (much: number, wave: number) => {
  const blow = mix(8, 40, much);
  const lift = mix(4, -14, much) + wave * 0.5;
  const locks = [
    [112, -292, 96, -272],
    [90, -270, 72, -244],
    [68, -240, 52, -208],
  ];
  return {
    mane: locks.map(([ax, ay, bx, by], index) => `M${ax},${ay}Q${n(ax - blow * 0.7)},${n(ay + lift - 6)} ${n(bx - blow - index * 5)},${n(by + lift)}Q${n(bx - 8)},${n(by - 4)} ${bx},${by}Z`).join(""),
    lock: `M118,-298Q${n(134 - blow * 0.3)},${n(-316 + lift * 0.4)} ${n(126 - blow * 0.8)},${n(-300 + lift)}Q124,-292 132,-294Z`,
  };
};
/** One rein, from the bit to a hand at x, y. The neck is turned `nod` degrees, and the bit goes with it. */
export const reinOf = (nod: number, x = -16, y = -238) => {
  const turn = nod * DEG;
  const bx = 70 + (176 - 70) * Math.cos(turn) - (-206 + 165) * Math.sin(turn);
  const by = -165 + (176 - 70) * Math.sin(turn) + (-206 + 165) * Math.cos(turn);
  return `M${n(bx)},${n(by)}Q${n((bx + x) / 2 + 24)},${n((by + y) / 2 - 1)} ${x},${y}`;
};
/** How each leg stands when the horse does: far hind, far fore, near hind, near fore. */
export const STANDING = [-10, -7, -26, 5] as const;
