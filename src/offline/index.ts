// Draws the offline page into a box and runs its games: what a visitor gets when the internet
// is gone (offline.html, kept by the browser from an earlier visit: public service worker,
// scripts/offline-worker.ts). The dashboard's preview calls this too, so what is set there
// is what a visitor gets. No React here, and nothing of the site but its colours and fonts:
// the page has to be small enough to keep.

import { gameWords, offeredGames, offlineWordsOf, type GameId, type Offline } from "@/content/offline";
import { MARK_A, MARK_B, MARK_BOX } from "@/lib/mark";
import { S, mix, toward, type Pointer } from "@/notfound/kit";
import { PLAY, type Game } from "./games";
import { makeSound } from "./sound";
import "./offline.css";

export interface OfflineOptions {
  /** The site's name, beside the logo. */
  name?: string;
  /** Where the way back leads. */
  home?: string;
  /** The dashboard's preview: nothing is followed, kept or asked of the network. */
  still?: boolean;
}

/** The table the games are drawn on: wide on a screen, tall on a phone. */
const WIDE = [1000, 560] as const;
const TALL = [640, 800] as const;
const BEST = "fk:best";

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name: string, text?: string) => {
  const el = document.createElement(tag);
  el.className = name;
  if (text !== undefined) el.textContent = text;
  return el;
};

