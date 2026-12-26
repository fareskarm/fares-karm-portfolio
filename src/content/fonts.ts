// The fonts the site can be set in. Every one is an open-licence font served from the site
// itself (the Fontsource packages), never from another company's servers. Rubik and Geist
// Mono, the two the site is built with, load with the page (main.tsx); any other loads only
// once it is chosen, so a visitor never downloads a font the site does not use.

export interface FontOption {
  /** The name as people know it. */
  name: string;
  /** The name as CSS writes it. */
  family: string;
  kind: "sans" | "serif" | "mono";
  /** Fetches the font's files. Absent for the two that load with the page. */
  load?: () => Promise<unknown>;
}

export const fontOptions: FontOption[] = [
  { name: "Rubik", family: '"Rubik Variable"', kind: "sans" },
  { name: "Inter", family: '"Inter Variable"', kind: "sans", load: () => import("@fontsource-variable/inter/index.css") },
  { name: "Manrope", family: '"Manrope Variable"', kind: "sans", load: () => import("@fontsource-variable/manrope/index.css") },
  { name: "Sora", family: '"Sora Variable"', kind: "sans", load: () => import("@fontsource-variable/sora/index.css") },
  { name: "Outfit", family: '"Outfit Variable"', kind: "sans", load: () => import("@fontsource-variable/outfit/index.css") },
  {
    name: "Plus Jakarta Sans",
    family: '"Plus Jakarta Sans Variable"',
    kind: "sans",
    load: () => import("@fontsource-variable/plus-jakarta-sans/index.css"),
  },
  { name: "DM Sans", family: '"DM Sans Variable"', kind: "sans", load: () => import("@fontsource-variable/dm-sans/index.css") },
  {
    name: "Space Grotesk",
    family: '"Space Grotesk Variable"',
    kind: "sans",
    load: () => import("@fontsource-variable/space-grotesk/index.css"),
  },
  {
    name: "Bricolage Grotesque",
    family: '"Bricolage Grotesque Variable"',
    kind: "sans",
    load: () => import("@fontsource-variable/bricolage-grotesque/index.css"),
  },
  // The two below came in with the site themes (content/theme.ts, "skins"): the pixel-art
  // one and the cartoon one are set in them. Baloo Bhaijaan 2 also holds Arabic letters.
  {
    name: "Pixelify Sans",
    family: '"Pixelify Sans Variable"',
    kind: "sans",
    load: () => import("@fontsource-variable/pixelify-sans/index.css"),
  },
  {
    name: "Baloo Bhaijaan 2",
    family: '"Baloo Bhaijaan 2 Variable"',
    kind: "sans",
    load: () => import("@fontsource-variable/baloo-bhaijaan-2/index.css"),
  },
  { name: "Fraunces", family: '"Fraunces Variable"', kind: "serif", load: () => import("@fontsource-variable/fraunces/index.css") },
  {
    name: "Playfair Display",
    family: '"Playfair Display Variable"',
    kind: "serif",
    load: () => import("@fontsource-variable/playfair-display/index.css"),
  },
  { name: "Geist Mono", family: '"Geist Mono Variable"', kind: "mono" },
  {
    name: "JetBrains Mono",
    family: '"JetBrains Mono Variable"',
    kind: "mono",
    load: () => import("@fontsource-variable/jetbrains-mono/index.css"),
  },
];

/** A font file of his own, uploaded from the dashboard. */
export interface FontFile {
  /** The name it goes by, taken from the file's name. */
  name: string;
  /** "/fonts/name.woff2" */
  src: string;
}

/** How CSS writes the family of an uploaded font. */
export const familyOf = (file: FontFile) => JSON.stringify(file.name);

const FORMATS: Record<string, string> = { woff2: "woff2", woff: "woff", ttf: "truetype", otf: "opentype" };

/** The rule that makes an uploaded font known to the page. It covers every weight the file holds. */
export const fontFace = (file: FontFile) =>
  `@font-face{font-family:${familyOf(file)};src:url(${JSON.stringify(file.src)}) format("${
    FORMATS[file.src.split(".").pop() ?? ""] ?? "woff2"
  }");font-weight:100 900;font-display:swap;}`;

const asked = new Set<string>();

/** Fetches a font of the list above, once. A family it does not know is left to the page. */
export function loadFont(family: string) {
  const option = fontOptions.find((font) => font.family === family);
  if (!option?.load || asked.has(family)) return;
  asked.add(family);
  option.load().catch(() => asked.delete(family));
}

/** Fetches every font of the list, so the dashboard can show each name in its own letters. */
export const loadEveryFont = () => fontOptions.forEach((font) => loadFont(font.family));
