// What the characters draw on the page for a moment: a pen's line under a heading, the frame
// a client selects things with, a worm's measurement, a camera's corners. Drawn over the page,
// never in it, and gone in a few seconds or at the first scroll.

import { make, n, put } from "./rig";

export type MarkKind = "underline" | "select" | "measure" | "corners";
interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function overlay(svg: SVGSVGElement) {
  let current: Element | null = null;
  let timer = 0;
  const clear = (now = false) => {
    window.clearTimeout(timer);
    const old = current;
    current = null;
    if (!old) return;
    if (now) return old.remove();
    old.classList.add("friend-mark-off");
    window.setTimeout(() => old.remove(), 320);
  };
  /** Draws round (or under) a box, in the stage's own pixels. */
  const mark = (kind: MarkKind, box: Box, still = false) => {
    clear(true);
    const g = make("g", { class: `friend-mark friend-mark-${kind}${still ? " friend-mark-still" : ""}` }, svg);
    const wide = box.right - box.left;
    const { left, right, top, bottom } = box;
    if (kind === "underline") {
      // Wrong at first, which it cannot bear, and then right.
      const y = bottom + 6;
      const wave = make("path", { class: "friend-draw", pathLength: 1, d: `M${n(left)} ${n(y + 3)}Q${n(left + wide * 0.25)} ${n(y - 9)} ${n(left + wide * 0.5)} ${n(y + 2)}T${n(right)} ${n(y - 1)}` }, g);
      const line = make("path", { class: "friend-draw friend-late", pathLength: 1, d: `M${n(left)} ${n(y)}Q${n(left + wide * 0.5)} ${n(y + 3)} ${n(right)} ${n(y)}` }, g);
      if (still) wave.remove();
      void line;
    } else if (kind === "select") {
      put(make("rect", { x: n(left - 8), y: n(top - 6), width: n(wide + 16), height: n(bottom - top + 12) }, g), {});
      for (const x of [left - 8, right + 8]) for (const y of [top - 6, bottom + 6]) make("rect", { class: "friend-grip", x: n(x - 4), y: n(y - 4), width: 8, height: 8 }, g);
    } else if (kind === "measure") {
      const y = bottom + 14;
      make("path", { class: "friend-draw", pathLength: 1, d: `M${n(left)} ${n(y)}H${n(right)}` }, g);
      make("path", { d: `M${n(left)} ${n(y - 6)}v12M${n(right)} ${n(y - 6)}v12` }, g);
      const word = `${Math.round(wide)} px`;
      make("rect", { class: "friend-plate", x: n(left + wide / 2 - 31), y: n(y - 10), width: 62, height: 20, rx: 10 }, g);
      make("text", { x: n(left + wide / 2), y: n(y + 4), "text-anchor": "middle" }, g, word);
    } else {
      const a = 18;
      const [l, r, t, b] = [left - 12, right + 12, top - 10, bottom + 10];
      make("path", { d: `M${n(l)} ${n(t + a)}V${n(t)}H${n(l + a)}M${n(r - a)} ${n(t)}H${n(r)}V${n(t + a)}M${n(r)} ${n(b - a)}V${n(b)}H${n(r - a)}M${n(l + a)} ${n(b)}H${n(l)}V${n(b - a)}` }, g);
    }
    current = g;
    timer = window.setTimeout(() => clear(), 3600);
  };
  return { mark, clear };
}
