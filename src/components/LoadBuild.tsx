import { useEffect, useRef, useState } from "react";
import { isPreview } from "@/content/preview";
import { preloaderGone } from "@/lib/preloader";

// Remembered for the visit (this tab), so a reload does not play it again.
const PLAYED = "fk:built";
// A pointer's colour and the colour of the words on it: the brand's own.
const COLOURS: [string, string][] = [
  ["var(--brand-teal)", "var(--brand-navy)"],
  ["var(--brand-yellow)", "var(--brand-navy)"],
  ["var(--brand-blue)", "#fff"],
  ["var(--brand-red)", "#fff"],
  ["var(--fg)", "var(--bg)"],
];
const SPARE = ["Fares", "Branding", "UI/UX"];
const KINDS = ["frame", "type", "box", "fade"] as const;
// Drawn whole, whatever is in them: pictures, drawings and the browser's own controls.
const WHOLE = new Set(["img", "svg", "video", "canvas", "picture", "iframe", "input", "select", "textarea", "progress", "meter"]);
const SIDES = ["Top", "Right", "Bottom", "Left"] as const;

type Kind = (typeof KINDS)[number];
type Point = readonly [number, number];
type Piece = HTMLElement | SVGElement;
interface Target {
  el: Piece;
  kind: Kind;
  /** On the screen, by its box. */
  seen: boolean;
  /** Since when it could be built (0: not now): seen, and nothing around it still waiting or faded out. */
  ready: number;
  /** A pointer is on it. */
  busy: boolean;
  /** Outside the page's own run (the cookie notice, the way back up): built if it shows, never waited for. */
  extra: boolean;
  /** How many looks in a row found it level with the screen but out of sight, off to the side of a row that scrolls. */
  aside: number;
}
/** What `collect` finds: the pieces, and the hairlines that come in with what they rule off. */
interface Found {
  pieces: Map<Piece, Kind>;
  edges: Set<Piece>;
}
interface Hand {
  el: HTMLElement;
  x: number;
  y: number;
  colour: string;
  ink: string;
  /** Its own place off the screen, where it comes in from and waits while there is nothing to build. */
  home: Point;
  away: boolean;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const out = (t: number) => 1 - (1 - t) ** 3;
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** A point kept on the screen, for a pointer whose piece runs off it. */
const within = (x: number, y: number): Point => [clamp(x, 4, innerWidth - 14), clamp(y, 4, innerHeight - 14)];

/** Whether this visit gets the build: not with reduced motion, and once a visit. */
function plays() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (isPreview()) return true;
  try {
    return !sessionStorage.getItem(PLAYED);
  } catch {
    return true;
  }
}

/** Whether a colour paints nothing. */
const clear = (colour: string) => colour === "transparent" || /,\s*0\)$/.test(colour);

/**
 * Sorts one element of the page, and what is in it, into pieces to build:
 * - a picture or a drawing is dragged out as a box;
 * - anything painted (a fill, a full border, a shadow, glass) is dragged out as a box, and
 *   if it is big enough to be a card, what is in it is then built in its turn;
 * - a run of words is typed;
 * - a painted layer with no words that is there only for the eye comes in by itself, once
 *   what it sits in is there;
 * - anything else is only a wrapper, and it is its children that are sorted. A wrapper that
 *   draws a hairline (a rule over a row, the line over a section) keeps it back until the
 *   first thing in it is built.
 * Only what cannot be seen at all is left alone.
 */
