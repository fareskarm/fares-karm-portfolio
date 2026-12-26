import type { Effects, FallingKind } from "@/content/theme";

// What drifts down the page by itself: snow, and its seasonal and funny cousins. One canvas
// and one loop; a "kind" says how a piece is born and how it is drawn. Everything that has a
// colour takes it from the brand's own five, read from the page, so it follows Identity and
// the dark and light looks.

type Rgb = [number, number, number];
const WHITE: Rgb = [255, 255, 255];

const rgb = (text: string, fallback: Rgb): Rgb => {
  const match = /^#?([0-9a-f]{6})$/i.exec(text.trim());
  if (!match) return fallback;
  const value = parseInt(match[1], 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
};
const mix = (from: Rgb, to: Rgb, share: number): Rgb => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share,
];
const paint = (colour: Rgb, alpha: number) => `rgba(${colour[0] | 0},${colour[1] | 0},${colour[2] | 0},${alpha})`;
const rand = (from: number, to: number) => from + Math.random() * (to - from);
const one = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** The colours of the page as it is now. */
interface Inks {
  dark: boolean;
  teal: Rgb;
  blue: Rgb;
  navy: Rgb;
  yellow: Rgb;
  red: Rgb;
  fg: Rgb;
  mono: string;
}
const inksOf = (canvas: HTMLCanvasElement): Inks => {
  const style = getComputedStyle(canvas);
  const read = (name: string, fallback: Rgb) => rgb(style.getPropertyValue(name), fallback);
  return {
    dark: document.documentElement.dataset.theme !== "light",
    teal: read("--brand-teal", [63, 182, 178]),
    blue: read("--brand-blue", [47, 111, 179]),
    navy: read("--brand-navy", [12, 29, 58]),
    yellow: read("--brand-yellow", [245, 211, 58]),
    red: read("--brand-red", [227, 38, 43]),
    fg: read("--fg", [243, 246, 248]),
    mono: style.getPropertyValue("--mono-font") || "monospace",
  };
};

/** One piece in the air. */
interface Bit {
  x: number;
  y: number;
  /** 0.45 (far) to 1 (near): it scales the piece's size, speed and strength. */
  depth: number;
  size: number;
  vx: number;
  vy: number;
  /** How far it swings from side to side, how fast, and where in the swing it is. */
  sway: number;
  swing: number;
  phase: number;
  angle: number;
  spin: number;
  colour: Rgb;
  alpha: number;
  /** A second shape of the same kind (a star among the crescents), or a piece's proportions. */
  form: number;
  glyph: string;
  /** What the mouse has pushed into it, fading out. */
  pushX: number;
  pushY: number;
  /** How close the mouse is, from 0 (out of reach) to 1 (on it), eased so nothing snaps. */
  near: number;
}

/** Where the mouse is, far off the screen while it is away. */
interface Aim {
  x: number;
  y: number;
}

interface Kind {
  /** Pieces for every 100,000 square pixels of screen, at the middle amount. */
  per: number;
  /** It rises instead of falling. */
  up?: boolean;
  /**
   * How the mouse moves it: 1 (the usual) pushes it aside, less pushes it less, 0 leaves it
   * where it is, and below 0 draws it in. Each kind also answers in its own drawing.
   */
  push?: number;
  make: (bit: Bit, inks: Inks, glyphs: string[]) => void;
  /** Draws the piece at 0, 0: the loop has already moved the canvas to where it is. */
  draw: (ctx: CanvasRenderingContext2D, bit: Bit, time: number, inks: Inks, mouse: Aim) => void;
}

// A crescent is a disc with a smaller disc bitten out of its side. These are the angles at
// which the two circles cross (outer radius 1, the bite 0.8 wide and 0.45 to the right).
const BITE = { at: 0.45, wide: 0.8, outer: Math.acos(0.625), inner: Math.acos(-0.21875) };

