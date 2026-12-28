// The opening on a photograph as a box that can be dragged and sized: the sums behind the
// yellow box of the hero's studio.

import { ARCH } from "@/components/hero/covers";
import type { Portal } from "@/content/hero-scenes";

/** The smallest and the largest a box can be, as a part of the photograph's width or height. */
export const MIN = 0.08;
export const MAX = 0.8;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const round = (value: number) => Math.round(value * 10000) / 10000;

/** A box by its four edges, each a part of the photograph from 0 to 1. */
export interface Edges {
  l: number;
  t: number;
  r: number;
  b: number;
}
export type Grip = "move" | "nw" | "ne" | "sw" | "se";

export const edgesOf = (portal: Portal): Edges => {
  const h = portal.h ?? portal.w;
  return { l: portal.cx - portal.w / 2, r: portal.cx + portal.w / 2, t: portal.cy - h / 2, b: portal.cy + h / 2 };
};
const withEdges = (portal: Portal, { l, t, r, b }: Edges): Portal => ({
  ...portal,
  cx: round((l + r) / 2),
  cy: round((t + b) / 2),
  w: round(r - l),
  h: round(b - t),
});

/** A circle on a 16:9 photograph: its height, as a part of the picture, is this many times its width. */
const TALL = 16 / 9;
/** The largest circle about a point that stays inside the photograph, by its height. */
const roomFor = (cx: number, cy: number) => Math.min(MAX, 2 * Math.min(cy, 1 - cy, cx * TALL, (1 - cx) * TALL));
const circleAt = (portal: Portal, h: number): Portal => {
  const size = clamp(h, MIN * TALL, MAX);
  // Close to an edge the centre gives way, so the smallest circle still fits.
  const cx = clamp(portal.cx, size / TALL / 2, 1 - size / TALL / 2);
  const cy = clamp(portal.cy, size / 2, 1 - size / 2);
  return { ...portal, shape: "circle", cx: round(cx), cy: round(cy), w: round(size / TALL), h: round(size) };
};

/** The outline of a box on the photograph, as the film cuts it. */
export const outlineOf = (portal: Portal) => {
  if (portal.shape === "circle") return "50%";
  if (portal.shape !== "arch") return undefined;
  const head = Math.min(100, ((portal.w * TALL * ARCH) / (portal.h ?? portal.w)) * 100);
  return `50% 50% 0 0 / ${head}% ${head}% 0 0`;
};

/** The box with another shape, kept inside the photograph. */
export function reshaped(portal: Portal, shape: "rectangle" | "circle" | "arch"): Portal {
  if (shape === (portal.shape ?? "rectangle")) return portal;
  const h = portal.h ?? portal.w;
  if (shape === "circle") return circleAt(portal, Math.min(Math.max(h, portal.w * TALL), roomFor(portal.cx, portal.cy)));
  const { shape: _, ...rest } = portal;
  return { ...rest, ...(shape === "arch" && { shape }), h };
}

/** The box after one of its grips was pulled by (dx, dy), parts of the photograph, from where it stood. */
export function pulled(portal: Portal, from: Edges, grip: Grip, dx: number, dy: number): Portal {
  const { l, t, r, b } = from;
  if (grip === "move") {
    // The whole box, kept inside the photograph.
    const sx = clamp(dx, -l, 1 - r);
    const sy = clamp(dy, -t, 1 - b);
    return withEdges(portal, { l: l + sx, r: r + sx, t: t + sy, b: b + sy });
  }
  // A corner moves its two edges; the opposite corner stays where it is.
  const next = { ...from };
  const west = grip.includes("w");
  const north = grip.includes("n");
  if (west) next.l = clamp(l + dx, Math.max(0, r - MAX), r - MIN);
  else next.r = clamp(r + dx, l + MIN, Math.min(1, l + MAX));
  if (north) next.t = clamp(t + dy, Math.max(0, b - MAX), b - MIN);
  else next.b = clamp(b + dy, t + MIN, Math.min(1, t + MAX));
  if (portal.shape === "circle") {
    // The circle takes the size between the two ways the corner was pulled.
    const room = Math.min(MAX, (west ? r : 1 - l) * TALL, north ? b : 1 - t);
    const h = clamp(((next.r - next.l) * TALL + next.b - next.t) / 2, MIN * TALL, room);
    if (west) next.l = r - h / TALL;
    else next.r = l + h / TALL;
    if (north) next.t = b - h;
    else next.b = t + h;
  }
  return withEdges(portal, next);
}

/** The arrow keys: a hundredth each way, or, with Shift, larger and smaller about its middle. */
export function nudged(portal: Portal, x: number, y: number, sizing: boolean): Portal {
  const { l, t, r, b } = edgesOf(portal);
  if (!sizing) return pulled(portal, { l, t, r, b }, "move", x, y);
  if (portal.shape === "circle") return circleAt(portal, Math.min(b - t + (x + y) * 2, roomFor(portal.cx, portal.cy)));
  const w = clamp(r - l + x * 2, MIN, Math.min(MAX, 2 * Math.min(portal.cx, 1 - portal.cx)));
  const h = clamp(b - t + y * 2, MIN, Math.min(MAX, 2 * Math.min(portal.cy, 1 - portal.cy)));
  return withEdges(portal, { l: portal.cx - w / 2, r: portal.cx + w / 2, t: portal.cy - h / 2, b: portal.cy + h / 2 });
}
