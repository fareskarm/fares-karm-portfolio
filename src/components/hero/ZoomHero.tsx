import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import LogoMark from "@/components/LogoMark";
import { useContent } from "@/content/store";
import { bring } from "@/lib/picture";
import { drawCover, openness, outline, solid } from "./covers";
import styles from "./ZoomHero.module.css";

/**
 * Scroll distance per scene, in viewport heights. Kept short: at 1.5 the film was ten
 * screens long, a third of the page before any work.
 */
const SEGMENT = 0.75;
/** How long auto play spends on one chapter, in milliseconds. */
const AUTO_PLAY_MS = 2600;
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

/** The logo on the film's last card. Its own component, so a change of logo redraws only this. */
function EndLogo() {
  const { logo } = useContent().page;
  // The card is always dark, so the light look's logo is never the one here.
  return <LogoMark logo={{ src: logo.src, light: "" }} />;
}

/** Lines converging on the portal, so the placeholder reads as depth. */
function Rays({ cx, cy }: { cx: number; cy: number }) {
  const lines = [];
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    lines.push(
      <line
        key={k}
        x1={(cx * 1600).toFixed(1)}
        y1={(cy * 900).toFixed(1)}
        x2={(cx * 1600 + Math.cos(a) * 2400).toFixed(1)}
        y2={(cy * 900 + Math.sin(a) * 2400).toFixed(1)}
      />,
    );
  }
  return (
    <svg
      className={styles.rays}
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
      stroke="rgba(255,255,255,.07)"
      strokeWidth="1.5"
      aria-hidden
    >
      {lines}
    </svg>
  );
}

