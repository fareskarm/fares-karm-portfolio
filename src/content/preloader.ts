// The preloader: what covers the page while the site's script and first photograph arrive.
// What is set here is read by src/preloader/engine.js, which draws it before any of the
// site's own code has come. Some designs are serious, some funny, some made of the logo:
// Inchworm is the logo's curved half crawling about in search of its dash, and The knight
// is what "Fares" means in Arabic.

export const PRELOADERS = ["mark", "pen", "bigger", "counter", "stuck", "excuses", "letters", "fill", "viewfinder", "slate", "corner", "fonts", "nudge", "grid", "lorem", "worm", "knight", "nap"] as const;
export type PreloaderId = (typeof PRELOADERS)[number];

/** What a design is, for the dashboard's filter. */
export const PRELOADER_TAGS = ["logo", "serious", "funny", "motion"] as const;
export type PreloaderTag = (typeof PRELOADER_TAGS)[number];

export const preloaderTags: Record<PreloaderId, PreloaderTag[]> = {
  mark: ["logo", "serious"],
  pen: ["logo", "motion"],
  bigger: ["logo", "funny"],
  counter: ["serious"],
  stuck: ["funny"],
  excuses: ["funny"],
  letters: ["serious", "motion"],
  fill: ["motion"],
  viewfinder: ["logo", "motion"],
  slate: ["funny", "motion"],
  corner: ["logo", "funny", "motion"],
  fonts: ["funny"],
  nudge: ["logo", "funny", "motion"],
  grid: ["logo", "serious", "motion"],
  lorem: ["funny", "motion"],
  worm: ["logo", "funny", "motion"],
  knight: ["logo", "motion"],
  nap: ["logo", "funny", "motion"],
};

export interface Preloader {
  /** false: the page opens with nothing over it. */
  on: boolean;
  design: PreloaderId;
  /** On every opening of the page, or once a visit (until the tab is closed). */
  often: "always" | "once";
  /** "excuses": what the designer is "doing", one to a line. Empty: the built-in lines. */
  lines: string;
}

// Off until one is picked: what a visitor sees changes on Publish, not when the
// site is built. The engine holds the same value for a page with nothing saved.
export const builtInPreloader: Preloader = {
  on: false,
  design: "mark",
  often: "always",
  lines: [
    "Kerning the kerning",
    "Nudging it 1px to the left",
    "Naming 214 layers",
    "Exporting final_FINAL_v7.png",
    "Making the blue more blue",
    "Aligning to a grid nobody will notice",
  ].join("\n"),
};

/** Saved settings made whole. */
export function completePreloader(saved: unknown): Preloader {
  const copy = (saved && typeof saved === "object" ? saved : {}) as Partial<Preloader>;
  return {
    on: copy.on === true,
    design: (PRELOADERS as readonly unknown[]).includes(copy.design) ? (copy.design as PreloaderId) : builtInPreloader.design,
    often: copy.often === "once" ? "once" : "always",
    lines: typeof copy.lines === "string" ? copy.lines : builtInPreloader.lines,
  };
}
