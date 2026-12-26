// The names a project form offers once "How it came about" is chosen, read from the
// career in the draft (the Experience screen): an in-house project is offered the companies
// he works at, a volunteer one the organisations he volunteers in. `now` holds the ones
// still running, newest first; `past` the ones that ended or are on hold.

import type { Role } from "@/content/experience";

export interface Places {
  now: string[];
  past: string[];
}

/** "Scout of Law · Faculty of Law rovers" is offered as "Scout of Law". */
const short = (org: string) => org.split(" · ")[0];
const unique = (names: string[]) => [...new Set(names)];

function places(roles: Role[], wanted: (role: Role) => boolean): Places {
  const mine = roles.filter(wanted).reverse();
  const now = unique(mine.filter((role) => !role.end && !role.pausedFrom).map((role) => short(role.org)));
  const past = unique(mine.map((role) => short(role.org))).filter((name) => !now.includes(name));
  return { now, past };
}

/** The places of a career, by the way a project can come about. */
export const placesOf = (roles: Role[]) => ({
  /** Where he is, or was, employed. Freelance marketplaces are not a company. */
  companies: places(roles, (role) => role.track === "studios" && !/freelanc/i.test(role.title)),
  /** Brands he founded or co-owns. */
  ownBrands: places(roles, (role) => role.track === "studios" && /founder|partner/i.test(role.title)),
  /** Where he volunteers. */
  volunteering: places(roles, (role) => role.track === "scouting"),
});
