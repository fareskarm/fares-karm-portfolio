// The stories told with whole screens: a corridor of pictures, a strip of film, a deck of
// cards. Each move starts with the scene filling the screen and ends with the next one
// filling it. (The dive, which goes into the picture itself, is the film's own: film.ts.)

import type { Story } from "@/content/hero-film";
import { clamp, smooth, type Screen } from "./cuts";

type Draw = CanvasRenderingContext2D;
/** Scene j as a full screen, or nothing past either end of the film. */
export type Screens = (j: number) => Screen | null;
type Move = (ctx: Draw, screen: Screens, i: number, e: number, w: number, h: number) => void;

const NIGHT = "#05080f";

/** A box with round corners, where the browser can draw one. */
const box = (ctx: Draw, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  if (r > 0.5 && typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
};

/**
 * A screen standing in the corridor, turned on its upright: drawn in narrow slices, each at
 * its own distance. `x` and `z` place its middle; at z = 1 and facing us it fills the screen.
 */
function stand(ctx: Draw, img: Screen, w: number, h: number, x: number, z: number, yaw: number, fog: number) {
  const SLICES = Math.abs(yaw) < 0.01 ? 1 : 28;
  const iw = "naturalWidth" in img ? img.naturalWidth : img.width;
  const ih = "naturalHeight" in img ? img.naturalHeight : img.height;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  // A point of the picture, from its left edge (0) to its right (1), as seen: across, and how large.
  const seen = (u: number) => {
    const far = Math.max(0.06, z + (u - 0.5) * sin);
    return { x: w / 2 + ((x + (u - 0.5) * cos) * w) / far, k: 1 / far };
  };
  for (let n = 0; n < SLICES; n++) {
    const from = seen(n / SLICES);
    const to = seen((n + 1) / SLICES);
    if (to.x <= 0 || from.x >= w || to.x <= from.x) continue;
    const tall = (h * (from.k + to.k)) / 2;
    ctx.drawImage(img, (n / SLICES) * iw, 0, iw / SLICES, ih, from.x, (h - tall) / 2, to.x - from.x + 0.7, tall);
  }
  if (fog <= 0.003) return;
  const left = seen(0);
  const right = seen(1);
  ctx.save();
  ctx.globalAlpha = clamp(fog);
  ctx.fillStyle = NIGHT;
  ctx.beginPath();
  ctx.moveTo(left.x - 1, (h * (1 - left.k)) / 2 - 1);
  ctx.lineTo(right.x + 1, (h * (1 - right.k)) / 2 - 1);
  ctx.lineTo(right.x + 1, (h * (1 + right.k)) / 2 + 1);
  ctx.lineTo(left.x - 1, (h * (1 + left.k)) / 2 + 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const tunnel: Move = (ctx, screen, i, e, w, h) => {
  const q = e < 0.5 ? 2 * e * e : 1 - (-2 * e + 2) ** 2 / 2;
  const GAP = 1.25;
  const cam = (i + q) * GAP;
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.55);
  glow.addColorStop(0, "rgba(63, 143, 184, 0.5)");
  glow.addColorStop(1, "rgba(5, 8, 15, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  // The corridor's ribs, passing: they are what says how fast the camera goes.
  const STEP = 0.55;
  const first = Math.ceil((cam + 0.3) / STEP);
  for (let n = first + 14; n >= first; n--) {
    const z = n * STEP - cam;
    const k = 1 / z;
    ctx.strokeStyle = `rgba(91, 185, 196, ${0.42 * clamp(1 - z / 8.5) * smooth(0.3, 0.8, z)})`;
    ctx.lineWidth = Math.max(0.6, 2.2 * k);
    const rw = w * 1.75 * k;
    const rh = h * 1.5 * k;
    ctx.strokeRect((w - rw) / 2, (h - rh) / 2, rw, rh);
  }
  for (let j = i + 4; j >= i; j--) {
    const img = screen(j);
    if (!img) continue;
    const rel = j - i - q;
    const z = 1 + rel * GAP;
    if (z < 0.16) continue;
    const side = j % 2 ? 1 : -1;
    // Off the camera's line until its turn comes, and out to its side as the camera passes it.
    const off = rel >= 0 ? side * 0.86 * smooth(0, 1, rel) : side * 1.15 * smooth(0, 0.42, -rel);
    const yaw = rel >= 0 ? side * 0.5 * smooth(0, 0.8, rel) : side * 0.9 * smooth(0, 0.4, -rel);
    ctx.save();
    ctx.globalAlpha = smooth(0.16, 0.42, z);
    stand(ctx, img, w, h, off, z, yaw, clamp((z - 1) / 6.5) * 0.9);
    ctx.restore();
  }
};

const strip: Move = (ctx, screen, i, e, w, h) => {
  // The camera steps back from the strip, the strip runs on, and the camera steps in again.
  const back = smooth(0, 0.3, e) * (1 - smooth(0.7, 1, e));
  const run = smooth(0.12, 0.88, e);
  const k = 1 - 0.46 * back;
  const pitch = w * 1.045;
  const edge = h * 0.13;
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.6);
  glow.addColorStop(0, `rgba(245, 200, 75, ${0.2 * back})`);
  glow.addColorStop(1, "rgba(5, 8, 15, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.07 * back);
  ctx.scale(k, k);
  ctx.translate(-w / 2 - run * pitch, -h / 2);
  // The film itself, dark, with its row of holes along both edges.
  const from = -2 * pitch;
  const to = 3 * pitch + w;
  ctx.fillStyle = "#020306";
  ctx.fillRect(from, -edge, to - from, h + 2 * edge);
  const hole = edge * 0.42;
  const step = pitch / Math.max(3, Math.round(pitch / (hole * 2)));
  ctx.fillStyle = "rgba(243, 246, 248, 0.82)";
  ctx.beginPath();
  for (let x = from; x < to; x += step)
    for (const y of [-edge * 0.5 - hole / 2, h + edge * 0.5 - hole / 2]) {
      if (typeof ctx.roundRect === "function") ctx.roundRect(x + step / 2 - hole * 0.6, y, hole * 1.2, hole, hole * 0.22);
      else ctx.rect(x + step / 2 - hole * 0.6, y, hole * 1.2, hole);
    }
  if (back > 0.001) ctx.fill();
  for (let j = i - 1; j <= i + 2; j++) {
    // Those either side only show once the camera has stepped back.
    if ((j < i || j > i + 1) && back < 0.02) continue;
    const img = screen(j);
    if (img) ctx.drawImage(img, (j - i) * pitch, 0, w, h);
  }
  ctx.restore();
};

const cards: Move = (ctx, screen, i, e, w, h) => {
  const a = screen(i);
  const b = screen(i + 1);
  const q = smooth(0, 1, e);
  const r = Math.min(w, h) * 0.05;
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createLinearGradient(0, 0, w, h);
  glow.addColorStop(0, "rgba(91, 185, 196, 0.22)");
  glow.addColorStop(1, "rgba(42, 98, 166, 0.22)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  if (a) {
    // The card on the table leans back and dims under the one that comes over it.
    ctx.save();
    ctx.translate(w / 2, h / 2 - h * 0.05 * q);
    ctx.rotate(-0.05 * q);
    const k = 1 - 0.18 * q;
    ctx.scale(k, k);
    box(ctx, -w / 2, -h / 2, w, h, r * smooth(0, 0.15, e));
    ctx.clip();
    ctx.drawImage(a, -w / 2, -h / 2, w, h);
    ctx.fillStyle = `rgba(5, 8, 15, ${0.62 * q})`;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  if (!b || e <= 0) return;
  // Dealt from below: it comes up turned, and straightens as it lands.
  const land = 1 - (1 - e) ** 3;
  ctx.save();
  ctx.translate(w / 2 + w * 0.1 * (1 - land), h / 2 + h * 1.25 * (1 - land));
  ctx.rotate(0.2 * (1 - land));
  const k = 0.88 + 0.12 * smooth(0.45, 1, e);
  ctx.scale(k, k);
  const round = r * (1 - smooth(0.85, 1, e));
  if (e < 0.97) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = h * 0.08;
    ctx.fillStyle = NIGHT;
    box(ctx, -w / 2, -h / 2, w, h, round);
    ctx.fill();
    ctx.shadowColor = "transparent";
  }
  box(ctx, -w / 2, -h / 2, w, h, round);
  ctx.clip();
  ctx.drawImage(b, -w / 2, -h / 2, w, h);
  ctx.restore();
};

const table: Partial<Record<Story, Move>> = { tunnel, strip, cards };

/** Whether a story moves between whole screens by a move of its own. The others dive, or cut. */
export const hasMove = (story: Story) => story in table;

/** Draws a story's own move from scene i to the next, `e` of the way. */
export function drawMove(ctx: Draw, story: Story, screen: Screens, i: number, e: number, w: number, h: number) {
  ctx.save();
  table[story]?.(ctx, screen, i, e, w, h);
  ctx.restore();
}
