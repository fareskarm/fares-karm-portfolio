// The site's identity, in one place: colours, fonts and effects. They are written into
// the page as CSS variables when it starts (`applyTheme`), and the stylesheet only ever
// reads the variables. The dashboard edits this same shape, so the identity can be changed
// without code.

import { fontFace, loadFont, type FontFile } from "./fonts";

/** The colours of one mode, light or dark. */
export interface Palette {
  /** The page behind everything. */
  bg: string;
  /** Cards and panels. */
  surface: string;
  /** Text. */
  fg: string;
  /** Quieter text. */
  muted: string;
  /** Hairlines and borders. */
  line: string;
  /** Kickers, links, highlights. Must stay readable as small text on `bg`. */
  accent: string;
  /** The main (filled) button, and the words on it. */
  button: string;
  buttonText: string;
  /** The same button while the mouse is on it. */
  buttonHover: string;
  buttonHoverText: string;
}

/** Font family names, as CSS writes them: one of content/fonts.ts, or an uploaded file's. */
export interface Fonts {
  /** Headlines and big numbers. */
  display: string;
  /** Everything that is read. */
  body: string;
  /** Kickers, dates, small labels. */
  mono: string;
}

export interface Theme {
  /** The logo's own colours. */
  brand: { teal: string; blue: string; navy: string; yellow: string; red: string };
  fonts: Fonts;
  /** Font files of his own, uploaded from the dashboard. */
  fontFiles: FontFile[];
  light: Palette;
  dark: Palette;
}

/**
 * The mouse pointer. "ring": the site's own, a dot with a ring trailing it, which opens
 * into a lens that inverts the colours of a picture it is over. "dot": the dot alone.
 * "system": the computer's usual arrow.
 */
export const POINTERS = ["theme", "ring", "dot", "spot", "crosshair", "frame", "glow", "comet", "arrow", "pixel", "pen", "tag", "comment", "emoji", "system"] as const;
export type PointerStyle = (typeof POINTERS)[number];

/**
 * What is drawn behind the page and answers to the mouse (components/backdrop). "rings":
 * thin circles open out from where the mouse has been. "trail": a line of light follows it.
 * "spotlight": a soft glow follows it. "dots": a field of dots lights up around it.
 * "none": nothing. "theme" (the default) leaves it to the site theme, which brings a mouse
 * reaction of its own: see `backdropOf` below.
 */
export type BackdropKind = "theme" | "rings" | "trail" | "spotlight" | "dots" | "none";

/**
 * What drifts down the page by itself (components/backdrop/Falling.tsx): snow, with seasonal
 * and funny ones beside it. "season" picks one of the others from today's date.
 */
export const FALLING = [
  "none",
  "season",
  "snow",
  "rain",
  "leaves",
  "petals",
  "fireflies",
  "crescents",
  "confetti",
  "hearts",
  "emoji",
  "words",
] as const;
export type FallingKind = (typeof FALLING)[number];

/** Effects that can be changed or switched off without touching the design. */
export interface Effects {
  pointer: PointerStyle;
  /** "emoji": the one that is the pointer. */
  pointerEmoji: string;
  /** "tag" and "comment": the name written under the arrow, whose first letter is in the pin. */
  pointerName: string;
  backdrop: BackdropKind;
  /** The two glows of the brand colours that sit still behind the page. */
  glow: "off" | "soft" | "strong";
  /** How the page opens: as it is, or built before the visitor's eyes (components/LoadBuild.tsx). */
  load: "none" | "build";
  /** "build": the names on the pointers that build it, one to a line. */
  loadNames: string;
  /** What a button does under the mouse, beside taking its hover colours. */
  button: "shine" | "fill" | "lift" | "plain";
  /** What cards are made of. */
  cards: "glass" | "solid" | "outline";
  /** On glass: a highlight follows the mouse across a card. */
  cardLight: boolean;
  /** The corners of cards, panels and pictures. Buttons and pills stay round. */
  corners: "round" | "soft" | "square";
  /** The site's thread at the right edge, or a plain slim bar. */
  scrollbar: "thread" | "bar";
  /** The round "back to top" button in the corner. */
  toTop: boolean;
  /** How the strips of brands move. */
  strip: "slow" | "normal" | "fast" | "still";
  /** What drifts down the page, and how much of it. */
  falling: FallingKind;
  fallingAmount: "few" | "some" | "many";
  /** Over the page's content instead of behind it. */
  fallingFront: boolean;
  /** "emoji": the ones that fall, typed one after the other. */
  fallingEmoji: string;
  /** "words": the lines that fall, one to a line. */
  fallingWords: string;
}

export const effects: Effects = {
  pointer: "theme",
  pointerEmoji: "👆",
  pointerName: "Fares Karm",
  backdrop: "theme",
  glow: "soft",
  load: "none",
  loadNames: ["Fares", "Branding", "UI/UX", "Motion", "Graphic"].join("\n"),
  button: "shine",
  cards: "glass",
  cardLight: true,
  corners: "round",
  scrollbar: "thread",
  toTop: true,
  strip: "normal",
  falling: "none",
  fallingAmount: "some",
  fallingFront: false,
  fallingEmoji: "\u2615 \ud83c\udfa8 \u270f\ufe0f \ud83d\udca1",
  fallingWords: [
    "final_final_v3.psd",
    "make the logo bigger",
    "Ctrl + Z",
    "can you make it pop?",
    "just one small change",
    "ASAP",
    "it was due yesterday",
  ].join("\n"),
};