function sort(el: Piece, { pieces: found, edges }: Found) {
  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.05) return;
  const rect = el.getBoundingClientRect();
  const sized = rect.width >= 2 && rect.height >= 2;
  if (WHOLE.has(el.tagName.toLowerCase())) {
    if (rect.width >= 12 && rect.height >= 12) found.set(el, "box");
    return;
  }
  const children = [...el.children].filter((child): child is Piece => child instanceof HTMLElement || child instanceof SVGElement);
  // A strip that never stops moving is one box, not a chase after each thing on it.
  const moving = children.some((child) => {
    const its = getComputedStyle(child);
    return its.animationName !== "none" && its.animationIterationCount === "infinite";
  });
  if (moving) {
    if (sized) found.set(el, "box");
    return;
  }
  const sides = SIDES.filter(
    (side) => parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none" && !clear(style[`border${side}Color`]),
  ).length;
  // Letters filled with a gradient are words, not a painted box.
  const lettered = style.backgroundClip === "text" || style.getPropertyValue("-webkit-background-clip") === "text";
  const painted =
    !lettered &&
    (!clear(style.backgroundColor) ||
      style.backgroundImage !== "none" ||
      sides >= 3 ||
      style.boxShadow !== "none" ||
      (style.backdropFilter !== "" && style.backdropFilter !== "none"));
  const worded = (el.textContent ?? "").trim() !== "";
  if (painted && !worded && el.getAttribute("aria-hidden") === "true") {
    // A sheen, a glow, a rule: nothing to drag or type, but it does not stand there before its card either.
    if (sized) found.set(el, "fade");
    return;
  }
  if (painted) {
    if (sized) found.set(el, "box");
    // A chip, a tab or a button comes whole; a card is filled in after it is drawn.
    if (rect.height <= 72) return;
  } else {
    if (worded) {
      const words = [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim());
      const inline = children.length > 0 && children.every((child) => child.tagName === "BR" || getComputedStyle(child).display === "inline");
      if (words || inline) {
        found.set(el, "type");
        return;
      }
    }
    if (sides > 0) edges.add(el);
  }
  for (const child of children) sort(child, { pieces: found, edges });
}

/**
 * Everything the pointers build, with how: what is marked `data-built`, and every piece of
 * the header, of each section after the hero and of the footer.
 */
function collect(): Found {
  const found: Found = { pieces: new Map(), edges: new Set() };
  for (const el of document.querySelectorAll<HTMLElement>("[data-built]")) {
    const kind = el.dataset.built as Kind;
    if (KINDS.includes(kind)) found.pieces.set(el, kind);
  }
  // The header's bar is marked, and so is all of the hero; the rest is sorted here.
  for (const scope of document.querySelectorAll<HTMLElement>("header [data-built], main section:not(#top), footer")) {
    // A section's own line over it is a hairline like any other.
    if (!found.pieces.has(scope) && parseFloat(getComputedStyle(scope).borderTopWidth) > 0) found.edges.add(scope);
    for (const child of scope.children) if (child instanceof HTMLElement || child instanceof SVGElement) sort(child, found);
  }
  return found;
}

/** Whether a piece could be seen if it were not waiting: nothing around it waits, is hidden or is faded out. */
function open(el: Piece) {
  // The cookie notice and the way back up say themselves when they are out.
  if (el.dataset.show === "false" || el.dataset.shown === "false") return false;
  const parent = el.parentElement;
  if (!parent || parent.closest('[data-build="wait"]')) return false;
  if (getComputedStyle(parent).visibility === "hidden") return false;
  for (let node: HTMLElement | null = parent; node && node !== document.body; node = node.parentElement)
    if (Number(getComputedStyle(node).opacity) < 0.5) return false;
  return true;
}

/** The colour of the ground in the middle of the screen: the first thing down there that is painted. */
function ground() {
  // The layer itself takes no pointer, so this looks through it at the page.
  for (let node = document.elementFromPoint(innerWidth / 2, innerHeight / 2); node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor;
    if (colour !== "transparent" && !/,\s*0\)$/.test(colour)) return colour;
  }
  return "";
}

