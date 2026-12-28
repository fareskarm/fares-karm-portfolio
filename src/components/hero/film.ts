// The hero film itself: it follows the scroll, and paints the scene that stands there on one
// canvas the size of the screen.
//
// One element per photograph, each larger than the screen and each kept as a picture of its
// own by the browser, is more than a phone's graphics memory holds: it drops pieces of them
// (white and black blocks in the film) and takes seconds to draw the first screen. Only while
// a photograph is missing are the scenes elements, since the placeholder art is made of them.
//
// The film takes new content while it runs (`update`): only what changed is fetched or made
// again, so the dashboard's studio can show an edit as it is being made.

import type { Cut, EffectSet, FilmSettings, Grade, SceneLayer } from "@/content/hero-film";
import type { HeroContent, SceneItem } from "@/content/parts";
import { bring } from "@/lib/picture";
import { drawCover, openness, outline, solid } from "./covers";
import { drawLayer, makeSprite, moves, type Sprite } from "./layers";

type Extras = typeof import("./extras");

/**
 * A film of up to this many scenes keeps every photograph unpacked. A longer one unpacks only
 * those around the camera, so its length never costs a phone more memory.
 */
const KEEP_ALL = 8;
/** How many photographs the first screen shows: the first, and the one in its portal. */
const FIRST = 2;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The elements the film moves. Read afresh every time: they change with the content. */
export interface FilmParts {
  section: HTMLElement;
  stage: HTMLElement;
  canvas: () => HTMLCanvasElement | null;
  /** Scene elements by place; the last is the closing card. A photograph on the canvas has none. */
  scene: (j: number) => HTMLElement | null;
  caption: (j: number) => HTMLElement | null;
  dot: (j: number) => HTMLElement | null;
  hint: () => HTMLElement | null;
  shade: () => HTMLElement | null;
  controls: () => HTMLElement | null;
  more: () => HTMLElement | null;
}

export interface Film {
  update: (hero: HeroContent) => void;
  /** Travels to a chapter, or stands there at once. */
  goTo: (chapter: number, instant?: boolean) => void;
  /** Plays one join: from a chapter to the next. */
  join: (chapter: number) => void;
  toggle: () => void;
  /** Stands anywhere in the film at once: 1.5 is half way from the second chapter to the third. */
  stand: (place: number) => void;
  /** Holds the camera quite still, so what is laid over the picture to edit it stays in place. */
  still: (on: boolean) => void;
  /** The height of a piece against its width, once it has been made. */
  tall: (layer: string) => number | undefined;
  /** Glides past the film to a section of the page, over so many seconds. */
  leave: (to: HTMLElement, seconds: number) => void;
  stop: () => void;
  end: () => void;
}

/** The scenes that show, in the order of the film. */
export const shownScenes = (hero: HeroContent) => hero.scenes.filter((scene) => !scene.hidden);
/** With a photograph in every scene the film is painted on the canvas. */
export const onCanvas = (scenes: SceneItem[]) => scenes.length > 0 && scenes.every((scene) => !!scene.photo);
const lengthOf = (scene: SceneItem) => clamp(scene.time || 1, 0.3, 4);
const paceOf = (film: FilmSettings) => clamp(film.pace || 0.75, 0.3, 3);
/** How many screens the whole film is scrolled over, its last one left out. */
export const filmLength = (scenes: SceneItem[], film: FilmSettings) => scenes.reduce((sum, scene) => sum + lengthOf(scene), 0) * paceOf(film);

