// The pieces placed on a scene: a photograph taped to a wall, a framed work, a few words.
// Each is made once as a small picture of its own, frame, light and shadow included, and the
// film then only lays that picture down where the piece stands.

import type { Frame, Ink, SceneLayer, Shape } from "@/content/hero-film";

type Draw = CanvasRenderingContext2D;

export const INK: Record<Ink, string> = { white: "#f3f6f8", yellow: "#f5c84b", teal: "#5bc4c0", blue: "#5b9bd8", navy: "#14243f" };

const RATIO: Record<Exclude<Shape, "own">, number> = { wide: 3 / 2, square: 1, tall: 2 / 3 };

/** What surrounds the picture, as parts of the piece's width: the sides and top, and the foot. */
const MOUNT: Record<Frame, [side: number, foot: number]> = {
  tape: [0.028, 0.028],
  border: [0.028, 0.028],
  pin: [0.028, 0.028],
  polaroid: [0.05, 0.17],
  wood: [0.055, 0.055],
  soft: [0, 0],
  none: [0, 0],
};
/** The clear room around a piece, as a part of its width: for its shadow, and for tape over its edge. */
const ROOM = 0.14;

export interface Sprite {
  picture: HTMLCanvasElement;
  /** How much wider the picture is than the piece it holds, and its height against its own width. */
  k: number;
  tall: number;
  /** The piece's own height against its width, without the room around it. */
  ratio: number;
}

const canvasOf = (w: number, h: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
};

/** The light on a piece as a colour to multiply it by: dim and neutral, or bright and warm. */
const lightOf = ({ light, warm }: SceneLayer) => {
  const l = light / 100;
  const w = warm / 100;
  const part = (x: number) => Math.round(255 * Math.min(1, Math.max(0, x)));
  return `rgb(${part(l * (1 + 0.1 * w))}, ${part(l * (1 - 0.04 * w))}, ${part(l * (1 - 0.34 * w))})`;
};

