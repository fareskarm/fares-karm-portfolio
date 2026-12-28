// What lies over the film: its colour, its light, its weather, and the hand that holds the
// camera. Everything here is worked out from the clock alone, so nothing has to be remembered
// from one frame to the next, and a film that asks for none of it draws none of it.

import { EFFECTS, type EffectId, type EffectSet, type Grade } from "@/content/hero-film";
import { chance, clamp } from "./cuts";

type Draw = CanvasRenderingContext2D;

/** The effects that move by themselves, so the film is drawn again and again while one is on. */
const LIVE = new Set<EffectId>(["grain", "reel", "leak", "scan", "embers", "bokeh", "snow", "rain", "fog", "handheld", "breathe"]);

/** The effects of two scenes mixed, `e` of the way from one to the other. Strengths come out from 0 to 1. */
export function mixed(a: EffectSet, b: EffectSet, e: number): EffectSet {
  const mix: EffectSet = {};
  for (const id of EFFECTS) {
    const strength = ((a[id] ?? 0) * (1 - e) + (b[id] ?? 0) * e) / 100;
    if (strength > 0.004) mix[id] = clamp(strength);
  }
  return mix;
}
export const isLive = (set: EffectSet) => Object.keys(set).some((id) => LIVE.has(id as EffectId));

/** Where the camera stands: moved, turned and stepped in, about the middle of the screen. */
export function camera(set: EffectSet, now: number, mouse: { x: number; y: number }, w: number, h: number) {
  const s = now / 1000;
  const hand = set.handheld ?? 0;
  const breath = set.breathe ?? 0;
  const lean = set.mouse ?? 0;
  if (!hand && !breath && !lean) return null;
  const small = Math.min(w, h);
  const x = hand * small * 0.014 * (Math.sin(s * 1.7) + 0.6 * Math.sin(s * 3.1 + 1) + 0.3 * Math.sin(s * 7.3)) - lean * w * 0.022 * mouse.x;
  const y = hand * small * 0.014 * (Math.sin(s * 1.3 + 2) + 0.6 * Math.sin(s * 2.7) + 0.3 * Math.sin(s * 6.1 + 3)) - lean * h * 0.022 * mouse.y;
  const turn = hand * 0.006 * (Math.sin(s * 1.1) + 0.5 * Math.sin(s * 2.9));
  // Stepped in by as much as it moves, so no edge of the picture ever shows.
  const k = 1 + hand * 0.075 + lean * 0.05 + breath * 0.045 * (1 - Math.cos(s * 0.45));
  return { x, y, turn, k };
}

const fill = (ctx: Draw, w: number, h: number, mode: GlobalCompositeOperation, colour: string | CanvasGradient, alpha: number) => {
  if (alpha <= 0.003) return;
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, w, h);
};

/** The picture's colour. `part`: how much of it (two scenes of different colour cross over). */
export function drawGrade(ctx: Draw, grade: Grade, part: number, w: number, h: number) {
  if (grade === "none" || part <= 0.003) return;
  ctx.save();
  if (grade === "cinema") {
    // Teal in the dark of the top, orange in the light of the foot.
    const tone = ctx.createLinearGradient(0, 0, 0, h);
    tone.addColorStop(0, "#0d6f86");
    tone.addColorStop(1, "#e08a3c");
    fill(ctx, w, h, "soft-light", tone, 0.75 * part);
  } else if (grade === "golden") fill(ctx, w, h, "soft-light", "#ff9460", 0.62 * part);
  else if (grade === "cool") fill(ctx, w, h, "soft-light", "#3f8fff", 0.65 * part);
  else if (grade === "night") {
    fill(ctx, w, h, "saturation", "#808080", 0.35 * part);
    fill(ctx, w, h, "multiply", "#6d8fd6", 0.8 * part);
  } else if (grade === "faded") {
    fill(ctx, w, h, "saturation", "#808080", 0.45 * part);
    fill(ctx, w, h, "lighten", "#26262e", 0.7 * part);
    fill(ctx, w, h, "soft-light", "#ffd9a0", 0.35 * part);
  } else if (grade === "mono") fill(ctx, w, h, "saturation", "#808080", part);
  else if (grade === "brand") fill(ctx, w, h, "color", "#3f8fb8", 0.8 * part);
  ctx.restore();
}

