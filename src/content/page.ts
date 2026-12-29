// What is set for the page as a whole, not for one section: the order of the sections, the
// header and footer, music, effects and the look. The dashboard's "Site" screens edit this;
// the values below are what the site is built with.

import { builtInFriend, completeFriend, type FriendSettings } from "./friends";
import { isLines } from "./lines";
import { firstLook, FOOTER_LOOKS, HEADER_LOOKS, lookOf, oneOf, type FooterLook, type HeaderLook } from "./looks";
import { builtInNotFound, completeNotFound, type NotFound } from "./notFound";
import { builtInOffline, completeOffline, type Offline } from "./offline";
import { builtInPreloader, completePreloader, type Preloader } from "./preloader";
import { completeRandom, type RandomSettings } from "./random";
import { music as builtInMusic, nav } from "./site";
import { effects as builtInEffects, SKINS, theme as builtInTheme, type Effects, type Skin, type Theme } from "./theme";

/** The sections under the hero film. Each id is also the section's anchor on the page ("#work"). */
export const SECTION_IDS = [
  "work",
  "clients",
  "testimonials",
  "gowaak",
  "about",
  "experience",
  "skills",
  "courses",
  "awards",
  "contact",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export const isBuiltInSection = (id: string): id is SectionId => (SECTION_IDS as readonly string[]).includes(id);

/**
 * The kinds of section that can be added to the page from the dashboard. Each is drawn by
 * components/sections/CustomSection.tsx, in the same materials as the built-in sections.
 */
export const SECTION_KINDS = ["text", "split", "cards", "logos", "gallery", "video", "numbers", "cta", "code"] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

/** One card, logo, picture or number of an added section. Each kind uses the parts it needs. */
export interface SectionItem {
  id: string;
  /** A card's title, a brand's name, a picture's caption, or the number itself ("120+"). */
  title: string;
  text: string;
  picture: string;
  link: string;
}

/** A section added from the dashboard. Each kind reads the parts it needs and leaves the rest empty. */
export interface CustomSection {
  kind: SectionKind;
  /** What it is called in the dashboard, and offered as when a header link is made. */
  name: string;
  /** The small line over the heading. */
  kicker: string;
  heading: string;
  /** Paragraphs, parted by an empty line. */
  text: string;
  picture: string;
  /** "split": which side the picture is on. */
  side: "left" | "right";
  button: { label: string; href: string } | null;
  /** "video": a YouTube or Vimeo link. */
  video: string;
  items: SectionItem[];
  /** "code": his own HTML, with its CSS and JavaScript, drawn in a frame of its own. */
  code: string;
  /** "code": from edge to edge of the screen, with no space kept around it. */
  wide: boolean;
}

export const emptySection = (kind: SectionKind, name: string): CustomSection => ({
  kind,
  name,
  kicker: "",
  heading: "",
  text: "",
  picture: "",
  side: "right",
  button: null,
  video: "",
  items: [],
  code: "",
  wide: false,
});

export interface PageSection {
  /** One of SECTION_IDS, or "custom-…" for a section added from the dashboard. Also its anchor. */
  id: string;
  hidden?: boolean;
  /**
   * Only on a built-in section, and only once another look than the one it was built with
   * has been picked for it: which of its looks it wears (content/looks.ts).
   */
  look?: string;
  /** Only on "clients": how many lines the brands move in (content/lines.ts). */
  lines?: number;
  /** Only on an added section: everything it shows. */
  custom?: CustomSection;
}

/** A link of the header. */
export interface PageLink {
  id: string;
  label: string;
  /** "#work" for a section of the page, or a full address. */
  href: string;
  hidden?: boolean;
}

export interface Music {
  /** false: no music and no switch in the header. */
  on: boolean;
  /** Whether a visitor who has never touched the switch hears it (from their first click). */
  startsOn: boolean;
  /** A file of his own ("/audio/name.mp3"); empty plays the built-in theme (lib/ambient.ts). */
  src: string;
  /** Shown as the switch's tooltip. Optional. */
  title: string;
  /** 0 to 1. Background music should stay well under half. */
  volume: number;
}

/** Dark and light: which of them the site has, and which a new visitor gets. */
export interface Look {
  modes: "both" | "dark" | "light";
  /** With both: what a visitor who has not chosen sees. "device" follows their device's setting. */
  first: "device" | "dark" | "light";
}

/** The logo. With no picture of his own, the site draws its built-in mark, in the colour of the text. */
export interface Logo {
  /** A picture of his own ("/media/logo.svg"). Empty: the built-in mark. */
  src: string;
  /** Another picture for the light look, where the first would not show. Empty: the same one. */
  light: string;
  /** The picture already holds the name, so the name is not written beside it. */
  hasName: boolean;
}

/** What the browser's tab shows. */
export interface Tab {
  title: string;
  /** A picture of his own for the small icon. Empty: the built-in one (public/favicon.svg). */
  icon: string;
}

/**
 * How the header's links open on a phone, where they fold behind the menu button
 * (components/SiteMenu.tsx): a small panel under the button, a card the header unfolds
 * into, a capsule for every link, a sheet from the bottom, the whole screen with the
 * links large, or the same in the blue of the Contact card, spreading from the button.
 */
export const MENUS = ["panel", "unfold", "capsules", "sheet", "full", "wash"] as const;
export type MenuStyle = (typeof MENUS)[number];

/**
 * What the header's capsule must wear while this menu is open, whatever is behind it:
 * "page" over a menu in the page's own colours, "film" (white) over the blue one, and
 * null for the menus that leave the page as it is, where the capsule stays as it was.
 */
export const menuTone = (style: MenuStyle): "page" | "film" | null =>
  style === "wash" ? "film" : style === "panel" || style === "unfold" ? null : "page";

export interface PageSettings {
  /** The name beside the logo, in the header and the footer. */
  name: string;
  logo: Logo;
  tab: Tab;
  /** In the order of the page. */
  sections: PageSection[];
  links: PageLink[];
  menu: MenuStyle;
  /** How the header is laid out on a wide screen (content/looks.ts). */
  header: HeaderLook;
  footer: {
    /** The line in the middle of the footer. Empty leaves it out. */
    motto: string;
    look: FooterLook;
    /** The small line that leads to the demo of the dashboard: words, then the words that open it. Either empty leaves the line out. */
    demo: { text: string; link: string };
  };
  music: Music;
  effects: Effects;
  /** The character that keeps the visitor company (content/friends.ts). */
  friend: FriendSettings;
  /** What covers the page while it loads (content/preloader.ts). */
  preloader: Preloader;
  /** The page at an address the site does not have (content/notFound.ts). */
  notFound: NotFound;
  /** The page shown when the internet is gone, and its games (content/offline.ts). */
  offline: Offline;
  look: Look;
  theme: Theme;
  /** The site theme: the shape of everything, over the same colours. */
  skin: Skin;
  /** What is drawn for each visitor instead of being the one picked here (content/random.ts). */
  random: RandomSettings;
}

export const builtInPage: PageSettings = {
  name: "Fares Karm",
  logo: { src: "", light: "", hasName: false },
  // The same words index.html carries.
  tab: { title: "Fares Karm — Senior Multidisciplinary Designer", icon: "" },
  sections: SECTION_IDS.map((id) => ({ id })),
  links: nav.map((link, index) => ({ id: `link-${index + 1}`, ...link })),
  menu: "wash",
  header: HEADER_LOOKS[0],
  footer: { motto: "Be Different.", look: FOOTER_LOOKS[0], demo: { text: "This site has a dashboard.", link: "Try it" } },
  music: { ...builtInMusic, startsOn: true },
  effects: builtInEffects,
  friend: builtInFriend,
  preloader: builtInPreloader,
  notFound: builtInNotFound,
  offline: builtInOffline,
  // The page starts in whichever look the visitor's device is set to (index.html does the
  // same before the first paint).
  look: { modes: "both", first: "device" },
  theme: builtInTheme,
  skin: "studio",
  // Nothing is random until he switches it on.
  random: {},
};

/** Saved settings made whole: whatever they lack, or hold in the wrong shape, is the built-in value. */
export function completePage(saved: unknown): PageSettings {
  if (!saved || typeof saved !== "object") return builtInPage;
  const copy = saved as Partial<PageSettings>;
  const base = builtInPage;

  // Every section once: the saved order first, then any section added to the site since.
  // A section added from the dashboard is kept if it still says what kind it is.
  const kept = (Array.isArray(copy.sections) ? copy.sections : [])
    .filter(
      (section, index, all) =>
        section &&
        typeof section.id === "string" &&
        (isBuiltInSection(section.id) || (SECTION_KINDS as readonly string[]).includes(section.custom?.kind ?? "")) &&
        all.findIndex((other) => other?.id === section.id) === index,
    )
    .map((section): PageSection => {
      const plain = { id: section.id, ...(section.hidden ? { hidden: true } : {}) };
      if (isBuiltInSection(section.id)) {
        // A look the section no longer has, or the one it was built with, is not kept.
        const look = lookOf(section.id, section.look);
        return {
          ...plain,
          ...(look === firstLook(section.id) ? {} : { look }),
          ...(section.id === "clients" && isLines(section.lines) ? { lines: section.lines } : {}),
        };
      }
      if (!section.custom) return plain;
      const custom = { ...emptySection(section.custom.kind, ""), ...section.custom };
      return { ...plain, custom: { ...custom, items: Array.isArray(custom.items) ? custom.items : [] } };
    });
  const added = base.sections.filter((section) => !kept.some((other) => other.id === section.id));

  return {
    name: typeof copy.name === "string" ? copy.name : base.name,
    logo: { ...base.logo, ...copy.logo },
    tab: { ...base.tab, ...copy.tab },
    sections: [...kept, ...added],
    links: Array.isArray(copy.links) && copy.links.every((link) => link && typeof link.id === "string") ? copy.links : base.links,
    menu: (MENUS as readonly unknown[]).includes(copy.menu) ? (copy.menu as MenuStyle) : base.menu,
    header: oneOf(HEADER_LOOKS, copy.header),
    footer: { ...base.footer, ...copy.footer, look: oneOf(FOOTER_LOOKS, copy.footer?.look), demo: { ...base.footer.demo, ...copy.footer?.demo } },
    music: { ...base.music, ...copy.music },
    effects: { ...base.effects, ...copy.effects },
    friend: completeFriend(copy.friend),
    preloader: completePreloader(copy.preloader),
    notFound: completeNotFound(copy.notFound),
    offline: completeOffline(copy.offline),
    look: { ...base.look, ...copy.look },
    skin: (SKINS as readonly unknown[]).includes(copy.skin) ? (copy.skin as Skin) : base.skin,
    random: completeRandom(copy.random),
    theme: {
      brand: { ...base.theme.brand, ...copy.theme?.brand },
      fonts: { ...base.theme.fonts, ...copy.theme?.fonts },
      fontFiles: Array.isArray(copy.theme?.fontFiles) ? copy.theme.fontFiles.filter((file) => file?.name && file.src) : [],
      light: { ...base.theme.light, ...copy.theme?.light },
      dark: { ...base.theme.dark, ...copy.theme?.dark },
    },
  };
}

/** Whether the name is written beside the logo: not when his own logo already holds it. */
export const showsName = (page: PageSettings) => !(page.logo.src && page.logo.hasName);

/**
 * The links the header shows: not the hidden ones, none that leads to a hidden section,
 * and none that leads to an added section that has since been deleted.
 */
export function shownLinks(page: PageSettings) {
  const hidden = new Set(page.sections.filter((section) => section.hidden).map((section) => `#${section.id}`));
  const there = new Set(page.sections.map((section) => `#${section.id}`));
  return page.links.filter(
    (link) => !link.hidden && !hidden.has(link.href) && (!link.href.startsWith("#custom-") || there.has(link.href)),
  );
}
