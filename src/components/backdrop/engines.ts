import type { BackdropKind } from "@/content/theme";

// What can be drawn behind the page. An effect is a function that takes the canvas,
// starts listening to the mouse, and returns the function that stops it. It draws in the
// two brand colours only, and does not run while nothing is moving.

export type Engine = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => () => void;

type Rgb = [number, number, number];

const rgb = (hex: string, fallback: Rgb): Rgb => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return fallback;
  const value = parseInt(match[1], 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
};
// Read from the canvas, so a canvas on a coloured ground can be given colours of its own.
const brand = (canvas: HTMLCanvasElement) => {
  const style = getComputedStyle(canvas);
  return {
    teal: rgb(style.getPropertyValue("--brand-teal"), [63, 182, 178]),
    blue: rgb(style.getPropertyValue("--brand-blue"), [47, 111, 179]),
  };
};
const paint = (colour: Rgb, alpha: number) => `rgba(${colour[0]},${colour[1]},${colour[2]},${alpha})`;

/** A frame loop that sleeps: `step` says whether anything is still moving. */
function loop(step: (ms: number, time: number) => boolean) {
  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    frame = 0;
    const ms = Math.min(time - last, 50);
    last = time;
    if (step(ms, time)) frame = requestAnimationFrame(tick);
  };
  return {
    wake() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}

interface Hands {
  /** The mouse moved to x, y, having come dx, dy since last time. */
  move: (x: number, y: number, dx: number, dy: number) => void;
  /** A click, or a finger on a phone. */
  press: (x: number, y: number) => void;
  /** The window changed size. Also called once at the start. */
  size: () => void;
}
function listen({ move, press, size }: Hands) {
  let lastX = 0;
  let lastY = 0;
  let known = false;
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (known) move(event.clientX, event.clientY, event.clientX - lastX, event.clientY - lastY);
    known = true;
    lastX = event.clientX;
    lastY = event.clientY;
  };
  // A finger counts when it taps. Put down to scroll, it does not: every stroke of a thumb
  // down the page would otherwise set the whole screen drawing for a second or two.
  let downX = 0;
  let downY = 0;
  const onPress = (event: PointerEvent) => {
    if (event.pointerType === "mouse") return press(event.clientX, event.clientY);
    downX = event.clientX;
    downY = event.clientY;
  };
  // The browser takes a finger that scrolls away (pointercancel): only a tap is lifted here.
  const onLift = (event: PointerEvent) => {
    if (event.pointerType === "mouse") return;
    if (Math.hypot(event.clientX - downX, event.clientY - downY) < 14) press(event.clientX, event.clientY);
  };
  const onLeave = () => {
    known = false;
  };
  size();
  window.addEventListener("resize", size);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onPress, { passive: true });
  window.addEventListener("pointerup", onLift, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);
  return () => {
    window.removeEventListener("pointerup", onLift);
    window.removeEventListener("resize", size);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onPress);
    document.documentElement.removeEventListener("mouseleave", onLeave);
  };
}

/** A sharp canvas, one drawing unit per screen pixel. */
const sharp = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
};

// ---------------------------------------------------------------------------
// Rings: thin, sharp circles open out from where the mouse has been and fade; a click
// sends three, one after the other.
const rings: Engine = (canvas, ctx) => {
  const LIFE = 1700;
  const { teal, blue } = brand(canvas);
  let list: { x: number; y: number; born: number; reach: number; colour: Rgb }[] = [];
  let travelled = 0;
  let count = 0;

  const run = loop((_, time) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    list = list.filter((ring) => time - ring.born < LIFE);
    ctx.lineWidth = 1.25;
    for (const ring of list) {
      const age = (time - ring.born) / LIFE;
      if (age < 0) continue; // still waiting its turn
      ctx.strokeStyle = paint(ring.colour, (1 - age) ** 2 * 0.6);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.reach * (1 - (1 - age) ** 3), 0, Math.PI * 2);
      ctx.stroke();
    }
    return list.length > 0;
  });
  const add = (x: number, y: number, reach: number, wait = 0) => {
    list.push({ x, y, reach, born: performance.now() + wait, colour: count++ % 2 ? blue : teal });
    if (list.length > 70) list.shift();
    run.wake();
  };

  const stop = listen({
    size: () => sharp(canvas, ctx),
    move(x, y, dx, dy) {
      travelled += Math.hypot(dx, dy);
      if (travelled < 60) return;
      travelled = 0;
      add(x, y, 110);
    },
    press(x, y) {
      add(x, y, 260);
      add(x, y, 260, 150);
      add(x, y, 260, 300);
    },
  });
  return () => {
    stop();
    run.stop();
  };
};

/** A colour part of the way from one to another. */
const between = (from: Rgb, to: Rgb, share: number): Rgb => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share,
];

