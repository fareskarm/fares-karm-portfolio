// What keeps a character alive: where it is, what it has noticed, and what is being done to
// it. One of these runs on the page, over the whole screen, and one in a box of the dashboard.
//
// It has weight: it speeds up and stops, bends its knees before a jump, and lands with them.
// It stands along the foot of the screen, on a spot with nothing to press under it, or jumps up
// on the edge of a card or a headline and rides it while the page moves. Left alone it always
// has something to do. It can be picked up and thrown, pressed (each press is something else),
// and sent to sleep. It has no words and no buttons over its head: what it feels is a small
// sign, gone in a second. Only if the dashboard says so does it talk, each line once a visit.
//
// It costs little: nothing runs while the tab is hidden or while the opening film plays, and
// one that is only standing or sleeping is drawn a few times less often.

import { MARK_A, MARK_B } from "@/lib/mark";
import type { FriendId, FriendLine, FriendLines } from "@/content/friends";
import { overlay, type MarkKind } from "./overlay";
import { props } from "./props";
import { emotes, type Feeling } from "./emotes";
import { BLUE, Group, REST, clamp, make, mix, n, put, type Act, type Character, type Idle, type Make, type Moment, type Mood, type Pose, type Spot } from "./rig";

export const WORDS = {
  sleep: "Send it to sleep",
  wake: "Wake it up",
  /** What it is, for someone who cannot see it. */
  names: {
    worm: "The worm that is also the logo. Press to play with it.",
    horse: "The knight's horse. Press to play with it.",
    client: "The client. Press to play with it.",
    pen: "The pen tool. Press to play with it.",
    hood: "Hoodie. Press to play with it.",
    chameleon: "The chameleon. Press to play with it.",
    clapper: "The clapperboard. Press to play with it.",
    camera: "The camera. Press to play with it.",
  } as Record<FriendId, string>,
  photo: "You, today",
};

export interface FriendOptions {
  id: FriendId;
  make: Make;
  lines: FriendLines;
  /** It says its lines. Without this it only shows what it feels. */
  talks?: boolean;
  /** In a box of the dashboard: its foot is the ground, and nothing outside it counts. */
  boxed?: boolean;
  /** Skips the entrance. */
  settled?: boolean;
}
export interface RunningFriend {
  end: () => void;
  /** Dashboard only: plays the entrance again, or one line with what goes with it. */
  enter: () => void;
  show: (line: FriendLine) => void;
}

type State = "away" | "enter" | "stand" | "air" | "held" | "asleep";

/** Where each section sends it, and what it does there. */
const ACTS: Partial<Record<FriendLine, Act>> = { hello: "", work: "job", about: "pose", skills: "tools", awards: "cup", contact: "mail" };
/** The sections of the page that have a line of their own. */
const SECTION_LINES: Record<string, FriendLine> = { work: "work", about: "about", skills: "skills", awards: "awards", contact: "contact" };
/** What a sign over its head stands in for when it does not speak. */
const SIGNS: Partial<Record<FriendLine, Feeling>> = { hello: "heart", work: "spark", about: "heart", skills: "sweat", awards: "spark", contact: "heart", poke: "heart", cross: "cross", thrown: "stars", wake: "mark", bigger: "stars" };
/** What it does when nothing is going on, and for how long. Its own thing comes up most. */
const IDLES: readonly (readonly [Idle, number, number])[] = [
  ["own", 3.6, 5],
  ["look", 2.6, 2],
  ["stretch", 1.7, 2],
  ["scratch", 1.4, 2],
  ["sit", 7, 2],
];
/** What one that does parkour can do, and what it strings together. */
type Stunt = "front" | "back" | "double" | "wall" | "dive";
const RUNS: readonly (readonly Stunt[])[] = [["front"], ["back"], ["double"], ["wall"], ["dive", "back"], ["front", "back"], ["dive", "front"]];
/** What it can stand on. */
const LEDGES = "main h2, main h3, main div, main article, main figure, main a, main li, main dl, main img";
/** What its trade leaves on the page. */
const MARKS: Partial<Record<FriendId, MarkKind>> = { worm: "measure", client: "select", pen: "underline", camera: "corners" };

const GRAVITY = 2300;
const SAID = "fk:friend-said";
const SLEPT = "fk:friend-asleep";
const PRESSABLE = "a, button, input, textarea, select, label, summary, video, iframe, [role=button], [role=tab]";

const recall = (key: string) => {
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
const keep = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Storage switched off: it may repeat itself after a reload.
  }
};

