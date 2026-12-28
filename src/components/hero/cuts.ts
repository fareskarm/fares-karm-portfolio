// The cuts: one full screen giving way to another. Each is drawn from the two screens alone,
// `a` leaving and `b` arriving, at `p` from 0 to 1, over a stage `w` by `h`. At 0 only `a`
// shows and at 1 only `b`, so any cut can stand between any two scenes. The dashboard draws
// its samples with these same functions.

import { CUTS, type Cut } from "@/content/hero-film";

type Draw = CanvasRenderingContext2D;
export type Screen = HTMLCanvasElement | HTMLImageElement | ImageBitmap;
type Cutter = (ctx: Draw, a: Screen, b: Screen, p: number, w: number, h: number) => void;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Slow, very fast, slow: for the cuts that throw the camera. */
const sharp = (p: number) => (p < 0.5 ? 16 * p ** 5 : 1 - (-2 * p + 2) ** 5 / 2);
const out = (p: number) => 1 - (1 - p) ** 3;
/** The same "random" number every time for the same seed, from 0 to 1. */
export const chance = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const full = (ctx: Draw, img: Screen, w: number, h: number) => ctx.drawImage(img, 0, 0, w, h);
/** A screen grown about its middle, and turned. */
const about = (ctx: Draw, img: Screen, w: number, h: number, k: number, turn = 0) => {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  if (turn) ctx.rotate(turn);
  ctx.scale(k, k);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
};
/** `b` cut to a shape, over what is already drawn. */
const through = (ctx: Draw, b: Screen, w: number, h: number, shape: () => void) => {
  ctx.save();
  ctx.beginPath();
  shape();
  ctx.clip();
  full(ctx, b, w, h);
  ctx.restore();
};
const wash = (ctx: Draw, w: number, h: number, colour: string, alpha: number) => {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
};

/** A very small canvas for the mosaic, kept from one frame to the next. */
let speck: HTMLCanvasElement | null = null;