// ---------------------------------------------------------------------------
// Trail: a line of light follows the mouse, thick and teal where it is, thin and blue
// where it was, and gone in under a second. A click sends one ring.
const trail: Engine = (canvas, ctx) => {
  const LIFE = 700;
  const { teal, blue } = brand(canvas);
  /** `fresh` starts a new stroke: the mouse came back, or jumped. */
  let points: { x: number; y: number; born: number; fresh: boolean }[] = [];
  let pulse: { x: number; y: number; born: number } | null = null;
  let lastAt = 0;

  const run = loop((_, time) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    points = points.filter((point) => time - point.born < LIFE);
    ctx.lineCap = "round";
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1];
      const to = points[index];
      if (to.fresh) continue;
      const age = (time - to.born) / LIFE;
      ctx.strokeStyle = paint(between(teal, blue, age), (1 - age) ** 1.5 * 0.7);
      ctx.lineWidth = 1 + (1 - age) * 3.5;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    if (pulse) {
      const age = (time - pulse.born) / 900;
      if (age >= 1) pulse = null;
      else {
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = paint(teal, (1 - age) ** 2 * 0.6);
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, 180 * (1 - (1 - age) ** 3), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return points.length > 0 || pulse !== null;
  });

  const stop = listen({
    size: () => sharp(canvas, ctx),
    move(x, y, dx, dy) {
      const now = performance.now();
      points.push({ x, y, born: now, fresh: now - lastAt > 140 || Math.hypot(dx, dy) > 240 });
      lastAt = now;
      if (points.length > 160) points.shift();
      run.wake();
    },
    press(x, y) {
      pulse = { x, y, born: performance.now() };
      run.wake();
    },
  });
  return () => {
    stop();
    run.stop();
  };
};

// ---------------------------------------------------------------------------
// Spotlight: a soft pool of the brand colours sits under the mouse and drifts after it.
// A click makes it swell once.
const spotlight: Engine = (canvas, ctx) => {
  const { teal, blue } = brand(canvas);
  let x = 0;
  let y = 0;
  let toX = 0;
  let toY = 0;
  let seen = false;
  /** How far it has faded in, and how much of a click's swell is left. */
  let power = 0;
  let swell = 0;

  const run = loop((ms) => {
    const ease = Math.min(1, ms / 130);
    x += (toX - x) * ease;
    y += (toY - y) * ease;
    power += (1 - power) * Math.min(1, ms / 400);
    swell *= Math.max(0, 1 - ms / 380);
    const reach = 320 + swell * 150;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const pool = ctx.createRadialGradient(x, y, 0, x, y, reach);
    pool.addColorStop(0, paint(teal, (0.32 + swell * 0.16) * power));
    pool.addColorStop(0.45, paint(blue, 0.15 * power));
    pool.addColorStop(1, paint(blue, 0));
    ctx.fillStyle = pool;
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    return Math.abs(toX - x) + Math.abs(toY - y) > 0.5 || power < 0.99 || swell > 0.01;
  });
  const aim = (nextX: number, nextY: number) => {
    toX = nextX;
    toY = nextY;
    if (!seen) {
      seen = true;
      x = nextX;
      y = nextY;
    }
    run.wake();
  };

  const stop = listen({
    size: () => {
      sharp(canvas, ctx);
      if (seen) run.wake();
    },
    move: aim,
    press(nextX, nextY) {
      swell = 1;
      aim(nextX, nextY);
    },
  });
  return () => {
    stop();
    run.stop();
  };
};

// ---------------------------------------------------------------------------
// Dots: a quiet field of dots that grow and light up around the mouse. A click sends a
// wave through them.
const dots: Engine = (canvas, ctx) => {
  const GAP = 34;
  const REACH = 190;
  const WAVE = 1100;
  const { teal, blue } = brand(canvas);
  let x = -9999;
  let y = -9999;
  let wave: { x: number; y: number; born: number } | null = null;

  const run = loop((_, time) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const waveAge = wave ? (time - wave.born) / WAVE : 1;
    if (waveAge >= 1) wave = null;
    const front = waveAge * Math.hypot(innerWidth, innerHeight) * 0.6;
    for (let dotY = GAP / 2; dotY < innerHeight; dotY += GAP) {
      for (let dotX = GAP / 2; dotX < innerWidth; dotX += GAP) {
        let lit = Math.max(0, 1 - Math.hypot(dotX - x, dotY - y) / REACH);
        if (wave) {
          const off = Math.abs(Math.hypot(dotX - wave.x, dotY - wave.y) - front);
          lit = Math.max(lit, Math.max(0, 1 - off / 70) * (1 - waveAge));
        }
        if (lit > 0.02) {
          ctx.fillStyle = paint(between(blue, teal, lit), 0.2 + lit * 0.65);
          ctx.beginPath();
          ctx.arc(dotX, dotY, 1 + lit * 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = paint(blue, 0.2);
          ctx.fillRect(dotX - 0.75, dotY - 0.75, 1.5, 1.5);
        }
      }
    }
    return wave !== null;
  });

  const stop = listen({
    size: () => {
      sharp(canvas, ctx);
      run.wake();
    },
    move(nextX, nextY) {
      x = nextX;
      y = nextY;
      run.wake();
    },
    press(nextX, nextY) {
      wave = { x: nextX, y: nextY, born: performance.now() };
      run.wake();
    },
  });
  return () => {
    stop();
    run.stop();
  };
};

export const engines: Partial<Record<BackdropKind, Engine>> = { rings, trail, spotlight, dots };
