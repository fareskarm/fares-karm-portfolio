// The draw behind "Random" (content/random.ts): which design this visitor gets of each thing
// that is set to random.
//
// A pick is kept in sessionStorage, so it holds while the tab is open, through reloads and
// from page to page, and is gone when the tab is closed: the next visit draws again. The
// last pick is remembered in localStorage only so that the next visit does not draw the
// same one twice in a row.
//
// A preview page (?preview) draws afresh every time it is loaded, so the variety can be
// seen by reloading it. A page shown in a box in the dashboard (?frame) draws nothing: it
// shows the design picked beside it. src/preloader/engine.js draws the preloader the same
// way, with the same two keys, before any of this code has come.

import { FRIENDS } from "./friends";
import { NOT_FOUND } from "./notFound";
import { MENUS } from "./page";
import { PRELOADERS } from "./preloader";
import type { RandomKey } from "./random";
import { COMING_SOON, CONSENT_LOOKS, SIGN_IN_LAYOUTS } from "./site-settings";
import type { SiteContent } from "./store";
import { FALLING, POINTERS, SKINS } from "./theme";

/**
 * What can be drawn of each thing. "By the theme" (pointer, backdrop) and "By the season"
 * (what falls) are left out: they are ways of choosing, not designs.
 */
export const DRAWN: Record<RandomKey, readonly string[]> = {
  skin: SKINS,
  pointer: POINTERS.filter((id) => id !== "theme"),
  backdrop: ["rings", "trail", "spotlight", "dots", "none"],
  falling: FALLING.filter((id) => id !== "season"),
  button: ["shine", "fill", "lift", "plain"],
  cards: ["glass", "solid", "outline"],
  corners: ["round", "soft", "square"],
  menu: MENUS,
  preloader: PRELOADERS,
  notFound: NOT_FOUND,
  comingSoon: COMING_SOON,
  signIn: SIGN_IN_LAYOUTS,
  consent: CONSENT_LOOKS,
  friend: FRIENDS,
};

/** Kept for the visitor from one visit to the next: a character they have met is the one they meet again. */
const LASTS: readonly RandomKey[] = ["friend"];

/** Left out of a draw when it is first switched on: the ones that are "nothing". */
export const REST: Partial<Record<RandomKey, string[]>> = {
  pointer: ["system"],
  backdrop: ["none"],
  falling: ["none"],
};

const PICKS = "fk:picks";
const LAST = "fk:last-picks";

const asked = (name: string) => typeof location !== "undefined" && new RegExp(`[?&]${name}(=|&|$)`).test(location.search);
const preview = asked("preview");
const framed = asked("frame");

type Picks = Record<string, string>;
/** A preview page's picks: for this load of the page only. */
const loaded: Picks = {};

const read = (store: () => Storage, key: string): Picks => {
  try {
    const kept = JSON.parse(store().getItem(key) ?? "{}");
    return kept && typeof kept === "object" ? kept : {};
  } catch {
    // Private browsing, or storage switched off: nothing is kept, and each page draws.
    return {};
  }
};

const write = (store: () => Storage, key: string, picks: Picks) => {
  try {
    store().setItem(key, JSON.stringify(picks));
  } catch {
    // The same: the pick holds for this page.
  }
};

const session = () => sessionStorage;
// A preview keeps "the last one" for the tab, not the browser: it must not change what the
// next real visit draws.
const lasting = () => (preview ? sessionStorage : localStorage);

/** This visitor's design of one thing, drawn now if it was not yet. Null: nothing is in the draw. */
export function drawn(key: RandomKey, out: readonly string[]): string | null {
  const pool = DRAWN[key].filter((id) => !out.includes(id));
  if (!pool.length) return null;
  const picks = preview ? loaded : { ...loaded, ...read(session, PICKS) };
  if (pool.includes(picks[key])) return picks[key];

  const last = read(lasting, LAST);
  if (!preview && LASTS.includes(key) && pool.includes(last[key])) return last[key];
  const from = pool.length > 1 ? pool.filter((id) => id !== last[key]) : pool;
  const pick = from[Math.floor(Math.random() * from.length)];
  loaded[key] = pick;
  if (!preview) write(session, PICKS, { ...read(session, PICKS), [key]: pick });
  write(lasting, LAST, { ...last, [key]: pick });
  return pick;
}

/** The content as this visitor gets it: every thing set to random holds the design drawn for them. */
export function settle(content: SiteContent): SiteContent {
  const set = content.page.random;
  if (framed || !Object.values(set).some((one) => one?.on)) return content;
  const pick = <T extends string>(key: RandomKey, saved: T): T => {
    const one = set[key];
    return one?.on ? ((drawn(key, one.out) as T | null) ?? saved) : saved;
  };
  const { page, site } = content;
  return {
    ...content,
    page: {
      ...page,
      skin: pick("skin", page.skin),
      menu: pick("menu", page.menu),
      effects: {
        ...page.effects,
        pointer: pick("pointer", page.effects.pointer),
        backdrop: pick("backdrop", page.effects.backdrop),
        falling: pick("falling", page.effects.falling),
        button: pick("button", page.effects.button),
        cards: pick("cards", page.effects.cards),
        corners: pick("corners", page.effects.corners),
      },
      friend: { ...page.friend, who: pick("friend", page.friend.who) },
      preloader: { ...page.preloader, design: pick("preloader", page.preloader.design) },
      notFound: { ...page.notFound, design: pick("notFound", page.notFound.design) },
    },
    site: {
      ...site,
      comingSoon: { ...site.comingSoon, design: pick("comingSoon", site.comingSoon.design) },
      signIn: { ...site.signIn, layout: pick("signIn", site.signIn.layout) },
      tracking: { ...site.tracking, consent: { ...site.tracking.consent, look: pick("consent", site.tracking.consent.look) } },
    },
  };
}
