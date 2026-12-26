// What stands in a scene's opening until the camera reaches it: a work of his, a page, a
// curtain. Each way of opening is drawn here, on the film's one canvas.

import type { Portal, SceneCover } from "@/content/hero-scenes";

type Ink = CanvasRenderingContext2D;
type Picture = HTMLImageElement;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The rise of an arch's round head, as a part of its width. */
export const ARCH = 0.65;
/** How far the dive has gone when a cover starts to open, and when it is gone. */
const OPENS = 0.4;
const GONE = 0.82;

/** How open a cover is after `e` of the dive: 0 shut, 1 gone. A page and a lens start at once. */
export const openness = (cover: SceneCover, e: number) =>
  cover.opens === "page"
    ? clamp((e - 0.06) / (GONE - 0.06))
    : cover.opens === "iris"
      ? // A lens is shut, and answers the first turn of the wheel.
        smooth(-0.12, GONE, e) * clamp(e / 0.05)
      : smooth(OPENS, GONE, e);

/** Whether a shut cover lets nothing of the next scene through. */
export const solid = (cover: SceneCover | undefined, pictures: (Picture | null)[]) =>
  !!cover && (cover.opens === "iris" || !!pictures[0]);

/** The outline of an opening, in the scene's own points. */
export function outline(ctx: Ink, p: Portal, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (p.shape === "circle") ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2);
  else if (p.shape === "arch") {
    const head = Math.min(h, w * ARCH);
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + head);
    ctx.ellipse(x + w / 2, y + head, w / 2, head, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  } else if (r > 0.01 && typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** A picture laid over a box so that it covers it. */
function lay(ctx: Ink, img: Picture, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / k;
  const sh = h / k;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

/** A lens's blades, drawn back as it opens. */
function iris(ctx: Ink, x: number, y: number, w: number, open: number) {
  const R = w / 2;
  const cx = x + R;
  const cy = y + R;
  const BLADES = 8;
  const hole = R * 1.12 * open;
  const turn = open * 1.1;
  const corner = (k: number, r: number) => {
    const a = turn + (k / BLADES) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  };
  for (let k = 0; k < BLADES; k++) {
    // Each blade runs from its side of the hole out past the ring, and lies over the one before it.
    const [ax, ay] = corner(k, hole);
    const [bx, by] = corner(k + 1, hole);
    const [ox, oy] = corner(k + 1.6, R * 1.5);
    const [ux, uy] = corner(k - 0.2, R * 1.5);
    // Its light falls from one long edge to the other, the same with the hole shut.
    const [gx, gy] = corner(k + 0.1, R * 0.7);
    const [hx, hy] = corner(k + 1.1, R * 0.7);
    const shade = ctx.createLinearGradient(gx, gy, hx, hy);
    shade.addColorStop(0, "#262c37");
    shade.addColorStop(1, "#07090d");
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(ox, oy);
    ctx.lineTo(ux, uy);
    ctx.closePath();
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 214, 160, 0.16)";
    ctx.lineWidth = R * 0.008;
    ctx.stroke();
  }
  // The glass in front: a dark rim, and the lamp's glint on its coating.
  const glass = ctx.createRadialGradient(cx, cy, R * 0.45, cx, cy, R);
  glass.addColorStop(0, "rgba(3, 5, 9, 0)");
  glass.addColorStop(1, `rgba(3, 5, 9, ${0.75 * (1 - open)})`);
  ctx.fillStyle = glass;
  ctx.fillRect(x, y, w, w);
  const gleam = ctx.createRadialGradient(cx + R * 0.42, cy - R * 0.42, 0, cx + R * 0.42, cy - R * 0.42, R * 0.7);
  gleam.addColorStop(0, `rgba(255, 196, 120, ${0.2 * (1 - open)})`);
  gleam.addColorStop(0.4, `rgba(120, 90, 190, ${0.1 * (1 - open)})`);
  gleam.addColorStop(1, "rgba(120, 90, 190, 0)");
  ctx.fillStyle = gleam;
  ctx.fillRect(x, y, w, w);
}

/** Two halves of a curtain over a box, `gap` of the way apart: they gather as they are drawn aside. */
function curtain(ctx: Ink, img: Picture, x: number, y: number, w: number, h: number, gap: number) {
  const half = (w / 2) * (1 - gap);
  if (half < 0.5) return;
  const mid = img.naturalWidth / 2;
  ctx.drawImage(img, 0, 0, mid, img.naturalHeight, x, y, half, h);
  ctx.drawImage(img, mid, 0, mid, img.naturalHeight, x + w - half, y, half, h);
}

/** The cover of one opening, after `e` of the dive. The canvas already stands in the scene's own points. */
export function drawCover(ctx: Ink, cover: SceneCover, pictures: (Picture | null)[], p: Portal, W: number, H: number, e: number) {
  const open = openness(cover, e);
  if (open >= 1) return;
  const w = p.w * W;
  const h = (p.h ?? p.w) * H;
  const x = p.cx * W - w / 2;
  const y = p.cy * H - h / 2;
  ctx.save();
  outline(ctx, p, x, y, w, h, (p.r ?? 0) * W);
  ctx.clip();

  if (cover.opens === "iris") {
    iris(ctx, x, y, w, open);
    ctx.restore();
    return;
  }

  // Several pictures take turns on the way in; the last of them is the one that opens.
  // A curtain is the last: it closes over the picture before it, stands shut, then opens.
  const drapes = cover.opens === "curtain" && pictures.length > 1 ? pictures[pictures.length - 1] : null;
  const turns = pictures.length - (drapes ? 2 : 1);
  const at = cover.opens === "page" ? 0 : clamp((e - 0.04) / (OPENS - 0.04 - (drapes ? 0.24 : 0))) * turns;
  const now = Math.min(pictures.length - 1, Math.floor(at));
  const img = pictures[now];
  const next = pictures[now + 1];
  if (!img) {
    ctx.restore();
    return;
  }

  if (cover.opens === "page") {
    // The page keeps its whole length and scrolls up until its foot has passed.
    const tall = Math.max(h, (w * img.naturalHeight) / img.naturalWidth);
    ctx.drawImage(img, x, y - tall * open, w, tall);
  } else if (cover.opens === "curtain" && open > 0) {
    curtain(ctx, drapes ?? img, x, y, w, h, open);
  } else if (cover.opens === "flip" && open > 0) {
    // A card turned on its own middle, until it stands edge on.
    const thin = Math.cos((open * Math.PI) / 2);
    ctx.translate(x + w / 2, 0);
    ctx.scale(thin, 1);
    lay(ctx, img, -w / 2, y, w, h);
    ctx.fillStyle = `rgba(5, 8, 15, ${0.55 * open})`;
    ctx.fillRect(-w / 2, y, w, h);
  } else if (cover.opens === "threads" && open > 0) {
    // Undone thread by thread, from one side to the other. Nothing moves out of its place.
    const THREADS = 150;
    for (let k = 0; k < THREADS; k++) {
      const turn = ((k * 61) % THREADS) / THREADS;
      ctx.globalAlpha = 1 - smooth(turn * 0.45, turn * 0.45 + 0.55, open);
      if (ctx.globalAlpha <= 0) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + (k * w) / THREADS, y, w / THREADS + 0.3, h);
      ctx.clip();
      lay(ctx, img, x, y, w, h);
      ctx.restore();
    }
  } else {
    if (cover.opens === "fade") ctx.globalAlpha = 1 - open;
    lay(ctx, img, x, y, w, h);
    const change = smooth(0.62, 1, at - now);
    if (next && next !== drapes && change > 0) {
      ctx.globalAlpha *= change;
      lay(ctx, next, x, y, w, h);
      ctx.globalAlpha = 1;
    }
    if (drapes) curtain(ctx, drapes, x, y, w, h, 1 - smooth(turns ? 0.18 : 0.04, OPENS - 0.05, e));
  }
  ctx.restore();
}