/** Draws the page into `host`. What it gives back takes it away again. */
export function mountOffline(host: HTMLElement, settings: Offline, options: OfflineOptions = {}) {
  const words = offlineWordsOf(settings);
  const offered = offeredGames(settings);
  const still = !!options.still;

  const root = make("div", "of");
  const logo = make("a", "of-logo");
  logo.href = options.home ?? "/";
  logo.innerHTML = `<svg viewBox="${MARK_BOX}" fill="currentColor" aria-hidden="true"><path d="${MARK_A}"/><path d="${MARK_B}"/></svg>`;
  if (options.name) logo.append(make("span", "", options.name));
  logo.setAttribute("aria-label", options.name ?? "Home");

  const head = make("div", "of-head");
  head.append(make("h1", "of-title", words.title), make("p", "of-line", words.line));
  // Under the game: whether the internet is back, and the button that asks.
  const foot = make("div", "of-foot");
  const status = make("p", "of-status");
  const light = make("i", "");
  const said = make("span", "");
  status.append(light, said);
  const again = make("button", "of-back", "Try again");
  again.type = "button";
  foot.append(status, again);

  const tabs = make("div", "of-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Games");
  const box = make("div", "of-stage");
  const svg = S("svg", { class: "of-table", "aria-hidden": "true" });
  const points = make("p", "of-score");
  const most = make("p", "of-best");
  const full = make("button", "of-full");
  full.type = "button";
  const quiet = make("button", "of-full of-mute");
  quiet.type = "button";
  const veil = make("div", "of-veil");
  const veilTitle = make("p", "of-veil-title");
  const veilLine = make("p", "of-veil-line");
  const veilGo = make("p", "of-veil-go");
  veil.append(veilTitle, veilLine, veilGo);
  box.append(svg, points, most, veil, quiet, full);
  const how = make("p", "of-how");

  root.append(logo, head);
  if (offered.length > 1) root.append(tabs);
  if (offered.length) root.append(box, how);
  root.append(foot);
  if (still) logo.addEventListener("click", (event) => event.preventDefault());
  host.append(root);

  // ---- Is the internet back? ----------------------------------------------------------
  const WAITING = "No internet. Waiting";
  let online = false;
  const tell = (now: boolean) => {
    online = now;
    status.dataset.on = String(now);
    said.textContent = now ? "You’re back online." : WAITING;
    again.textContent = now ? "Reload" : "Try again";
    again.dataset.on = String(now);
  };
  tell(false);
  // The browser's own word for it is not enough (connected to a router is not connected to
  // the internet), so a small file of the site is asked for: an answer means it is back.
  const ask = async () => {
    try {
      const answer = await fetch(`/favicon.svg?back=${Date.now()}`, { method: "HEAD", cache: "no-store" });
      return answer.ok;
    } catch {
      return false;
    }
  };
  let asking = 0;
  const check = () => {
    void ask().then((yes) => {
      if (yes !== online) tell(yes);
    });
  };
  const gone = () => tell(false);
  if (!still) {
    check();
    asking = window.setInterval(() => {
      if (!online) check();
    }, 4000);
    window.addEventListener("online", check);
    window.addEventListener("offline", gone);
  }
  const goBack = () => {
    // Shown in place of the page that was asked for: asking again brings that page.
    if (!/\/offline\.html$/.test(location.pathname)) location.reload();
    // Come to from the site itself: back to where the visitor was.
    else if (document.referrer.startsWith(location.origin) && history.length > 1) history.back();
    else location.assign(options.home ?? "/");
  };
  let told = 0;
  again.addEventListener("click", () => {
    // Space is the games' key, not this button's.
    again.blur();
    if (still) return;
    if (online) {
      goBack();
      return;
    }
    // The game is not thrown away for nothing: the page is only left once the internet answers.
    said.textContent = "Checking";
    void ask().then((yes) => {
      if (yes) {
        tell(true);
        goBack();
        return;
      }
      said.textContent = "Still no internet";
      window.clearTimeout(told);
      told = window.setTimeout(() => {
        if (!online) said.textContent = WAITING;
      }, 2600);
    });
  });

  // ---- The whole screen for the game ---------------------------------------------------
  // The page's own words step aside and the table takes all the room. Where the browser can
  // also put its own bars away it is asked to; where it cannot (an iPhone), the page still
  // gives the game everything it has. In the dashboard's preview it fills the preview.
  const corners = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  let big = false;
  /** Fits the table to the room again; set once the table exists. */
  let refit = () => {};
  const grow = (on: boolean) => {
    big = on;
    root.dataset.big = String(on);
    refit();
    full.innerHTML = corners(on ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
    full.setAttribute("aria-label", on ? "Leave full screen" : "Full screen");
    full.title = on ? "Leave full screen (Esc)" : "Full screen (F)";
  };
  grow(false);
  const toggle = () => {
    grow(!big);
    if (still) return;
    if (big) void root.requestFullscreen?.().catch(() => undefined);
    else if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  // Left by the browser's own way out (Esc, a swipe): the page follows.
  const shrunk = () => {
    if (!document.fullscreenElement && big) grow(false);
  };
  if (!still) document.addEventListener("fullscreenchange", shrunk);
  // A press on this button is not a press in the game.
  full.addEventListener("pointerdown", (event) => event.stopPropagation());
  full.addEventListener("click", () => {
    toggle();
    full.blur();
  });

  // ---- Sound -------------------------------------------------------------------------
  const sound = makeSound();
  const hush = (on: boolean) => {
    sound.mute(on);
    quiet.innerHTML = corners(on ? "M4 9v6h4l5 4V5L8 9H4ZM17 9l5 6M22 9l-5 6" : "M4 9v6h4l5 4V5L8 9H4ZM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8.5 8.5 0 0 1 0 11");
    quiet.setAttribute("aria-label", on ? "Turn the sound on" : "Turn the sound off");
    quiet.title = on ? "Sound on (M)" : "Sound off (M)";
  };
  hush(sound.muted);
  // Some phones only let a page be heard from the end of a touch, not from its start.
  const unlock = () => sound.unlock();
  for (const type of ["pointerup", "touchend", "click"]) root.addEventListener(type, unlock, { passive: true });
  quiet.addEventListener("pointerdown", (event) => event.stopPropagation());
  quiet.addEventListener("click", () => {
    hush(!sound.muted);
    if (!sound.muted) sound.play("tick");
    quiet.blur();
  });

  // ---- The games ----------------------------------------------------------------------
  const p: Pointer = { x: 0, y: 0, vx: 0, vy: 0, on: false, seen: false, down: false };
  const keys = new Set<string>();
  const screen = { x: 0, y: 0 };
  let size: readonly [number, number] = WIDE;
  let current: GameId | null = offered[0] ?? null;
  let game: Game | null = null;
  let state: "ready" | "playing" | "over" = "ready";
  let score = 0;
  let t = 0;
  let endedAt = 0;

  const bests = (): Partial<Record<GameId, number>> => {
    try {
      return JSON.parse(localStorage.getItem(BEST) ?? "{}") ?? {};
    } catch {
      return {};
    }
  };
  const bestOf = (id: GameId) => Number(bests()[id]) || 0;
  const keep = (id: GameId, value: number) => {
    if (still || value <= bestOf(id)) return;
    try {
      localStorage.setItem(BEST, JSON.stringify({ ...bests(), [id]: value }));
    } catch {
      // Storage blocked: the best score lasts as long as the page.
    }
  };
  const show = () => {
    if (!current) return;
    points.textContent = String(score);
    const best = Math.max(bestOf(current), score);
    most.textContent = best ? `Best ${best}` : "";
    veil.hidden = state === "playing";
    veil.dataset.state = state;
  };

  const toTable = (x: number, y: number) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: size[0] / 2, y: size[1] / 2 };
    const at = new DOMPoint(x, y).matrixTransform(matrix.inverse());
    return { x: at.x, y: at.y };
  };

  /** The game on the table, for a score that is left in the middle of a game. */
  let laid: GameId | null = null;
  /** Lays the picked game on the table: waiting for a press, or already running. */
  const load = (running: boolean) => {
    if (!current) return;
    // A game walked away from keeps what it had earned.
    if (laid && state === "playing") keep(laid, score);
    const id = current;
    laid = id;
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${size[0]} ${size[1]}`);
    box.style.setProperty("--gw", String(size[0]));
    box.style.setProperty("--gh", String(size[1]));
    score = 0;
    t = 0;
    state = running ? "playing" : "ready";
    game = PLAY[id]({
      svg,
      W: size[0],
      H: size[1],
      p,
      keys,
      add(by = 1) {
        score += by;
        points.textContent = String(score);
        return score;
      },
      sound: sound.play,
      over(line, won) {
        if (state !== "playing") return;
        sound.play(won ? "win" : "over");
        state = "over";
        endedAt = performance.now();
        keep(id, score);
        veilTitle.textContent = line;
        veilLine.textContent = `Score ${score} · Best ${Math.max(bestOf(id), score)}`;
        veilGo.textContent = "Tap, click or press Space to go again";
        show();
      },
    });
    veilTitle.textContent = gameWords[id].name;
    veilLine.textContent = "";
    veilGo.textContent = "Tap, click or press Space to start";
    how.textContent = gameWords[id].how;
    show();
  };

  const press = () => {
    if (!current || !game) return;
    // The browser lets the page be heard from the visitor's first touch on.
    sound.unlock();
    if (state === "ready") {
      state = "playing";
      sound.play("start");
      show();
    } else if (state === "over") {
      // Not at once: the press that lost the game is not the press that starts the next.
      if (performance.now() - endedAt > 650) {
        // A table kept through a game for the game's sake takes the room's shape now.
        size = shape();
        load(true);
        sound.play("start");
      }
    } else {
      game.press?.();
    }
  };

  const buttons = offered.map((id) => {
    const button = make("button", "of-tab", gameWords[id].name);
    button.type = "button";
    button.setAttribute("role", "tab");
    button.addEventListener("click", () => {
      current = id;
      pickTab();
      load(false);
      // Space is the games' key from here on, not this button's.
      button.blur();
    });
    tabs.append(button);
    return { id, button };
  });
  const pickTab = () => {
    for (const { id, button } of buttons) {
      button.setAttribute("aria-selected", String(id === current));
      // The row scrolls sideways: the picked game is brought into it.
      if (id === current && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: button.offsetLeft - (tabs.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
    }
  };
  pickTab();

  // A phone gets a tall table. With the whole screen to itself the table takes the screen's
  // own shape, within what the games can be played on.
  const shape = (): readonly [number, number] => {
    const w = root.clientWidth;
    const h = root.clientHeight;
    // Tall where the room is tall: a phone held upright, a tablet too.
    const tall = w < 620 || w < h * 0.8;
    if (!big || w < 40 || h < 40) return tall ? TALL : WIDE;
    const tens = (value: number, low: number, high: number) => Math.round(Math.max(low, Math.min(value, high)) / 20) * 20;
    return tall ? [TALL[0], tens((TALL[0] * (h - 16)) / (w - 16), TALL[1], 1320)] : [tens((WIDE[1] * (w - 16)) / (h - 16), WIDE[0], 1300), WIDE[1]];
  };
  const fit = () => {
    root.dataset.narrow = String(root.clientWidth < 620);
    root.dataset.low = String(root.clientHeight < 520);
    const next = shape();
    if (next[0] === size[0] && next[1] === size[1] && game) return;
    // A game being played is not thrown away because the room grew: its table is only
    // stretched, and takes the new shape when the next game starts. Turned on its side it
    // has to start over.
    if (game && state === "playing" && next[0] > next[1] === size[0] > size[1]) return;
    size = next;
    root.dataset.table = next[1] > next[0] ? "tall" : "wide";
    load(false);
  };
  refit = fit;
  const sized = new ResizeObserver(fit);
  sized.observe(root);
  fit();

  const place = (event: PointerEvent) => {
    screen.x = event.clientX;
    screen.y = event.clientY;
    if (!p.on) {
      const at = toTable(screen.x, screen.y);
      p.x = at.x;
      p.y = at.y;
      p.vx = p.vy = 0;
    }
    p.on = p.seen = true;
  };
  const down = (event: PointerEvent) => {
    place(event);
    const at = toTable(screen.x, screen.y);
    p.x = at.x;
    p.y = at.y;
    p.down = true;
    press();
  };
  const up = (event: PointerEvent) => {
    p.down = false;
    if (event.pointerType !== "mouse") p.on = false;
  };
  const leave = () => {
    p.down = false;
    p.on = false;
  };
  box.addEventListener("pointermove", place);
  box.addEventListener("pointerdown", down);
  box.addEventListener("pointerup", up);
  box.addEventListener("pointercancel", leave);
  box.addEventListener("pointerleave", leave);

  const keyDown = (event: KeyboardEvent) => {
    // In the dashboard the keys are the dashboard's, unless the mouse is on the game.
    if (still && !p.on) return;
    const from = event.target instanceof HTMLElement ? event.target : null;
    if (from && (from.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(from.tagName))) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      if (!event.repeat) press();
    } else if (event.code.startsWith("Arrow")) {
      event.preventDefault();
      keys.add(event.code);
    } else if (event.code === "KeyF" && !event.repeat) {
      toggle();
    } else if (event.code === "KeyM" && !event.repeat) {
      hush(!sound.muted);
    } else if (event.code === "Escape" && big) {
      grow(false);
    } else if (state === "playing" && !event.repeat) {
      game?.key?.(event.code);
    }
  };
  const keyUp = (event: KeyboardEvent) => keys.delete(event.code);
  const clear = () => keys.clear();
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", clear);

  let frame = 0;
  let last = performance.now();
  const step = (now: number) => {
    frame = requestAnimationFrame(step);
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    if (dt <= 0 || !game) return;
    if (p.on) {
      const at = toTable(screen.x, screen.y);
      const k = toward(30, dt);
      p.vx = mix(p.vx, (at.x - p.x) / dt, k);
      p.vy = mix(p.vy, (at.y - p.y) / dt, k);
      p.x = at.x;
      p.y = at.y;
    }
    if (state === "ready") return;
    t += dt;
    if (state === "playing") game.tick(t, dt);
    else game.after?.(t, dt);
  };
  frame = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(frame);
    if (laid && state === "playing") keep(laid, score);
    sound.close();
    window.clearInterval(asking);
    window.clearTimeout(told);
    document.removeEventListener("fullscreenchange", shrunk);
    if (document.fullscreenElement === root) void document.exitFullscreen().catch(() => undefined);
    sized.disconnect();
    window.removeEventListener("online", check);
    window.removeEventListener("offline", gone);
    window.removeEventListener("keydown", keyDown);
    window.removeEventListener("keyup", keyUp);
    window.removeEventListener("blur", clear);
    root.remove();
  };
}
