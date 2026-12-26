// Draws one design of the "page not found" page into a box, and keeps it moving. The real
// page (NotFoundPage.tsx) and the dashboard's preview both call this, so what is picked is
// what a visitor gets. The box may be shrunk (the preview is): the pointer is read in the
// scene's own measure, whatever size it is shown at.

import type { NotFoundId, NotFoundWords } from "@/content/notFound";
import "./notfound.css";
import { FIT, S, VIEW, mix, toward, type Pointer, type Stage } from "./kit";
import { SCENES } from "./scenes";

export interface NotFoundOptions {
  /** Where the button goes. */
  home?: string;
  /** The button is only shown, not followed (the dashboard's preview). */
  still?: boolean;
}

const ARROW = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>';

/** Draws `id` into `host`. What it gives back takes it away again. */
export function mountNotFound(host: HTMLElement, id: NotFoundId, words: NotFoundWords, options: NotFoundOptions = {}) {
  const root = document.createElement("div");
  root.className = "nf";
  root.dataset.nf = id;
  const svg = S("svg", { class: "nf-scene", viewBox: VIEW, preserveAspectRatio: FIT, "aria-hidden": "true" });
  const text = document.createElement("div");
  text.className = "nf-words";
  const kicker = document.createElement("p");
  kicker.className = "nf-kicker";
  kicker.textContent = "Error 404 · page not found";
  const title = document.createElement("h1");
  title.className = "nf-title";
  title.textContent = words.title;
  const line = document.createElement("p");
  line.className = "nf-line";
  line.textContent = words.line;
  const button = document.createElement("a");
  button.className = "btn btn-solid nf-home";
  button.href = options.home ?? "/";
  const named = document.createElement("span");
  named.textContent = words.button;
  button.append(named);
  button.insertAdjacentHTML("beforeend", ARROW);
  if (options.still) button.addEventListener("click", (event) => event.preventDefault());
  text.append(kicker, title, line, button);
  root.append(svg, text);
  host.append(root);

  const p: Pointer = { x: 500, y: 250, vx: 0, vy: 0, on: false, seen: false, down: false };
  // Where the pointer is on the screen. The scene's own measure is worked out on each frame,
  // because the box can move or change size under a pointer that is standing still.
  const screen = { x: 0, y: 0 };
  const toScene = (x: number, y: number) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 500, y: 250 };
    const at = new DOMPoint(x, y).matrixTransform(matrix.inverse());
    return { x: at.x, y: at.y };
  };
  const stage: Stage = {
    root,
    svg,
    button,
    p,
    where(el) {
      const box = el.getBoundingClientRect();
      return toScene(box.left + box.width / 2, box.top + box.height / 2);
    },
  };
  const play = SCENES[id](stage);

  const place = (event: PointerEvent) => {
    screen.x = event.clientX;
    screen.y = event.clientY;
    const at = toScene(screen.x, screen.y);
    // Arriving is not a movement: nothing is kicked by where the pointer came in.
    if (!p.on) {
      p.x = at.x;
      p.y = at.y;
      p.vx = p.vy = 0;
    }
    p.on = p.seen = true;
  };
  const move = (event: PointerEvent) => place(event);
  const down = (event: PointerEvent) => {
    place(event);
    const at = toScene(screen.x, screen.y);
    p.x = at.x;
    p.y = at.y;
    p.down = true;
    // The button is pressed as a button, not as part of the scene.
    if (!(event.target instanceof Node && button.contains(event.target))) play.down?.();
  };
  const up = (event: PointerEvent) => {
    if (p.down) play.up?.();
    p.down = false;
    // A finger that is lifted is gone; a mouse is still there.
    if (event.pointerType !== "mouse") p.on = false;
  };
  const leave = () => {
    if (p.down) play.up?.();
    p.down = false;
    p.on = false;
  };
  root.addEventListener("pointermove", move);
  root.addEventListener("pointerdown", down);
  root.addEventListener("pointerup", up);
  root.addEventListener("pointercancel", leave);
  root.addEventListener("pointerleave", leave);

  let frame = 0;
  let last = performance.now();
  let t = 0;
  const step = (now: number) => {
    frame = requestAnimationFrame(step);
    // A tab that was away comes back with one long frame: it is played as a short one.
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    if (dt <= 0) return;
    t += dt;
    if (p.on) {
      const at = toScene(screen.x, screen.y);
      const k = toward(30, dt);
      p.vx = mix(p.vx, (at.x - p.x) / dt, k);
      p.vy = mix(p.vy, (at.y - p.y) / dt, k);
      p.x = at.x;
      p.y = at.y;
    } else {
      p.vx = p.vy = 0;
    }
    play.tick(t, dt);
  };
  frame = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(frame);
    root.remove();
  };
}
