// The sections whose words used to live in their own files (site.ts, experience.ts,
// toolkit.ts, hero-scenes.ts): their shapes as the dashboard edits them, and the values
// the site was built with. The store keeps one of each in the content document.

import { roles, roleTabs, tracks, type Role, type RoleTab, type TrackId } from "./experience";
import { builtInFilm, type FilmSettings } from "./hero-film";
import { heroScenes, type HeroScene } from "./hero-scenes";
import { about, contact, founder } from "./site";
import { skills, tools, type Tool } from "./toolkit";

const listed = <T>(prefix: string, items: T[]): (T & { id: string })[] =>
  items.map((item, index) => ({ ...item, id: `${prefix}-${index + 1}` }));

/** A link with its word: a button, or a line of the links row. */
export interface LinkItem {
  id: string;
  label: string;
  href: string;
}

/** The numbers under About. Each is counted by the site; only its words are typed. */
export const STAT_IDS = ["years", "projects", "brands", "tools"] as const;
export type StatId = (typeof STAT_IDS)[number];

export interface AboutContent {
  kicker: string;
  headline: string;
  /** The first one reads brighter than the rest. */
  paragraphs: string[];
  /** "Years in design" is counted from this year, so it grows by itself every January. */
  careerStartYear: number;
  /** The line under his name on the portrait. */
  place: string;
  /** A cut-out with a transparent background, cropped flat along the bottom. */
  photo: { src: string; alt: string };
  /** `value` holds what he typed in the number's place ("+20", "150+"); without it the site counts. */
  stats: Record<StatId, { label: string; hidden?: boolean; value?: string }>;
}

/**
 * A number as the section draws it: the one the site counted, or what was typed in its
 * place. Typed words are split around their first number, so "+20" still counts up to 20
 * with its plus sign beside it; words with no number in them are drawn as they are.
 */
export function statShown(typed: string | undefined, counted: number): { before: string; number: number | null; after: string } {
  const text = typed?.trim();
  if (!text) return { before: "", number: counted, after: "" };
  const parts = /^(\D*)(\d+)(.*)$/.exec(text);
  return parts ? { before: parts[1], number: Number(parts[2]), after: parts[3] } : { before: text, number: null, after: "" };
}

export interface ContactContent {
  kicker: string;
  /** The headline in two lines: the question, then the answer. */
  question: string;
  answer: string;
  openToLabel: string;
  openTo: string[];
  place: string;
  /** Empty: the section leads with LinkedIn instead. */
  email: string;
  /** Shown under the email. Empty: no note. */
  nameNote: string;
  /** The CV's address: a file of the site ("/files/cv.pdf") or a link. Empty: no button. */
  cv: string;
  /** While the email or the CV is empty, show where it will sit, marked "Sample". */
  holdPlaces: boolean;
  /** Digits only with the country code. Empty: no button. */
  whatsapp: string;
  /** Where "Message me on LinkedIn" leads while there is no email. */
  linkedin: string;
  links: LinkItem[];
}

export interface FounderContent {
  kicker: string;
  headline: string;
  /** The brand's name in Arabic, under its picture. */
  nameArabic: string;
  text: string;
  /** What he does in it, as chips. */
  roles: string[];
  cover: string;
  coverAlt: string;
  /** The first is the solid button. */
  links: LinkItem[];
  /** What came out of the brand: each is one strip under it, in this order. */
  products: ProductItem[];
}

export interface ProductItem {
  id: string;
  hidden?: boolean;
  tag: string;
  title: string;
  titleArabic: string;
  text: string;
  facts: string[];
  cover: string;
  coverAlt: string;
  links: LinkItem[];
}

export type RoleItem = Role & { id: string; hidden?: boolean; featured?: boolean };

export interface ExperienceContent {
  kicker: string;
  headline: string;
  lead: string;
  /** What the three colours of the dial are called under it. */
  tracks: Record<TrackId, string>;
  /** The tabs over the roles, after "All", in their order. */
  tabs: RoleTab[];
  /** In the order of the dial: the first is the innermost ring. */
  roles: RoleItem[];
}

export interface SkillGroup {
  id: string;
  title: string;
  items: string[];
  hidden?: boolean;
}

export type ToolItem = Tool & { id: string };

export interface ToolGroupItem {
  id: string;
  title: string;
  items: ToolItem[];
  hidden?: boolean;
}

export interface ToolkitContent {
  kicker: string;
  headline: string;
  skills: SkillGroup[];
  tools: ToolGroupItem[];
}

export type SceneItem = HeroScene & { hidden?: boolean };

export interface HeroContent {
  /** The photographs of the film, in the order the camera dives through them. */
  scenes: SceneItem[];
  /** How the film is told: its story, cuts, effects and the way its words come in. */
  film: FilmSettings;
  /** The card the film ends on. */
  end: {
    headline: string;
    line: string;
    primary: { label: string; href: string };
    secondary: { label: string; href: string };
  };
  /** The page's main heading. It is not drawn: search engines and screen readers read it. */
  heading: string;
}

export const builtInAbout: AboutContent = {
  ...about,
  stats: {
    years: { label: "Years in design" },
    projects: { label: "Projects in this portfolio" },
    brands: { label: "Brands and organisations" },
    tools: { label: "Tools I work with" },
  },
};

export const builtInContact: ContactContent = {
  ...contact,
  openToLabel: "Open to",
  links: listed("contact-link", contact.links),
};

const { product: firstProduct, ...brand } = founder;

export const builtInFounder: FounderContent = {
  ...brand,
  links: listed("founder-link", brand.links),
  products: [{ id: "product-1", ...firstProduct, links: listed("product-link", firstProduct.links) }],
};

export const builtInExperience: ExperienceContent = {
  kicker: "Experience",
  headline: "Never one job at a time.",
  lead: "Turn the dial to any year: the rings that light up were running then. Point at a ring to see which role it is.",
  tracks: Object.fromEntries(tracks.map((track) => [track.id, track.label])) as Record<TrackId, string>,
  tabs: roleTabs,
  roles: listed("role", roles),
};

export const builtInToolkit: ToolkitContent = {
  kicker: "Skills & tools",
  headline: "What I do, and what I do it with.",
  skills: listed("skill", skills),
  tools: listed("tools", tools).map((group) => ({ ...group, items: listed(`${group.id}-tool`, group.items) })),
};

export const builtInHero: HeroContent = {
  scenes: heroScenes,
  film: builtInFilm,
  end: {
    headline: "Be Different.",
    line: "Fares Karm · Senior Multidisciplinary Designer · Egypt",
    primary: { label: "See the work", href: "#work" },
    secondary: { label: "Get in touch", href: "#contact" },
  },
  heading: "Fares Karm, Senior Multidisciplinary Designer, Egypt",
};

/** The roles a visitor sees, in the dial's order. */
export const shownRoles = (experience: ExperienceContent) => experience.roles.filter((role) => !role.hidden);

/** The tools in the groups that show: the number About and the Tools heading count. */
export const toolCount = (toolkit: ToolkitContent) =>
  toolkit.tools.reduce((sum, group) => sum + (group.hidden ? 0 : group.items.length), 0);
