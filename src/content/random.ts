// "Random": for anything the dashboard picks one design of, the site can instead draw one
// for each visitor: it stays theirs for the visit, and another visit draws another. Off for
// everything until it is switched on; what is picked in the dashboard stays the one shown
// while it is off.
//
// This file is only the shape of the setting. The draw itself is in content/draw.ts.

/** Everything that can be drawn. */
export const RANDOM_KEYS = [
  "skin",
  "pointer",
  "backdrop",
  "falling",
  "button",
  "cards",
  "corners",
  "menu",
  "preloader",
  "notFound",
  "comingSoon",
  "signIn",
  "consent",
  "friend",
] as const;
export type RandomKey = (typeof RANDOM_KEYS)[number];

export interface RandomSetting {
  on: boolean;
  /** The designs left out of the draw. One added to the site later is in until it is listed here. */
  out: string[];
}

export type RandomSettings = Partial<Record<RandomKey, RandomSetting>>;

/** Saved settings made whole. */
export function completeRandom(saved: unknown): RandomSettings {
  const copy = (saved && typeof saved === "object" ? saved : {}) as Record<string, Partial<RandomSetting> | undefined>;
  const whole: RandomSettings = {};
  for (const key of RANDOM_KEYS) {
    const one = copy[key];
    if (!one || typeof one !== "object") continue;
    whole[key] = { on: one.on === true, out: Array.isArray(one.out) ? one.out.filter((id) => typeof id === "string") : [] };
  }
  return whole;
}