const cutters: Record<Cut, Cutter> = {
  fade(ctx, a, b, p, w, h) {
    full(ctx, a, w, h);
    ctx.save();
    ctx.globalAlpha = smooth(0.1, 0.9, p);
    full(ctx, b, w, h);
    ctx.restore();
  },
  black(ctx, a, b, p, w, h) {
    full(ctx, p < 0.5 ? a : b, w, h);
    wash(ctx, w, h, "#05080f", 1 - Math.abs(p - 0.5) * 2.4 + 0.2);
  },
  flash(ctx, a, b, p, w, h) {
    // The shutter: a rush to white, and the next picture settling out of it.
    if (p < 0.4) about(ctx, a, w, h, 1 + 0.12 * (p / 0.4) ** 2);
    else about(ctx, b, w, h, 1 + 0.12 * (1 - out((p - 0.4) / 0.6)));
    wash(ctx, w, h, "#fffaf0", p < 0.4 ? (p / 0.4) ** 3 : 1 - out((p - 0.4) / 0.6));
  },
  zoom(ctx, a, b, p, w, h) {
    // Punched through: the first rushes past the camera, the second comes up from behind it.
    const e = sharp(p);
    about(ctx, b, w, h, 0.72 + 0.28 * e);
    wash(ctx, w, h, "#05080f", 0.5 * (1 - e));
    const speed = 4 * p * (1 - p);
    const COPIES = 5;
    ctx.save();
    for (let k = 0; k < COPIES; k++) {
      // Copies a little further on each time: the streak of something that passes fast.
      ctx.globalAlpha = (1 - smooth(0.32, 0.62, p)) * (k ? 0.4 / k : 1);
      if (ctx.globalAlpha > 0.004) about(ctx, a, w, h, (1 + 3 * e) * (1 + 0.05 * k * speed));
    }
    ctx.restore();
  },
  whip(ctx, a, b, p, w, h) {
    // The camera thrown sideways, with the smear of it.
    const e = sharp(p);
    const smear = 4 * e * (1 - e) * w * 0.32;
    const COPIES = 9;
    ctx.save();
    for (let k = 0; k < COPIES; k++) {
      ctx.globalAlpha = 1 / (k + 1);
      const x = -e * w + (k / (COPIES - 1) - 0.5) * smear;
      // Each reaches past its own edge, so the smear never shows the ground between them.
      ctx.drawImage(a, x, 0, w + 1, h);
      ctx.drawImage(b, x + w, 0, w + 1, h);
      if (x > 0) ctx.drawImage(a, x - w, 0, w + 1, h);
      if (x + 2 * w < w) ctx.drawImage(b, x + 2 * w - 1, 0, w + 1, h);
    }
    ctx.restore();
  },
  push(ctx, a, b, p, w, h) {
    const e = smooth(0, 1, p);
    ctx.drawImage(a, 0, -e * h * 0.35, w, h);
    wash(ctx, w, h, "#05080f", 0.55 * e);
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = h * 0.06;
    ctx.drawImage(b, 0, (1 - e) * h, w, h);
    ctx.restore();
  },
  spin(ctx, a, b, p, w, h) {
    const e = sharp(p);
    // Large enough at every angle that no corner shows the ground.
    const room = 1 + 1.1 * Math.sin(Math.PI * e);
    if (e < 0.5) about(ctx, a, w, h, room * (1 + e), e * Math.PI);
    else about(ctx, b, w, h, room * (2 - e), (e - 1) * Math.PI);
    wash(ctx, w, h, "#05080f", 0.5 * Math.sin(Math.PI * e));
  },
  iris(ctx, a, b, p, w, h) {
    full(ctx, a, w, h);
    const r = (Math.hypot(w, h) / 2) * smooth(0, 1, p);
    if (r < 0.5) return;
    through(ctx, b, w, h, () => ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2));
    ctx.save();
    ctx.globalAlpha = 1 - smooth(0.8, 1, p);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = Math.max(1, w * 0.003);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  },
  doors(ctx, a, b, p, w, h) {
    // The first picture parts down its middle, and the camera walks through.
    const e = smooth(0, 1, p);
    about(ctx, b, w, h, 1.18 - 0.18 * e);
    wash(ctx, w, h, "#05080f", 0.6 * (1 - e));
    const x = (e * w) / 2;
    for (const [from, to] of [
      [0, -x],
      [w / 2, x],
    ]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(from + to, 0, w / 2 + (from ? 1 : 0), h);
      ctx.clip();
      ctx.drawImage(a, to, 0, w, h);
      ctx.restore();
    }
  },
  wipe(ctx, a, b, p, w, h) {
    // Edge to edge on a slant, led by a thin line of light.
    full(ctx, a, w, h);
    const lean = h * 0.35;
    const x = -lean + smooth(0, 1, p) * (w + 2 * lean);
    if (p <= 0) return;
    through(ctx, b, w, h, () => {
      ctx.moveTo(-lean * 2, 0);
      ctx.lineTo(x + lean, 0);
      ctx.lineTo(x - lean, h);
      ctx.lineTo(-lean * 2, h);
      ctx.closePath();
    });
    ctx.save();
    ctx.strokeStyle = "#f5c84b";
    ctx.lineWidth = Math.max(2, w * 0.005);
    ctx.beginPath();
    ctx.moveTo(x + lean, 0);
    ctx.lineTo(x - lean, h);
    ctx.stroke();
    ctx.restore();
  },
  blinds(ctx, a, b, p, w, h) {
    full(ctx, a, w, h);
    if (p <= 0) return;
    const SLATS = 11;
    through(ctx, b, w, h, () => {
      for (let k = 0; k < SLATS; k++) {
        const open = smooth((k / SLATS) * 0.45, (k / SLATS) * 0.45 + 0.55, p);
        if (open > 0) ctx.rect((k * w) / SLATS, 0, (w / SLATS) * open + (open === 1 ? 0.6 : 0), h);
      }
    });
  },
  tiles(ctx, a, b, p, w, h) {
    full(ctx, a, w, h);
    if (p <= 0) return;
    const size = Math.max(w, h) / 10;
    const across = Math.ceil(w / size);
    const down = Math.ceil(h / size);
    through(ctx, b, w, h, () => {
      for (let x = 0; x < across; x++)
        for (let y = 0; y < down; y++) {
          // From the middle outwards, each a little out of step.
          const far = Math.hypot(x + 0.5 - across / 2, y + 0.5 - down / 2) / Math.hypot(across / 2, down / 2);
          const late = (far * 0.7 + chance(x * 31 + y * 17) * 0.3) * 0.65;
          const k = smooth(late, late + 0.35, p);
          if (k > 0) ctx.rect((x + 0.5 - k / 2) * size - 0.3, (y + 0.5 - k / 2) * size - 0.3, k * size + 0.6, k * size + 0.6);
        }
    });
  },
  pixels(ctx, a, b, p, w, h) {
    const img = p < 0.5 ? a : b;
    const size = 1 + Math.max(w, h) * 0.055 * Math.sin(Math.PI * p) ** 2;
    if (size < 2) return full(ctx, img, w, h);
    speck ??= document.createElement("canvas");
    const cw = Math.max(1, Math.ceil(w / size));
    const ch = Math.max(1, Math.ceil(h / size));
    speck.width = cw;
    speck.height = ch;
    speck.getContext("2d")!.drawImage(img, 0, 0, w / size, h / size);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(speck, 0, 0, cw * size, ch * size);
    ctx.restore();
  },
  glitch(ctx, a, b, p, w, h) {
    // A signal lost and found: the two pictures torn into bands that jump.
    const force = Math.sin(Math.PI * p);
    full(ctx, p < 0.5 ? a : b, w, h);
    if (force < 0.04) return;
    const beat = Math.floor(p * 22);
    const BANDS = 14;
    ctx.save();
    for (let k = 0; k < BANDS; k++) {
      if (chance(beat * 7 + k) > force * 0.95) continue;
      const y = chance(beat * 13 + k * 3) * h;
      const tall = (0.02 + chance(beat * 5 + k) * 0.11) * h;
      const shift = (chance(beat * 3 + k * 11) - 0.5) * w * 0.3 * force;
      const img = chance(beat * 17 + k * 5) < p ? b : a;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y, w, tall);
      ctx.clip();
      ctx.drawImage(img, shift, 0, w, h);
      ctx.globalAlpha = 0.5;
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = ["#d3222a", "#3fb6b2", "#2a62a6"][k % 3];
      ctx.fillRect(shift * 0.6, y, w, tall * 0.35);
      ctx.restore();
    }
    ctx.restore();
  },
  burn(ctx, a, b, p, w, h) {
    // The frame caught in the projector: holes with glowing edges that eat the picture.
    full(ctx, a, w, h);
    if (p <= 0) return;
    const HOLES = 16;
    const reach = Math.hypot(w, h) * 0.42;
    const holes = Array.from({ length: HOLES }, (_, k) => {
      const late = chance(k * 3 + 1) * 0.4;
      return { x: ((k % 4) + chance(k + 9)) * (w / 4), y: (Math.floor(k / 4) + chance(k * 5 + 2)) * (h / 4), r: reach * clamp((p - late) / (1 - late)) ** 1.6 };
    });
    const heat = 1 - smooth(0.75, 1, p);
    for (const { x, y, r } of holes) {
      if (r < 1) continue;
      const edge = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.18 + w * 0.012);
      edge.addColorStop(0, `rgba(20, 8, 2, ${heat})`);
      edge.addColorStop(0.45, `rgba(255, 150, 40, ${0.95 * heat})`);
      edge.addColorStop(0.7, `rgba(150, 50, 10, ${0.6 * heat})`);
      edge.addColorStop(1, "rgba(40, 12, 4, 0)");
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.18 + w * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }
    through(ctx, b, w, h, () => {
      for (const { x, y, r } of holes) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      if (p >= 1) ctx.rect(0, 0, w, h);
    });
  },
};

/** The cut that stands at one join of a film: the one picked, or, for "mix", the next in turn. */
const MIX: Cut[] = ["zoom", "whip", "iris", "burn", "doors", "glitch", "tiles", "spin", "wipe", "push", "flash", "blinds", "pixels"];
export const cutAt = (cut: Cut | "mix", at: number): Cut => (cut === "mix" ? MIX[at % MIX.length] : CUTS.includes(cut) ? cut : "fade");

/** Draws one cut. The ends are drawn plain, so a scene that stands still is never touched by one. */
export function drawCut(ctx: Draw, cut: Cut, a: Screen, b: Screen, p: number, w: number, h: number) {
  ctx.save();
  if (p <= 0) full(ctx, a, w, h);
  else if (p >= 1) full(ctx, b, w, h);
  else cutters[cut](ctx, a, b, p, w, h);
  ctx.restore();
}