const MONO = '"Geist Mono Variable"';

export const theme: Theme = {
  brand: { teal: "#3fb6b2", blue: "#2f6fb3", navy: "#0c1d3a", yellow: "#f5d33a", red: "#e3262b" },
  // Rubik: the nearest match to the letters of the "Fares Karm" wordmark in the logo.
  fonts: { display: '"Rubik Variable"', body: '"Rubik Variable"', mono: MONO },
  fontFiles: [],
  // Off-white page, grey cards, near-black text.
  light: {
    bg: "#f5f6f7",
    surface: "#e9ecf0",
    fg: "#0a0f1a",
    muted: "#525c6e",
    line: "rgba(10, 15, 26, 0.12)",
    accent: "#0a6e69",
    // The filled button is the text colour turned inside out, and does not change colour
    // under the mouse: the streak of light is its hover.
    button: "#0a0f1a",
    buttonText: "#f5f6f7",
    buttonHover: "#0a0f1a",
    buttonHoverText: "#f5f6f7",
  },
  dark: {
    bg: "#05080f",
    surface: "#0c1320",
    fg: "#f3f6f8",
    muted: "#9aa6b8",
    line: "rgba(255, 255, 255, 0.12)",
    accent: "#3fb6b2",
    button: "#f3f6f8",
    buttonText: "#05080f",
    buttonHover: "#f3f6f8",
    buttonHoverText: "#05080f",
  },
};

/**
 * A site theme ("skin"): the shape of the whole site, over the same colours. "studio" is the
 * site as it was designed. The others change corners, edges, shadows, the backdrop and, for
 * three of them, the headline font; the colours stay the ones Identity sets, so every skin
 * is still the same brand. The stylesheet draws each from one attribute, data-skin (index.css).
 */
export const SKINS = ["studio", "pixel", "cartoon", "blueprint", "magazine", "neon"] as const;
export type Skin = (typeof SKINS)[number];

/** The fonts a skin is set in, which must be fetched when it is worn. */
const skinFonts: Partial<Record<Skin, string>> = {
  pixel: '"Pixelify Sans Variable"',
  cartoon: '"Baloo Bhaijaan 2 Variable"',
  magazine: '"Fraunces Variable"',
};

/** Fetches a skin's font. For anything that shows a skin without putting the page in it. */
export const loadSkin = (skin: Skin) => {
  const font = skinFonts[skin];
  if (font) loadFont(font);
};

/** Puts the page in a skin. */
export function applySkin(skin: Skin = "studio") {
  if (skin === "studio") delete document.documentElement.dataset.skin;
  else document.documentElement.dataset.skin = skin;
  loadSkin(skin);
  // "By the theme": the pointer changes with the skin.
  settlePointer();
}