let noise: HTMLCanvasElement | null = null;
const grainTile = () => {
  if (noise) return noise;
  noise = document.createElement("canvas");
  noise.width = noise.height = 256;
  const ctx = noise.getContext("2d")!;
  const data = ctx.createImageData(256, 256);
  for (let k = 0; k < data.data.length; k += 4) {
    data.data[k] = data.data[k + 1] = data.data[k + 2] = Math.random() * 255;
    data.data[k + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return noise;
};
let lines: HTMLCanvasElement | null = null;
const lineTile = () => {
  if (lines) return lines;
  lines = document.createElement("canvas");
  lines.width = 4;
  lines.height = 4;
  const ctx = lines.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 4, 2);
  return lines;
};
let small: HTMLCanvasElement | null = null;

/** A soft round light, made once in each colour: far cheaper to lay down than to draw. */
const lights = new Map<string, HTMLCanvasElement>();
const light = (colour: string, ring = false) => {
  const key = `${colour}${ring}`;
  let made = lights.get(key);
  if (made) return made;
  made = document.createElement("canvas");
  made.width = made.height = 96;
  const ctx = made.getContext("2d")!;
  const soft = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  soft.addColorStop(0, `rgba(${colour}, ${ring ? 0.35 : 1})`);
  soft.addColorStop(ring ? 0.82 : 0.3, `rgba(${colour}, ${ring ? 0.5 : 0.45})`);
  soft.addColorStop(1, `rgba(${colour}, 0)`);
  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, 96, 96);
  lights.set(key, made);
  return made;
};
const part = (x: number) => x - Math.floor(x);