/** The lines a piece of text is set in, as boxes on the screen. */
function linesOf(el: Piece) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines: { left: number; right: number; top: number; bottom: number }[] = [];
  for (const rect of range.getClientRects()) {
    if (rect.width < 1) continue;
    const last = lines[lines.length - 1];
    if (last && Math.abs(rect.top - last.top) < rect.height / 2) {
      last.left = Math.min(last.left, rect.left);
      last.right = Math.max(last.right, rect.right);
      last.bottom = Math.max(last.bottom, rect.bottom);
    } else lines.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
  }
  return lines;
}

/**
 * "Built live" (Effects → How the page opens): the page starts empty, and a few named
 * pointers in the brand's colours build it the way a design file is built: they drag out
 * the header, the picture and the cards, and type the titles. It stays with the visitor
 * down the page: every section is built when it is reached, scrolling down or up, and the
 * pointers wait off the screen in between.
 *
 * What is built is everything: whatever carries `data-built` ("frame" is dragged out before anything else,
 * "box" is dragged, "type" is typed, "fade" just comes in), and every piece of the header,
 * of each section after the hero and of the footer, as `sort` reads them, down to the
 * hairlines between rows. A card is drawn first and what is in it after. The cookie notice,
 * the way back up and the scroll thread are built too when they show, but nothing waits on
 * them. Only the ground itself (the backdrop) and the dashboard's preview mark are not. Each piece waits unseen for its turn (index.css,
 * "[data-build]") and is built once; the more there is waiting on the screen, the faster
 * the pointers work. A piece left waiting on the screen for a few seconds shows itself,
 * so a fast scroll never leaves a hole, and Escape shows everything at once.
 */