export function startFilm(parts: FilmParts, first: HeroContent, told: { playing: (on: boolean) => void; at?: (place: number) => void }): Film {
  const { section, stage } = parts;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  let scenes: SceneItem[] = [];
  let settings: FilmSettings = first.film;
  /** Scenes plus the closing card. */
  let COUNT = 1;
  /** Where each chapter starts, in scene lengths. */
  let starts: number[] = [0];
  let film = false;
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let extras: Extras | null = null;
  let alive = true;

  /** Every picture the film uses, by its address, once it has arrived. */
  const pictures = new Map<string, HTMLImageElement>();
  const asked = new Set<string>();
  /** The photographs unpacked, ready to be drawn without a wait. */
  const bitmaps = new Map<string, ImageBitmap>();
  const unpacking = new Set<string>();
  /** The pieces on the scenes, made: each with what it was made from. */
  const sprites = new Map<string, { from: string; sprite: Sprite | null }>();

  let W = 0;
  let H = 0;
  let vw = 0;
  let vh = 0;
  let ox = 0;
  let oy = 0;
  let segH = 1;
  /** The canvas's own points for one of the screen's. */
  let ratio = 1;
  /** The closing card's colours. */
  let endInk: CanvasGradient | string = "#3f8fb8";
  let endBlur: { of: string; picture: HTMLCanvasElement } | null = null;

  let cur = 0;
  let raf = 0;
  let last = performance.now();
  let shownActive = -1;
  /** The film's place when it was last drawn, and whether anything else has changed since. */
  let drawn = -1;
  let dirty = true;
  /** Raised by any change of picture, size or setting: a screen painted before it is painted again. */
  let version = 0;
  let onScreen = true;
  /** The clock of whatever moves by itself, and when the film was last drawn for it. */
  let clock = 0;
  let ticked = 0;
  /** The mouse from the middle of the stage, -1 to 1 each way: where it is, and where the camera has it. */
  const mouse = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };

  const changed = () => {
    version++;
    dirty = true;
    wake();
  };

  // ---- Where things are ----

  // How much of the stage the visitor sees: a phone's browser bars cover its foot until
  // they are put away. The words and buttons over the film keep clear of that (--cut).
  const seen = () => stage.style.setProperty("--seen", `${window.innerHeight}px`);
  const layout = () => {
    seen();
    vw = stage.clientWidth;
    vh = stage.clientHeight;
    W = Math.max(vw, (vh * 16) / 9); // the scene always covers the viewport
    H = (W * 9) / 16;
    ox = (vw - W) / 2;
    oy = (vh - H) / 2;
    segH = vh * paceOf(settings);
    section.style.height = `${starts[COUNT - 1] * segH + vh}px`;
    for (let j = 0; j < COUNT; j++) {
      const el = parts.scene(j);
      if (!el) continue;
      el.style.width = `${W}px`;
      el.style.height = `${H}px`;
      el.style.fontSize = `${W / 100}px`;
      el.style.setProperty("--fit", String(Math.min(1, (vw / W) * 2)));
    }
    if (canvas && ctx) {
      // Twice the screen's own points is as sharp as the photographs are.
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(vw * sharp));
      const ch = Math.max(1, Math.round(vh * sharp));
      // A phone's bars coming and going change nothing here: a canvas given its size again is wiped.
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ratio = canvas.width / vw;
      // The stylesheet's 135 degrees, across the scene.
      const reach = ((W + H) * Math.SQRT1_2) / 2;
      const ink = ctx.createLinearGradient(W / 2 - reach * Math.SQRT1_2, H / 2 - reach * Math.SQRT1_2, W / 2 + reach * Math.SQRT1_2, H / 2 + reach * Math.SQRT1_2);
      for (const [at, colour] of settings.end === "night" ? ([[0, "#1b3358"], [0.5, "#0f1d35"], [1, "#05080f"]] as const) : ([[0, "#5bb9c4"], [0.45, "#3f8fb8"], [1, "#2a62a6"]] as const))
        ink.addColorStop(at, colour);
      endInk = ink;
    }
    changed();
  };

  /** The place in the film, in chapters, that a distance scrolled stands for, and back. */
  const placeAt = (units: number) => {
    let i = 0;
    while (i < COUNT - 2 && units >= starts[i + 1]) i++;
    if (COUNT === 1) return 0;
    return clamp(i + (units - starts[i]) / (starts[i + 1] - starts[i]), 0, COUNT - 1);
  };

  const unitsAt = (place: number) => {
    const i = clamp(Math.floor(place), 0, Math.max(0, COUNT - 2));
    return COUNT === 1 ? 0 : starts[i] + (place - i) * (starts[i + 1] - starts[i]);
  };

  // ---- Travelling by itself ----

  // The page can scroll by itself, so the film plays without the visitor's hand: quickly to
  // a chapter whose dot was clicked, or steadily to the end on auto play.
  let jump = 0;
  let autoPlaying = false;
  const cancelJump = () => {
    cancelAnimationFrame(jump);
    jump = 0;
    if (autoPlaying) {
      autoPlaying = false;
      told.playing(false);
    }
  };
  const travel = (chapter: number, duration: (chapters: number) => number, ease: (p: number) => number, instant = reduceMotion) =>
    glide(section.getBoundingClientRect().top + window.scrollY + unitsAt(clamp(chapter, 0, COUNT - 1)) * segH, duration, ease, instant);
  const glide = (to: number, duration: (chapters: number) => number, ease: (p: number) => number, instant = reduceMotion) => {
    const from = window.scrollY;
    if (instant) {
      window.scrollTo({ top: to, behavior: "instant" });
      cancelJump();
      return;
    }
    const length = duration(Math.abs(to - from) / segH);
    const start = performance.now();
    const step = (now: number) => {
      const p = clamp((now - start) / length);
      window.scrollTo({ top: from + (to - from) * ease(p), behavior: "instant" });
      if (p < 1) jump = requestAnimationFrame(step);
      else cancelJump();
    };
    jump = requestAnimationFrame(step);
  };
  const inOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
  // A dot: fast, a far chapter takes longer, up to three seconds.
  const goTo = (chapter: number, instant = false) => {
    cancelJump();
    travel(
      chapter,
      (chapters) => clamp(500 + chapters * 550, 700, 3000),
      inOut,
      instant || reduceMotion,
    );
    if (instant) {
      cur = chapter;
      changed();
    }
  };
  const join = (chapter: number) => {
    goTo(chapter, true);
    travel(
      chapter + 1,
      () => 2200,
      (p) => p,
      false,
    );
  };
  // Auto play: an even pace with time to read each caption. Pressing again pauses.
  const toggle = () => {
    if (autoPlaying) return cancelJump();
    cancelJump();
    autoPlaying = true;
    told.playing(true);
    travel(
      COUNT - 1,
      (chapters) => chapters * clamp(settings.play || 2.6, 0.8, 12) * 1000,
      (p) => p,
    );
  };
  // The visitor scrolling by hand always wins. A press on the film's own buttons
  // is not scrolling: they decide for themselves what happens.
  const interrupt = (event: Event) => {
    if (event.target instanceof Element && event.target.closest("[data-hero-control]")) return;
    cancelJump();
  };

  // ---- Painting a scene ----

  const hide = (el: HTMLElement) => {
    el.style.visibility = "hidden";
    // Nothing is kept ready for a scene that is not shown.
    el.style.willChange = "auto";
  };
  /** One scene's photograph, cut to cover 16:9 as the stylesheet cut it. */
  const paint = (g: CanvasRenderingContext2D, j: number) => {
    const src = scenes[j].photo ?? "";
    const picture = bitmaps.get(src) ?? pictures.get(src);
    if (!picture) {
      // Still on its way: the scene's own colour, never the blank of the photograph around it.
      g.fillStyle = scenes[j].tint[1];
      g.fillRect(0, 0, W, H);
      return;
    }
    const pw = "naturalWidth" in picture ? picture.naturalWidth : picture.width;
    const ph = "naturalHeight" in picture ? picture.naturalHeight : picture.height;
    const sw = Math.min(pw, (ph * 16) / 9);
    const sh = Math.min(ph, (pw * 9) / 16);
    g.drawImage(picture, (pw - sw) / 2, (ph - sh) / 2, sw, sh, 0, 0, W, H);
  };
  /** The ground of the closing card. */
  const paintEnd = (g: CanvasRenderingContext2D) => {
    const src = scenes.at(-1)?.photo ?? "";
    const picture = pictures.get(src);
    if (settings.end === "photo" && picture) {
      if (endBlur?.of !== src) {
        // Shrunk to a few points and drawn large again: a blur that costs nothing.
        const small = document.createElement("canvas");
        small.width = 40;
        small.height = 22;
        const s = small.getContext("2d")!;
        s.imageSmoothingQuality = "high";
        s.drawImage(picture, 0, 0, 40, 22);
        endBlur = { of: src, picture: small };
      }
      g.drawImage(endBlur.picture, 0, 0, W, H);
      g.fillStyle = "rgba(5, 8, 15, 0.55)";
    } else g.fillStyle = endInk;
    g.fillRect(0, 0, W, H);
  };

  const font = () => getComputedStyle(stage).fontFamily || "sans-serif";
  /** How many points a scene is wide when a piece on it is made. */
  const SCALE = coarse ? 1800 : 2400;
  const spriteOf = (layer: SceneLayer) => {
    const img = layer.src ? (pictures.get(layer.src) ?? null) : null;
    // Everything that changes how it looks, and nothing that only moves it.
    const { src, text, ink, weight, align, tint, w, shape, ratio, frame, light, warm } = layer;
    const from = JSON.stringify([src, text, ink, weight, align, tint, w, shape, ratio, frame, light, warm, !!img]);
    let known = sprites.get(layer.id);
    if (known?.from !== from) {
      known = { from, sprite: makeSprite(layer, img, font(), SCALE) };
      sprites.set(layer.id, known);
    }
    return known.sprite;
  };
  /** Whether a piece lies across the scene's opening: it is then drawn over what the opening holds, and not lost behind it. */
  const crosses = ({ flat, portal: p }: SceneItem, { x, y, w }: SceneLayer, ratio: number) =>
    !flat && Math.abs(x - p.cx) < (w + p.w) / 2 && Math.abs(y - p.cy) < ((w * ratio * W) / H + (p.h ?? p.w)) / 2;
  const anyCrosses = (scene: SceneItem) => !!scene.layers?.some((layer) => !layer.hidden && crosses(scene, layer, spriteOf(layer)?.ratio ?? 0));
  /** The pieces on a scene, those under its opening or those over it. `came`: how far the scene has arrived. `gone`: how far the camera has left it. */
  const pieces = (g: CanvasRenderingContext2D, j: number, came: number, gone: number, over = false) => {
    scenes[j].layers?.forEach((layer, at) => {
      if (layer.hidden) return;
      const sprite = spriteOf(layer);
      if (sprite && over === crosses(scenes[j], layer, sprite.ratio)) drawLayer(g, layer, sprite, at, W, H, clock, came, gone, reduceMotion || quiet ? 0 : eased.x, reduceMotion || quiet ? 0 : eased.y);
    });
  };
  const coversOf = (scene: SceneItem) => (scene.cover?.pictures ?? []).map((src) => pictures.get(src) ?? null);

  /** A whole scene standing still: its photograph, its pieces, and what its opening holds. */
  const whole = (g: CanvasRenderingContext2D, j: number, came: number, depth = 0) => {
    if (j >= scenes.length) return paintEnd(g);
    const scene = scenes[j];
    paint(g, j);
    pieces(g, j, came, 0);
    if (scene.flat || depth > 2) return;
    const p = scene.portal;
    const covers = coversOf(scene);
    if (solid(scene.cover, covers)) {
      drawCover(g, scene.cover!, covers, p, W, H, 0);
      return pieces(g, j, came, 0, true);
    }
    const ph = p.h ?? p.w;
    const k = Math.max(p.w, ph);
    g.save();
    outline(g, p, (p.cx - p.w / 2) * W, (p.cy - ph / 2) * H, p.w * W, ph * H, (p.r ?? 0) * W);
    g.clip();
    g.translate((p.cx - k / 2) * W, (p.cy - k / 2) * H);
    g.scale(k, k);
    whole(g, j + 1, 1, depth + 1);
    g.restore();
    pieces(g, j, came, 0, true);
  };

  /** Whole scenes painted as the screen shows them, for the moves that hold more than one at a time. */
  const plates = new Map<number, { picture: HTMLCanvasElement; version: number }>();
  const spare: HTMLCanvasElement[] = [];
  const restless = (scene?: SceneItem) => !!scene?.layers?.some((layer) => !layer.hidden && layer.motion !== "still");
  const plate = (j: number, came: number) => {
    if (j < 0 || j >= COUNT) return null;
    let known = plates.get(j);
    if (known && known.version === version && !restless(scenes[j])) return known.picture;
    // No sharper than the photographs are: a sheet this size is held for every scene in sight.
    const scale = Math.min(ratio, (coarse ? 1600 : 2000) / W);
    const cw = Math.max(1, Math.round(vw * scale));
    const ch = Math.max(1, Math.round(vh * scale));
    const picture = known?.picture ?? spare.pop() ?? document.createElement("canvas");
    if (picture.width !== cw || picture.height !== ch) {
      picture.width = cw;
      picture.height = ch;
    }
    const g = picture.getContext("2d", { alpha: false })!;
    g.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);
    g.imageSmoothingQuality = "medium";
    whole(g, j, came);
    known = { picture, version };
    plates.set(j, known);
    return picture;
  };
  const tidy = (i: number) => {
    for (const [j, { picture }] of plates)
      if (j < i - 1 || j > i + 4) {
        plates.delete(j);
        if (spare.length < 2) spare.push(picture);
        else picture.width = picture.height = 0;
      }
  };

  // ---- Bringing the pictures in ----

  /** Whether scene j is close enough to the camera to be kept unpacked. */
  const near = (j: number) => scenes.length <= KEEP_ALL || (j >= Math.floor(cur) - 1 && j <= Math.floor(cur) + 4);
  /** Unpacks the photographs around the camera, and lets go of the ones it has left behind. */
  const unpack = () => {
    const wanted = new Set(scenes.filter((_, j) => near(j)).map((scene) => scene.photo ?? ""));
    for (const [src, bitmap] of bitmaps)
      if (!wanted.has(src)) {
        bitmap.close();
        bitmaps.delete(src);
      }
    for (const src of wanted) {
      const img = pictures.get(src);
      if (!img || bitmaps.has(src) || unpacking.has(src) || typeof createImageBitmap !== "function") continue;
      unpacking.add(src);
      createImageBitmap(img).then(
        (bitmap) => {
          unpacking.delete(src);
          // The page has gone, or the camera has left while this was being unpacked.
          if (!alive || !scenes.some((scene, j) => scene.photo === src && near(j))) return bitmap.close();
          bitmaps.set(src, bitmap);
          changed();
        },
        () => unpacking.delete(src),
      );
    }
  };
  let unpackedAt = 0;

  /** Asks for a picture once. One that does not load leaves the scene's own colour, or the piece, out. */
  const fetchOne = (src: string | undefined, priority: "auto" | "low"): Promise<void> => {
    if (!src || !alive || asked.has(src)) return Promise.resolve();
    asked.add(src);
    return bring(src, priority).then(
      (img) => {
        if (!alive) return;
        pictures.set(src, img);
        unpack();
        changed();
      },
      () => {},
    );
  };
  // The photographs, decoded away from the page's own work so the first dive does not wait
  // for one, each with what stands in its opening. Until a picture is here the scene shows
  // its own colour, and the next scene shows in an opening whose cover is still coming.
  const fetchScene = (j: number) =>
    Promise.all([fetchOne(scenes[j]?.photo, j < FIRST ? "auto" : "low"), ...(scenes[j]?.cover?.pictures ?? []).map((src) => fetchOne(src, "low"))]);
  const fetchPieces = (j: number) => Promise.all((scenes[j]?.layers ?? []).map((layer) => fetchOne(layer.src, "low")));
  // The first screen's photographs come at once. The rest wait until the page has finished
  // opening, so they never slow it down, then come in order, two at a time. A visitor who
  // starts the dive before that sets them off.
  let resting = false;
  const fetchRest = () => {
    if (!film || !alive) return;
    resting = true;
    let j = 0;
    const next = (): Promise<unknown> => {
      if (!alive || j >= scenes.length) return Promise.resolve();
      const at = j++;
      return Promise.all([fetchScene(at), fetchPieces(at)]).then(next);
    };
    void next();
    void next();
  };
  let restTimer = 0;
  const settled = () => {
    restTimer = window.setTimeout(fetchRest, 300);
  };

  // ---- The film's place, drawn ----

  /** How scene i gives way to the next: into the picture, by the story's own move, or by a cut. */
  const joinAt = (i: number): Cut | "dive" | "move" => {
    if (!extras) return "dive";
    const { next, flat } = scenes[i];
    if (next) return extras.cutAt(next, i);
    if (extras.hasMove(settings.story)) return "move";
    return settings.story === "cuts" || flat ? extras.cutAt(settings.cut, i) : "dive";
  };
  const gradeOf = (j: number): Grade => (j < scenes.length ? (scenes[j].grade ?? settings.grade) : "none");
  const effectsOf = (j: number): EffectSet => (j < scenes.length ? (scenes[j].effects ?? settings.effects) : {});
  /** Whether what was last drawn moves by itself, or follows the mouse. */
  let live = false;
  let follows = false;
  /** Asked for by the studio while a scene is being edited. */
  let quiet = false;

  /** The camera goes into scene i, `e` of the way, and the next scene opens around it. */
  const dive = (i: number, e: number, base: DOMMatrix) => {
    const { portal, tilt } = scenes[i];
    const S = 1 / Math.max(portal.w, portal.h ?? portal.w); // zoom at which the next scene is full size
    const s = Math.pow(S, e); // exponential = constant perceived speed
    // The one point that stays still while zooming, chosen so the portal lands centred.
    const fx = (W / 2 - S * portal.cx * W) / (1 - S);
    const fy = (H / 2 - S * portal.cy * H) / (1 - S);
    const roll = reduceMotion ? 0 : Math.sin(e * Math.PI) * tilt;

    let M = base.translate(ox, oy).translate(fx, fy).rotate(roll).scale(s).translate(-fx, -fy);
    /** How wide scene j is on the screen, in the screen's points. */
    let wide = W * s;
    /** The scenes on the canvas whose opening has something standing in it, and where each lies. */
    const shown: { j: number; m: DOMMatrix; cuts: number }[] = [];
    /** The outline each scene is cut to. One inside another is cut by both. */
    const cuts: { m: DOMMatrix; cut: () => void }[] = [];
    const layered = scenes.some((scene) => scene.cover || scene.layers?.length);
    for (let j = 0; j < COUNT; j++) {
      const el = parts.scene(j);
      if (j < i) {
        if (el) hide(el);
        continue;
      }
      // A scene inside a portal is cropped to the portal's shape. As the camera
      // arrives the crop opens, so a portal that is not 16:9 never leaves a border.
      let ix = 0;
      let iy = 0;
      let round = 0;
      /** The radius of a round portal in the scene's own points. 0: not round, or fully open. */
      let lens = 0;
      /** The opening this scene stands in, while its own outline still cuts it. */
      let arch: { x: number; y: number; w: number; h: number } | null = null;
      if (j > i) {
        // Behind a shut cover nothing of this scene, or of those inside it, can be seen. Nor is
        // there anything inside a scene that has no opening.
        const shut = (j > i + 1 || openness(scenes[i].cover ?? { pictures: [], opens: "fade" }, e) <= 0) && solid(scenes[j - 1].cover, coversOf(scenes[j - 1]));
        if (ctx && (shut || (j > i + 1 && scenes[j - 1].flat))) {
          for (let k = j; k < COUNT; k++) {
            const rest = parts.scene(k);
            if (rest) hide(rest);
          }
          break;
        }
        const p = scenes[j - 1].portal;
        const ph = p.h ?? p.w;
        const k = Math.max(p.w, ph);
        const open = j === i + 1 ? smooth(0.8, 1, e) : 0;
        if (p.shape === "circle") {
          // It opens like a lens, until the circle takes in the scene's corners.
          const closed = ((p.w / k) * W) / 2;
          lens = open < 1 ? closed + (Math.hypot(W, H) / 2 - closed) * open : 0;
        } else {
          ix = ((1 - p.w / k) / 2) * (1 - open) * 100;
          iy = ((1 - ph / k) / 2) * (1 - open) * 100;
          round = ((p.r ?? 0) / k) * (1 - open) * 100; // in em: 1em = 1% of scene width
          if (p.shape === "arch" && open < 1) {
            // Its foot and sides open like a rectangle's, and its head rises out of the picture.
            const x = (ix / 100) * W;
            arch = { x, y: (iy / 100) * H - open * H * 1.2, w: W - 2 * x, h: 0 };
            arch.h = H - (iy / 100) * H - arch.y;
          }
        }
      }

      // Every scene still ahead is drawn while it is more than a speck, so no portal is
      // ever left showing the blank white of the original photograph.
      if (ctx && wide >= 1.2) {
        const g = ctx;
        g.save();
        g.setTransform(ratio * M.a, ratio * M.b, ratio * M.c, ratio * M.d, ratio * M.e, ratio * M.f);
        const cut = () => {
          if (lens) {
            g.beginPath();
            g.arc(W / 2, H / 2, lens, 0, Math.PI * 2);
            g.clip();
          } else if (arch) {
            outline(g, scenes[j - 1].portal, arch.x, arch.y, arch.w, arch.h, 0);
            g.clip();
          } else if (ix || iy || round) {
            const x = (ix / 100) * W;
            const y = (iy / 100) * H;
            const r = (round * W) / 100;
            g.beginPath();
            if (r > 0.01 && typeof g.roundRect === "function") g.roundRect(x, y, W - 2 * x, H - 2 * y, r);
            else g.rect(x, y, W - 2 * x, H - 2 * y);
            g.clip();
          }
        };
        cut();
        if (layered) cuts.push({ m: M, cut });
        if (j < scenes.length) {
          paint(g, j);
          if (wide >= 40) pieces(g, j, j === i ? 1 : j === i + 1 ? clamp((e - 0.5) / 0.5) : 0, j === i ? e : 0);
          if (!scenes[j].flat && wide >= 24 && (scenes[j].cover || (wide >= 40 && anyCrosses(scenes[j])))) shown.push({ j, m: M, cuts: cuts.length });
        } else paintEnd(g);
        g.restore();
      }

      if (el) {
        // On the canvas a scene costs nothing while small. An element is a picture the
        // size of the screen from the moment it shows, so the closing card waits until
        // its words could be read; its colours stand in for it on the canvas till then.
        if (ctx ? j === i || wide >= 64 : true) {
          el.style.visibility = "visible";
          el.style.willChange = "transform";
          el.style.transform = M.toString();
          // Behind a cover, its own scene's or one nearer the camera, the card's words come up as
          // it opens. Its colours are on the canvas, cut by the cover: the element would lie over it.
          const cover = ctx && j > i ? scenes[i].cover : undefined;
          el.style.background = ctx ? "none" : "";
          el.style.opacity = cover?.pictures.length ? String(smooth(0.35, 0.85, openness(cover, e))) : "1";
          el.style.clipPath = lens ? `circle(${lens}px at 50% 50%)` : ix || iy || round ? `inset(${iy}% ${ix}% round ${round}em)` : "none";
        } else hide(el);
      }

      const q = scenes[j]?.portal;
      if (q) {
        const k = Math.max(q.w, q.h ?? q.w); // the next scene is scaled to cover the portal
        M = M.translate((q.cx - k / 2) * W, (q.cy - k / 2) * H).scale(k);
        wide *= k;
      }
    }

    // The covers and the pieces that lie over an opening, over all that stands inside them: the smallest first.
    if (ctx)
      for (const { j, m, cuts: within } of shown.reverse()) {
        const g = ctx;
        const stand = (at: DOMMatrix) => g.setTransform(ratio * at.a, ratio * at.b, ratio * at.c, ratio * at.d, ratio * at.e, ratio * at.f);
        g.save();
        for (const one of cuts.slice(0, within)) {
          stand(one.m);
          one.cut();
        }
        stand(m);
        const { cover, portal: p } = scenes[j];
        if (cover) drawCover(g, cover, coversOf(scenes[j]), p, W, H, j === i ? e : 0);
        // What lies over the opening gives way as the camera goes in, so the next scene is not seen through it.
        const seen = j === i ? 1 - smooth(0.3, 0.75, e) : 1;
        if (seen > 0) {
          g.globalAlpha = seen;
          pieces(g, j, j === i ? 1 : j === i + 1 ? clamp((e - 0.5) / 0.5) : 0, j === i ? e : 0, true);
        }
        g.restore();
      }
  };

  /** Puts everything where the film now stands. */
  const draw = () => {
    const more = parts.more();
    // With every photograph hidden the film is its closing card alone, standing still.
    if (COUNT === 1) {
      const card = parts.scene(0);
      if (card) {
        card.style.visibility = "visible";
        card.style.transform = `translate(${ox}px, ${oy}px)`;
        card.style.clipPath = "none";
        card.style.background = "";
        card.style.opacity = "1";
        card.inert = false;
      }
      if (more) {
        more.style.opacity = "1";
        more.style.visibility = "visible";
        more.dataset.on = "true";
      }
      return;
    }

    const i = Math.min(Math.floor(cur), COUNT - 2);
    const t = cur - i;
    // Hold on each scene briefly so the caption can be read, then go on.
    const hold = clamp(settings.hold ?? 0.16, 0, 0.6);
    const lin = clamp((t - hold) / (1 - hold));

    if (ctx && canvas) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#05080f";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "medium";
    }

    const way = ctx ? joinAt(i) : "dive";
    const effects = extras && ctx ? extras.mixed(effectsOf(i), effectsOf(i + 1), lin) : {};
    const hand = extras && !reduceMotion && !quiet ? extras.camera(effects, clock, eased, vw, vh) : null;
    let base = new DOMMatrix();
    if (hand)
      base = base
        .translate(vw / 2 + hand.x, vh / 2 + hand.y)
        .rotate((hand.turn * 180) / Math.PI)
        .scale(hand.k)
        .translate(-vw / 2, -vh / 2);

    if (way === "dive") {
      if (scenes[i].flat) {
        // Nowhere to go into, and the cuts are still on their way: one picture, then the other.
        const g = ctx!;
        g.setTransform(ratio, 0, 0, ratio, ox * ratio, oy * ratio);
        whole(g, lin < 0.5 ? i : i + 1, 1);
      } else dive(i, lin * 0.55 + smooth(0, 1, lin) * 0.45, base);
    } else if (ctx && extras) {
      ctx.setTransform(ratio * base.a, ratio * base.b, ratio * base.c, ratio * base.d, ratio * base.e, ratio * base.f);
      const came = clamp((lin - 0.5) / 0.5);
      const screen = (j: number) => plate(j, j <= i ? 1 : j === i + 1 ? came : 0);
      if (lin <= 0) ctx.drawImage(screen(i)!, 0, 0, vw, vh);
      else if (lin >= 1) ctx.drawImage(screen(i + 1)!, 0, 0, vw, vh);
      else if (way === "move") extras.drawMove(ctx, settings.story, screen, i, lin, vw, vh);
      else extras.drawCut(ctx, way, screen(i)!, screen(i + 1)!, lin, vw, vh);
      tidy(i);
    }
    if (way !== "dive" || scenes[i].flat)
      for (let j = 0; j < COUNT; j++) {
        const el = parts.scene(j);
        if (!el) continue;
        // The closing card's colours come with the picture; its words come up once it is nearly there.
        const o = j === COUNT - 1 && i === COUNT - 2 ? smooth(0.7, 1, lin) : 0;
        if (o <= 0) {
          hide(el);
          continue;
        }
        el.style.visibility = "visible";
        el.style.transform = `translate(${ox}px, ${oy}px)`;
        el.style.background = "none";
        el.style.opacity = String(o);
        el.style.clipPath = "none";
      }

    if (extras && ctx) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const [a, b] = [gradeOf(i), gradeOf(i + 1)];
      if (a === b) extras.drawGrade(ctx, a, 1, vw, vh);
      else {
        extras.drawGrade(ctx, a, 1 - lin, vw, vh);
        extras.drawGrade(ctx, b, lin, vw, vh);
      }
      extras.drawEffects(ctx, effects, clock, vw, vh, coarse);
    }
    const inSight = [scenes[i], scenes[i + 1]];
    live = !reduceMotion && !!ctx && ((!!extras && extras.isLive(effects)) || inSight.some((scene) => scene?.layers?.some(moves)));
    follows = !reduceMotion && !!ctx && (!!effects.mouse || inSight.some((scene) => scene?.layers?.some((layer) => layer.motion === "depth")));

    const rises = settings.caption === "rise" || reduceMotion;
    for (let j = 0; j < scenes.length; j++) {
      const el = parts.caption(j);
      if (!el) continue;
      let o = 0;
      if (j === i) o = 1 - smooth(hold + 0.04, hold + 0.26, t);
      else if (j === i + 1) o = smooth(0.9, 1, t);
      // The other ways of coming in are the stylesheet's, told how far along they are.
      el.style.setProperty("--o", String(o));
      el.style.opacity = rises ? String(o) : "1";
      el.style.transform = rises ? `translateY(${(1 - o) * 18}px)` : "none";
      // A caption nobody can see is not kept ready either.
      el.style.visibility = o > 0.001 ? "visible" : "hidden";
    }
    const active = Math.round(cur);
    if (active !== shownActive) {
      shownActive = active;
      for (let j = 0; j < COUNT; j++) {
        const el = parts.dot(j);
        if (!el) continue;
        el.dataset.on = String(j === active);
        if (j === active) el.setAttribute("aria-current", "step");
        else el.removeAttribute("aria-current");
      }
    }
    const hint = parts.hint();
    if (hint) hint.style.opacity = String(1 - smooth(0.02, 0.15, cur));
    // The controls leave as the logo card arrives: that card has its own buttons.
    const controls = parts.controls();
    if (controls) {
      const o = 1 - smooth(COUNT - 1.5, COUNT - 1.15, cur);
      controls.style.opacity = String(o);
      controls.style.visibility = o < 0.05 ? "hidden" : "visible";
    }
    // On the logo card the film is over: say that the page goes on below.
    if (more) {
      const o = smooth(COUNT - 1.2, COUNT - 1, cur);
      more.style.opacity = String(o);
      more.style.visibility = o < 0.05 ? "hidden" : "visible";
      // Its arrow moves only while it shows (the stylesheet says why).
      more.dataset.on = String(o >= 0.05);
    }
    // The logo card is drawn tiny from the start; its buttons only work once it has arrived.
    const card = parts.scene(COUNT - 1);
    if (card) card.inert = cur < COUNT - 1.2;
    // The shade behind the captions leaves before the logo card arrives.
    const shade = parts.shade();
    if (shade) shade.style.opacity = String((1 - smooth(COUNT - 1.6, COUNT - 1.1, cur)) * clamp((settings.shade ?? 100) / 100));
  };

  // The film is drawn only while it is on screen and only when it has moved: a page that
  // redraws for ever keeps a phone busy for nothing, under every section below it too. A film
  // given rain, or a print that sways, asks for that itself; a phone then draws half as often.
  const frame = (now: number) => {
    raf = 0;
    if (!onScreen) return;
    const target = placeAt(-section.getBoundingClientRect().top / segH);
    // Ease toward the scroll position by elapsed time, so the feel is the
    // same on 60 Hz and 120 Hz screens.
    const dt = Math.min(Math.max(0, now - last), 100) / 1000;
    last = now;
    cur += (target - cur) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 0.11));
    if (Math.abs(target - cur) < 0.0004) cur = target;
    if (Math.floor(cur) !== unpackedAt) {
      unpackedAt = Math.floor(cur);
      if (scenes.length > KEEP_ALL) unpack();
    }
    const glide = 1 - Math.exp(-dt / 0.18);
    eased.x += (mouse.x - eased.x) * glide;
    eased.y += (mouse.y - eased.y) * glide;
    const turning = follows && Math.abs(mouse.x - eased.x) + Math.abs(mouse.y - eased.y) > 0.002;
    const due = live && now - ticked > (coarse ? 32 : 0);
    if (dirty || cur !== drawn || due || turning) {
      dirty = false;
      drawn = cur;
      ticked = now;
      clock = reduceMotion ? 0 : now;
      draw();
      told.at?.(cur);
    }
    if (cur !== target || live || turning) raf = requestAnimationFrame(frame);
  };
  function wake() {
    if (raf || !onScreen || !alive) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  const point = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const box = stage.getBoundingClientRect();
    mouse.x = clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1);
    mouse.y = clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1);
    if (follows) wake();
  };

  /** Whether the film asks for anything beyond the plain dive. */
  const asksMore = () =>
    settings.story !== "dive" ||
    settings.grade !== "none" ||
    Object.values(settings.effects).some(Boolean) ||
    scenes.some((scene) => scene.flat || scene.next || (scene.grade && scene.grade !== "none") || Object.values(scene.effects ?? {}).some(Boolean));

  const update = (hero: HeroContent) => {
    scenes = shownScenes(hero);
    settings = hero.film;
    COUNT = scenes.length + 1;
    starts = [0];
    for (const scene of scenes) starts.push(starts[starts.length - 1] + lengthOf(scene));
    film = onCanvas(scenes);
    const sheet = film ? parts.canvas() : null;
    if (sheet !== canvas) {
      canvas = sheet;
      ctx = sheet ? sheet.getContext("2d", { alpha: false }) : null;
    }
    // Pieces that are gone are let go of.
    const kept = new Set(scenes.flatMap((scene) => (scene.layers ?? []).map((layer) => layer.id)));
    for (const id of sprites.keys()) if (!kept.has(id)) sprites.delete(id);
    // A chapter's words that were just drawn have not been told their place yet.
    shownActive = -1;
    if (film && !extras && asksMore())
      void import("./extras").then(
        (part) => {
          extras = part;
          changed();
        },
        () => {},
      );
    if (film) {
      if (resting) fetchRest();
      else {
        for (let j = 0; j < FIRST; j++) void fetchScene(j);
        void fetchPieces(0);
      }
    }
    unpack();
    layout();
  };

  const watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    section.dataset.live = String(onScreen);
    if (onScreen) wake();
  });

  update(first);
  if (document.readyState === "complete") settled();
  else window.addEventListener("load", settled, { once: true });
  window.addEventListener("scroll", fetchRest, { passive: true, once: true });
  watcher.observe(section);
  // Words placed on a scene are drawn in the site's own font, once it has come.
  void document.fonts?.ready.then(() => {
    if (!alive) return;
    if (scenes.some((scene) => scene.layers?.some((layer) => !layer.src))) {
      sprites.clear();
      changed();
    }
  });
  window.addEventListener("resize", layout);
  window.addEventListener("scroll", wake, { passive: true });
  window.visualViewport?.addEventListener("resize", seen);
  window.addEventListener("wheel", interrupt, { passive: true });
  window.addEventListener("touchstart", interrupt, { passive: true });
  window.addEventListener("keydown", interrupt);
  window.addEventListener("pointermove", point, { passive: true });

  return {
    update,
    goTo,
    join,
    toggle,
    stand: (place) => goTo(place, true),
    still(on) {
      if (quiet === on) return;
      quiet = on;
      changed();
    },
    tall: (layer) => sprites.get(layer)?.sprite?.ratio,
    leave(to, seconds) {
      cancelJump();
      const edge = parseFloat(getComputedStyle(to).scrollMarginTop) || 0;
      glide(to.getBoundingClientRect().top + window.scrollY - edge, () => seconds * 1000, inOut, reduceMotion || seconds <= 0);
    },
    stop: cancelJump,
    end() {
      alive = false;
      window.clearTimeout(restTimer);
      window.removeEventListener("load", settled);
      window.removeEventListener("scroll", fetchRest);
      cancelAnimationFrame(raf);
      cancelJump();
      watcher.disconnect();
      for (const bitmap of bitmaps.values()) bitmap.close();
      window.removeEventListener("resize", layout);
      window.removeEventListener("scroll", wake);
      window.visualViewport?.removeEventListener("resize", seen);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchstart", interrupt);
      window.removeEventListener("keydown", interrupt);
      window.removeEventListener("pointermove", point);
    },
  };
}