export function startFriend(host: HTMLElement, options: FriendOptions): RunningFriend {
  const { id, lines, boxed = false, talks = false } = options;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const listeners = new AbortController();
  const { signal } = listeners;

  // ---- What it is made of ----
  const svg = make("svg", { class: "friend-stage", "aria-hidden": "true" }, host) as SVGSVGElement;
  const marks = overlay(svg);
  const clipId = `friend-cut-${Math.random().toString(36).slice(2, 8)}`;
  const cut = make("rect", { x: -400, width: 9000, y: -4000, height: 4000 }, make("clipPath", { id: clipId }, make("defs", {}, svg)));
  const shade = make("ellipse", { class: "friend-shade", rx: 30, ry: 4 }, svg);
  const wrap = make("g", {}, svg);
  const figure = make("g", {}, wrap);
  const under = make("g", {}, figure);
  const over = make("g", {}, figure);
  const stage = new Group(over, under);
  const holds = stage.group();
  const friend: Character = options.make(stage.group());
  const hold = props(holds, friend.hand, friend.half);
  // Its props are in front of it.
  over.append(holds.over);
  const extras = make("g", {}, svg);
  const flash = document.createElement("div");
  flash.className = "friend-flash";
  host.append(flash);

  const hit = document.createElement("button");
  hit.type = "button";
  hit.className = "friend-hit";
  hit.setAttribute("aria-label", WORDS.names[id]);
  const talk = document.createElement("div");
  talk.className = "friend-talk";
  const bubble = document.createElement("p");
  bubble.className = "friend-bubble";
  bubble.setAttribute("aria-hidden", "true");
  talk.append(bubble);
  // The one control it has: a small moon at its feet, there while the mouse is on it.
  const nap = document.createElement("button");
  nap.type = "button";
  nap.className = "friend-nap";
  nap.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.4 8.4 0 0 1 9.4 4 8.4 8.4 0 1 0 20 14.6Z"/></svg>';
  nap.addEventListener("click", () => (state === "asleep" ? wake() : sleep(true)), { signal });
  host.append(hit, nap, talk);
  const signs = emotes(svg);

  // ---- Where it is ----
  let wide = 1;
  let ground = 1;
  let size = 1;
  let x = -90;
  let up = 0;
  let vx = 0;
  let vy = 0;
  let turn = 0;
  let spin = 0;
  let squash = 0;
  let squashing = 0;
  let face: 1 | -1 = 1;
  let state: State = "away";
  let goal: number | null = null;
  /** How fast it is going along the ground, and what that does to whatever hangs loose on it. */
  let run = 0;
  let sway = 0;
  let crouch = 0;
  let tuck = 0;
  let dip = 0;
  let sit = 0;
  /** The way it is seen to face: it turns round, and is not simply mirrored. */
  let facing = 1;
  /** Knees bent, about to go. */
  let leap: { at: number; vx: number; vy: number; flip?: number; roll?: boolean; wall?: boolean } | null = null;
  /** Turning over in the air: how many times round, since when and for how long. */
  let flip = 0;
  let flipAt = 0;
  let flipFor = 1;
  let rolls = false;
  let kicks = false;
  let rollAt = -9;
  let rollWay = 1;
  let combo: Stunt[] = [];
  let landedAt = 0;
  /** Its place, at the foot of the screen on the right: wherever it goes, it comes back. */
  let home = 0;
  let homeAt = 0;
  /** The edge it stands on, and where along it. Null: the foot of the screen. */
  let perch: { el: HTMLElement; along: number; low: number } | null = null;
  let aim: { el: HTMLElement; along: number; low: number } | null = null;
  /** The edge it is running to. */
  let plan: { el: HTMLElement; along: number; low: number } | null = null;
  let perchedAt = 0;
  let idleAt = 5;
  let dizzyAt = -20;
  let hurry = 1;
  let beat = 0;
  let walk = 0;
  /** Its own time, and the page's clock at the last frame. */
  let t = 0;
  let last = 0;
  let entering = 0;
  let card: HTMLElement | null = null;
  let logo: HTMLElement | null = null;

  let act: Act = "";
  let actAt = 0;
  let actFor = 1;
  let mood: Mood = "calm";
  let moodTill = 0;
  let hide = 0;
  let hideTill = 0;
  let blink = 2;
  let lids = 0;
  let look: [number, number] = [0.3, 0];
  let glance: [number, number] = [0.4, 0];
  let glanceAt = 0;
  let pull: [number, number] = [0, 0];
  let lick: [number, number, number] = [0, 0, 0];
  let lickAt = -1;
  let lickRest = 4;
  let tint = "#3fb6b2";
  let thrown = 0;
  let pokes = 0;
  let pokedAt = 0;
  let scrolling = 0;
  let grown = 0;
  let sleptByHand = !boxed && recall(SLEPT) === "yes";
  const pointer = { x: 0, y: 0, at: -99, speed: 0, seen: false };
  let busyAt = 0;

  const chance = (from: number, to: number) => from + Math.random() * (to - from);
  const box = () => host.getBoundingClientRect();
  /** The foot of the screen, and the cookie banner while that is open: on it, it stands on it. */
  let base = 0;
  let notice: { left: number; right: number; top: number } | null = null;
  const measure = () => {
    const at = box();
    wide = at.width;
    size = boxed ? 1.12 : at.width < 640 ? 0.74 : 1.04;
    const was = base;
    base = at.height - (boxed ? 16 : 5);
    ground = was ? ground + base - was : base;
    notice = null;
    if (!boxed && document.documentElement.dataset.notice) {
      const rect = document.querySelector('[aria-label="Cookies"][data-shown="true"]')?.getBoundingClientRect();
      if (rect?.height) notice = { left: rect.left, right: rect.right, top: rect.top + 2 };
    }
    put(svg, { width: at.width, height: at.height });
  };
  /** What is under its feet at `at0`. */
  const floorAt = (at0: number) => {
    const reach = friend.half * 0.6 * size;
    return notice && at0 + reach > notice.left && at0 - reach < notice.right ? Math.min(base, notice.top) : base;
  };
  const edge = () => friend.half * size + (boxed ? 6 : 8);
  // The back-to-top button keeps the other corner.
  const rightEnd = () => wide - edge();
  /** On the left it keeps clear of the back-to-top button, which is away while the banner is there. */
  const leftEnd = () => edge() + (boxed || (notice && notice.left < 76) || !document.querySelector("[data-to-top]") ? 0 : 68);

  // ---- What it says ----
  let bubbleTimer = 0;
  let talkTill = 0;
  let quietTill = 0;
  const kept = `${SAID}:${id}`;
  const said = new Set(boxed ? [] : recall(kept).split(" "));
  const say = (line: FriendLine, again = false, fill?: number) => {
    const words = talks ? lines[line].trim().replace("{n}", String(fill ?? "")) : "";
    if ((talks && !words) || (!again && said.has(line))) return false;
    said.add(line);
    if (!boxed) keep(kept, [...said].join(" "));
    if (!talks) {
      quietTill = t + 1.6;
      const sign = SIGNS[line];
      if (sign) feels(sign);
      return true;
    }
    bubble.textContent = words;
    talk.dataset.says = "true";
    const long = 1500 + words.length * 62;
    talkTill = t + Math.min(2.2, words.length * 0.045);
    quietTill = t + long / 1000 + 0.8;
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => (talk.dataset.says = "false"), long);
    if (still) draw();
    return true;
  };
  const hush = () => {
    window.clearTimeout(bubbleTimer);
    talk.dataset.says = "false";
  };
  const feel = (next: Mood, seconds: number) => {
    mood = next;
    moodTill = t + seconds;
  };
  const doing = (next: Act, seconds: number) => {
    act = next;
    actAt = t;
    actFor = seconds;
  };

  /** A sign over its head. */
  const feels = (what: Feeling) => {
    if (!still) signs.show(what, t);
  };

  // ---- Its one control, and the mouse resting on it ----
  let napTimer = 0;
  const showNap = (on: boolean) => {
    window.clearTimeout(napTimer);
    if (on && (state === "enter" || state === "away" || state === "held")) return;
    nap.dataset.open = String(on);
    const word = state === "asleep" ? WORDS.wake : WORDS.sleep;
    nap.setAttribute("aria-label", word);
    nap.title = word;
  };
  const hideSoon = (wait = 900) => {
    window.clearTimeout(napTimer);
    napTimer = window.setTimeout(() => showNap(false), wait);
  };
  let greeted = -9;
  for (const one of [hit, nap] as HTMLElement[]) {
    one.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && showNap(true), { signal });
    one.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && hideSoon(), { signal });
    one.addEventListener("focus", () => one.matches(":focus-visible") && showNap(true), { signal });
    one.addEventListener("blur", () => hideSoon(300), { signal });
  }
  hit.addEventListener(
    "pointerenter",
    (event) => {
      if (event.pointerType !== "mouse" || state !== "stand" || act || goal !== null || t - greeted < 7 || friend.shy) return;
      greeted = t;
      feel("happy", 1.6);
      doing("wave", 1.3);
    },
    { signal },
  );

  // ---- Coming and going ----
  // In a box the card is laid beside its layer, not in it.
  const cardBox = () => (boxed ? (host.parentElement ?? host) : document).querySelector<HTMLElement>("[data-friend-card]");
  const spot = (): Spot | null => {
    const found = cardBox();
    if (!found) return null;
    const at = box();
    const local = (rect: DOMRect) => ({ left: rect.left - at.left, right: rect.right - at.left, top: rect.top - at.top, bottom: rect.bottom - at.top });
    const title = found.querySelector<HTMLElement>("[data-over=headline]") ?? found;
    const range = document.createRange();
    range.selectNodeContents(title);
    const head = local(range.getBoundingClientRect());
    // It stands on the letters, not on the line they are set in.
    const letter = Number.parseFloat(getComputedStyle(title).fontSize) * (title === found ? 0 : 1);
    head.top += letter * 0.2;
    head.bottom -= letter * 0.22;
    logo = found.querySelector<HTMLElement>("[data-over=logo]");
    const mark = logo?.querySelector("svg, img");
    card = found;
    return { wide, ground, head, logo: mark ? local(mark.getBoundingClientRect()) : { ...head, bottom: head.top, top: head.top - 86 * size }, size };
  };
  const tidyCard = () => {
    if (card) card.style.translate = card.style.rotate = "";
    if (logo) logo.style.opacity = "";
    flash.style.opacity = "0";
  };
  let stageOf: Spot | null = null;
  const enter = () => {
    // Played again on purpose, it says hello again.
    if (boxed) said.delete("hello");
    measure();
    tidyCard();
    marks.clear(true);
    hush();
    showNap(false);
    act = "";
    mood = "calm";
    grown = 0;
    perch = aim = plan = null;
    leap = null;
    run = 0;
    balloon();
    stageOf = spot();
    if (!stageOf || still) return walkIn();
    state = "enter";
    entering = 0;
    kick();
  };
  /** Without the card: from the side its place is on, on foot. */
  const walkIn = () => {
    perch = aim = plan = null;
    x = still ? chooseSpot() : wide + friend.half * size + 10;
    up = 0;
    turn = 0;
    face = facing = -1;
    ground = floorAt(x);
    state = sleptByHand ? "asleep" : "stand";
    if (sleptByHand) ground = floorAt((x = chooseSpot()));
    goal = still || sleptByHand ? null : chooseSpot();
    greet = !sleptByHand;
    kick();
  };
  let greet = false;
  /** When it next looks up to see which section it is in. */
  let lookAt = 0;
  const leave = () => {
    tidyCard();
    hush();
    showNap(false);
    marks.clear(true);
    extras.replaceChildren();
    drawing = null;
    if (state !== "away") state = "away";
    draw();
  };

  // ---- Where to stand: a place with nothing to press under it, and few words ----
  /** What it would cover standing at `at0`, its feet at `foot`: 1 for words, 3 for something to press. */
  const covers = (at0: number, foot: number) => {
    const at = box();
    const tall = friend.tall * size;
    let cost = 0;
    // Words count where they are written, not all along the line they are set in.
    const lines = new Map<Element, DOMRect[]>();
    for (const dx of [-1.1, -0.55, 0, 0.55, 1.1])
      for (const dy of [0.08, 0.3, 0.52, 0.74, 0.96]) {
        const px = at.left + at0 + dx * friend.half * size;
        const py = at.top + foot - dy * tall;
        const found = document.elementsFromPoint(px, py).find((one) => !host.contains(one) && !one.closest(".pointer"));
        if (!found) continue;
        if (found.closest(PRESSABLE)) {
          cost += 3;
          continue;
        }
        if (![...found.childNodes].some((one) => one.nodeType === 3 && one.textContent?.trim())) continue;
        if (!lines.has(found)) {
          const range = document.createRange();
          range.selectNodeContents(found);
          lines.set(found, [...range.getClientRects()]);
        }
        if (lines.get(found)!.some((one) => px > one.left - 8 && px < one.right + 8 && py > one.top - 3 && py < one.bottom + 3)) cost += 1;
      }
    return cost;
  };
  const chooseSpot = () => {
    const low = leftEnd();
    const high = Math.max(low, rightEnd());
    home = high;
    if (boxed) return home;
    // Its own place, unless that is on top of something: then as near to it as there is room.
    let least = Infinity;
    const steps = Math.min(8, Math.floor((high - low) / 60));
    for (let i = 0; i <= steps; i++) {
      const at0 = high - i * 60;
      const cost = i * 0.24 + covers(at0, floorAt(at0)) * 0.3;
      if (cost < least) [home, least] = [at0, cost];
    }
    return home;
  };
  const goTo = (to: number, fast = 1) => {
    if (perch) return;
    plan = null;
    goal = clamp(to, leftEnd(), Math.max(leftEnd(), rightEnd()));
    hurry = fast;
  };

  // ---- Edges to stand on: the top of a headline, a card, a picture ----
  /** Where the top of it is now, in pixels of the stage. `low` is how far under its box the letters start. */
  const topOf = (el: HTMLElement, low: number) => {
    const at = box();
    const rect = el.getBoundingClientRect();
    return { left: rect.left - at.left, right: rect.right - at.left, top: rect.top - at.top + low, seen: rect.width > 0 && rect.height > 0 };
  };
  const ledges = () => {
    const root: ParentNode = boxed ? (host.parentElement ?? host) : document;
    const all = [...root.querySelectorAll<HTMLElement>(boxed ? "[data-over=headline]" : LEDGES)];
    const tall = friend.tall * size;
    const foot = box().top + ground;
    return all.flatMap((el) => {
      const heading = /^H[1-6]$/.test(el.tagName) || el.dataset.over === "headline";
      if (!heading) {
        // Only what has an edge to be seen: a picture, or a box with a line round it.
        const rect = el.getBoundingClientRect();
        if (rect.width < 130 || rect.height < 50 || rect.top < tall || rect.top > foot) return [];
        const looks = getComputedStyle(el);
        if (el.tagName !== "IMG" && !(Number.parseFloat(looks.borderTopWidth) > 0 && !/, 0\)$|\/ 0\)$|^transparent$/.test(looks.borderTopColor))) return [];
      }
      const low = heading ? Number.parseFloat(getComputedStyle(el).fontSize) * 0.2 : 1;
      const at = topOf(el, low);
      if (heading) {
        // Words end before their line does.
        const words = document.createRange();
        words.selectNodeContents(el);
        const rect = words.getBoundingClientRect();
        [at.left, at.right] = [rect.left - box().left, rect.right - box().left];
      }
      const from = Math.max(at.left + friend.half * size * 0.7, edge());
      const to = Math.min(at.right - friend.half * size * 0.7, wide - edge());
      if (!at.seen || to < from || at.top < tall + (boxed ? 4 : 84) || at.top > ground - tall * 0.8) return [];
      if (el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) return [];
      return [{ el, low, from, to, left: at.left, top: at.top }];
    });
  };
  /** Up on something, if there is anything it can stand on without being in the way. */
  const climb = () => {
    if (still || state !== "stand" || perch || leap || grab) return false;
    const found: { el: HTMLElement; along: number; low: number; x: number; top: number; far: number }[] = [];
    for (const one of ledges()) {
      for (const k of [0.04, 0.27, 0.5, 0.73, 0.96]) {
        const at0 = mix(one.from, one.to, k);
        const high = ground - one.top;
        if (high > ground * 0.8 || covers(at0, one.top - 3) > 0) continue;
        found.push({ el: one.el, low: one.low, along: at0 - one.left, x: at0, top: one.top, far: Math.abs(at0 - x) + high * 0.6 + chance(0, 260) });
      }
      if (found.length > 40) break;
    }
    const to = found.sort((a, b) => a.far - b.far)[0];
    if (!to) return false;
    act = "";
    // Too far for one jump: a run at it first.
    const off = to.x - x;
    if (Math.abs(off) > 210) {
      goTo(to.x - Math.sign(off) * 130, 1.7);
      plan = to;
      return true;
    }
    return leapTo(to);
  };
  const leapTo = (to: { el: HTMLElement; along: number; low: number }) => {
    plan = null;
    const at = topOf(to.el, to.low);
    const high = ground - at.top;
    const off = at.left + to.along - x;
    if (!at.seen || high < 40 || at.top < friend.tall * size + 40 || Math.abs(off) > 420) return false;
    // Just enough of a jump to come down on it.
    const rise = Math.sqrt(2 * GRAVITY * (high + 46));
    const time = (rise + Math.sqrt(rise * rise - 2 * GRAVITY * high)) / GRAVITY;
    aim = to;
    const over = friend.parkour && Math.random() < 0.8;
    if (off) face = off > 0 ? 1 : -1;
    goal = null;
    run = 0;
    leap = { at: t + 0.26, vx: off / time, vy: rise, flip: over ? face : 0 };
    return true;
  };
  const getDown = (way: number = face) => {
    if (!perch || leap) return;
    face = way >= 0 ? 1 : -1;
    act = "";
    homeAt = t + 1.6;
    leap = { at: t + 0.2, vx: face * chance(120, 190), vy: friend.parkour ? 520 : 380 };
    if (friend.parkour) Object.assign(leap, { flip: Math.random() < 0.5 ? face : -face, roll: true });
  };

  // ---- Parkour ----
  /** Off the ground, over as many times as asked by the time it is down again. */
  const takeOff = (ax: number, ay: number, over = 0, roll = false) => {
    [vx, vy] = [ax, ay];
    spin = 0;
    const to = aim ? ground - topOf(aim.el, aim.low).top : 0;
    flip = over;
    flipAt = t;
    flipFor = Math.max(0.3, (vy + Math.sqrt(Math.max(0, vy * vy - 2 * GRAVITY * (to - up)))) / GRAVITY);
    rolls = roll;
    landing = "soft";
    state = "air";
  };
  const stunt = (what: Stunt) => {
    if (state !== "stand" || leap || perch) return;
    act = "";
    goal = null;
    busyAt = t;
    homeAt = t + 2.5;
    // Never so high that it meets the ceiling.
    const most = Math.sqrt(2 * GRAVITY * Math.max(60, ground - friend.tall * size - 20));
    const room = x > wide / 2 ? -1 : 1;
    const lift = Math.sqrt(size);
    aim = null;
    if (what === "wall") {
      const right = x > wide / 2;
      const far = right ? wide - edge() - x : x - edge();
      if (far < 300) {
        face = right ? 1 : -1;
        leap = { at: t + 0.2, vx: face * Math.max(260, far / 0.24), vy: Math.min(most * 0.7, 700 * lift), wall: true };
        return;
      }
      what = "double";
    }
    if (what === "front" || what === "dive") {
      face = room;
      leap = { at: t + 0.2, vx: face * (what === "dive" ? 330 : 210) * lift, vy: Math.min(most, (what === "dive" ? 520 : 880) * lift), flip: what === "dive" ? 0 : face, roll: what === "dive" };
    } else leap = { at: t + 0.24, vx: -face * 70, vy: Math.min(most, (what === "double" ? 1240 : 900) * lift), flip: -face * (what === "double" ? 2 : 1) };
  };

  // ---- The page under it ----
  /** The section most of the screen is in. */
  const sectionNow = () => {
    const middle = innerHeight * 0.55;
    for (const name of Object.keys(SECTION_LINES)) {
      const rect = document.getElementById(name)?.getBoundingClientRect();
      if (rect && rect.top < middle && rect.bottom > middle) return name;
    }
    return null;
  };
  /** The biggest thing in view its trade could be shown on. */
  const subject = () => {
    if (boxed) return cardBox()?.querySelector<HTMLElement>("[data-over=headline]") ?? null;
    return (
      [...document.querySelectorAll<HTMLElement>("main h2, main h3")].find((one) => {
        const rect = one.getBoundingClientRect();
        return rect.width > 60 && rect.top > 90 && rect.bottom < ground - friend.tall * size - 20 && one.checkVisibility?.({ opacityProperty: true }) !== false;
      }) ?? null
    );
  };
  const showTrade = () => {
    const kind = MARKS[id];
    const on = kind && subject();
    if (!on) return;
    const at = box();
    const range = document.createRange();
    range.selectNodeContents(on);
    const rect = range.getBoundingClientRect();
    marks.mark(kind, { left: rect.left - at.left, right: rect.right - at.left, top: rect.top - at.top, bottom: rect.bottom - at.top }, still);
  };
  /** Takes the colour of what it stands in front of, if that has one. */
  const readTint = () => {
    if (id !== "chameleon") return;
    const at = box();
    let found: Element | null | undefined = document.elementsFromPoint(at.left + x, at.top + ground - 30 * size).find((one) => !host.contains(one) || one.closest("[data-friend-card]"));
    for (; found; found = found.parentElement) {
      const [r, g, b, a = 1] = (getComputedStyle(found).backgroundColor.match(/[\d.]+/g) ?? []).map(Number);
      if (a > 0.5 && Math.max(r, g, b) - Math.min(r, g, b) > 45) {
        tint = `rgb(${r} ${g} ${b})`;
        return;
      }
    }
    // Nothing with a colour to it: the next of the brand's own.
    const own = ["#3fb6b2", "#2f6fb3", "#f5d33a", "#7466c9"];
    tint = own[(own.indexOf(tint) + 1) % own.length];
  };

  let settling = 0;
  const settled = () => {
    if (state !== "stand") return;
    measure();
    readTint();
    if (perch) return;
    if (still) {
      x = chooseSpot();
      const here = sectionNow();
      if (here) say(SECTION_LINES[here]);
      return draw();
    }
    // Now and then it would rather see things from up there.
    if (!greet && !pending && Math.random() < 0.5 && climb()) return;
    goTo(chooseSpot());
  };
  /** A line waiting for it to get to where it is going. */
  let pending: FriendLine | null = null;
  const perform = (line: FriendLine, again = false) => {
    if (!say(line, again)) return;
    const does = ACTS[line];
    if (does) doing(does, line === "work" ? 3 : 3.4);
    if (line === "awards" || line === "about") feel("happy", 3);
    if (line === "work") {
      showTrade();
      if (id === "horse") jump(0.8);
    }
  };

  // ---- What can be done to it ----
  const jump = (much = 1) => {
    if (state !== "stand" || leap || still) return;
    act = "";
    leap = { at: t + 0.17, vx: 0, vy: 640 * Math.sqrt(size) * much };
    aim = perch;
  };
  let landing: "soft" | "hard" = "soft";
  /** Each press is something else: hello, its own game, a jump, and then the logo gets bigger. */
  let turnOf = 0;
  const poke = () => {
    if (state === "asleep") return wake();
    if (state !== "stand" || leap) return;
    pokes = t - pokedAt < 1.1 ? pokes + 1 : 1;
    pokedAt = t;
    busyAt = t;
    squashing = -5;
    if (pokes >= 9) {
      pokes = 0;
      feel("cross", 4.5);
      hideTill = t + 3.4;
      say("cross", true);
      return;
    }
    const now = turnOf;
    turnOf = (turnOf + 1) % 6;
    if (now === 1) return trick();
    if (now >= 3) return bigger();
    feel("happy", 1.8);
    if (id === "clapper") {
      doing("job", 0.9);
      holdStill();
    } else if (friend.parkour && !still && !perch) stunt(now ? "double" : "back");
    else if (now === 2) jump(1);
    else {
      if (id === "chameleon") readTint();
      doing("hop", 1);
    }
    if (now === 0) say("poke", true);
    if (still) draw();
  };
  /** Everything on the page that moves by itself stops for a beat. */
  const holdStill = () => {
    if (boxed || still) return;
    const running = document.getAnimations().filter((one) => one.playState === "running" && !host.contains((one.effect as KeyframeEffect | null)?.target ?? null));
    for (const one of running) one.pause();
    window.setTimeout(() => {
      for (const one of running) if (one.playState === "paused") one.play();
    }, 900);
  };
  const sleep = (byHand: boolean) => {
    if (state !== "stand") return;
    if (byHand) {
      sleptByHand = true;
      if (!boxed) keep(SLEPT, "yes");
    }
    hush();
    showNap(false);
    act = "";
    goal = null;
    leap = null;
    combo = [];
    run = 0;
    grown = 0;
    balloon();
    state = "asleep";
    showNap(false);
    if (still) draw();
  };
  const wake = (startled = false) => {
    if (state !== "asleep") return;
    sleptByHand = false;
    if (!boxed) keep(SLEPT, "");
    state = "stand";
    busyAt = t;
    showNap(false);
    if (startled) {
      feel("scared", 0.9);
      jump(0.75);
    } else feel("happy", 1.2);
    say("wake", !startled);
    if (still) draw();
  };

  // "Make the logo bigger": it blows the logo up over its head until the logo has had enough.
  const balloonGroup = make("g", { class: "friend-balloon" }, svg);
  make("path", { class: "friend-string", d: "" }, balloonGroup);
  const markGroup = make("g", {}, balloonGroup);
  make("path", { d: MARK_A }, markGroup);
  make("path", { d: MARK_B }, markGroup);
  let shown = 0;
  const balloon = () => balloonGroup.setAttribute("display", grown || shown > 0.02 ? "inline" : "none");
  let popAt = 0;
  const bigger = () => {
    if (state !== "stand" || popAt) return;
    grown += 1;
    balloon();
    feel(grown > 1 ? "scared" : "happy", 3);
    if (grown >= 3) popAt = t + 0.75;
    if (still) {
      if (grown >= 3) pop();
      else draw();
    }
  };
  const pop = () => {
    popAt = 0;
    const cx = x;
    const cy = ground - up - (friend.tall + 62) * size;
    grown = 0;
    shown = 0;
    balloon();
    if (!still) {
      burst(cx, cy);
      state = "air";
      perch = aim = plan = null;
      leap = null;
      vy = 520;
      vx = -face * 260;
      spin = -face * 500;
      landing = "hard";
    }
    feel("dizzy", 2.4);
    showNap(false);
    window.setTimeout(() => say("bigger", true), still ? 0 : 900);
  };
  const bits: { el: Element; x: number; y: number; vx: number; vy: number; age: number; r: number }[] = [];
  const burst = (cx: number, cy: number) => {
    const inks = ["#3fb6b2", "#2f6fb3", "#f5d33a", "#e3262b", "#7466c9"];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const el = make("path", { d: i % 2 ? MARK_A : MARK_B, fill: inks[i % inks.length] }, extras);
      bits.push({ el, x: cx, y: cy, vx: Math.cos(a) * chance(160, 520), vy: Math.sin(a) * chance(160, 520) - 140, age: 0, r: chance(0, 360) });
    }
  };

  // ---- Its own game ----
  /** The pen's: the visitor's mouse draws for a while. */
  let drawing: { line: Element; points: string; till: number } | null = null;
  /** The horse's: the mouse carries a carrot. */
  let carrot: { el: Element; till: number } | null = null;
  const trick = () => {
    if (state !== "stand") return;
    showNap(false);
    feel("happy", 3);
    // The carrot is down there.
    if (id === "horse" && !still) getDown();
    if (id === "horse" && !still) {
      const el = make("g", { class: "friend-carrot" }, extras);
      make("path", { d: "M-4 -5Q6 -9 9 -2L-13 17Q-14 5 -4 -5Z", fill: "#f08a3c", stroke: "#fff", "stroke-width": 2 }, el);
      make("path", { d: "M5 -6Q6 -16 13 -17M7 -4Q14 -9 19 -7", stroke: "#3fb6b2", "stroke-width": 3.4, "stroke-linecap": "round", fill: "none" }, el);
      carrot = { el, till: t + 9 };
      return;
    }
    if (id === "pen" && !still) {
      extras.replaceChildren();
      drawing = { line: make("path", { class: "friend-ink", d: "" }, extras), points: "", till: t + 9 };
    }
    if (id === "camera") takePicture();
    if (id === "clapper") window.setTimeout(holdStill, 700);
    if (friend.parkour && !still) {
      getDown();
      combo = ["dive", "front", "back", "double"];
      return;
    }
    // Seen from the other side it would be the logo in a mirror.
    if (id === "worm") face = -1;
    doing("trick", id === "clapper" ? 1.5 : id === "worm" ? 3.8 : 3.2);
    say("trick", true);
  };
  /** Three, two, one, and a print of the visitor: the only thing it knows of them, a pointer. */
  const takePicture = () => {
    const shoot = () => {
      if (!still) flash.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.12 }, { opacity: 0 }], { duration: 600 });
      const print = document.createElement("div");
      print.className = "friend-print";
      print.setAttribute("aria-hidden", "true");
      print.innerHTML = `<svg viewBox="0 0 120 100"><rect width="120" height="100" rx="4" fill="${BLUE}"/><circle cx="60" cy="58" r="40" fill="#3fb6b2"/><path d="M38 18L92 62L63 68L48 92Z" fill="#fff" stroke="#0c1d3a" stroke-width="4" stroke-linejoin="round"/><circle cx="54" cy="50" r="5" fill="#0c1d3a"/><circle cx="68" cy="56" r="5" fill="#0c1d3a"/><path d="M50 64Q58 74 66 68" fill="none" stroke="#0c1d3a" stroke-width="3.4" stroke-linecap="round"/></svg>`;
      const name = document.createElement("span");
      name.textContent = WORDS.photo;
      print.append(name);
      const half = 66;
      print.style.left = `${clamp(x + face * 100, half + 8, wide - half - 8)}px`;
      print.style.bottom = `${box().height - ground + friend.tall * size + 40}px`;
      host.append(print);
      window.setTimeout(() => print.remove(), 5200);
    };
    window.setTimeout(shoot, still ? 0 : 3.2 * 0.6 * 1000);
  };

  // ---- Picked up ----
  let grab: { id: number; dx: number; dy: number; fromX: number; fromY: number; moved: boolean; vx: number; vy: number; at: number } | null = null;
  let dragged = false;
  hit.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || still || state === "enter" || state === "away") return;
      hit.setPointerCapture(event.pointerId);
      const at = box();
      grab = { id: event.pointerId, dx: event.clientX - at.left - x, dy: ground - (event.clientY - at.top) - up, fromX: event.clientX, fromY: event.clientY, moved: false, vx: 0, vy: 0, at: performance.now() };
      dragged = false;
    },
    { signal },
  );
  hit.addEventListener(
    "pointermove",
    (event) => {
      if (!grab || event.pointerId !== grab.id) return;
      const far = Math.hypot(event.clientX - grab.fromX, event.clientY - grab.fromY);
      if (!grab.moved && far < 7) return;
      if (!grab.moved) {
        grab.moved = dragged = true;
        showNap(false);
        hush();
        goal = null;
        leap = null;
        combo = [];
        flip = 0;
        rollAt = -9;
        act = "";
        grown = 0;
        popAt = 0;
        balloon();
        if (state === "asleep") sleptByHand = false;
      }
      const at = box();
      const px = event.clientX - at.left;
      const py = event.clientY - at.top;
      // The one that stretches is pulled out long before it lets go of the ground.
      if (friend.elastic && state !== "held" && far < 150 && up < 1) {
        const by = 1 - far / 620;
        pull = [((event.clientX - grab.fromX) * by * face) / size, ((event.clientY - grab.fromY) * by) / size];
        feel("scared", 0.4);
        state = "stand";
        busyAt = t;
        return;
      }
      if (state !== "held") {
        state = "held";
        perch = aim = plan = null;
        run = 0;
        pull = [0, 0];
        feel("scared", 0.8);
        feels("mark");
      }
      const now = performance.now();
      const dt = Math.max(8, now - grab.at) / 1000;
      const k = Math.min(1, dt * 14);
      const toX = px;
      const toUp = Math.max(0, ground - py - friend.tall * 0.8 * size);
      grab.vx = mix(grab.vx, (toX - x) / dt, k);
      grab.vy = mix(grab.vy, (toUp - up) / dt, k);
      grab.at = now;
      x = toX;
      up = toUp;
    },
    { signal },
  );
  const grabbing = () => grab !== null;
  /** The edges it may come down on after being let go. */
  let caught: ReturnType<typeof ledges> = [];
  const drop = (event: PointerEvent) => {
    if (!grab || event.pointerId !== grab.id) return;
    const { moved, vx: fx, vy: fy, at } = grab;
    grab = null;
    if (!moved) return;
    if (state !== "held") {
      // Let go of while stretched: it snaps back, and a little past.
      snapping = 1;
      feel("happy", 1.4);
      return;
    }
    const old = performance.now() - at > 90;
    vx = old ? 0 : clamp(fx, -1500, 1500);
    vy = old ? 0 : clamp(fy, -900, 1300);
    spin = friend.low ? 0 : vx * 0.35;
    caught = ledges();
    state = "air";
    landing = "hard";
    if (friend.parkour && Math.hypot(vx, vy) > 260) {
      // Thrown? It was going that way anyway.
      aim = null;
      takeOff(vx, vy, Math.sign(vx) || 1, true);
    }
    if (Math.hypot(vx, vy) > 500) thrown += 1;
  };
  hit.addEventListener("pointerup", drop, { signal });
  hit.addEventListener("pointercancel", drop, { signal });
  let snapping = 0;
  hit.addEventListener(
    "click",
    (event) => {
      if (dragged) {
        dragged = false;
        return;
      }
      poke();
      showNap(true);
      // By touch or by key there is no mouse to leave: the moon goes by itself.
      if (event.detail === 0 || !matchMedia("(hover: hover)").matches) hideSoon(4200);
    },
    { signal },
  );

  // ---- What it notices ----
  // Its own layer lets the mouse through, so in a box the box itself does the listening.
  const eventsOn: Window | HTMLElement = boxed ? (host.parentElement ?? host) : window;
  eventsOn.addEventListener(
    "pointermove",
    (event) => {
      const at = box();
      const px = (event as PointerEvent).clientX - at.left;
      const py = (event as PointerEvent).clientY - at.top;
      pointer.speed = Math.hypot(px - pointer.x, py - pointer.y);
      pointer.x = px;
      pointer.y = py;
      pointer.at = t;
      pointer.seen = true;
      busyAt = t;
      if (state === "asleep" && !sleptByHand) wake(true);
      if (drawing) {
        drawing.points += `${drawing.points ? "L" : "M"}${n(px)} ${n(py)}`;
        drawing.line.setAttribute("d", drawing.points);
      }
    },
    { passive: true, signal },
  );
  if (!boxed) {
    let from = scrollY;
    let was = -1;
    const onScroll = () => {
      const by = scrollY - from;
      from = scrollY;
      scrolling = Math.min(1, scrolling + Math.abs(by) / 90);
      busyAt = t;
      if (Math.abs(by) > 2) marks.clear(true);
      // Thrown about by a fast scroll.
      if (Math.abs(by) > 260 && state === "stand" && t - dizzyAt > 14) {
        dizzyAt = t;
        feel("dizzy", 1.6);
        feels("stars");
      }
      window.clearTimeout(settling);
      settling = window.setTimeout(settled, 420);
      const next = place();
      if (next !== was) {
        was = next;
        arrive();
      }
      if (state === "asleep" && !sleptByHand) wake(true);
    };
    /** 0: the film is on. 1: its last card. 2: past it. */
    const place = () => {
      const film = document.getElementById("top");
      if (!film) return 2;
      const rect = film.getBoundingClientRect();
      if (rect.bottom < innerHeight * 0.75) return 2;
      const room = rect.height - innerHeight;
      return room <= 4 || -rect.top >= room - 6 ? 1 : 0;
    };
    let come = 0;
    let been = options.settled ?? false;
    const arrive = () => {
      window.clearTimeout(come);
      const now = place();
      if (now === 0) {
        if (state !== "away") leave();
        return;
      }
      if (state === "enter" && now === 2) {
        // Scrolled on in the middle of the entrance: it drops to the foot of the screen.
        tidyCard();
        stageOf = null;
        facing = face;
        state = "air";
        vx = 0;
        vy = 0;
        landing = "soft";
        greet = true;
        been = true;
      }
      if (state !== "away") return;
      come = window.setTimeout(
        () => {
          if (signal.aborted || state !== "away" || place() === 0) return;
          if (place() === 1 && !been && !sleptByHand) {
            been = true;
            enter();
          } else {
            been = true;
            walkIn();
          }
        },
        now === 1 ? 650 : 900,
      );
    };
    window.addEventListener("scroll", onScroll, { passive: true, signal });
    was = place();
    arrive();
  }
  window.addEventListener(
    "resize",
    () => {
      measure();
      x = clamp(x, edge(), Math.max(edge(), rightEnd()));
      window.clearTimeout(settling);
      settling = window.setTimeout(settled, 420);
      if (state === "enter") {
        tidyCard();
        state = "air";
        greet = true;
      }
      if (still) draw();
    },
    { signal },
  );

  // ---- One moment after another ----
  const pose: Pose = { ...REST };
  let special: Moment | null = null;

  const step = (dt: number) => {
    t += dt;
    scrolling = Math.max(0, scrolling - dt * 2.6);
    special = null;
    if (state === "enter" && stageOf) {
      entering += dt;
      special = friend.enter(entering, stageOf);
      if (special) {
        x = special.x;
        up = special.up;
        turn = special.turn ?? 0;
        if (special.face) face = special.face;
        if (card) {
          const [dx, dy, a] = special.card ?? [0, 0, 0];
          card.style.translate = `${dx}px ${dy}px`;
          card.style.rotate = `${a}deg`;
        }
        if (logo) logo.style.opacity = special.noLogo ? "0" : "";
        flash.style.opacity = String(special.flash ?? 0);
        beat = special.pose?.beat ?? beat;
        return;
      }
      tidyCard();
      stageOf = null;
      state = "air";
      spin = 0;
      landing = "soft";
      if (friend.parkour) takeOff(Math.max(120, Math.min(260, wide * 0.2)), 480, 1, true);
      else [vx, vy] = [0, 120];
      greet = true;
    }

    // The floor is higher where the cookie banner is: up on it, or down off it again.
    const floor = floorAt(x);
    if (floor !== ground) {
      up += floor - ground;
      ground = floor;
      if (perch === null && (state === "stand" || state === "asleep")) {
        landing = "soft";
        state = "air";
        aim = null;
        leap = null;
        vx = run;
        vy = up < 0 ? Math.sqrt(2 * GRAVITY * (34 - up)) : 0;
      }
    }

    // In the air: down it comes, and off the walls.
    if (state === "air") {
      vy -= GRAVITY * dt;
      const before = up;
      up += vy * dt;
      x += vx * dt;
      turn += spin * dt;
      if (flip) {
        const k = clamp((t - flipAt) / flipFor);
        turn = flip * 360 * (0.55 * k + 0.45 * (0.5 - 0.5 * Math.cos(Math.PI * k)));
      }
      const low = edge();
      const high = wide - edge();
      if (x < low || x > high) {
        x = clamp(x, low, high);
        if (kicks) {
          // Two steps up the wall, and off it backwards.
          kicks = false;
          squashing = 4;
          takeOff(-face * 250, 760 * Math.sqrt(size), -face);
        } else {
          vx *= -0.55;
          spin *= -0.6;
        }
      }
      // It never leaves by the top of the screen.
      const roof = ground - friend.tall * 0.8 * size;
      if (up > roof && vy > 0) {
        up = roof;
        vy *= -0.35;
      }
      // Down on an edge: the one it jumped for, or one it was dropped over.
      if (vy < 0 && up > 0) {
        let on = aim;
        if (!on) {
          const one = caught.find(({ from, to, top }) => x > from - 14 && x < to + 14 && before >= ground - top && up <= ground - top);
          if (one) on = { el: one.el, along: x - one.left, low: one.low };
        }
        const at = on && topOf(on.el, on.low);
        if (on && at && at.seen && up <= ground - at.top && before >= ground - at.top - 60) {
          perch = on;
          x = at.left + on.along;
          up = ground - at.top;
          perchedAt = t;
        }
      }
      if (perch || (up <= 0 && vy <= 0)) {
        if (!perch) up = 0;
        aim = null;
        caught = [];
        crouch = 1;
        const hard = -vy;
        squashing = clamp(hard / 130, 1.5, 9);
        if (!perch && landing === "hard" && hard > 520) {
          vy = hard * 0.34;
          up = 0.1;
          vx *= 0.55;
          spin *= 0.4;
        } else {
          // Sent to sleep, it sleeps on where it fell.
          state = sleptByHand ? "asleep" : "stand";
          // What is left of its speed it runs off.
          run = perch ? 0 : clamp(vx, -220, 220);
          kicks = false;
          if (rolls && !perch && !sleptByHand) {
            // Comes out of it in a roll.
            rollAt = t;
            rollWay = Math.sign(vx) || face;
            face = rollWay > 0 ? 1 : -1;
            squashing = 1;
          }
          if (flip) turn = 0;
          flip = 0;
          rolls = false;
          landedAt = t;
          vx = vy = spin = 0;
          turn = Math.abs(turn % 360) > 180 ? (turn % 360) - Math.sign(turn) * 360 : turn % 360;
          idleAt = t + chance(1.5, 3);
          if (landing === "hard") {
            feel("dizzy", 1.5);
            pending = "thrown";
          }
          busyAt = t;
          if (greet) pending = "hello";
          greet = false;
          if (landing === "hard" || pending === "hello") goTo(chooseSpot());
          landing = "soft";
        }
      }
    }

    // Held: it swings under the hand.
    if (state === "held") {
      const to = clamp((grab?.vx ?? 0) * 0.04, -48, 48);
      turn = mix(turn, to + Math.sin(t * 6) * 6, 1 - Math.exp(-dt * 8));
      if (grab) {
        grab.vx *= Math.exp(-dt * 7);
        grab.vy *= Math.exp(-dt * 7);
      }
    }

    if (perch && (state === "stand" || state === "asleep")) {
      // It rides what it stands on, and gets off before that leaves the screen.
      const at = topOf(perch.el, perch.low);
      const lowest = ground - at.top;
      if (!at.seen || !perch.el.isConnected || at.top < friend.tall * size + (boxed ? 0 : 58)) {
        perch = null;
        leap = null;
        state = "air";
        vy = 260;
        vx = (x > wide / 2 ? -1 : 1) * 150;
        landing = "soft";
        feel("scared", 0.9);
        feels("mark");
      } else if (lowest <= 0) {
        perch = null;
        up = 0;
        if (state === "stand") goTo(chooseSpot());
      } else {
        x = at.left + perch.along;
        up = lowest;
        if (state === "stand" && !leap && !pending && !act && t - perchedAt > 16 && !hit.matches(":hover")) getDown(home > x ? 1 : -1);
      }
    }

    // On its feet.
    if (state === "stand") {
      if (leap && t >= leap.at) {
        const go = leap;
        leap = null;
        perch = null;
        takeOff(go.vx, go.vy, go.flip, go.roll);
        kicks = go.wall ?? false;
      }
      turn = mix(turn, 0, 1 - Math.exp(-dt * 12));
      if (carrot) {
        // After the carrot, wherever it goes along the ground.
        const near = Math.abs(pointer.x - x) < 70 * size && pointer.y > ground - 190 * size;
        if (near || t > carrot.till) {
          carrot.el.remove();
          carrot = null;
          goal = null;
          if (near) {
            feel("happy", 3);
            doing("hop", 1);
            say("trick", true);
          }
        } else if (pointer.seen) goTo(pointer.x, 1);
      }
      // Runs from a mouse that comes at it.
      if (friend.shy && pointer.seen && t - pointer.at < 0.3 && !grab && !perch && !leap && !nap.matches(":hover") && !hit.matches(":hover") && t - pokedAt > 3) {
        const dx = x - pointer.x;
        if (Math.abs(dx) < 120 && Math.abs(pointer.y - (ground - 45 * size)) < 110 && pointer.speed > 9) {
          const away = dx >= 0 ? 1 : -1;
          const room = away > 0 ? rightEnd() - x : x - leftEnd();
          goTo(x + (room > 90 ? away : -away) * 210, 2.1);
          feel("scared", 0.7);
          if (t - greeted > 5) feels("sweat");
          greeted = t;
        }
      }
      const was = run;
      const rolling = (t - rollAt) / 0.46;
      if (rolling < 1) {
        run = rollWay * 250 * size;
        turn = rollWay * 360 * rolling;
        x = clamp(x + run * dt, edge(), wide - edge());
      }
      if (combo.length && !leap && rolling >= 1 && !perch && t - landedAt > 0.16) stunt(combo.shift()!);
      const by = goal === null ? 0 : goal - x;
      const free = goal !== null && act !== "cup" && act !== "tools" && !leap && !perch;
      const top = friend.pace * hurry * Math.max(0.8, size);
      // Speeds up, and brakes in time to stop where it meant to.
      const brake = top * 4.2;
      const want = free ? Math.sign(by) * Math.min(top, Math.sqrt(2 * brake * Math.abs(by)) + 6) : 0;
      const change = (Math.abs(want) < Math.abs(run) || want * run < 0 ? 6 : 3.4) * friend.pace * Math.max(1, hurry) * dt;
      if (rolling >= 1) run += clamp(want - run, -change, change);
      if (free && Math.abs(by) < 3) {
        goal = null;
        const to = plan;
        if (to) leapTo(to);
        hurry = 1;
        run = 0;
        if (!leap) face = x > wide * 0.6 ? -1 : 1;
        idleAt = t + chance(1.2, 3);
      }
      if (rolling < 1) walk = 0;
      else if (Math.abs(run) > 1) {
        const move = clamp(x + run * dt, edge(), wide - edge()) - x;
        x += move;
        if (goal !== null && Math.abs(want) > 1) face = want > 0 ? 1 : -1;
        beat += (Math.abs(move) * friend.stride) / size;
        walk = mix(walk, Math.min(1, 0.25 + Math.abs(run) / (friend.pace * 0.7)), 1 - Math.exp(-dt * 14));
      } else if (scrolling > 0.08 && !perch) {
        // The page is moving: it jogs along on the spot.
        walk = mix(walk, Math.min(0.9, scrolling), 1 - Math.exp(-dt * 10));
        beat += dt * 2.2 * walk;
      } else walk = mix(walk, 0, 1 - Math.exp(-dt * 11));
      sway = mix(sway, clamp((-(run - was) / Math.max(dt, 0.004) / (friend.pace * 6)) * face * 1.2, -1, 1), 1 - Math.exp(-dt * 13));
      // In a section it has not spoken in yet, and free to speak.
      if (!boxed && !pending && goal === null && scrolling < 0.05 && t > lookAt) {
        lookAt = t + 0.5;
        const here = t > quietTill && !act && !grabbing() ? sectionNow() : null;
        if (here && !said.has(SECTION_LINES[here])) pending = SECTION_LINES[here];
      }
      if (goal === null && pending && scrolling < 0.05 && (t > quietTill || pending === "hello" || pending === "thrown")) {
        const line = pending;
        pending = null;
        perform(line, line === "thrown" || (boxed && line === "hello"));
      }
      if (popAt && t > popAt) pop();
      // Left alone it finds something to do, and left alone long enough it nods off.
      const idle = !act && !leap && !combo.length && rolling >= 1 && !grown && !carrot && goal === null && !pending && walk < 0.05;
      if (idle && t - busyAt > 34 && !boxed) sleep(false);
      else if (idle && t > idleAt && t > quietTill && mood === "calm") {
        idleAt = t + chance(2.2, 5);
        const dice = Math.random();
        // Out long enough: home.
        if (!perch && t > homeAt && Math.abs(x - home) > 50) goTo(chooseSpot());
        else if (!perch && friend.parkour && dice > 0.55) combo = [...RUNS[Math.floor(Math.random() * RUNS.length)]];
        else if (!perch && dice < 0.26) climb();
        else if (!perch && dice < 0.48) {
          // A walk, if there is room for it. It is not for long, so a word or two may be passed over.
          const far = chance(70, Math.max(230, Math.min(460, wide * 0.34)));
          const way = Math.random() < 0.5 ? -1 : 1;
          const free = boxed ? 0 : covers(x, ground) + 5;
          const to = [way * far, -way * far, -far * 0.6, -far * 1.4]
            .map((by) => clamp(x + by, leftEnd(), Math.max(leftEnd(), rightEnd())))
            .find((one) => Math.abs(one - x) > 40 && (boxed || covers(one, floorAt(one)) <= free));
          homeAt = t + chance(7, 13);
          if (to !== undefined) goTo(to);
        } else {
          let left = Math.random() * IDLES.reduce((sum, one) => sum + one[2], 0);
          const next = IDLES.find((one) => (left -= one[2]) < 0) ?? IDLES[0];
          doing(next[0], next[1]);
          idleAt += next[1];
          if (next[0] === "look" && Math.random() < 0.5) feels("ask");
        }
      }
    } else walk = mix(walk, 0, 1 - Math.exp(-dt * 9));

    // The snap of a stretched one.
    if (snapping > 0) {
      snapping = Math.max(0, snapping - dt * 1.7);
      const k = Math.cos((1 - snapping) * 26) * snapping ** 3;
      const [px, py] = pull;
      if (snapping === 0) pull = [0, 0];
      else pose.pull = [px * k, py * k];
    } else pose.pull = pull;

    if (state !== "stand") {
      run = 0;
      const drag = state === "held" ? clamp(((grab?.vx ?? 0) / 700) * face, -1, 1) : state === "air" ? clamp((-vx / 900) * face, -0.6, 0.6) : 0;
      sway = mix(sway, drag, 1 - Math.exp(-dt * 10));
    }
    const rolled = state === "stand" ? (t - rollAt) / 0.46 : 1;
    const over = flip ? Math.sin(Math.PI * clamp(((t - flipAt) / flipFor - 0.12) / 0.76)) : rolled < 1 ? Math.sin(Math.PI * clamp(rolled)) : 0;
    tuck = Math.max(0, over) ** 0.6;
    dip = rolled < 1 ? 12 * Math.max(0, over) : 0;
    crouch = mix(crouch, leap ? 1 : 0, 1 - Math.exp(-dt * (leap ? 22 : 9)));
    const sits = state === "asleep" || (state === "stand" && !leap && (act === "sit" || (perch !== null && !act && walk < 0.05 && t - perchedAt > 1.2 && !grown && mood !== "scared")));
    sit = mix(sit, sits ? 1 : 0, 1 - Math.exp(-dt * (sits ? 6 : 14)));
    facing = mix(facing, face, 1 - Math.exp(-dt * 20));

    // What is squashed springs back.
    squashing += (-squash * 380 - squashing * 13) * dt;
    squash += squashing * dt;

    if (act && t - actAt > actFor) act = "";
    if (mood !== "calm" && t > moodTill) mood = "calm";
    hide = mix(hide, t < hideTill ? 1 : 0, 1 - Math.exp(-dt * 10));
    shown = mix(shown, [0, 0.55, 1.05, 2][grown] ?? 0, 1 - Math.exp(-dt * 9));

    // Eyes: on the mouse while it moves, and round about when it does not.
    const headX = x;
    const headY = ground - up - friend.tall * 0.65 * size;
    let to: [number, number];
    if (pointer.seen && t - pointer.at < 3.5) {
      const dx = pointer.x - headX;
      const dy = pointer.y - headY;
      const far = Math.hypot(dx, dy) || 1;
      const much = Math.min(1, far / 90);
      to = [(dx / far) * much * face, (dy / far) * much];
    } else {
      if (t > glanceAt) {
        glance = [chance(-0.9, 0.95), chance(-0.5, 0.4)];
        glanceAt = t + chance(1.4, 3.6);
      }
      to = glance;
    }
    look = [mix(look[0], to[0], 1 - Math.exp(-dt * 11)), mix(look[1], to[1], 1 - Math.exp(-dt * 11))];
    if (t > blink) blink = t + chance(2.2, 5.4);
    lids = blink - t < 0.13 ? 1 : 0;

    // A mouse that comes too near a tongue.
    if (friend.tongue && state === "stand") {
      const mouthX = x + face * 55 * size;
      const mouthY = ground - 41 * size;
      const dx = pointer.x - mouthX;
      if (lickAt < 0 && t > lickRest && t - pointer.at < 0.2 && dx * face > 4 && Math.hypot(dx, pointer.y - mouthY) < 170) {
        lickAt = t;
        lick = [55 + (Math.abs(dx) - 3) / size, -41 + (pointer.y - mouthY) / size, 0];
      }
      if (lickAt >= 0) {
        const k = (t - lickAt) / 0.42;
        lick[2] = k < 1 ? Math.sin(Math.PI * k) : 0;
        if (k >= 1) {
          lickAt = -1;
          lickRest = t + chance(5, 9);
          feel("happy", 1);
        }
      }
    }

    // Bits of a burst logo.
    for (const one of bits) {
      one.age += dt;
      one.vy += 900 * dt;
      one.x += one.vx * dt;
      one.y += one.vy * dt;
      const k = 1 - one.age / 1.3;
      if (k <= 0) one.el.remove();
      else put(one.el, { transform: `translate(${n(one.x)} ${n(one.y)}) rotate(${n(one.r + one.age * 400)}) scale(${(0.034 * k).toFixed(4)}) translate(-250 -304)` });
    }
    if (bits.length && bits.every((one) => one.age > 1.3)) bits.length = 0;
    if (carrot) carrot.el.setAttribute("transform", `translate(${n(pointer.x + 16)} ${n(pointer.y + 14)})`);
    if (drawing && t > drawing.till) {
      drawing.line.classList.add("friend-mark-off");
      const old = drawing.line;
      window.setTimeout(() => old.remove(), 500);
      drawing = null;
    }
  };

  const draw = () => {
    if (still) ground = floorAt(x);
    const hidden = state === "away";
    host.dataset.state = state;
    if (hidden) {
      wrap.setAttribute("display", "none");
      shade.setAttribute("display", "none");
      balloonGroup.setAttribute("display", "none");
      return;
    }
    wrap.setAttribute("display", "inline");
    const asleep = state === "asleep";
    Object.assign(pose, {
      t: still ? 0 : t,
      walk: state === "stand" ? walk : 0,
      beat,
      air: state === "air",
      rise: clamp(vy / 500, -1, 1),
      held: state === "held",
      hang: 0,
      look,
      lids,
      mood: asleep ? "asleep" : mood,
      talk: t < talkTill ? Math.abs(Math.sin(t * 15)) * (0.5 + 0.5 * Math.sin(t * 6.3) ** 2) : 0,
      hide: still ? 0 : hide,
      act: asleep || still ? "" : act,
      k: clamp((t - actAt) / actFor),
      face,
      there: 1,
      tint,
      thrown,
      lick,
      sway: still ? 0 : sway,
      heave: state === "air" ? clamp(-vy / 900, -1, 1) : clamp(squash * 4, -1, 1),
      crouch,
      sit: still && !asleep ? 0 : still ? 1 : sit,
      perch: perch !== null,
      tuck: still || state === "held" ? 0 : tuck,
      mark: null,
    } satisfies Partial<Pose>);
    if (special?.pose) Object.assign(pose, special.pose);
    const drawnAt = special?.size ?? size;
    // Longer the faster it falls or flies, and wide for a moment where it lands.
    const long = state === "air" ? Math.min(0.13, Math.abs(vy) / 7000) : 0;
    if (special || still) facing = face;
    const round = Math.sign(facing || face) * Math.max(0.3, Math.abs(facing));
    const sx = drawnAt * (1 + squash * 0.6 - long * 0.7) * round;
    const sy = drawnAt * (1 - squash * 0.6 + long);
    // Spun about its middle, squashed from its feet.
    const middle = -friend.tall * 0.5 * drawnAt;
    put(figure, { transform: `translate(${n(x)} ${n(ground - up + (special ? 0 : dip * size))}) rotate(${n(turn)} 0 ${n(middle)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})` });
    if (special?.cut !== undefined) {
      put(cut, { height: 4000 + ground - special.cut });
      wrap.setAttribute("clip-path", `url(#${clipId})`);
    } else wrap.removeAttribute("clip-path");
    friend.draw(pose);
    hold(pose);

    shade.setAttribute("display", special || perch ? "none" : "inline");
    const near = clamp(1 - up / 260);
    if (asleep && !still) signs.doze(t);
    signs.draw(t, x + face * friend.half * 0.5 * size, ground - up - (friend.tall + 6) * size - (grown ? shown * 104 * size : 0), size, wide);
    put(shade, { cx: n(x), cy: n(ground + 1), rx: n(friend.half * 0.85 * size * (0.5 + 0.5 * near)), opacity: (0.32 * near).toFixed(2) });

    // The blown-up logo, on its string.
    if (grown || shown > 0.02) {
      const s = still ? ([0, 0.55, 1.05, 2][grown] ?? 0) : shown;
      const by = ground - up - (friend.tall + 14) * size - 76 * s * size * 0.72;
      const sway = still ? 0 : Math.sin(t * 2.3) * 5 + (grown >= 3 ? Math.sin(t * 60) * 2 : 0);
      put(markGroup, { transform: `translate(${n(x + sway)} ${n(by)}) scale(${(0.1 * s * size * 1.25).toFixed(4)}) translate(-250 -304)` });
      put(balloonGroup.firstElementChild!, { d: `M${n(x)} ${n(ground - up - friend.tall * size * 0.92)}Q${n(x - sway)} ${n(by + 50 * s * size)} ${n(x + sway)} ${n(by + 38 * s * size)}` });
    }
    balloon();

    // What can be pressed, and what is said, follow it.
    const w = Math.max(48, friend.half * 2 * size);
    const h = friend.tall * size;
    hit.style.width = `${w}px`;
    hit.style.height = `${h}px`;
    hit.style.transform = `translate(${n(x - w / 2)}px, ${n(ground - up - h)}px)`;
    hit.style.visibility = special ? "hidden" : "visible";
    nap.style.transform = `translate(${n(clamp(x + (x > wide * 0.5 ? -1 : 1) * (w / 2 + 18) - 16, 4, wide - 36))}px, ${n(ground - up - 38)}px)`;
    if (!talks) return;
    const wideTalk = talk.offsetWidth;
    const left = clamp(x - wideTalk / 2, 8, Math.max(8, wide - wideTalk - 8));
    const raised = grown ? shown * 104 * size : 0;
    talk.style.transform = `translate(${n(left)}px, ${n(ground - up - h - 12 - raised)}px) translateY(-100%)`;
    talk.style.setProperty("--tail", `${n(clamp(x - left, 18, Math.max(18, wideTalk - 18)))}px`);
  };

  let frame = 0;
  const tick = (now: number) => {
    frame = 0;
    if (state === "away" || document.hidden) return;
    const gap = now - last;
    // Standing about needs fewer drawings than running, and sleep fewer still.
    const rest = state === "asleep" ? 90 : state === "stand" && walk < 0.02 && !act && !leap && !perch && !signs.busy(t) && Math.abs(facing - face) < 0.02 && !grown && !snapping && !bits.length && t - pointer.at > 0.4 && Math.abs(squash) < 0.01 ? 32 : 0;
    if (gap >= rest) {
      last = now;
      step(Math.min(gap / 1000, 0.05));
      draw();
    }
    frame = requestAnimationFrame(tick);
  };
  const kick = () => {
    // Ended: a timer that was still on its way must not bring it back.
    if (signal.aborted) return;
    if (still) {
      step(0);
      if (greet) {
        greet = false;
        say("hello");
      }
      draw();
      return;
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  document.addEventListener("visibilitychange", () => !document.hidden && state !== "away" && !still && kick(), { signal });

  measure();
  // The banner comes and goes under its feet.
  const watch = new MutationObserver(() => {
    measure();
    window.setTimeout(measure, 550);
    window.setTimeout(settled, 700);
  });
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-notice"] });
  const sized = boxed ? new ResizeObserver(() => measure()) : null;
  sized?.observe(host);
  draw();
  if (boxed) {
    if (options.settled) {
      x = wide * 0.5;
      state = "stand";
      kick();
    } else enter();
  }

  return {
    enter,
    show(line) {
      if (state === "asleep") wake();
      if (line === "bigger") return bigger();
      if (line === "trick") return trick();
      if (line === "poke") {
        turnOf = 0;
        return poke();
      }
      if (line === "hello") return enter();
      if (state !== "stand") return;
      if (line === "cross") {
        feel("cross", 4);
        hideTill = t + 3;
      }
      if (line === "thrown") {
        state = "air";
        perch = aim = plan = null;
        [vx, vy, spin] = [face * 240, 760, friend.low ? 0 : face * 620];
        landing = "hard";
        return;
      }
      if (line === "wake") {
        sleep(false);
        window.setTimeout(() => wake(true), 1600);
        return;
      }
      if (ACTS[line]) perform(line, true);
      else say(line, true);
    },
    end() {
      cancelAnimationFrame(frame);
      window.clearTimeout(bubbleTimer);
      window.clearTimeout(napTimer);
      window.clearTimeout(settling);
      listeners.abort();
      watch.disconnect();
      sized?.disconnect();
      tidyCard();
      for (const el of [svg, flash, hit, nap, talk]) el.remove();
      for (const el of host.querySelectorAll(".friend-print")) el.remove();
    },
  };
}
