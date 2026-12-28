// The content the dashboard can edit, as one document. The site is built with the lists in
// this folder (`builtIn`); the dashboard works on a copy, the draft, and a page opened as a
// preview shows that copy instead (content/preview.ts). Sections read through `useContent`,
// so they redraw the moment the document changes.
//
// Every section's content is here: the lists first, then the sections that are one block
// of words and pictures (their shapes and built-in values are in parts.ts).

import { useSyncExternalStore } from "react";
import { clients, type Client } from "./clients";
import { hangPrints } from "./hero-scenes";
import { settle } from "./draw";
import { awards, courses, type Award, type Course } from "./learning";
import { builtInPage, completePage, type PageSettings } from "./page";
import {
  builtInAbout,
  builtInContact,
  builtInExperience,
  builtInFounder,
  builtInHero,
  builtInToolkit,
  type AboutContent,
  type ContactContent,
  type ExperienceContent,
  type FounderContent,
  type HeroContent,
  type ToolkitContent,
} from "./parts";
import { categories, projects, type Project } from "./projects";
import { builtInSite, type SiteSettings } from "./site-settings";
import { testimonials, type Testimonial } from "./testimonials";

/** An item of an editable list. It carries an id of its own, so it can be moved and edited. */
export type Listed<T> = T & { id: string };

const listed = <T>(prefix: string, items: T[]): Listed<T>[] =>
  items.map((item, index) => ({ ...item, id: `${prefix}-${index + 1}` }));

export interface SiteContent {
  /** Raised when the shape changes, so an older saved copy can be brought up to date. */
  version: 1;
  work: {
    /** The filter tabs, in order. */
    categories: string[];
    /** In the order the site shows them. */
    projects: Project[];
  };
  /** In the order the index reads: from the first course to the latest. */
  courses: Listed<Course>[];
  awards: Listed<Award>[];
  testimonials: Listed<Testimonial>[];
  /** The moving strips of brands, as one list. */
  clients: Listed<Client>[];
  /** The opening film: its photographs, captions and last card. */
  hero: HeroContent;
  about: AboutContent;
  /** The brand he founded, and the product under it. */
  founder: FounderContent;
  /** The dial of roles. */
  experience: ExperienceContent;
  /** Skill groups and tool groups. */
  toolkit: ToolkitContent;
  contact: ContactContent;
  /** The page as a whole: section order, header and footer, music, effects, the look. */
  page: PageSettings;
  /** The site to the outside: Google and share cards, tracking tools, the coming-soon page. */
  site: SiteSettings;
}

export const builtIn: SiteContent = {
  version: 1,
  work: { categories, projects },
  // The file lists courses newest first; the site reads them oldest first.
  courses: listed("course", [...courses].reverse()),
  awards: listed("award", awards),
  testimonials: listed("testimonial", testimonials),
  clients: listed("client", clients),
  hero: builtInHero,
  about: builtInAbout,
  founder: builtInFounder,
  experience: builtInExperience,
  toolkit: builtInToolkit,
  contact: builtInContact,
  page: builtInPage,
  site: builtInSite,
};

let current = builtIn;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getContent = () => current;

/** Shows this content. Whatever it sets to random is drawn for this visitor on the way in (content/draw.ts). */
export function setContent(next: SiteContent) {
  current = settle(next);
  listeners.forEach((listener) => listener());
}

/** The content, kept up to date. */
export const useContent = () => useSyncExternalStore(subscribe, getContent);

// What the live site shows: the content last published from the dashboard (lib/live.ts
// reads it when the page opens), or the built-in content while nothing was published.
let published = builtIn;

export const getPublished = () => published;

export function setPublished(next: SiteContent) {
  published = next;
}

/** A saved list if it is one whose items all carry an id; otherwise the built-in list. */
const list = <T>(saved: unknown, fallback: Listed<T>[]): Listed<T>[] =>
  Array.isArray(saved) && saved.every((item) => item && typeof item.id === "string") ? saved : fallback;

/**
 * A saved block of words made whole against the built-in one: every part the saved copy
 * lacks, or holds as another kind of value, comes from the built-in block. A list is taken
 * as it was saved, and so is anything the saved copy holds beyond the built-in parts (a
 * "hidden" mark, for one).
 */
function fill<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T;
  if (base && typeof base === "object") {
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
    const from = saved as Record<string, unknown>;
    const whole: Record<string, unknown> = { ...from };
    for (const [key, value] of Object.entries(base)) whole[key] = fill(value, from[key]);
    return whole as T;
  }
  return (typeof saved === typeof base ? saved : base) as T;
}

/** A copy saved while the brand held one product: that product becomes the first of the list. */
function founderOf(saved: unknown): unknown {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return saved;
  const { product, ...rest } = saved as Record<string, unknown>;
  if (Array.isArray(rest.products) || !product || typeof product !== "object") return rest;
  return { ...rest, products: [{ id: "product-1", ...product }] };
}

const tabOfTrack = { studios: "full-time", scouting: "volunteer", education: "education" };

/**
 * A copy saved before the roles had tabs: each role goes under the tabs of the built-in role
 * at the same place, or the tab nearest its colour.
 */
function withTabs(experience: ExperienceContent, saved: unknown): ExperienceContent {
  if (Array.isArray((saved as Partial<ExperienceContent> | undefined)?.tabs)) return experience;
  const known = new Map(builtIn.experience.roles.map((role) => [role.org, role.tabs]));
  return {
    ...experience,
    roles: experience.roles.map((role) => ({ ...role, tabs: role.tabs ?? known.get(role.org) ?? [tabOfTrack[role.track]] })),
  };
}

/** The film of a saved copy: a desk whose prints were painted into its photograph gets them as pieces. */
function heroOf(saved: unknown): HeroContent {
  const hero = fill(builtIn.hero, saved);
  return { ...hero, scenes: hero.scenes.map(hangPrints) };
}

/** A saved copy made whole: whatever it lacks, or holds in the wrong shape, comes from the built-in content. */
export function complete(saved: unknown): SiteContent {
  if (!saved || typeof saved !== "object") return builtIn;
  const copy = saved as Partial<SiteContent>;
  return {
    version: 1,
    work: {
      categories: Array.isArray(copy.work?.categories) ? copy.work.categories : builtIn.work.categories,
      projects: Array.isArray(copy.work?.projects) ? copy.work.projects : builtIn.work.projects,
    },
    courses: list(copy.courses, builtIn.courses),
    awards: list(copy.awards, builtIn.awards),
    testimonials: list(copy.testimonials, builtIn.testimonials),
    clients: list(copy.clients, builtIn.clients),
    hero: heroOf(copy.hero),
    about: fill(builtIn.about, copy.about),
    founder: fill(builtIn.founder, founderOf(copy.founder)),
    experience: withTabs(fill(builtIn.experience, copy.experience), copy.experience),
    toolkit: fill(builtIn.toolkit, copy.toolkit),
    contact: fill(builtIn.contact, copy.contact),
    page: completePage(copy.page),
    site: fill(builtIn.site, copy.site),
  };
}
