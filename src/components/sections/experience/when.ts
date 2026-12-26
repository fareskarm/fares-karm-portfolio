// When a role ran, worked out the same way for every look of the Experience section: the
// dial (Experience.tsx) and the other looks (looks/experience.tsx) must never disagree
// about where a role starts, where it ends, or what its period is called.

import type { Role } from "@/content/experience";

/** "2019-04" as a point in time: the start of April, or the end of it. A bare year covers the whole year. */
export const point = (date: string, edge: "start" | "end") => {
  const [year, month] = date.split("-").map(Number);
  if (!month) return edge === "start" ? year : year + 1;
  return year + (edge === "start" ? month - 1 : month) / 12;
};

export const today = new Date();
/** Today as a point in time, in years. */
export const NOW = today.getFullYear() + (today.getMonth() + today.getDate() / 31) / 12;

export const startYear = (role: Role) => role.start.slice(0, 4);

/** "2022 – Now", "2022 – Paused", "2020 – 2022", or one year alone. */
export const period = (role: Role) => {
  const end = role.end ? role.end.slice(0, 4) : role.pausedFrom ? "Paused" : "Now";
  // A role that began and ended in one year reads as that year alone.
  return end === startYear(role) ? end : `${startYear(role)} – ${end}`;
};
