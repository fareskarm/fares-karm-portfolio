// The visits the public demo's Analytics shows. They are made up, and the screen says so:
// the site's real visits are only for its owner. Drawn from a fixed seed, so the numbers
// hold still while the visitor changes the period or presses Refresh.

import type { Visit } from "@/lib/visits";
import { SECTION_IDS } from "@/content/page";

const DAYS = 90;
const DAY = 86_400_000;

/** A small generator of the same "random" numbers every time. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Picks by weight: the first of each pair as often as its second says. */
function pick<T>(options: readonly (readonly [T, number])[], at: number): T {
  let left = at * options.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [value, weight] of options) if ((left -= weight) < 0) return value;
  return options[0][0];
}

const FROM = [["", 5], ["linkedin.com", 4], ["behance.net", 3], ["google.com", 3], ["instagram.com", 2]] as const;
const DEVICE = [["phone", 6], ["desktop", 5], ["tablet", 1]] as const;
const ZONE = [["Africa/Cairo", 6], ["Asia/Riyadh", 3], ["Asia/Dubai", 2], ["Asia/Kuwait", 1], ["Europe/London", 1]] as const;

export function sampleVisits(now = Date.now()): Visit[] {
  const next = seeded(7);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const visits: Visit[] = [];
  for (let back = DAYS - 1; back >= 0; back--) {
    const count = 4 + Math.floor(next() * 9);
    for (let index = 0; index < count; index++) {
      // Between eight in the morning and midnight.
      const at = today.getTime() - back * DAY + (8 + next() * 16) * 3_600_000;
      // How far down the page: most stop somewhere in the middle.
      const depth = Math.floor(next() * (SECTION_IDS.length + 1));
      const visit: Visit = {
        id: `sample-${back}-${index}`,
        at,
        seconds: 15 + Math.round(depth * (8 + next() * 22)),
        reached: ["top", ...SECTION_IDS.slice(0, depth)],
        from: pick(FROM, next()),
        device: pick(DEVICE, next()),
        zone: pick(ZONE, next()),
        lang: "en",
      };
      // Today's later hours have not come yet.
      if (at <= now) visits.push(visit);
    }
  }
  return visits;
}
