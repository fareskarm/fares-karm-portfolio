// How the hero film is told, apart from its pictures and words: the shape of the story, how
// one scene gives way to the next, what lies over the picture, and how the words come in.
// Everything here is picked in the dashboard's studio (control/screens/hero).
//
// One rule holds the whole thing together: a scene that is standing still fills the screen,
// whatever the story. So any two scenes can be joined by any move, and a film can mix them.

/** The shapes a story can take: what the camera does between two scenes when nothing else is asked for. */
export const STORIES = ["dive", "tunnel", "strip", "cuts", "cards"] as const;
export type Story = (typeof STORIES)[number];

/** The cuts from one full screen to the next. */
export const CUTS = [
  "fade",
  "black",
  "flash",
  "zoom",
  "whip",
  "push",
  "spin",
  "iris",
  "doors",
  "wipe",
  "blinds",
  "tiles",
  "pixels",
  "glitch",
  "burn",
] as const;
export type Cut = (typeof CUTS)[number];

/** What lies over the picture, each with its own strength from 0 to 100. */
export const EFFECTS = [
  "grain",
  "reel",
  "vignette",
  "bars",
  "glow",
  "leak",
  "scan",
  "embers",
  "bokeh",
  "snow",
  "rain",
  "fog",
  "handheld",
  "breathe",
  "mouse",
] as const;
export type EffectId = (typeof EFFECTS)[number];
export type EffectSet = Partial<Record<EffectId, number>>;

/** The colour of the picture, as a film is graded. */
export const GRADES = ["none", "cinema", "golden", "cool", "night", "faded", "mono", "brand"] as const;
export type Grade = (typeof GRADES)[number];

/** How a chapter's words come in, and go out the same way. */
export const CAPTIONS = ["rise", "mask", "letters", "type", "blur", "slam", "wide"] as const;
export type CaptionWay = (typeof CAPTIONS)[number];
export const PLACES = ["corner", "side", "centre"] as const;
export type CaptionPlace = (typeof PLACES)[number];

/** The ground of the closing card. */
export const ENDS = ["blue", "night", "photo"] as const;
export type EndLook = (typeof ENDS)[number];

// ---- The pieces laid over one scene ----

export const FRAMES = ["tape", "border", "polaroid", "pin", "wood", "lamp", "print", "soft", "none"] as const;
export type Frame = (typeof FRAMES)[number];
export const SHAPES = ["own", "place", "wide", "square", "tall"] as const;
export type Shape = (typeof SHAPES)[number];
export const MOTIONS = ["still", "depth", "pop", "sway", "float"] as const;
export type Motion = (typeof MOTIONS)[number];
export const INKS = ["white", "yellow", "teal", "blue", "navy"] as const;
export type Ink = (typeof INKS)[number];
export const WEIGHTS = ["light", "bold", "heavy"] as const;
export type Weight = (typeof WEIGHTS)[number];
export const ALIGNS = ["left", "center", "right"] as const;
export type Align = (typeof ALIGNS)[number];

/** A picture or a few words placed on a scene. It belongs to the scene and moves with it. */
export interface SceneLayer {
  id: string;
  /** A picture's address. A piece of words has none. */
  src?: string;
  /** The words of a piece that is words. */
  text?: string;
  /** The colour of the words: a colour of the brand by its name, or any other by its code (#rrggbb). */
  ink?: string;
  /** Left out: heavy, and centred. */
  weight?: Weight;
  align?: Align;
  /** A picture filled with one colour, such as a mark cut out of its ground. Left out: its own colours. */
  tint?: string;
  /** Its middle and its width, as parts of the scene from 0 to 1. */
  x: number;
  y: number;
  w: number;
  /** Degrees. */
  turn: number;
  shape: Shape;
  /** The width of its place against the height, for a piece made to fill a frame or a screen ("place"). */
  ratio?: number;
  frame: Frame;
  /** How much light falls on it (0 to 100), and how warm that light is. */
  light: number;
  warm: number;
  motion: Motion;
  hidden?: boolean;
}

// ---- What stands over the picture: words, dots, buttons ----

export const SCENE_OVERS = ["title", "line", "chapter"] as const;
export const FILM_OVERS = ["dots", "buttons", "hint"] as const;
export const END_OVERS = ["logo", "headline", "subline", "links", "more"] as const;
export const OVERS = [...SCENE_OVERS, ...FILM_OVERS, ...END_OVERS] as const;
export type OverId = (typeof OVERS)[number];

export const DOT_LOOKS = ["dots", "rings", "dashes", "numbers", "names"] as const;
export const BUTTON_LOOKS = ["glass", "solid", "line", "text"] as const;
export const BUTTON_SHAPES = ["pill", "rounded", "square"] as const;

/** How far something stands from where it was built, as parts of the screen, and its size against the built one. */
export interface Spot {
  x: number;
  y: number;
  size: number;
}