const kinds: Record<Exclude<FallingKind, "none" | "season">, Kind> = {
  // Small soft dots, the near ones larger and quicker.
  snow: {
    per: 9,
    make(bit, inks) {
      bit.size = rand(0.9, 3.1) * bit.depth;
      bit.vy = rand(20, 50) * bit.depth;
      bit.vx = rand(-6, 6);
      bit.sway = rand(6, 22);
      bit.swing = rand(0.4, 1.1);
      // White does not show on a light page: there the flakes are a grey-blue.
      bit.colour = inks.dark ? WHITE : mix(inks.blue, inks.navy, 0.35);
      bit.alpha = (inks.dark ? rand(0.4, 0.95) : rand(0.3, 0.6)) * bit.depth;
    },
    draw(ctx, bit) {
      ctx.fillStyle = paint(bit.colour, bit.alpha);
      ctx.beginPath();
      ctx.arc(0, 0, bit.size, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  // Thin slanted streaks in the two brand colours.
  rain: {
    per: 13,
    push: 0,
    make(bit, inks) {
      bit.size = rand(12, 26) * bit.depth;
      bit.vy = rand(620, 980) * bit.depth;
      bit.vx = -bit.vy * 0.16;
      bit.sway = 0;
      bit.colour = inks.dark ? one([inks.teal, inks.blue]) : one([inks.blue, mix(inks.blue, inks.navy, 0.5)]);
      bit.alpha = rand(0.22, 0.5);
    },
    // The mouse is an umbrella: the drops that would have come through it are missing under
    // it, and the rain closes in again further down.
    draw(ctx, bit, _time, _inks, mouse) {
      const below = bit.y - mouse.y;
      let shown = 1;
      if (below > -SHELTER && below < DRY) {
        const off = Math.abs(bit.x + 0.16 * below - mouse.x) / SHELTER;
        if (off < 1) shown = Math.max((Math.max(below, 0) / DRY) ** 2, off < 0.7 ? 0 : (off - 0.7) / 0.3);
      }
      if (shown < 0.02) return;
      ctx.strokeStyle = paint(bit.colour, bit.alpha * shown);
      ctx.lineWidth = 1.2 * bit.depth;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0.16 * bit.size, -bit.size);
      ctx.stroke();
    },
  },
  // Autumn: leaves in the brand's yellow and red, and what lies between them.
  leaves: {
    per: 2.2,
    make(bit, inks) {
      bit.size = rand(8, 15) * bit.depth;
      bit.vy = rand(38, 82) * bit.depth;
      bit.vx = rand(-14, 14);
      bit.sway = rand(24, 60);
      bit.swing = rand(0.5, 1.2);
      bit.spin = rand(-1.4, 1.4);
      bit.colour = one([inks.yellow, mix(inks.yellow, inks.red, 0.45), inks.red, mix(inks.red, inks.navy, 0.3)]);
      bit.alpha = 0.55 + 0.4 * bit.depth;
    },
    draw(ctx, bit) {
      const s = bit.size;
      ctx.rotate(bit.angle);
      ctx.fillStyle = paint(bit.colour, bit.alpha);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.8, -s * 0.15, 0, s);
      ctx.quadraticCurveTo(-s * 0.8, -s * 0.15, 0, -s);
      ctx.fill();
      // Its stalk and the line down its middle.
      ctx.strokeStyle = paint(mix(bit.colour, [0, 0, 0], 0.35), bit.alpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(0, s * 1.35);
      ctx.stroke();
    },
  },
  // Spring: petals, the brand's red let down with white, turning over as they fall.
  petals: {
    per: 3,
    make(bit, inks) {
      bit.size = rand(4.5, 8.5) * bit.depth;
      bit.vy = rand(30, 64) * bit.depth;
      bit.vx = rand(-18, 6);
      bit.sway = rand(30, 70);
      bit.swing = rand(0.5, 1.1);
      bit.spin = rand(-1.6, 1.6);
      bit.form = rand(1.2, 2.6);
      bit.colour = mix(inks.red, WHITE, inks.dark ? rand(0.55, 0.82) : rand(0.3, 0.6));
      bit.alpha = 0.5 + 0.4 * bit.depth;
    },
    draw(ctx, bit, time) {
      ctx.rotate(bit.angle);
      ctx.scale(0.3 + 0.7 * Math.abs(Math.cos(time * 0.001 * bit.form + bit.phase)), 1);
      ctx.fillStyle = paint(bit.colour, bit.alpha);
      ctx.beginPath();
      ctx.ellipse(0, 0, bit.size * 0.62, bit.size, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  // Summer nights: small lights that rise and wander, each glowing and dimming in its own time.
  fireflies: {
    per: 2.4,
    up: true,
    // They come to the mouse, circle it and glow brighter there.
    push: -0.32,
    make(bit, inks) {
      bit.size = rand(1.5, 3) * bit.depth;
      bit.vy = -rand(8, 26) * bit.depth;
      bit.vx = rand(-10, 10);
      bit.sway = rand(18, 46);
      bit.swing = rand(0.3, 0.9);
      bit.form = rand(1.2, 2.8);
      bit.colour = inks.dark ? inks.yellow : mix(inks.yellow, inks.red, 0.4);
      bit.alpha = 1;
    },
    draw(ctx, bit, time, inks) {
      const lit = Math.min(1, 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * 0.001 * bit.form + bit.phase * 3)) + bit.near * 0.9);
      const reach = bit.size * (6 + bit.near * 5);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
      glow.addColorStop(0, paint(bit.colour, (inks.dark ? 0.55 : 0.4) * lit));
      glow.addColorStop(1, paint(bit.colour, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
      ctx.fillStyle = paint(inks.dark ? mix(bit.colour, WHITE, 0.5) : bit.colour, lit);
      ctx.beginPath();
      ctx.arc(0, 0, bit.size, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  // Ramadan nights: crescents and small stars in the brand's yellow, coming down slowly.
  crescents: {
    per: 2.1,
    // The sky barely moves: a crescent leans aside, and a star near the mouse swells and shines.
    push: 0.3,
    make(bit, inks) {
      bit.form = Math.random() < 0.6 ? 1 : 0;
      bit.size = (bit.form ? rand(2.5, 5.5) : rand(7, 13)) * bit.depth;
      bit.vy = rand(11, 28) * bit.depth;
      bit.vx = rand(-3, 3);
      bit.sway = rand(8, 24);
      bit.swing = rand(0.2, 0.55);
      bit.angle = bit.form ? rand(0, 1.5) : rand(-0.7, -0.15);
      bit.spin = bit.form ? rand(-0.3, 0.3) : 0;
      bit.colour = inks.dark ? inks.yellow : mix(inks.yellow, inks.navy, 0.42);
      bit.alpha = 0.45 + 0.5 * bit.depth;
    },
    draw(ctx, bit, time) {
      const s = bit.size * (1 + bit.near * (bit.form ? 1.2 : 0.15));
      ctx.rotate(bit.angle);
      ctx.beginPath();
      if (bit.form) {
        // A four-pointed star, twinkling.
        ctx.fillStyle = paint(bit.colour, Math.min(1, bit.alpha * (0.55 + 0.45 * Math.sin(time * 0.002 + bit.phase * 5)) + bit.near));
        for (let point = 0; point < 8; point++) {
          const reach = point % 2 ? s * 0.36 : s;
          const turn = (point * Math.PI) / 4;
          ctx.lineTo(Math.cos(turn) * reach, Math.sin(turn) * reach);
        }
      } else {
        ctx.fillStyle = paint(bit.colour, bit.alpha);
        ctx.arc(0, 0, s, BITE.outer, Math.PI * 2 - BITE.outer);
        ctx.arc(BITE.at * s, 0, BITE.wide * s, Math.PI * 2 - BITE.inner, BITE.inner, true);
      }
      ctx.fill();
    },
  },
  // A celebration: paper in the brand's five colours, tumbling.
  confetti: {
    per: 5,
    make(bit, inks) {
      bit.size = rand(6, 11) * bit.depth;
      bit.form = rand(1.2, 2.1);
      bit.vy = rand(85, 170) * bit.depth;
      bit.vx = rand(-20, 20);
      bit.sway = rand(20, 55);
      bit.swing = rand(0.8, 1.8);
      bit.spin = rand(-3, 3);
      bit.colour = one([inks.teal, inks.blue, inks.yellow, inks.red, inks.dark ? WHITE : inks.navy]);
      bit.alpha = 0.6 + 0.35 * bit.depth;
    },
    draw(ctx, bit, time) {
      ctx.rotate(bit.angle);
      ctx.scale(1, Math.cos(time * 0.004 * bit.swing + bit.phase));
      ctx.fillStyle = paint(bit.colour, bit.alpha);
      ctx.fillRect(-bit.size / 2, (-bit.size * bit.form) / 2, bit.size, bit.size * bit.form);
    },
  },
  // Hearts in the brand's red.
  hearts: {
    per: 2.2,
    make(bit, inks) {
      bit.size = rand(6, 12) * bit.depth;
      bit.vy = rand(28, 62) * bit.depth;
      bit.vx = rand(-6, 6);
      bit.sway = rand(16, 40);
      bit.swing = rand(0.5, 1.1);
      bit.angle = rand(-0.35, 0.35);
      bit.colour = mix(inks.red, WHITE, rand(0, 0.28));
      bit.alpha = 0.45 + 0.5 * bit.depth;
    },
    draw(ctx, bit) {
      // One the mouse comes near swells, like a beat.
      const s = bit.size * (1 + bit.near * 0.4);
      ctx.rotate(bit.angle + Math.sin(bit.phase) * 0.2);
      ctx.fillStyle = paint(bit.colour, bit.alpha);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.95);
      ctx.bezierCurveTo(-s * 1.45, -s * 0.05, -s * 0.75, -s * 1.15, 0, -s * 0.4);
      ctx.bezierCurveTo(s * 0.75, -s * 1.15, s * 1.45, -s * 0.05, 0, s * 0.95);
      ctx.fill();
    },
  },
  // Whatever was typed in the dashboard: coffee cups, cats, money.
  emoji: {
    per: 1.7,
    make(bit, _inks, glyphs) {
      bit.glyph = one(glyphs);
      bit.size = rand(17, 30) * bit.depth;
      bit.vy = rand(34, 82) * bit.depth;
      bit.vx = rand(-8, 8);
      bit.sway = rand(14, 40);
      bit.swing = rand(0.5, 1.2);
      bit.angle = rand(-0.4, 0.4);
      bit.spin = rand(-0.5, 0.5);
      bit.alpha = 0.55 + 0.45 * bit.depth;
    },
    draw(ctx, bit, _time, inks) {
      ctx.rotate(bit.angle);
      ctx.globalAlpha = bit.alpha;
      // A letter or a digit typed among the emoji is drawn in the text colour.
      ctx.fillStyle = paint(inks.fg, 1);
      ctx.font = `${bit.size * (1 + bit.near * 0.3)}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillText(bit.glyph, 0, 0);
      ctx.globalAlpha = 1;
    },
  },
  // Lines of words, set as the site's small labels are: a designer's day, coming down.
  words: {
    per: 1.15,
    push: 0,
    make(bit, inks, glyphs) {
      bit.glyph = one(glyphs);
      bit.size = rand(11.5, 15) * (0.75 + 0.25 * bit.depth);
      bit.vy = rand(16, 38) * bit.depth;
      bit.vx = 0;
      bit.sway = rand(3, 10);
      bit.swing = rand(0.2, 0.5);
      bit.angle = rand(-0.07, 0.07);
      bit.colour = Math.random() < 0.25 ? (inks.dark ? inks.teal : mix(inks.teal, inks.navy, 0.45)) : inks.fg;
      // Faint: it is texture behind the page, and only the line the mouse is on is for reading.
      bit.alpha = 0.12 + 0.2 * bit.depth;
    },
    // Near the mouse a line straightens, grows a little and lights up, so it can be read.
    draw(ctx, bit, _time, inks) {
      ctx.rotate(bit.angle * (1 - bit.near));
      const lit = inks.dark ? inks.teal : mix(inks.teal, inks.navy, 0.45);
      ctx.fillStyle = paint(mix(bit.colour, lit, bit.near), bit.alpha + (0.85 - bit.alpha) * bit.near);
      ctx.font = `600 ${bit.size * (1 + bit.near * 0.14)}px ${inks.mono}, ui-monospace, monospace`;
      ctx.fillText(bit.glyph, 0, 0);
    },
  },
};

/** Typed emoji as a list, one to an entry (a flag or a family is one, though made of several). */
const emojiOf = (text: string) => {
  const packed = text.replace(/\s+/g, "");
  if (typeof Intl.Segmenter !== "function") return [...packed];
  return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(packed)].map((part) => part.segment);
};
const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * What "By the season" shows on a day. Ramadan and the two Eids come first (read from the
 * Islamic calendar, so they move through the year by themselves), then New Year and
 * Valentine's Day, then the season it is in the northern half of the world.
 */
export function seasonKind(date = new Date()): Exclude<FallingKind, "none" | "season"> {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", day: "numeric" }).formatToParts(date);
    const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value);
    const month = part("month");
    const day = part("day");
    if (month === 9) return "crescents";
    if ((month === 10 && day <= 3) || (month === 12 && day >= 10 && day <= 13)) return "confetti";
  } catch {
    // A browser without that calendar: the season alone decides.
  }
  const month = date.getMonth();
  const day = date.getDate();
  if ((month === 11 && day === 31) || (month === 0 && day === 1)) return "confetti";
  if (month === 1 && day === 14) return "hearts";
  if (month === 11 || month <= 1) return "snow";
  if (month <= 4) return "petals";
  if (month <= 7) return "fireflies";
  return "leaves";
}

const AMOUNT = { few: 0.5, some: 1, many: 1.8 };
/** How near the mouse a piece answers it, how hard it is pushed, and how much of that push goes around the mouse. */
const REACH = 130;
const PUSH = 520;
const SWIRL = 0.45;
/** A click is a gust: how far it reaches and how hard it blows. */
const GUST = 280;
const BLOW = 760;
/** Rain: how wide the dry patch under the mouse is, and how far down it lasts. */
const SHELTER = 46;
const DRY = 240;

/**
 * Starts the falling on a canvas and returns the function that stops it. Nothing is
 * started for "none", for a list with nothing in it, or for a visitor who asked for
 * reduced motion; the caller clears the canvas.
 */
export function startFalling(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, effects: Effects, boxed = false): () => void {
  // `boxed`: the canvas fills a box of its own (the dashboard's sample), not the screen.
  const wide = () => (boxed ? canvas.clientWidth : innerWidth);
  const high = () => (boxed ? canvas.clientHeight : innerHeight);
  /** Where a pointer is, measured from the corner of what is drawn on. */
  const at = (event: PointerEvent) => {
    if (!boxed) return { x: event.clientX, y: event.clientY };
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const name = effects.falling === "season" ? seasonKind() : effects.falling;
  if (name === "none" || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const kind = kinds[name];
  const glyphs = name === "emoji" ? emojiOf(effects.fallingEmoji) : name === "words" ? linesOf(effects.fallingWords) : [""];
  if (!glyphs.length) return () => {};

  let inks = inksOf(canvas);
  let bits: Bit[] = [];
  const mouse: Aim = { x: -9999, y: -9999 };
  const push = kind.push ?? 1;
  let frame = 0;
  let pause = 0;
  let last = 0;
  // A phone draws it thirty times a second and a little less sharp: every frame of it is
  // a frame of the whole page for the browser, and the page under it has to scroll.
  const light = matchMedia("(pointer: coarse)").matches;
  /** Asks for the next drawing: the next frame, or on a phone the one after it. */
  const next = () => {
    if (frame || pause) return;
    if (!light) {
      frame = requestAnimationFrame(tick);
      return;
    }
    pause = window.setTimeout(() => {
      pause = 0;
      frame = requestAnimationFrame(tick);
    }, 18);
  };
  /** The hero film is solid and covers the screen: nothing drawn behind it would be seen. */
  let covered = false;
  const film = document.getElementById("top");

  /** A new piece, somewhere on the screen at first, and at the edge it enters by after that. */
  const born = (bit: Bit, anywhere: boolean) => {
    bit.depth = rand(0.45, 1);
    bit.phase = rand(0, Math.PI * 2);
    bit.angle = rand(0, Math.PI * 2);
    bit.spin = 0;
    bit.sway = 0;
    bit.swing = 0;
    bit.form = 0;
    bit.pushX = 0;
    bit.pushY = 0;
    bit.near = 0;
    bit.colour = WHITE;
    if (name === "emoji" || name === "words") bit.angle = 0;
    kind.make(bit, inks, glyphs);
    bit.x = rand(-40, wide() + 40);
    bit.y = anywhere ? rand(-40, high() + 40) : kind.up ? high() + rand(20, 80) : -rand(20, 80);
    return bit;
  };
  const blank = (): Bit =>
    ({ x: 0, y: 0, depth: 1, size: 1, vx: 0, vy: 0, sway: 0, swing: 0, phase: 0, angle: 0, spin: 0, colour: WHITE, alpha: 1, form: 0, glyph: "", pushX: 0, pushY: 0, near: 0 }) as Bit;

  const size = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, light ? 1.5 : 2);
    canvas.width = Math.round(wide() * ratio);
    canvas.height = Math.round(high() * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const wanted = Math.min(260, Math.max(4, Math.round(((wide() * high()) / 100000) * kind.per * AMOUNT[effects.fallingAmount])));
    while (bits.length < wanted) bits.push(born(blank(), true));
    bits.length = wanted;
  };

  const tick = (time: number) => {
    frame = 0;
    // Asleep until the film has scrolled off (`cover` below wakes it).
    if (covered) return;
    const seconds = Math.min(time - last, 50) / 1000;
    last = time;
    const ratio = canvas.width / (wide() || 1);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, wide(), high());
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fade = Math.max(0, 1 - seconds * 2.4);

    for (const bit of bits) {
      bit.phase += bit.swing * seconds;
      // A piece the mouse is stirring turns faster.
      bit.angle += bit.spin * seconds * (1 + bit.near * 4);
      const dx = bit.x + Math.sin(bit.phase) * bit.sway - mouse.x;
      const dy = bit.y - mouse.y;
      const far = Math.hypot(dx, dy);
      const close = far < REACH ? 1 - far / REACH : 0;
      bit.near += (close - bit.near) * Math.min(1, seconds * 7);
      // Pushed away from the mouse and a little around it, so a piece curls past instead of
      // bouncing off. One that is drawn in (a firefly) stops short of it and circles.
      if (push && close > 0 && far > (push < 0 ? 30 : 0.5)) {
        const force = close * PUSH * push * seconds;
        bit.pushX += (dx / far - (dy / far) * SWIRL) * force;
        bit.pushY += (dy / far + (dx / far) * SWIRL) * force;
      }
      bit.x += (bit.vx + bit.pushX) * seconds;
      bit.y += (bit.vy + bit.pushY) * seconds;
      bit.pushX *= fade;
      bit.pushY *= fade;

      const gone = kind.up ? bit.y < -90 : bit.y > high() + 90;
      if (gone) born(bit, false);
      else if (bit.x < -260) bit.x += wide() + 300;
      else if (bit.x > wide() + 260) bit.x -= wide() + 300;

      const x = bit.x + Math.sin(bit.phase) * bit.sway;
      ctx.setTransform(ratio, 0, 0, ratio, x * ratio, bit.y * ratio);
      kind.draw(ctx, bit, time, inks, mouse);
    }
    next();
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const spot = at(event);
    mouse.x = spot.x;
    mouse.y = spot.y;
  };
  const onLeave = () => {
    mouse.x = -9999;
    mouse.y = -9999;
  };
  // A click, or a tap on a phone, is a gust: what is near it is blown outward.
  const onDown = (event: PointerEvent) => {
    if (!push) return;
    const blow = BLOW * Math.max(Math.abs(push), 0.6);
    const spot = at(event);
    for (const bit of bits) {
      const dx = bit.x + Math.sin(bit.phase) * bit.sway - spot.x;
      const dy = bit.y - spot.y;
      const far = Math.hypot(dx, dy);
      if (far > GUST || far < 0.5) continue;
      bit.pushX += (dx / far) * (1 - far / GUST) * blow;
      bit.pushY += (dy / far) * (1 - far / GUST) * blow;
    }
  };
  // The dark and light looks have colours of their own: the pieces are remade in them.
  const repaint = () => {
    inks = inksOf(canvas);
    for (const bit of bits) {
      const { x, y, depth, phase } = bit;
      born(bit, true);
      Object.assign(bit, { x, y, depth, phase });
      kind.make(bit, inks, glyphs);
    }
  };
  const look = new MutationObserver(repaint);
  const cover = () => {
    const was = covered;
    covered = false;
    if (film && !boxed && !canvas.classList.contains("falling-front")) {
      const box = film.getBoundingClientRect();
      covered = box.top <= 0 && box.bottom >= innerHeight;
    }
    if (was && !covered && !frame && !pause) {
      last = performance.now();
      next();
    }
  };

  size();
  cover();
  last = performance.now();
  frame = requestAnimationFrame(tick);
  window.addEventListener("scroll", cover, { passive: true });
  window.addEventListener("resize", cover);
  window.addEventListener("resize", size);
  // A box changes size without the window doing so (the dashboard's menu opening, for one).
  const sized = boxed ? new ResizeObserver(size) : null;
  sized?.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);
  look.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(pause);
    window.removeEventListener("scroll", cover);
    window.removeEventListener("resize", cover);
    window.removeEventListener("resize", size);
    sized?.disconnect();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    document.documentElement.removeEventListener("mouseleave", onLeave);
    look.disconnect();
  };
}