function words(layer: SceneLayer, font: string, width: number) {
  const lines = (layer.text ?? "").split("\n").map((line) => line.trim() || " ");
  const measure = canvasOf(1, 1).getContext("2d")!;
  measure.font = `800 100px ${font}`;
  const longest = Math.max(1, ...lines.map((line) => measure.measureText(line).width));
  const size = (width / longest) * 100;
  const leading = size * 1.08;
  const canvas = canvasOf(width, leading * lines.length + size * 0.16);
  const ctx = canvas.getContext("2d")!;
  ctx.font = `800 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK[layer.ink ?? "white"] ?? INK.white;
  lines.forEach((line, at) => ctx.fillText(line, width / 2, leading * (at + 0.5) + size * 0.08));
  return canvas;
}

/** The size a piece will have: its height against its width. A picture still on its way: none. */
function made(layer: SceneLayer, img: HTMLImageElement | null, font: string, width: number): HTMLCanvasElement | null {
  if (!layer.src) return layer.text?.trim() ? words(layer, font, width) : null;
  if (!img?.naturalWidth) return null;
  const [side, foot] = MOUNT[layer.frame] ?? MOUNT.none;
  const s = side * width;
  const inner = width - 2 * s;
  const ratio = layer.shape === "own" ? img.naturalWidth / img.naturalHeight : RATIO[layer.shape] ?? 1;
  const tall = inner / ratio;
  const canvas = canvasOf(width, tall + s + foot * width);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  if (layer.frame === "wood") {
    const wood = ctx.createLinearGradient(0, 0, width, canvas.height);
    wood.addColorStop(0, "#6a4a2e");
    wood.addColorStop(0.5, "#3d2817");
    wood.addColorStop(1, "#5a3d25");
    ctx.fillStyle = wood;
    ctx.fillRect(0, 0, width, canvas.height);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(s * 0.8, s * 0.8, inner + s * 0.4, tall + s * 0.4);
  } else if (s) {
    ctx.fillStyle = "#eeeae2";
    ctx.fillRect(0, 0, width, canvas.height);
  }
  if (layer.frame === "soft" && typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(0, 0, width, canvas.height, width * 0.06);
    ctx.clip();
  }
  // The picture covers its place, cut evenly from both sides.
  const k = Math.max(inner / img.naturalWidth, tall / img.naturalHeight);
  const sw = inner / k;
  const sh = tall / k;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, s, s, inner, tall);
  return canvas;
}

/** Makes a piece. `scale`: how many of the picture's own points a scene is wide. */
export function makeSprite(layer: SceneLayer, img: HTMLImageElement | null, font: string, scale: number): Sprite | null {
  const width = Math.round(Math.min(1200, Math.max(48, layer.w * scale)));
  const face = made(layer, img, font, width);
  if (!face) return null;

  if (layer.light < 100 || layer.warm > 0) {
    // Only where the piece is: a cut-out keeps its clear parts clear.
    const mask = canvasOf(face.width, face.height);
    mask.getContext("2d")!.drawImage(face, 0, 0);
    const ctx = face.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = lightOf(layer);
    ctx.fillRect(0, 0, face.width, face.height);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(mask, 0, 0);
  }

  const room = Math.round(width * ROOM);
  const picture = canvasOf(face.width + 2 * room, face.height + 2 * room);
  const ctx = picture.getContext("2d")!;
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = width * 0.05;
  ctx.shadowOffsetX = -width * 0.02;
  ctx.shadowOffsetY = width * 0.03;
  ctx.drawImage(face, room, room);
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  if (layer.src && layer.frame === "tape") {
    const w = Math.min(width * 0.36, face.height * 0.28);
    const h = w * 0.3;
    const dim = 0.35 + 0.65 * (layer.light / 100);
    ctx.save();
    ctx.translate(room + width / 2, room);
    ctx.rotate(-0.03);
    ctx.fillStyle = `rgba(${206 * dim}, ${160 * dim}, ${104 * dim}, 0.88)`;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  if (layer.src && layer.frame === "pin") {
    const r = width * 0.028;
    const x = room + width / 2;
    const y = room + r * 1.5;
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.arc(x - r * 0.4, y + r * 0.7, r, 0, Math.PI * 2);
    ctx.fill();
    const head = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    head.addColorStop(0, "#ffe9a6");
    head.addColorStop(1, "#d79a1e");
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return { picture, k: picture.width / face.width, tall: picture.height / picture.width, ratio: face.height / face.width };
}

/** Whether a piece moves by itself, so the film has to be drawn again and again while it shows. */
export const moves = (layer: SceneLayer) => !layer.hidden && (layer.motion === "sway" || layer.motion === "float");

/**
 * Lays one piece on its scene. The canvas stands in the scene's own points (W wide, H high).
 * `came`: how far the scene has arrived, 0 to 1. `gone`: how far the camera has left it.
 * `mx`, `my`: the mouse from the middle of the screen, -1 to 1.
 */
export function drawLayer(ctx: Draw, layer: SceneLayer, sprite: Sprite, at: number, W: number, H: number, now: number, came: number, gone: number, mx = 0, my = 0) {
  let x = layer.x * W;
  let y = layer.y * H;
  let turn = (layer.turn * Math.PI) / 180;
  let size = 1;
  let seen = 1;
  const time = now / 1000 + at * 1.7;
  if (layer.motion === "sway") turn += Math.sin(time * 1.3) * 0.035;
  else if (layer.motion === "float") {
    y += Math.sin(time * 0.9) * H * 0.009;
    turn += Math.sin(time * 0.6) * 0.012;
  } else if (layer.motion === "depth") {
    // Nearer than the scene behind it: as the camera moves in, it slides out of the way sooner.
    // The mouse moves it a little the other way, the later ones more.
    const lift = 0.006 + 0.002 * (at % 5);
    x += (layer.x - 0.5) * W * 0.35 * gone - mx * W * lift;
    y += (layer.y - 0.5) * H * 0.35 * gone - my * H * lift;
    size = 1 + 0.3 * gone;
  } else if (layer.motion === "pop") {
    // One after another as the scene arrives, each a little past its size and back.
    const late = Math.min(0.5, at * 0.07);
    const t = Math.min(1, Math.max(0, (came - late) / (1 - late)));
    if (t <= 0) return;
    size = 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
    seen = Math.min(1, t * 3);
  }
  const w = layer.w * W * sprite.k * size;
  const h = w * sprite.tall;
  const before = ctx.globalAlpha;
  ctx.save();
  ctx.globalAlpha = before * seen;
  if (layer.motion === "sway") {
    // It hangs from its top edge.
    const drop = (layer.w * W * sprite.ratio) / 2;
    ctx.translate(x, y - drop);
    ctx.rotate(turn);
    ctx.drawImage(sprite.picture, -w / 2, drop - h / 2, w, h);
  } else {
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.drawImage(sprite.picture, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
}