export default function LoadBuild({ names }: { names: string }) {
  const [on, setOn] = useState(plays);
  const coverRef = useRef<HTMLDivElement>(null);
  const spaceRef = useRef<HTMLDivElement>(null);
  // Read when the build starts: a name edited meanwhile does not start it again.
  const namesRef = useRef(names);
  useEffect(() => {
    namesRef.current = names;
  }, [names]);

  useEffect(() => {
    const cover = coverRef.current;
    const space = spaceRef.current;
    if (!on || !cover || !space) return;

    // The cover wears the ground it hides. With the light theme that matters: the hero keeps
    // its own dark ground, and a cover in the page's colour would flash light before it.
    cover.style.background = ground();

    let stopped = false;
    let leaving = false;
    /** How many pieces are waiting on the screen: the more, the faster each is built. */
    let backlog = 0;
    let ticking = 0;
    let beat = 0;
    const timers = new Set<number>();
    const touched: Piece[] = [];
    const ruled: Piece[] = [];
    const targets: Target[] = [];
    const byElement = new Map<Element, Target>();
    const hands: Hand[] = [];
    // A piece coming up from the bottom is built once it is properly in, not at its first line.
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = byElement.get(entry.target);
          if (target) target.seen = entry.isIntersecting;
        }
      },
      { rootMargin: "0px 0px -24px 0px" },
    );

    /** Puts everything back as the page has it. */
    const restore = () => {
      stopped = true;
      timers.forEach((timer) => clearTimeout(timer));
      clearInterval(ticking);
      watcher.disconnect();
      for (const el of touched) {
        delete el.dataset.build;
        el.style.clipPath = "";
      }
      for (const el of ruled) delete el.dataset.buildEdge;
      space.replaceChildren();
      delete cover.dataset.off;
    };
    const finish = () => {
      if (stopped) return;
      restore();
      setOn(false);
    };

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => {
          timers.delete(timer);
          resolve();
        }, ms);
        timers.add(timer);
      });
    const tween = (ms: number, step: (t: number) => void) =>
      new Promise<void>((resolve) => {
        const start = performance.now();
        const frame = (now: number) => {
          if (stopped) return resolve();
          const t = clamp((now - start) / ms, 0, 1);
          step(t);
          if (t < 1) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      });
    const pace = () => clamp(1 - (backlog - hands.length) / 8, 0.28, 1);

    const piece = (className: string, hand: Hand) => {
      const el = document.createElement("div");
      el.className = className;
      el.style.setProperty("--c", hand.colour);
      el.style.setProperty("--ink", hand.ink);
      space.append(el);
      return el;
    };
    const put = (hand: Hand, x: number, y: number) => {
      hand.x = x;
      hand.y = y;
      hand.el.style.translate = `${x}px ${y}px`;
    };
    /** Moves a pointer to a place that may itself be moving, as the page scrolls under it. */
    const go = (hand: Hand, to: () => Point, ms?: number) => {
      const fromX = hand.x;
      const fromY = hand.y;
      const [firstX, firstY] = to();
      const time = ms ?? clamp(Math.hypot(firstX - fromX, firstY - fromY) * 0.7, 150, 480) * pace();
      return tween(time, (t) => {
        const [x, y] = to();
        put(hand, fromX + (x - fromX) * inOut(t), fromY + (y - fromY) * inOut(t));
      });
    };

    /** A piece is built, or gone from the page: it is no longer anybody's work. */
    const done = (target: Target) => {
      const at = targets.indexOf(target);
      if (at >= 0) targets.splice(at, 1);
      byElement.delete(target.el);
      watcher.unobserve(target.el);
    };
    /** The hairlines around a piece come in with the first thing built inside them. */
    const rule = (el: Piece) => {
      for (let node = el.parentElement; node && node !== document.body; node = node.parentElement)
        if (node.dataset.buildEdge) delete node.dataset.buildEdge;
    };
    const reveal = (target: Target) => {
      done(target);
      rule(target.el);
      delete target.el.dataset.build;
      // Its own animations, if it has any, are left alone: this one runs beside them.
      target.el.animate({ opacity: 0, offset: 0 }, { duration: 450, easing: "ease-out" });
    };

    /** A pointer drags a box out over the piece, corner to corner, and the piece is there. */
    const drag = async (hand: Hand, target: Target) => {
      const { el } = target;
      await go(hand, () => {
        const rect = el.getBoundingClientRect();
        return within(rect.left, rect.top);
      });
      if (stopped) return;
      const box = piece("build-box", hand);
      const size = document.createElement("b");
      box.append(size);
      const lay = (grown: number) => {
        const rect = el.getBoundingClientRect();
        const width = rect.width * grown;
        const height = rect.height * grown;
        box.style.translate = `${rect.left}px ${rect.top}px`;
        box.style.width = `${width}px`;
        box.style.height = `${height}px`;
        return [rect.left + width, rect.top + height, width, height] as const;
      };
      const first = el.getBoundingClientRect();
      await tween(clamp(Math.hypot(first.width, first.height) * 0.5, 220, 700) * pace(), (t) => {
        const [right, bottom, width, height] = lay(out(t));
        size.textContent = `${Math.round(width)} × ${Math.round(height)}`;
        // A box that reaches the bottom of the screen has no room under it for its size.
        if (bottom + 28 > innerHeight) size.dataset.inside = "true";
        else delete size.dataset.inside;
        put(hand, ...within(right, bottom));
      });
      if (stopped) return;
      reveal(target);
      // The box stays on its piece while it fades, wherever the page scrolls meanwhile.
      void tween(450, (t) => {
        lay(1);
        box.style.opacity = String(1 - t);
      }).then(() => box.remove());
    };

    /** A pointer types the words out, line by line, behind a caret. */
    const type = async (hand: Hand, target: Target) => {
      const { el } = target;
      await go(hand, () => {
        const rect = el.getBoundingClientRect();
        return within(rect.left + 6, rect.top + 12);
      });
      if (stopped) return;
      // The lines, measured from the piece's own corner: it may move while it is typed.
      const base = el.getBoundingClientRect();
      const lines = linesOf(el).map((line) => ({
        left: line.left - base.left,
        right: line.right - base.left,
        top: line.top - base.top,
        bottom: line.bottom - base.top,
      }));
      if (!lines.length) return reveal(target);
      const letters = Math.max(4, (el.textContent ?? "").trim().length);
      const length = lines.reduce((sum, line) => sum + line.right - line.left, 0);
      const step = length / letters;
      const caret = piece("build-caret", hand);
      // The name moves up beside the caret, over the part of the line not typed yet, off the lines below.
      hand.el.dataset.typing = "true";
      el.style.clipPath = "inset(0 100% 0 0)";
      el.dataset.build = "type";
      rule(el);
      await tween(clamp(letters * 20, 200, 900) * pace(), (t) => {
        // How far along all the lines together, a letter at a time.
        let along = Math.floor((length * t) / step) * step;
        let at = 0;
        for (; at < lines.length - 1; at += 1) {
          const width = lines[at].right - lines[at].left;
          if (along <= width) break;
          along -= width;
        }
        const line = lines[at];
        const x = Math.min(line.right, line.left + along);
        // Where one line ends and the next begins: tight headings set their lines' boxes
        // over each other, so the cut sits a little into the lower one, under the tails of
        // the upper line and over the heads of the lower.
        const cut = (index: number) => lines[index].top + (lines[index].bottom - lines[index].top) * 0.14;
        const top = at === 0 ? -40 : cut(at);
        const bottom = at === lines.length - 1 ? line.bottom + (line.bottom - line.top) * 0.16 : cut(at + 1);
        el.style.clipPath = `polygon(-40px -40px, calc(100% + 40px) -40px, calc(100% + 40px) ${top}px, ${x}px ${top}px, ${x}px ${bottom}px, -40px ${bottom}px)`;
        const rect = el.getBoundingClientRect();
        caret.style.translate = `${rect.left + x}px ${rect.top + line.top}px`;
        caret.style.height = `${line.bottom - line.top}px`;
        put(hand, rect.left + x + 6, rect.top + line.bottom - 4);
      });
      caret.remove();
      delete hand.el.dataset.typing;
      if (stopped) return;
      el.style.clipPath = "";
      delete el.dataset.build;
      done(target);
    };

    /**
     * The next piece for a pointer: a frame before anything else, otherwise the page is built
     * the way it is read, from the top and from the left, and of two pieces as high as each
     * other the nearer one.
     */
    const pick = (hand: Hand) => {
      let best: Target | undefined;
      let near = Infinity;
      for (const target of targets) {
        if (target.busy || !target.ready || target.kind === "fade") continue;
        if (best?.kind === "frame" && target.kind !== "frame") continue;
        const rect = target.el.getBoundingClientRect();
        const far = rect.top + rect.left * 0.12 + Math.hypot(rect.left - hand.x, rect.top - hand.y) * 0.12;
        if (far < near || (target.kind === "frame" && best?.kind !== "frame")) {
          best = target;
          near = far;
        }
      }
      if (best) best.busy = true;
      return best;
    };

    /** A pointer's working life: build what is ready, and step off the screen when nothing is. */
    const work = async (hand: Hand, index: number) => {
      await sleep(index * 90);
      let rested = performance.now();
      while (!stopped && !leaving) {
        const target = pick(hand);
        if (target) {
          hand.away = false;
          hand.el.style.opacity = "1";
          await (target.kind === "type" ? type(hand, target) : drag(hand, target));
          rested = performance.now();
        } else if (!hand.away && performance.now() - rested > 900) {
          hand.away = true;
          hand.el.style.opacity = "0";
          await go(hand, () => hand.home, 600);
        } else await sleep(70);
      }
    };

    /** Everything is built: the pointers leave and the layer goes. */
    const leave = async () => {
      if (leaving) return;
      leaving = true;
      await sleep(500);
      if (stopped) return;
      await Promise.all(
        hands.map((hand) => {
          hand.el.style.opacity = "0";
          return go(hand, () => hand.home, 560);
        }),
      );
      finish();
    };

    /** Ten times a second: what is ready now, what has waited too long, and whether it is all done. */
    const tick = () => {
      if (stopped) return;
      const now = performance.now();
      let waiting = 0;
      beat += 1;
      for (const target of [...targets]) {
        if (!target.el.isConnected) done(target);
        else if (target.busy) continue;
        else if (!target.seen) {
          target.ready = 0;
          // Twice a second: a piece level with the screen that still cannot be seen is off to the
          // side of a row that scrolls sideways (the last tabs on a phone). No pointer can reach
          // it there, so it is simply in its place when the row is scrolled.
          if (beat % 5) continue;
          const rect = target.el.getBoundingClientRect();
          if (rect.width > 0 && rect.bottom > 0 && rect.top < innerHeight - 24) target.aside += 1;
          else target.aside = 0;
          if (target.aside >= 3) reveal(target);
        } else if (!open(target.el)) target.ready = 0;
        else {
          target.ready ||= now;
          waiting += 1;
          // A "fade" comes in by itself; anything else does too if no pointer got to it in time.
          if (now - target.ready > (target.kind === "fade" ? 200 : 3200)) reveal(target);
        }
      }
      backlog = waiting;
      if (!targets.some((target) => !target.extra)) void leave();
    };

    const run = async () => {
      // Under a preloader nobody would see it: the cover holds until that has left.
      await preloaderGone();
      // The letters must be in their own font, and the film on its first frame, before anything is measured.
      await Promise.race([document.fonts.ready, sleep(1200)]);
      await sleep(260);
      if (stopped) return;
      const found = collect();
      if (!found.pieces.size) return finish();
      for (const el of found.edges) {
        el.dataset.buildEdge = "wait";
        ruled.push(el);
      }
      for (const [el, kind] of found.pieces) {
        el.dataset.build = "wait";
        touched.push(el);
        const target: Target = { el, kind, seen: false, ready: 0, busy: false, extra: !el.closest("header, main, footer"), aside: 0 };
        targets.push(target);
        byElement.set(el, target);
        watcher.observe(el);
      }
      try {
        sessionStorage.setItem(PLAYED, "1");
      } catch {
        // Private browsing: it plays again on a reload.
      }

      const width = innerWidth;
      const height = innerHeight;
      const typed = namesRef.current
        .split("\n")
        .map((name) => name.trim().slice(0, 18))
        .filter(Boolean);
      // Five pointers and their names are a crowd on a phone: three there.
      const most = width < 640 ? 3 : 5;
      const labels = [...typed, ...SPARE.filter((name) => !typed.includes(name))].slice(0, clamp(typed.length, 3, most));
      labels.forEach((label, index) => {
        const [colour, ink] = COLOURS[index % COLOURS.length];
        // Each has its own side of the screen.
        const angle = (index / labels.length) * Math.PI * 2 + 0.6;
        const home: Point = [width / 2 + Math.cos(angle) * width * 0.8, height / 2 + Math.sin(angle) * height * 0.8];
        const hand: Hand = { el: document.createElement("div"), x: 0, y: 0, colour, ink, home, away: true };
        hand.el = piece("build-cursor", hand);
        const arrow = document.createElement("span");
        arrow.append(document.createElement("i"));
        const name = document.createElement("b");
        name.textContent = label;
        hand.el.append(arrow, name);
        put(hand, ...home);
        hands.push(hand);
      });

      cover.dataset.off = "true";
      await sleep(180);
      if (stopped) return;
      ticking = window.setInterval(tick, 100);
      hands.forEach((hand, index) => void work(hand, index));
    };
    void run();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      restore();
    };
  }, [on]);

  if (!on) return null;
  return (
    <div className="build-layer" aria-hidden>
      {/* Over the page until its pieces have been put out of sight, so nothing flashes first. */}
      <div ref={coverRef} className="build-cover" />
      <div ref={spaceRef} />
    </div>
  );
}