/** One thing over the picture. Whatever is left out stays as it was built. */
export interface OverItem {
  /** Its colour, and a second one: the dot you are on, or the words on a filled button. */
  ink?: string;
  ink2?: string;
  weight?: Weight;
  align?: Align;
  caps?: boolean;
  /** Letters drawn by their edge alone. */
  fill?: "outline";
  look?: (typeof DOT_LOOKS)[number] | (typeof BUTTON_LOOKS)[number];
  shape?: (typeof BUTTON_SHAPES)[number];
  /** Laid the other way: the dots in a row, the buttons one over the other. */
  row?: boolean;
  /** Buttons with their sign and no words. */
  bare?: boolean;
  /** Of the two buttons, the only one that shows. */
  only?: "play" | "skip";
  hidden?: boolean;
  /** A phone has its own place and size, so what is moved on one screen never spoils the other. */
  desktop?: Spot;
  phone?: Spot;
}
export type OverSet = Partial<Record<OverId, OverItem>>;

export interface FilmSettings {
  story: Story;
  /** The cut used where the story asks for one. "mix": a different one every time. */
  cut: Cut | "mix";
  grade: Grade;
  effects: EffectSet;
  caption: CaptionWay;
  place: CaptionPlace;
  /** The dark behind the words, 0 to 100. */
  shade: number;
  /** How far the visitor scrolls for one scene, in screens. */
  pace: number;
  /** The part of that during which the scene stands still, 0 to 0.6. */
  hold: number;
  /** Auto play: seconds a scene. */
  play: number;
  /** The words of the film's own buttons. An empty one falls back on the built-in words. */
  words: { chapter: string; hint: string; play: string; pause: string; skip: string; more: string };
  show: { chapter: boolean; dots: boolean; hint: boolean; buttons: boolean };
  end: EndLook;
  /** Seconds the skip button takes to reach the work. Left out: the browser's own scroll. */
  glide?: number;
  over?: OverSet;
}

export const builtInFilm: FilmSettings = {
  story: "dive",
  cut: "zoom",
  grade: "none",
  effects: {},
  caption: "rise",
  place: "corner",
  shade: 100,
  // Kept short: at 1.5 the film was ten screens long, a third of the page before any work.
  pace: 0.75,
  hold: 0.16,
  play: 2.6,
  words: { chapter: "", hint: "", play: "", pause: "", skip: "", more: "" },
  show: { chapter: true, dots: true, hint: true, buttons: true },
  end: "blue",
};

/** The words of the film's own buttons while none are written. */
export const filmWords = (film: FilmSettings) => {
  const { words } = film;
  return {
    chapter: words.chapter.trim() || "Chapter",
    hint: words.hint.trim() || (film.story === "dive" || film.story === "tunnel" ? "Scroll to dive in" : "Scroll to start"),
    play: words.play.trim() || "Auto play",
    pause: words.pause.trim() || "Pause",
    skip: words.skip.trim() || "Skip to the work",
    more: words.more.trim() || "Scroll for the work",
  };
};

/** What a ready-made look sets. Pictures, words and pieces are never touched by one. */
export type FilmStyle = Pick<FilmSettings, "story" | "cut" | "grade" | "effects" | "caption" | "place" | "shade" | "pace" | "hold">;

const styleOf = ({ story, cut, grade, effects, caption, place, shade, pace, hold }: FilmSettings): FilmStyle => ({
  story,
  cut,
  grade,
  effects,
  caption,
  place,
  shade,
  pace,
  hold,
});

/** Ready-made looks, each a whole film in one press. The first is the film as it was built. */
export const LOOKS = {
  built: styleOf(builtInFilm),
  blockbuster: { story: "cuts", cut: "zoom", grade: "cinema", effects: { bars: 60, grain: 30, handheld: 35, vignette: 45 }, caption: "slam", place: "centre", shade: 70, pace: 0.9, hold: 0.25 },
  corridor: { story: "tunnel", cut: "zoom", grade: "none", effects: { mouse: 60, vignette: 40, bokeh: 35 }, caption: "mask", place: "corner", shade: 90, pace: 0.9, hold: 0.2 },
  reel: { story: "strip", cut: "push", grade: "faded", effects: { reel: 60, grain: 55, vignette: 55 }, caption: "type", place: "corner", shade: 90, pace: 0.85, hold: 0.22 },
  deck: { story: "cards", cut: "push", grade: "none", effects: { mouse: 40 }, caption: "mask", place: "side", shade: 90, pace: 0.85, hold: 0.2 },
  campfire: { story: "cuts", cut: "burn", grade: "golden", effects: { embers: 60, glow: 40, breathe: 40, vignette: 40 }, caption: "blur", place: "corner", shade: 100, pace: 0.85, hold: 0.2 },
  signal: { story: "cuts", cut: "glitch", grade: "cool", effects: { scan: 45, grain: 35, handheld: 25 }, caption: "letters", place: "corner", shade: 90, pace: 0.8, hold: 0.22 },
  showreel: { story: "cuts", cut: "mix", grade: "none", effects: { breathe: 45, vignette: 30 }, caption: "wide", place: "centre", shade: 80, pace: 0.8, hold: 0.24 },
} satisfies Record<string, FilmStyle>;
export type LookId = keyof typeof LOOKS;
export const LOOK_IDS = Object.keys(LOOKS) as LookId[];
