// What is written and drawn over the film (titles, dots, buttons, the closing card's words) as the
// dashboard's studio set it: its place, its size and its colours. Nothing here touches what was
// left as it was built.

import type { CSSProperties } from "react";
import { END_OVERS, type OverId, type OverItem } from "@/content/hero-film";
import { inkOf } from "./layers";
import styles from "./ZoomHero.module.css";

const WEIGHT = { light: 300, bold: 600, heavy: 800 };
export const onEnd = (id: OverId) => (END_OVERS as readonly string[]).includes(id);

/** What an element over the film wears: its name for the studio to find it by, and its own settings. */
export function wear(id: OverId, item: OverItem | undefined, className = "", base?: CSSProperties) {
  if (!item) return { "data-over": id, className: className || undefined, style: base };
  const { desktop, phone, ink, ink2 } = item;
  return {
    "data-over": id,
    className: `${className} ${styles.over}`,
    // The closing card shrinks to fit by itself; the rest is held inside the screen (keepIn).
    "data-moved": (desktop || phone) && !onEnd(id) ? "" : undefined,
    "data-fill": item.fill,
    "data-look": item.look,
    "data-shape": item.shape,
    "data-way": item.row ? (id === "dots" ? "row" : "column") : undefined,
    "data-bare": item.bare ? "" : undefined,
    style: {
      ...base,
      ...(desktop && { "--dx": desktop.x, "--dy": desktop.y, "--ds": desktop.size }),
      ...(phone && { "--px": phone.x, "--py": phone.y, "--ps": phone.size }),
      ...(ink && { "--ink": inkOf(ink) }),
      ...(ink2 && { "--ink-2": inkOf(ink2) }),
      ...(item.weight && { fontWeight: WEIGHT[item.weight] }),
      ...(item.caps && { textTransform: "uppercase" }),
      ...(item.align && { textAlign: item.align }),
    } as CSSProperties,
  };
}

/** Room for a caption's words once they are larger than they were built. */
export const roomFor = (items: (OverItem | undefined)[]) =>
  ({
    "--dwide": Math.max(1, ...items.map((item) => item?.desktop?.size ?? 1)),
    "--pwide": Math.max(1, ...items.map((item) => item?.phone?.size ?? 1)),
  }) as CSSProperties;

/** The box around what can be seen of an element: a title's own letters, not the line they stand on. */
export function boxOf(el: Element): DOMRect {
  if (!el.matches("h2, p, [data-over=chapter], [data-over=links]")) return el.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect();
}

/** The room left between the edge of the screen and what was moved near it, in points. */
const EDGE = 8;

/** A place picked on one screen can lie past the edge of a narrower one: what was moved is brought back inside. */
export function keepIn(stage: HTMLElement) {
  const moved = stage.querySelectorAll<HTMLElement>("[data-moved]");
  // What was put back where it was built keeps no nudge.
  for (const el of stage.querySelectorAll<HTMLElement>("[data-side]:not([data-moved])")) {
    delete el.dataset.side;
    el.style.removeProperty("--nx");
    el.style.removeProperty("--ny");
  }
  if (moved.length === 0) return;
  const screen = stage.getBoundingClientRect();
  for (const el of moved) {
    // A caption still on its way in is measured where it will stand.
    const caption = el.parentElement!;
    const { transform } = caption.style;
    const come = caption.style.getPropertyValue("--o");
    if (come) {
      caption.style.transform = "none";
      caption.style.setProperty("--o", "1");
    }
    el.style.setProperty("--nx", "0px");
    el.style.setProperty("--ny", "0px");
    const box = boxOf(el);
    const inside = (from: number, to: number, low: number, high: number) => (from < low + EDGE ? low + EDGE - from : to > high - EDGE ? high - EDGE - to : 0);
    el.style.setProperty("--nx", `${inside(box.left, box.right, screen.left, screen.right)}px`);
    el.style.setProperty("--ny", `${inside(box.top, box.bottom, screen.top, screen.bottom)}px`);
    // The names beside the dots open toward the middle of the picture.
    el.dataset.side = box.left + box.width / 2 < screen.left + screen.width / 2 ? "left" : "right";
    if (come) {
      caption.style.transform = transform;
      caption.style.setProperty("--o", come);
    }
  }
}