/** "buttonText" is written "--button-text". */
const variable = (name: string) => `--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;

/**
 * A theme's variables for one look, by name: what the stylesheet reads. Set on an element,
 * they show that look inside it whatever the page around it wears (the dashboard's preview).
 */
export const lookVariables = (value: Theme, look: "light" | "dark"): Record<string, string> => ({
  ...Object.fromEntries(Object.entries(value.brand).map(([name, colour]) => [`--brand-${name}`, colour])),
  "--display-font": value.fonts.display,
  "--body-font": value.fonts.body,
  "--mono-font": value.fonts.mono,
  ...Object.fromEntries(Object.entries(value[look]).map(([name, colour]) => [variable(name), colour])),
});

const rules = (variables: Record<string, string>) =>
  Object.entries(variables)
    .map(([name, value]) => `${name}:${value};`)
    .join("");

/** The theme as CSS: the light palette on the page itself, the dark one under its switch. */
export const themeCss = (value: Theme) =>
  `${value.fontFiles.map(fontFace).join("")}:root{${rules(lookVariables(value, "light"))}}[data-theme="dark"]{${rules(
    Object.fromEntries(Object.entries(value.dark).map(([name, colour]) => [variable(name), colour])),
  )}}`;

/** Writes the theme into the page. Called once at start, and again whenever it is edited. */
export function applyTheme(value: Theme = theme) {
  let sheet = document.getElementById("site-theme");
  if (!sheet) {
    sheet = document.createElement("style");
    sheet.id = "site-theme";
    document.head.append(sheet);
  }
  sheet.textContent = themeCss(value);
  Object.values(value.fonts).forEach(loadFont);
}

/** How bright a colour ("#rrggbb") is to the eye, from 0 (black) to 1 (white). */
const brightness = (hex: string) => {
  const value = parseInt(hex.slice(1), 16);
  const [red, green, blue] = [value >> 16, (value >> 8) & 255, value & 255].map((part) => {
    const share = part / 255;
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** The contrast between two colours, from 1 (the same) to 21 (black on white). Text needs 4.5. */
export const contrast = (one: string, other: string) => {
  const [light, dark] = [brightness(one), brightness(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

/**
 * The words on the browser's tab and the small picture beside them. `icon` empty is the
 * site's built-in one.
 */
export function applyTab(title: string, icon: string) {
  document.title = title;
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const address = icon || "/favicon.svg";
  if (!link || link.getAttribute("href") === address) return;
  // The built-in icon is an SVG; another may be a PNG, so the kind is left for the browser to read.
  link.removeAttribute("type");
  link.href = address;
}

/**
 * Puts the page in dark or light. A site with one look is always in it. With both, a
 * visitor's own choice (the header's switch, remembered in this browser) comes first, then
 * what the site is set to open in. `fresh` leaves the remembered choice out: the dashboard's
 * preview uses it, so what a new visitor gets can be seen on a computer that already chose.
 * index.html makes the same choice before the first paint, for the look the site is built with.
 */
export function applyLook(
  look: { modes: "both" | "dark" | "light"; first: "device" | "dark" | "light" },
  fresh = false,
) {
  let chosen: string | null = null;
  try {
    chosen = fresh ? null : localStorage.getItem("theme");
  } catch {
    // Private browsing: there is no remembered choice.
  }
  const device = () => (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.documentElement.dataset.theme =
    look.modes !== "both"
      ? look.modes
      : chosen === "light" || chosen === "dark"
        ? chosen
        : look.first === "device"
          ? device()
          : look.first;
}

/**
 * The pointer each site theme brings, for "By the theme": Studio its ring and dot, Pixel
 * art a blocky arrow, Cartoon a spot, Blueprint a crosshair, Magazine the dot alone, Neon
 * a comet (not the glow: Neon's backdrop already carries a glow under the mouse, and two
 * would only be one, brighter).
 */
const skinPointers: Record<Skin, Exclude<PointerStyle, "theme">> = {
  studio: "ring",
  pixel: "pixel",
  cartoon: "spot",
  blueprint: "crosshair",
  magazine: "dot",
  neon: "comet",
};

/** The pointer that is drawn, once "By the theme" is settled. */
export const pointerOf = (style: PointerStyle, skin: Skin = "studio") => (style === "theme" ? skinPointers[skin] : style);

/** The first whole character of what was typed: an emoji can be several code points long. */
const firstGlyph = (text: string) => {
  const typed = text.trim();
  if (!typed) return "";
  if (typeof Intl.Segmenter !== "function") return Array.from(typed)[0];
  return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(typed)][0].segment;
};

let pickedPointer: PointerStyle = effects.pointer;
const settlePointer = () => {
  const root = document.documentElement;
  root.dataset.pointer = pointerOf(pickedPointer, (root.dataset.skin as Skin | undefined) ?? "studio");
};

/** Sets the site's pointer. The stylesheet draws each one from this one attribute. */
export function applyPointer(
  style: PointerStyle = effects.pointer,
  emoji: string = effects.pointerEmoji,
  name: string = effects.pointerName,
) {
  pickedPointer = style;
  const root = document.documentElement;
  // Short enough to stay a label: a long line would trail across the page.
  const written = name.trim().slice(0, 24) || effects.pointerName;
  root.style.setProperty("--pointer-emoji", JSON.stringify(firstGlyph(emoji) || effects.pointerEmoji));
  root.style.setProperty("--pointer-name", JSON.stringify(written));
  root.style.setProperty("--pointer-initial", JSON.stringify(firstGlyph(written).toUpperCase()));
  settlePointer();
}

/**
 * The effects the stylesheet draws, as attributes: on <html> for the whole site, or on any
 * element to show them inside it (the dashboard's samples).
 */
export const effectAttributes = (value: Effects) => ({
  "data-glow": value.glow,
  "data-button": value.button,
  "data-cards": value.cards,
  "data-card-light": String(value.cardLight),
  "data-corners": value.corners,
  "data-scrollbar": value.scrollbar,
  "data-strip": value.strip,
});

/** Writes the effects onto the page. The pointer included. */
export function applyEffects(value: Effects = effects) {
  applyPointer(value.pointer, value.pointerEmoji, value.pointerName);
  for (const [name, setting] of Object.entries(effectAttributes(value))) document.documentElement.setAttribute(name, setting);
}

/**
 * What answers the mouse behind the page, once "By the theme" is settled: one effect at a
 * time, never two. `drawn` is the one the backdrop canvas draws; `spot` says the theme's
 * own layer (components/backdrop/SkinSpot.tsx) runs instead: Pixel art inks its grid,
 * Cartoon shows its dots, Blueprint draws a crosshair, Neon carries a glow. Studio's own
 * is the rings, and Magazine, being print, has none. Any other pick is drawn as it is, on
 * every theme, and the theme's own stays off.
 */
export function backdropOf(kind: BackdropKind, skin: Skin = "studio"): { drawn: Exclude<BackdropKind, "theme">; spot: boolean } {
  if (kind !== "theme") return { drawn: kind, spot: false };
  if (skin === "studio") return { drawn: "rings", spot: false };
  return { drawn: "none", spot: skin !== "magazine" };
}