export default function ZoomHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLCanvasElement>(null);
  const sceneRefs = useRef<(HTMLDivElement | null)[]>([]);
  const capRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLElement | null)[]>([]);
  const hintRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLDivElement>(null);

  /** Stops a dive that is running by itself. Set by the effect. */
  const stopRef = useRef<() => void>(() => {});
  const moreRef = useRef<HTMLAnchorElement>(null);
  /** Travels to a chapter. Set by the effect below, which knows the measurements. */
  const goToRef = useRef<(chapter: number) => void>(() => {});
  /** Starts or pauses auto play. Also set by the effect. */
  const toggleAutoRef = useRef<() => void>(() => {});
  const [playing, setPlaying] = useState(false);

  const { hero } = useContent();
  // The photographs that show, in the order the camera dives through them.
  const heroScenes = useMemo(() => hero.scenes.filter((scene) => !scene.hidden), [hero.scenes]);
  /** Scenes plus the final logo card. */
  const COUNT = heroScenes.length + 1;
  /**
   * With a photograph in every scene the film is painted on one canvas the size of the
   * screen. One element per photograph, each larger than the screen and each kept as a
   * picture of its own by the browser, is more than a phone's graphics memory holds: it
   * drops pieces of them (white and black blocks in the film) and takes seconds to draw the
   * first screen. While a photograph is missing
   * the scenes are elements again, since the placeholder art is made of them.
   */
  const film = heroScenes.length > 0 && heroScenes.every((scene) => !!scene.photo);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const COUNT = heroScenes.length + 1;
    // The element of each scene, at the scene's own place in the list. A photograph on the
    // canvas has none.
    const els = Array.from({ length: COUNT }, (_, j) => sceneRefs.current[j] ?? null);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const canvas = film ? filmRef.current : null;
    const ctx = canvas ? canvas.getContext("2d", { alpha: false }) : null;
    /** Each scene's photograph once it is decoded, ready to be drawn without a wait. */
    const pictures: (ImageBitmap | HTMLImageElement | null)[] = heroScenes.map(() => null);
    /** The photographs as they arrived, still packed. */
    const packed: (HTMLImageElement | null)[] = heroScenes.map(() => null);
    const unpacking = new Set<number>();
    /** What stands in each scene's opening, once it has arrived. */
    const covers: (HTMLImageElement | null)[][] = heroScenes.map((scene) => (scene.cover?.pictures ?? []).map(() => null));
    let alive = true;

    let W = 0;
    let H = 0;
    let vw = 0;
    let vh = 0;
    let ox = 0;
    let oy = 0;
    let segH = 1;
    /** The last card's colours, for while it is too small to be worth an element. */
    let endInk: CanvasGradient | string = "#3f8fb8";

    let cur = 0;
    let raf = 0;
    let last = performance.now();
    let shownActive = -1;
    /** The film's place when it was last drawn, and whether anything else has changed since. */
    let drawn = -1;
    let dirty = true;
    let onScreen = true;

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
      segH = vh * SEGMENT;
      section.style.height = `${(COUNT - 1) * segH + vh}px`;
      for (const el of els) {
        if (!el) continue;
        el.style.width = `${W}px`;
        el.style.height = `${H}px`;
        el.style.fontSize = `${W / 100}px`;
        el.style.setProperty("--fit", String(Math.min(1, (vw / W) * 2)));
      }
      if (canvas && ctx) {
        // Twice the screen's own points is as sharp as the photographs are.
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.max(1, Math.round(vw * ratio));
        const ch = Math.max(1, Math.round(vh * ratio));
        // A phone's bars coming and going change nothing here: a canvas given its size again is wiped.
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        // The stylesheet's 135 degrees, across the scene.
        const reach = ((W + H) * Math.SQRT1_2) / 2;
        const ink = ctx.createLinearGradient(W / 2 - reach * Math.SQRT1_2, H / 2 - reach * Math.SQRT1_2, W / 2 + reach * Math.SQRT1_2, H / 2 + reach * Math.SQRT1_2);
        ink.addColorStop(0, "#5bb9c4");
        ink.addColorStop(0.45, "#3f8fb8");
        ink.addColorStop(1, "#2a62a6");
        endInk = ink;
      }
      dirty = true;
      wake();
    };

    // The page can scroll by itself, so the camera dives without the visitor's hand:
    // quickly to a chapter whose dot was clicked, or steadily to the end on auto play.
    let jump = 0;
    let autoPlaying = false;
    const cancelJump = () => {
      cancelAnimationFrame(jump);
      jump = 0;
      if (autoPlaying) {
        autoPlaying = false;
        setPlaying(false);
      }
    };
    const travel = (chapter: number, duration: (chapters: number) => number, ease: (p: number) => number) => {
      const from = window.scrollY;
      const to = section.getBoundingClientRect().top + from + chapter * segH;
      if (reduceMotion) {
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
    stopRef.current = cancelJump;
    // A dot: fast, a far chapter takes longer, up to three seconds.
    goToRef.current = (chapter) => {
      cancelJump();
      travel(
        chapter,
        (chapters) => clamp(500 + chapters * 550, 700, 3000),
        (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2),
      );
    };
    // Auto play: an even pace with time to read each caption. Pressing again pauses.
    toggleAutoRef.current = () => {
      if (autoPlaying) {
        cancelJump();
        return;
      }
      cancelJump();
      autoPlaying = true;
      setPlaying(true);
      travel(
        COUNT - 1,
        (chapters) => chapters * AUTO_PLAY_MS,
        (p) => p,
      );
    };
    // The visitor scrolling by hand always wins. A press on the film's own buttons
    // is not scrolling: they decide for themselves what happens.
    const interrupt = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[data-hero-control]")) return;
      cancelJump();
    };

    const hide = (el: HTMLElement) => {
      el.style.visibility = "hidden";
      // Nothing is kept ready for a scene that is not shown.
      el.style.willChange = "auto";
    };
    /** One scene onto the canvas: its photograph, cut to cover 16:9 as the stylesheet cut it. */
    const paint = (j: number) => {
      if (!ctx) return;
      const picture = pictures[j];
      if (!picture) {
        // Still on its way: the scene's own colour, never the blank of the photograph around it.
        ctx.fillStyle = heroScenes[j].tint[1];
        ctx.fillRect(0, 0, W, H);
        return;
      }
      const pw = "naturalWidth" in picture ? picture.naturalWidth : picture.width;
      const ph = "naturalHeight" in picture ? picture.naturalHeight : picture.height;
      const sw = Math.min(pw, (ph * 16) / 9);
      const sh = Math.min(ph, (pw * 9) / 16);
      ctx.drawImage(picture, (pw - sw) / 2, (ph - sh) / 2, sw, sh, 0, 0, W, H);
    };

    /** Whether scene j is close enough to the camera to be kept unpacked. */
    const near = (j: number) => heroScenes.length <= KEEP_ALL || (j >= Math.floor(cur) - 1 && j <= Math.floor(cur) + 4);
    /** Unpacks the photographs around the camera, and lets go of the ones it has left behind. */
    const unpack = () => {
      packed.forEach((img, j) => {
        if (!img) return;
        const now = pictures[j];
        if (!near(j)) {
          if (now && "close" in now) now.close();
          pictures[j] = img;
          return;
        }
        if ((now && "close" in now) || unpacking.has(j) || typeof createImageBitmap !== "function") {
          pictures[j] ??= img;
          return;
        }
        unpacking.add(j);
        const done = (picture: ImageBitmap | HTMLImageElement) => {
          unpacking.delete(j);
          // The page has gone, or the camera has left while this was being unpacked.
          if ("close" in picture && (!alive || !near(j))) {
            picture.close();
            picture = img;
          }
          if (!alive) return;
          pictures[j] = picture;
          dirty = true;
          wake();
        };
        createImageBitmap(img).then(done, () => done(img));
      });
    };
    let unpackedAt = 0;

    /** Puts everything where the film now stands. */
    const draw = () => {
      // With every photograph hidden the film is its last card alone, standing still.
      if (COUNT === 1) {
        const card = els[0];
        if (card) {
          card.style.visibility = "visible";
          card.style.transform = `translate(${ox}px, ${oy}px)`;
          card.style.clipPath = "none";
          card.inert = false;
        }
        if (moreRef.current) {
          moreRef.current.style.opacity = "1";
          moreRef.current.style.visibility = "visible";
          moreRef.current.dataset.on = "true";
        }
        return;
      }

      const i = Math.min(Math.floor(cur), COUNT - 2);
      const t = cur - i;
      // Hold on each scene briefly so the caption can be read, then dive.
      const lin = clamp((t - 0.16) / 0.84);
      const e = lin * 0.55 + smooth(0, 1, lin) * 0.45;

      const { portal, tilt } = heroScenes[i];
      const S = 1 / Math.max(portal.w, portal.h ?? portal.w); // zoom at which the next scene is full size
      const s = Math.pow(S, e); // exponential = constant perceived speed
      // The one point that stays still while zooming, chosen so the portal lands centred.
      const fx = (W / 2 - S * portal.cx * W) / (1 - S);
      const fy = (H / 2 - S * portal.cy * H) / (1 - S);
      const roll = reduceMotion ? 0 : Math.sin(e * Math.PI) * tilt;

      const ratio = canvas ? canvas.width / vw : 1;
      if (ctx && canvas) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = "#05080f";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "medium";
      }

      let M = new DOMMatrix().translate(ox, oy).translate(fx, fy).rotate(roll).scale(s).translate(-fx, -fy);
      /** How wide scene j is on the screen, in the screen's points. */
      let wide = W * s;
      /** The scenes on the canvas whose opening has something standing in it, and where each lies. */
      const shown: { j: number; m: DOMMatrix; cuts: number }[] = [];
      /** The outline each scene is cut to. One inside another is cut by both. */
      const cuts: { m: DOMMatrix; cut: () => void }[] = [];
      for (let j = 0; j < COUNT; j++) {
        const el = els[j];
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
          // Behind a shut cover nothing of this scene, or of those inside it, can be seen.
          if (ctx && (j > i + 1 || openness(heroScenes[i].cover ?? { pictures: [], opens: "fade" }, e) <= 0) && solid(heroScenes[j - 1].cover, covers[j - 1])) {
            for (let k = j; k < COUNT; k++) {
              const rest = els[k];
              if (rest) hide(rest);
            }
            break;
          }
          const p = heroScenes[j - 1].portal;
          const ph = p.h ?? p.w;
          const k = Math.max(p.w, ph);
          const open = j === i + 1 ? smooth(0.8, 1, e) : 0;
          if (p.shape === "circle") {
            // It opens like a lens, until the circle takes in the scene's corners.
            const shut = ((p.w / k) * W) / 2;
            lens = open < 1 ? shut + (Math.hypot(W, H) / 2 - shut) * open : 0;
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
          ctx.save();
          ctx.setTransform(ratio * M.a, ratio * M.b, ratio * M.c, ratio * M.d, ratio * M.e, ratio * M.f);
          const cut = () => {
            if (lens) {
              ctx.beginPath();
              ctx.arc(W / 2, H / 2, lens, 0, Math.PI * 2);
              ctx.clip();
            } else if (arch) {
              outline(ctx, heroScenes[j - 1].portal, arch.x, arch.y, arch.w, arch.h, 0);
              ctx.clip();
            } else if (ix || iy || round) {
              const x = (ix / 100) * W;
              const y = (iy / 100) * H;
              const r = (round * W) / 100;
              ctx.beginPath();
              if (r > 0.01 && typeof ctx.roundRect === "function") ctx.roundRect(x, y, W - 2 * x, H - 2 * y, r);
              else ctx.rect(x, y, W - 2 * x, H - 2 * y);
              ctx.clip();
            }
          };
          cut();
          if (heroScenes.some((scene) => scene.cover)) cuts.push({ m: M, cut });
          if (j < heroScenes.length) {
            paint(j);
            if (heroScenes[j].cover && wide >= 24) shown.push({ j, m: M, cuts: cuts.length });
          } else {
            ctx.fillStyle = endInk;
            ctx.fillRect(0, 0, W, H);
          }
          ctx.restore();
        }

        if (el) {
          // On the canvas a scene costs nothing while small. An element is a picture the
          // size of the screen from the moment it shows, so the last card waits until
          // its words could be read; its colours stand in for it on the canvas till then.
          if (ctx ? j === i || wide >= 64 : true) {
            el.style.visibility = "visible";
            el.style.willChange = "transform";
            el.style.transform = M.toString();
            // Behind a cover, its own scene's or one nearer the camera, the card's words come up as
            // it opens. Its colours are on the canvas, cut by the cover: the element would lie over it.
            const cover = ctx && j > i ? heroScenes[i].cover : undefined;
            el.style.background = cover?.pictures.length ? "none" : "";
            el.style.opacity = cover?.pictures.length ? String(smooth(0.35, 0.85, openness(cover, e))) : "1";
            el.style.clipPath = lens ? `circle(${lens}px at 50% 50%)` : ix || iy || round ? `inset(${iy}% ${ix}% round ${round}em)` : "none";
          } else hide(el);
        }

        const q = heroScenes[j]?.portal;
        if (q) {
          const k = Math.max(q.w, q.h ?? q.w); // the next scene is scaled to cover the portal
          M = M.translate((q.cx - k / 2) * W, (q.cy - k / 2) * H).scale(k);
          wide *= k;
        }
      }

      // The covers, over all that stands inside them: the smallest first.
      if (ctx)
        for (const { j, m, cuts: within } of shown.reverse()) {
          const { cover, portal: p } = heroScenes[j];
          const stand = (at: DOMMatrix) => ctx.setTransform(ratio * at.a, ratio * at.b, ratio * at.c, ratio * at.d, ratio * at.e, ratio * at.f);
          ctx.save();
          for (const one of cuts.slice(0, within)) {
            stand(one.m);
            one.cut();
          }
          stand(m);
          drawCover(ctx, cover!, covers[j], p, W, H, j === i ? e : 0);
          ctx.restore();
        }

      capRefs.current.forEach((el, j) => {
        if (!el) return;
        let o = 0;
        if (j === i) o = 1 - smooth(0.2, 0.42, t);
        else if (j === i + 1) o = smooth(0.9, 1, t);
        el.style.opacity = String(o);
        el.style.transform = `translateY(${(1 - o) * 18}px)`;
        // A caption nobody can see is not kept ready either.
        el.style.visibility = o > 0.001 ? "visible" : "hidden";
      });
      const active = Math.round(cur);
      if (active !== shownActive) {
        shownActive = active;
        dotRefs.current.forEach((el, j) => {
          if (!el) return;
          el.dataset.on = String(j === active);
          if (j === active) el.setAttribute("aria-current", "step");
          else el.removeAttribute("aria-current");
        });
      }
      if (hintRef.current) hintRef.current.style.opacity = String(1 - smooth(0.02, 0.15, cur));
      // The controls leave as the logo card arrives: that card has its own buttons.
      if (skipRef.current) {
        const o = 1 - smooth(COUNT - 1.5, COUNT - 1.15, cur);
        skipRef.current.style.opacity = String(o);
        skipRef.current.style.visibility = o < 0.05 ? "hidden" : "visible";
      }
      // On the logo card the film is over: say that the page goes on below.
      if (moreRef.current) {
        const o = smooth(COUNT - 1.2, COUNT - 1, cur);
        moreRef.current.style.opacity = String(o);
        moreRef.current.style.visibility = o < 0.05 ? "hidden" : "visible";
        // Its arrow moves only while it shows (the stylesheet says why).
        moreRef.current.dataset.on = String(o >= 0.05);
      }
      // The logo card is drawn tiny from the start; its buttons only work once it has arrived.
      const card = els[COUNT - 1];
      if (card) card.inert = cur < COUNT - 1.2;
      // The shade behind the captions leaves before the logo card arrives.
      if (shadeRef.current) shadeRef.current.style.opacity = String(1 - smooth(COUNT - 1.6, COUNT - 1.1, cur));
    };

    // The film is drawn only while it is on screen and only when it has moved: a page that
    // redraws for ever keeps a phone busy for nothing, under every section below it too.
    const frame = (now: number) => {
      raf = 0;
      if (!onScreen) return;
      const target = clamp(-section.getBoundingClientRect().top / segH, 0, COUNT - 1);
      // Ease toward the scroll position by elapsed time, so the feel is the
      // same on 60 Hz and 120 Hz screens.
      const dt = Math.min(Math.max(0, now - last), 100) / 1000;
      last = now;
      cur += (target - cur) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 0.11));
      if (Math.abs(target - cur) < 0.0004) cur = target;
      if (Math.floor(cur) !== unpackedAt) {
        unpackedAt = Math.floor(cur);
        if (heroScenes.length > KEEP_ALL) unpack();
      }
      if (dirty || cur !== drawn) {
        dirty = false;
        drawn = cur;
        draw();
      }
      if (cur !== target) raf = requestAnimationFrame(frame);
    };
    function wake() {
      if (raf || !onScreen) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    // The photographs, decoded away from the page's own work so the first dive does not wait
    // for one, each with what stands in its opening. Until a picture is here the scene shows
    // its own colour, and the next scene shows in an opening whose cover is still coming.
    const fetched = new Set<number>();
    const fetchScene = (j: number) => {
      const scene = heroScenes[j];
      if (!alive || !scene || fetched.has(j)) return Promise.resolve();
      fetched.add(j);
      const photo = bring(scene.photo!, j < FIRST ? "auto" : "low", near(j)).then(
        (img) => {
          if (!alive) return;
          // One far down a long film is only brought here; it is unpacked when the camera comes near.
          packed[j] = img;
          unpack();
          dirty = true;
          wake();
        },
        // It did not load: the scene keeps its own colour.
        () => {},
      );
      const over = (scene.cover?.pictures ?? []).map((src, k) =>
        bring(src, "low").then(
          (img) => {
            if (!alive) return;
            covers[j][k] = img;
            dirty = true;
            wake();
          },
          () => {},
        ),
      );
      return Promise.all([photo, ...over]).then(() => {});
    };
    // The first screen's photographs come at once. The rest wait until the page has finished
    // opening, so they never slow it down, then come in order, two at a time. A visitor who
    // starts the dive before that sets them off.
    let resting = false;
    const fetchRest = () => {
      if (resting || !film || !alive) return;
      resting = true;
      let j = FIRST;
      const next = (): Promise<void> => (alive && j < heroScenes.length ? fetchScene(j++).then(next) : Promise.resolve());
      void next();
      void next();
    };
    let restTimer = 0;
    const settled = () => {
      restTimer = window.setTimeout(fetchRest, 300);
    };
    if (film) {
      for (let j = 0; j < FIRST; j++) void fetchScene(j);
      if (document.readyState === "complete") settled();
      else window.addEventListener("load", settled, { once: true });
      window.addEventListener("scroll", fetchRest, { passive: true, once: true });
    }

    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      section.dataset.live = String(onScreen);
      if (onScreen) wake();
    });
    watcher.observe(section);

    layout();
    window.addEventListener("resize", layout);
    window.addEventListener("scroll", wake, { passive: true });
    window.visualViewport?.addEventListener("resize", seen);
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchstart", interrupt, { passive: true });
    window.addEventListener("keydown", interrupt);
    return () => {
      alive = false;
      window.clearTimeout(restTimer);
      window.removeEventListener("load", settled);
      window.removeEventListener("scroll", fetchRest);
      cancelAnimationFrame(raf);
      cancelJump();
      watcher.disconnect();
      for (const picture of pictures) if (picture && "close" in picture) picture.close();
      window.removeEventListener("resize", layout);
      window.removeEventListener("scroll", wake);
      window.visualViewport?.removeEventListener("resize", seen);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchstart", interrupt);
      window.removeEventListener("keydown", interrupt);
    };
  }, [heroScenes, film]);

  const pad = 0.006;
  const lone = COUNT === 1;
  return (
    <section
      ref={sectionRef}
      id="top"
      className={styles.section}
      style={{ height: `${((COUNT - 1) * SEGMENT + 1) * 100}vh` }}
      aria-label="Introduction"
    >
      {/* data-built: how "Built live" puts each piece on the first screen (components/LoadBuild.tsx). */}
      <div ref={stageRef} className={styles.stage} data-built="frame">
        {film && <canvas ref={filmRef} className={styles.film} aria-hidden />}
        {!film && heroScenes.map((scene, j) => {
          const number = String(j + 1).padStart(2, "0");
          const p = scene.portal;
          const ph = p.h ?? p.w;
          return (
            <div
              key={scene.id}
              ref={(el) => {
                sceneRefs.current[j] = el;
              }}
              className={styles.scene}
              style={
                {
                  zIndex: j + 1,
                  visibility: j === 0 ? "visible" : "hidden",
                  "--px": `${p.cx * 100}%`,
                  "--py": `${p.cy * 100}%`,
                  "--c1": scene.tint[0],
                  "--c2": scene.tint[1],
                } as CSSProperties
              }
              aria-hidden
            >
              {scene.photo ? (
                // Already cropped and compressed by scripts/prepare-hero.mjs.
                <img
                  className={styles.photo}
                  src={scene.photo}
                  alt=""
                  decoding="async"
                  // The first screen shows three: the first, the one in its portal, and the one inside that.
                  fetchPriority={j < 3 ? "high" : "low"}
                />
              ) : (
                <>
                  <Rays cx={p.cx} cy={p.cy} />
                  <div className={styles.num}>{number}</div>
                  <div className={styles.shot}>
                    <b>SHOT {number} · PHOTO TO COME</b>
                    {scene.shot}
                  </div>
                  <div
                    className={styles.bezel}
                    style={{
                      left: `${(p.cx - p.w / 2 - pad) * 100}%`,
                      top: `${(p.cy - ph / 2 - (pad * 16) / 9) * 100}%`,
                      width: `${(p.w + pad * 2) * 100}%`,
                      height: `${(ph + (pad * 2 * 16) / 9) * 100}%`,
                      borderRadius: p.shape === "circle" ? "50%" : undefined,
                    }}
                  >
                    <span>{p.label}</span>
                  </div>
                </>
              )}
            </div>
          );
        })}

        <div
          ref={(el) => {
            sceneRefs.current[COUNT - 1] = el;
          }}
          className={`${styles.scene} ${styles.end}`}
          style={{ zIndex: COUNT, visibility: "hidden" }}
        >
          <div className={styles.endInner}>
            <EndLogo />
            {hero.end.headline && <h2>{hero.end.headline}</h2>}
            {hero.end.line && <p>{hero.end.line}</p>}
            <div className={styles.btns}>
              {hero.end.primary.label && (
                <a className={`btn btn-light ${styles.btn}`} href={hero.end.primary.href}>
                  {hero.end.primary.label}
                </a>
              )}
              {hero.end.secondary.label && (
                <a className={`btn btn-ghost ${styles.btn}`} href={hero.end.secondary.href}>
                  {hero.end.secondary.label}
                </a>
              )}
            </div>
          </div>
        </div>

        {!lone && <div ref={shadeRef} className={styles.shade} aria-hidden />}

        <div className={`${styles.hud} ${styles.captions}`}>
          {heroScenes.map((scene, j) => (
            <div
              key={scene.id}
              ref={(el) => {
                capRefs.current[j] = el;
              }}
              className={styles.cap}
            >
              <div className={styles.kicker} data-built="type">
                CHAPTER {String(j + 1).padStart(2, "0")} / {String(heroScenes.length).padStart(2, "0")}
              </div>
              <h2 data-built="type">{/[.!?…]$/.test(scene.title) ? scene.title : `${scene.title}.`}</h2>
              <p data-built="type">{scene.line}</p>
            </div>
          ))}
        </div>

        {/* The page's main heading, for search engines and screen readers only: nothing is
            drawn over the film. */}
        <h1 className="sr-only">{hero.heading}</h1>

        {!lone && (
        <nav className={`${styles.hud} ${styles.rail}`} style={{ "--dots": COUNT } as CSSProperties} aria-label="Intro chapters" data-built="box">
          {Array.from({ length: COUNT }, (_, j) => {
            const scene = heroScenes[j];
            const label = scene ? scene.title : hero.end.headline.replace(/[.!?…]+$/, "") || "The end";
            return (
              <button
                key={j}
                type="button"
                ref={(el) => {
                  dotRefs.current[j] = el;
                }}
                data-on={j === 0}
                aria-label={scene ? `Chapter ${j + 1}: ${label}` : `Last chapter: ${label}`}
                data-hero-control
                onClick={() => goToRef.current(j)}
              >
                <span aria-hidden>{label}</span>
              </button>
            );
          })}
        </nav>
        )}

        {!lone && (
          <div ref={hintRef} className={`${styles.hud} ${styles.hint}`} aria-hidden data-built="type">
            SCROLL TO DIVE IN
          </div>
        )}

        <a
          ref={moreRef}
          href="#work"
          className={`${styles.hud} ${styles.more}`}
          style={{ opacity: 0, visibility: "hidden" }}
        >
          Scroll for the work
          <span aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </a>

        {!lone && (
        <div ref={skipRef} className={`${styles.hud} ${styles.controls}`}>
          {/* Plays the rest of the film by itself and stops on the logo card. */}
          <button type="button" className={styles.skip} data-hero-control data-built="box" onClick={() => toggleAutoRef.current()}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              {playing ? (
                <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
              ) : (
                <path d="M8 5.14v13.72a1 1 0 0 0 1.52.86l11.2-6.86a1 1 0 0 0 0-1.72L9.52 4.28A1 1 0 0 0 8 5.14Z" />
              )}
            </svg>
            {playing ? "Pause" : "Auto play"}
          </button>
          {/* For a visitor with one minute: past the film, straight to the work. Both buttons carry the same weight. */}
          <a
            href="#work"
            className={styles.skip}
            data-hero-control
            data-built="box"
            onClick={() => stopRef.current()}
          >
            Skip to the work
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
        )}
      </div>
    </section>
  );
}
