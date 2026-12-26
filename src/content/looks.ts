// The looks each section of the page can wear. The first of each list is the one the site
// was built with, and what a section wears until another is picked for it in the dashboard
// (Sections, the pencil on its line). The other five are drawn by
// components/sections/looks/<section>.tsx, which is only fetched when one of them is picked.
//
// A look is only how the section is laid out: every look of a section shows the same content,
// edited on the same screen of the dashboard. There is no "random" here on purpose: a look
// is always picked by hand.

import type { SectionId } from "./page";

export const SECTION_LOOKS = {
  work: ["pile", "grid", "index", "reel", "lead", "mosaic"],
  clients: ["strip", "wall", "names", "columns", "capsules", "drift"],
  testimonials: ["steps", "voice", "lines", "rail", "lead", "aside"],
  gowaak: ["beside", "card", "banner", "centred", "products", "lines"],
  about: ["beside", "portrait", "centred", "numbers", "card", "letter"],
  experience: ["dial", "timeline", "lanes", "lines", "cards", "tracks"],
  skills: ["strip", "lines", "wall", "cards", "split", "type"],
  courses: ["index", "cards", "years", "rail", "table", "path"],
  awards: ["spotlight", "lines", "shelf", "years", "deck", "table"],
  contact: ["card", "band", "split", "glass", "type", "ways"],
} as const satisfies Record<SectionId, readonly [string, ...string[]]>;

/** A look of one section: "pile" | "grid" | … for "work". */
export type LookOf<Id extends SectionId> = (typeof SECTION_LOOKS)[Id][number];

/** The look a section was built with. */
export const firstLook = <Id extends SectionId>(id: Id): LookOf<Id> => SECTION_LOOKS[id][0];

/** A saved look if the section has it; otherwise the one it was built with. */
export const lookOf = (id: SectionId, saved: unknown): string =>
  typeof saved === "string" && (SECTION_LOOKS[id] as readonly string[]).includes(saved) ? saved : firstLook(id);

/**
 * The looks of the header on a wide screen (components/SiteHeader.tsx). On a phone it is
 * always the capsule, which the phone menus open from. The first is the one it was built with.
 */
export const HEADER_LOOKS = ["capsule", "centre", "island", "pieces", "bar", "clear"] as const;
export type HeaderLook = (typeof HEADER_LOOKS)[number];

/** The looks of the footer, each for a phone and a wide screen (components/SiteFooter.tsx). */
export const FOOTER_LOOKS = ["line", "big", "strip", "centre", "columns", "blue"] as const;
export type FooterLook = (typeof FOOTER_LOOKS)[number];

/** The saved look if the list has it, else the first of the list. */
export const oneOf = <Look extends string>(looks: readonly Look[], saved: unknown): Look =>
  looks.includes(saved as Look) ? (saved as Look) : looks[0];