/** Everything over the picture. `few`: a phone, which gets fewer of whatever falls or rises. */
export function drawEffects(ctx: Draw, set: EffectSet, now: number, w: number, h: number, few: boolean) {
  const s = now / 1000;
  const size = Math.min(w, h);
  const many = (count: number, strength: number) => Math.round(count * (few ? 0.5 : 1) * (0.35 + 0.65 * strength));
  ctx.save();

  if (set.glow) {
    // The picture's own light, spread: a small copy of it laid back over the whole.
    small ??= document.createElement("canvas");
    small.width = 48;
    small.height = Math.max(1, Math.round((48 * h) / w));
    const tiny = small.getContext("2d")!;
    tiny.imageSmoothingQuality = "high";
    tiny.drawImage(ctx.canvas, 0, 0, small.width, small.height);
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.9 * set.glow;
    ctx.drawImage(small, 0, 0, w, h);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.6 * set.glow;
    ctx.drawImage(small, 0, 0, w, h);
  }

  if (set.fog) {
    ctx.globalCompositeOperation = "screen";
    const puff = light("150, 170, 190");
    for (let k = 0; k < 9; k++) {
      const r = size * (0.7 + chance(k) * 0.7);
      const x = part(chance(k + 20) + s * (0.008 + chance(k + 40) * 0.014)) * (w + 2 * r) - r;
      ctx.globalAlpha = 0.42 * set.fog * (0.6 + 0.4 * Math.sin(s * 0.3 + k));
      ctx.drawImage(puff, x - r, h * (0.55 + chance(k + 60) * 0.45) - r * 0.5, 2 * r, r);
    }
  }

  if (set.leak) {
    ctx.globalCompositeOperation = "screen";
    for (const [k, colour] of ["255, 130, 50", "255, 80, 110", "255, 200, 90"].entries()) {
      const r = Math.max(w, h) * (0.45 + 0.1 * Math.sin(s * 0.4 + k * 2));
      const x = w * (k === 1 ? 1.02 : 0) + w * 0.12 * Math.sin(s * (0.23 + k * 0.07) + k);
      const y = h * (0.15 + 0.35 * k) + h * 0.2 * Math.sin(s * 0.31 + k * 1.7);
      ctx.globalAlpha = set.leak * 1 * (0.6 + 0.4 * Math.sin(s * 0.7 + k * 2.3));
      ctx.drawImage(light(colour), x - r, y - r, 2 * r, 2 * r);
    }
  }

  if (set.bokeh) {
    ctx.globalCompositeOperation = "screen";
    const count = many(38, set.bokeh);
    for (let k = 0; k < count; k++) {
      const r = size * (0.02 + chance(k + 3) ** 2 * 0.075);
      const x = part(chance(k) + s * 0.006 * (chance(k + 7) - 0.5)) * w;
      const y = part(chance(k + 100) - s * (0.006 + chance(k + 9) * 0.012)) * (h + 2 * r) - r;
      ctx.globalAlpha = 1.1 * set.bokeh * (0.45 + 0.55 * Math.sin(s * (0.4 + chance(k + 11)) + k));
      if (ctx.globalAlpha > 0.01) ctx.drawImage(light(["255, 205, 120", "110, 215, 215", "130, 170, 255"][k % 3], true), x - r, y - r, 2 * r, 2 * r);
    }
  }

  if (set.embers) {
    ctx.globalCompositeOperation = "lighter";
    const spark = light("255, 140, 40");
    const count = many(150, set.embers);
    for (let k = 0; k < count; k++) {
      const life = part(chance(k) + s * (0.05 + chance(k + 5) * 0.1));
      const r = size * (0.005 + chance(k + 2) ** 2 * 0.012) * (1 - life * 0.6);
      const x = chance(k + 50) * w + Math.sin(s * (0.6 + chance(k + 8)) + k) * w * 0.03 + life * w * 0.05;
      ctx.globalAlpha = clamp(set.embers * 1.3 * Math.sin(Math.PI * life) * (0.65 + 0.35 * Math.sin(s * 9 + k * 3)));
      ctx.drawImage(spark, x - r * 2, h * (1.03 - life * 1.05) - r * 2, r * 4, r * 4);
    }
  }

  if (set.snow) {
    ctx.globalCompositeOperation = "source-over";
    const flake = light("255, 255, 255");
    const count = many(260, set.snow);
    for (let k = 0; k < count; k++) {
      const near = chance(k + 2);
      const r = size * (0.004 + near * near * 0.013);
      const x = part(chance(k) + Math.sin(s * 0.5 + k) * 0.012 + s * 0.006) * w;
      ctx.globalAlpha = 0.85 * (0.35 + 0.65 * near);
      ctx.drawImage(flake, x - r, part(chance(k + 90) + s * (0.03 + near * 0.07)) * (h + 4 * r) - 3 * r, 2 * r, 2 * r);
    }
  }

  if (set.rain) {
    ctx.globalCompositeOperation = "screen";
    ctx.strokeStyle = "rgb(190, 215, 240)";
    ctx.lineCap = "round";
    const count = many(330, set.rain);
    // Three depths, each drawn in one stroke.
    for (let depth = 0; depth < 3; depth++) {
      ctx.globalAlpha = 0.28 + 0.2 * depth;
      ctx.lineWidth = 0.9 + depth * 0.7;
      ctx.beginPath();
      for (let k = depth; k < count; k += 3) {
        const long = h * (0.03 + 0.03 * depth);
        const y = part(chance(k + 90) + s * (1.1 + depth * 0.5 + chance(k) * 0.3)) * (h + 2 * long) - long;
        const x = chance(k + Math.floor(chance(k + 90) + s * (1.1 + depth * 0.5 + chance(k) * 0.3)) * 7) * (w + h * 0.15);
        ctx.moveTo(x - y * 0.12, y);
        ctx.lineTo(x - (y + long) * 0.12, y + long);
      }
      ctx.stroke();
    }
  }

  if (set.vignette) {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    // An oval as wide and as tall as the screen.
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 2, h / 2);
    const dark = ctx.createRadialGradient(0, 0, 0.35, 0, 0, 1.25);
    dark.addColorStop(0, "rgba(3, 5, 9, 0)");
    dark.addColorStop(1, `rgba(3, 5, 9, ${0.98 * set.vignette})`);
    ctx.fillStyle = dark;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  if (set.scan) {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.34 * set.scan;
    ctx.fillStyle = ctx.createPattern(lineTile(), "repeat")!;
    ctx.fillRect(0, 0, w, h);
    // A band of brighter signal rolling down.
    const y = part(s * 0.13) * h * 1.5 - h * 0.25;
    const band = ctx.createLinearGradient(0, y, 0, y + h * 0.22);
    band.addColorStop(0, "rgba(150, 220, 230, 0)");
    band.addColorStop(0.5, "rgba(150, 220, 230, 0.35)");
    band.addColorStop(1, "rgba(150, 220, 230, 0)");
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.6 * set.scan;
    ctx.fillStyle = band;
    ctx.fillRect(0, y, w, h * 0.22);
  }

  if (set.reel) {
    // An old print: its light trembles, and scratches and specks come and go.
    const beat = Math.floor(s * 14);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.16 * set.reel * chance(beat);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ctx.fillStyle = "#f3eee2";
    for (let k = 0; k < 3; k++) {
      const slow = Math.floor(s * 1.6 + k * 0.33);
      if (chance(slow * 3 + k) > 0.55) continue;
      const x = chance(slow * 7 + k) * w + (chance(beat + k) - 0.5) * 3;
      ctx.globalAlpha = 0.34 * set.reel * (0.4 + 0.6 * chance(beat * 5 + k));
      ctx.lineWidth = 1 + chance(slow + k) * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 2, h);
      ctx.stroke();
    }
    const specks = Math.round(9 * set.reel);
    for (let k = 0; k < specks; k++) {
      ctx.globalAlpha = 0.6 * set.reel;
      ctx.fillStyle = k % 3 ? "#f3eee2" : "#05080f";
      ctx.beginPath();
      ctx.ellipse(chance(beat * 11 + k) * w, chance(beat * 13 + k * 3) * h, 1 + chance(beat + k * 7) * size * 0.004, 1 + chance(beat + k) * 1.6, chance(k + beat) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (set.grain) {
    // One sheet of noise, thrown somewhere else a dozen times a second.
    const beat = Math.floor(s * 14);
    const x = Math.floor(chance(beat) * 256);
    const y = Math.floor(chance(beat + 0.5) * 256);
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.42 * set.grain;
    ctx.fillStyle = ctx.createPattern(grainTile(), "repeat")!;
    ctx.save();
    ctx.translate(-x, -y);
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  if (set.bars) {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#020306";
    const bar = h * 0.13 * set.bars;
    ctx.fillRect(0, 0, w, bar);
    ctx.fillRect(0, h - bar, w, bar);
  }
  ctx.restore();
}
