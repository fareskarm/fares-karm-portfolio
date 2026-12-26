import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Lock, Square } from "lucide-react";
import LogoMark from "@/components/LogoMark";
import type { ComingSoonDesign } from "@/content/site-settings";
import { BLUE_CARD } from "@/lib/blueCard";
import { Brand, Poster, Words, type SoonView } from "./parts";
import { startRide } from "./rider";

// Nine of the ten designs of the coming-soon page (the tenth, the poster, is in parts.tsx).
// Each is made of what the site already has: its blue card, its rings, its yellow, its
// knight, its pointer.

const NAVY = "#081226";
/** A visitor who asked for less motion gets every design standing still. */
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
type Design = (props: { view: SoonView }) => React.JSX.Element;

/** Everything on the middle line: his portrait rising out of a disc, rings around it, the words under. */
const Circle: Design = ({ view }) => (
  <main className="soon" style={{ background: BLUE_CARD }}>
    {/* On a wide screen the logo stands in the corner: the column in the middle has the whole height. */}
    <Brand page={view.page} className="p-6 sm:p-10 lg:!absolute lg:left-0 lg:top-0 lg:p-14" />
    <div className="relative my-auto flex flex-col items-center px-6 pb-10 text-center lg:pt-6">
      <div className={`relative mb-[5vh] aspect-square w-[min(46vw,24vh)] ${view.picture ? "mt-[8vh]" : "mt-[3vh]"}`} aria-hidden>
        {[16, 36, 60, 88].map((gap, index) => (
          <span
            key={gap}
            className="soon-ring absolute rounded-full border border-white"
            style={{ inset: `-${gap}%`, "--o": 0.22 - index * 0.04, animationDelay: `${index * 0.6}s` } as CSSProperties}
          />
        ))}
        <span className="absolute inset-0 rounded-full border border-white/30 bg-[linear-gradient(160deg,rgba(63,182,178,0.7),rgba(47,111,179,0.35))] shadow-[0_30px_60px_-20px_rgba(5,8,15,0.6)]" />
        {view.picture ? (
          // Taller than the disc and round only along its foot, so the head rises out of
          // the top while the body is cut by the disc's own edge.
          <div className="absolute inset-x-0 bottom-0 h-[135%] overflow-hidden rounded-b-full">
            <img src={view.picture} alt="" className="absolute bottom-0 left-1/2 h-[86%] w-auto max-w-none -translate-x-1/2" />
          </div>
        ) : (
          <LogoMark className="absolute inset-[27%] size-[46%] object-contain" logo={{ src: view.page.logo.src, light: "" }} />
        )}
      </div>
      <Words view={view} size="md" centre />
    </div>
  </main>
);

/**
 * A dark page with yellow tape run across it, his own words moving along the tape. With
 * his portrait: on a wide screen he stands at the right, in front of the tape, the top of
 * his head just over it; on a phone he stands under the words, behind a second tape.
 * Without it there are two tapes, and the email and links go beside the words.
 */
const Tape: Design = ({ view }) => {
  const { picture } = view;
  const run = [view.kicker, view.motto || view.page.name].filter(Boolean).join("  •  ") + "  •  ";
  const band = (back: boolean, turn: string) => (
    <div aria-hidden className={`soon-tape ${turn}`}>
      <div className={`soon-run ${back ? "soon-back" : ""}`}>
        {[0, 1].map((half) => (
          <span key={half}>{run.repeat(10)}</span>
        ))}
      </div>
    </div>
  );
  return (
    <main className="soon" style={{ background: `radial-gradient(90% 70% at 100% 0%, rgba(63,182,178,0.22), transparent 60%), ${NAVY}` }}>
      <Brand page={view.page} className="p-6 sm:p-10 lg:px-14 lg:pb-8 lg:pt-14" />
      {/* What the portrait is measured against: it starts where the tape's own room starts. */}
      <div className="relative flex flex-1 flex-col">
        {band(false, "-rotate-3")}
        {picture && (
          <img
            src={picture}
            alt=""
            className="pointer-events-none absolute bottom-0 right-[3%] z-[1] hidden h-[calc(100%+1rem)] w-auto max-w-none drop-shadow-[0_24px_40px_rgba(0,0,0,0.5)] lg:block"
          />
        )}
        <div className={`relative z-[2] my-auto px-6 py-[4vh] sm:px-10 lg:px-14 ${picture ? "lg:max-w-[54%]" : ""}`}>
          <Words view={view} size={picture ? "md" : "lg"} split={!picture} />
        </div>
        {picture && (
          <div aria-hidden className="relative -mb-[15vw] max-h-[34svh] min-h-[17svh] flex-1 sm:-mb-[10vw] lg:hidden">
            <img src={picture} alt="" className="absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2" />
          </div>
        )}
        <div className={picture ? "relative z-[2] lg:hidden" : ""}>
          {band(true, "rotate-2")}
          <div className="h-[5vh]" />
        </div>
      </div>
    </main>
  );
};

/** A yellow page filled with rows of huge letters moving past each other, the words in a dark card on top. */
const Type: Design = ({ view }) => {
  const word = `${view.kicker || view.page.name}\u00a0\u00a0`;
  return (
    <main className="soon py-6" style={{ background: "var(--brand-yellow)" }}>
      <div aria-hidden className="absolute inset-0 flex flex-col justify-between overflow-hidden text-[var(--brand-navy)]">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className={`soon-run soon-big ${row % 2 ? "soon-back soon-outline" : ""}`} style={{ animationDuration: `${80 + row * 14}s` }}>
            {[0, 1].map((half) => (
              <span key={half}>{word.repeat(8)}</span>
            ))}
          </div>
        ))}
      </div>
      <div className="relative m-auto w-[min(92%,42rem)] rounded-[2rem] p-7 shadow-[0_40px_90px_-30px_rgba(8,18,38,0.75)] sm:p-10" style={{ background: NAVY }}>
        <Brand page={view.page} />
        <div className="mt-9">
          <Words view={view} size="md" />
        </div>
      </div>
    </main>
  );
};

/**
 * The poster with the lights off: a pool of light wanders over the page by itself, and goes
 * where the mouse goes once there is one. Everything under the dark is still there to press.
 */
const Spotlight: Design = ({ view }) => {
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = page.current;
    if (!el || reduced()) return;
    let x = el.clientWidth * 0.3;
    let y = el.clientHeight * 0.55;
    let toX = x;
    let toY = y;
    let moved = -Infinity;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      toX = event.clientX - box.left;
      toY = event.clientY - box.top;
      moved = performance.now();
    };
    const tick = (time: number) => {
      // Left alone for a moment, the light goes looking round the page again.
      if (time - moved > 2600) {
        toX = el.clientWidth * (0.5 + 0.36 * Math.sin(time * 0.00043));
        toY = el.clientHeight * (0.52 + 0.3 * Math.sin(time * 0.00061 + 1.3));
      }
      x += (toX - x) * 0.09;
      y += (toY - y) * 0.09;
      el.style.setProperty("--x", `${x.toFixed(1)}px`);
      el.style.setProperty("--y", `${y.toFixed(1)}px`);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <Poster view={view} ref={page}>
      <div aria-hidden className="soon-dark pointer-events-none absolute inset-0" />
    </Poster>
  );
};

/**
 * The page as a design file still being worked on: the headline is selected, its size is
 * read out, the layers are listed at the side, and a pointer with his name keeps moving it.
 */
const Artboard: Design = ({ view }) => {
  const head = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState("");
  useEffect(() => {
    const el = head.current;
    if (!el) return;
    const read = () => setSize(`${el.offsetWidth} × ${el.offsetHeight}`);
    const sized = new ResizeObserver(read);
    sized.observe(el);
    return () => sized.disconnect();
  }, []);
  const layers = ["Logo", "Small line", "Headline", "Line under it", ...(view.email ? ["Email"] : []), ...(view.links.length ? ["Links"] : [])];
  const row = "flex items-center gap-2 rounded-lg px-2 py-1.5";
  return (
    <main className="soon soon-dots" style={{ backgroundColor: "#070c18" }}>
      <Brand page={view.page} className="p-6 sm:p-10 lg:px-14 lg:py-10" />
      <div className="relative my-auto grid gap-8 px-6 pb-12 sm:px-10 lg:px-14 xl:grid-cols-[13rem_minmax(0,1fr)] xl:items-center">
        <aside aria-hidden className="hidden rounded-2xl border border-white/12 bg-white/[0.04] p-4 font-mono text-xs text-white/65 xl:block">
          <p className="uppercase tracking-[0.18em] text-white/45">Layers</p>
          <ul className="mt-3 space-y-0.5">
            {layers.map((name) => (
              <li key={name} className={`${row} ${name === "Headline" ? "bg-[#3fb6b2]/25 text-white" : ""}`}>
                <Square className="size-3 shrink-0" />
                {name}
              </li>
            ))}
            <li className={`${row} text-white/40`}>
              <Lock className="size-3 shrink-0" />
              The rest of the site
            </li>
          </ul>
        </aside>
        <div className="relative">
          <p aria-hidden className="mb-2 font-mono text-xs text-[#3fb6b2]">
            Home · 1440 × 900
          </p>
          <div className="relative rounded-2xl border border-white/15 p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] sm:p-10 lg:p-14" style={{ background: BLUE_CARD }}>
            <Words
              view={view}
              size="md"
              wrap={(headline) => (
                <span ref={head} className="soon-pick relative mt-6 block w-fit max-w-full sm:mb-12">
                  {headline}
                  {["-left-3 -top-3", "-right-3 -top-3", "-bottom-3 -left-3", "-bottom-3 -right-3"].map((corner) => (
                    <i key={corner} aria-hidden className={`absolute size-2 border-[1.5px] border-[#3fb6b2] bg-white ${corner}`} />
                  ))}
                  <i aria-hidden className="absolute -bottom-9 left-1/2 -translate-x-1/2 rounded bg-[#3fb6b2] px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold not-italic leading-none whitespace-nowrap text-[#081226] max-sm:hidden">
                    {size}
                  </i>
                </span>
              )}
            />
          </div>
          <div aria-hidden className="soon-cursor">
            <svg viewBox="0 0 24 24" className="size-6 drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)]">
              <path d="M4 2l15 9-6.6 1.4L9 19z" fill="var(--brand-yellow)" stroke="#081226" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            <span className="ml-4 block w-fit rounded-full bg-[var(--brand-yellow)] px-2.5 py-1 font-mono text-[0.6875rem] font-semibold leading-none whitespace-nowrap text-[#081226]">
              {view.page.name}
            </span>
          </div>
        </div>
      </div>
    </main>
  );
};

/** What the drawing of the site is made of, in the order it is drawn. */
const PLAN: [tag: "rect" | "line" | "circle", attrs: Record<string, number>, thick?: boolean][] = [
  ["rect", { x: 10, y: 10, width: 500, height: 380, rx: 12 }],
  ["line", { x1: 10, y1: 46, x2: 510, y2: 46 }],
  ["circle", { cx: 30, cy: 28, r: 4 }],
  ["circle", { cx: 46, cy: 28, r: 4 }],
  ["circle", { cx: 62, cy: 28, r: 4 }],
  ["rect", { x: 90, y: 19, width: 260, height: 18, rx: 9 }],
  ["line", { x1: 34, y1: 70, x2: 84, y2: 70 }, true],
  ["line", { x1: 380, y1: 70, x2: 410, y2: 70 }],
  ["line", { x1: 424, y1: 70, x2: 454, y2: 70 }],
  ["line", { x1: 468, y1: 70, x2: 486, y2: 70 }],
  ["rect", { x: 34, y: 90, width: 452, height: 150, rx: 10 }],
  ["circle", { cx: 380, cy: 165, r: 20 }],
  ["circle", { cx: 380, cy: 165, r: 38 }],
  ["circle", { cx: 380, cy: 165, r: 56 }],
  ["line", { x1: 58, y1: 136, x2: 258, y2: 136 }, true],
  ["line", { x1: 58, y1: 158, x2: 214, y2: 158 }, true],
  ["line", { x1: 58, y1: 186, x2: 186, y2: 186 }],
  ["rect", { x: 58, y: 202, width: 84, height: 22, rx: 11 }],
  ["rect", { x: 34, y: 258, width: 140, height: 86, rx: 8 }],
  ["rect", { x: 190, y: 258, width: 140, height: 86, rx: 8 }],
  ["rect", { x: 346, y: 258, width: 140, height: 86, rx: 8 }],
  ["line", { x1: 34, y1: 366, x2: 486, y2: 366 }],
  ["line", { x1: 10, y1: 414, x2: 510, y2: 414 }],
  ["line", { x1: 10, y1: 407, x2: 10, y2: 421 }],
  ["line", { x1: 510, y1: 407, x2: 510, y2: 421 }],
];

/** A drawing of the site that draws itself line by line beside the words, rubs itself out, and starts again. */
const Blueprint: Design = ({ view }) => (
  <main className="soon soon-paper">
    <Brand page={view.page} className="p-6 sm:p-10 lg:p-14" />
    <div className="relative my-auto grid items-center gap-10 px-6 pb-12 max-lg:short:gap-6 max-lg:short:pb-8 sm:px-10 lg:grid-cols-2 lg:gap-14 lg:px-14">
      <Words view={view} size="md" />
      <svg viewBox="0 0 520 446" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" className="max-h-[24svh] w-full max-w-xl justify-self-center lg:max-h-[62vh]" aria-hidden>
        {PLAN.map(([Tag, attrs, thick], index) => (
          <Tag key={index} {...attrs} pathLength={1} strokeWidth={thick ? 6 : undefined} className="soon-line" style={{ "--i": index } as CSSProperties} />
        ))}
        <g className="soon-note" fill="#fff" stroke="none" fontSize="10">
          <text x="10" y="440">FIG. 1 · THE NEW SITE</text>
          <text x="510" y="440" textAnchor="end">
            1440 PX
          </text>
        </g>
      </svg>
    </div>
  </main>
);

/**
 * A counter that runs up to 99% and stays there, now and then slipping back a step, with a
 * line under it on what is taking so long. The lines are his (Settings).
 */
const Stuck: Design = ({ view }) => {
  const [count, setCount] = useState(() => (reduced() ? 99 : 0));
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (reduced()) return;
    const started = performance.now();
    let frame = 0;
    let every = 0;
    let back = 0;
    let turns = 0;
    const next = () => {
      turns++;
      setTurn(turns);
      // Every third line the counter loses a step, and wins it back.
      if (turns % 3 !== 2) return;
      setCount(98);
      back = window.setTimeout(() => setCount(99), 1100);
    };
    const climb = (time: number) => {
      const k = Math.min(1, (time - started) / 2600);
      setCount(Math.round(99 * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(climb);
      else every = window.setInterval(next, 3400);
    };
    frame = requestAnimationFrame(climb);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(every);
      window.clearTimeout(back);
    };
  }, []);
  const line = view.lines.length ? view.lines[turn % view.lines.length] : "";
  return (
    <main className="soon" style={{ background: `radial-gradient(80% 60% at 0% 100%, rgba(47,111,179,0.4), transparent 60%), ${NAVY}` }}>
      <Brand page={view.page} className="p-6 sm:p-10 lg:p-14" />
      <div className="relative my-auto grid gap-8 px-6 sm:px-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12 lg:px-14">
        <Words view={view} size="md" />
        <p aria-hidden className="font-display text-[clamp(7rem,24vw,20rem)] font-extrabold leading-[0.78] tracking-[-0.05em] tabular-nums max-lg:order-first">
          {count}
          <span className="text-[var(--brand-yellow)]">%</span>
        </p>
      </div>
      <div className="relative px-6 pb-8 pt-10 sm:px-10 lg:px-14 lg:pb-12">
        <div className="h-2.5 overflow-hidden rounded-full bg-white/12">
          <div className="h-full rounded-full bg-[var(--brand-yellow)] transition-[width] duration-500" style={{ width: `${count}%` }} />
        </div>
        {line && (
          <p className="mt-4 flex min-h-6 items-center gap-2.5 font-mono text-sm text-white/70">
            <span aria-hidden className="soon-spin" />
            <span key={turn} className="soon-rise">
              {line}
            </span>
          </p>
        )}
      </div>
    </main>
  );
};

/**
 * A shop-door sign hanging from a nail. It never quite hangs still, it swings when the
 * mouse brushes it, and a press turns it over to its other side.
 */
const Sign: Design = ({ view }) => {
  const hung = useRef<HTMLDivElement>(null);
  const push = useRef<(much: number) => void>(() => {});
  const [turned, setTurned] = useState(false);
  useEffect(() => {
    const el = hung.current;
    if (!el || reduced()) return;
    let angle = 8;
    let speed = 0;
    let quiet = 0;
    let last = performance.now();
    let frame = 0;
    push.current = (much) => {
      speed += much;
    };
    const tick = (time: number) => {
      const dt = Math.min(time - last, 50) / 1000;
      last = time;
      speed += (-36 * angle - 0.85 * speed) * dt;
      angle = clamp(angle + speed * dt, -40, 40);
      // A draught, whenever it has almost come to rest.
      quiet = Math.abs(angle) < 1 && Math.abs(speed) < 6 ? quiet + dt : 0;
      if (quiet > 2.5) speed += Math.random() < 0.5 ? -24 : 24;
      el.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      frame = requestAnimationFrame(tick);
    };
    const brush = (event: PointerEvent) => {
      if (event.pointerType === "mouse") speed += clamp(event.movementX, -30, 30) * 1.5;
    };
    frame = requestAnimationFrame(tick);
    el.addEventListener("pointermove", brush);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", brush);
    };
  }, []);
  const back = view.motto || view.page.name;
  return (
    <main className="soon" style={{ background: BLUE_CARD }}>
      <Brand page={view.page} className="p-6 sm:p-10 lg:p-14" />
      <div className="relative my-auto grid items-center gap-12 px-6 pb-14 max-lg:short:gap-8 max-lg:short:pb-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:gap-20 lg:px-14">
        <Words view={view} size="md" />
        <div className="relative mx-auto w-[min(76vw,21rem,36svh)] max-lg:order-first lg:w-[min(100%,62vh)]">
          <span aria-hidden className="absolute left-1/2 top-0 z-10 size-3.5 -translate-x-1/2 rounded-full bg-white shadow-[0_2px_6px_rgba(5,8,15,0.5)]" />
          <div ref={hung} className="soon-hung">
            <svg viewBox="0 0 200 64" className="block w-full" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.5" aria-hidden>
              <path d="M100 7L24 64M100 7L176 64" vectorEffect="non-scaling-stroke" />
            </svg>
            <button
              type="button"
              aria-label="Turn the sign over"
              onClick={() => {
                setTurned(!turned);
                push.current(turned ? -70 : 70);
              }}
              className={`soon-board outline-offset-8 focus-visible:outline-2 focus-visible:outline-white ${turned ? "is-turned" : ""}`}
            >
              <span className="soon-face">
                <small>{view.page.name}</small>
                <b>{view.kicker || back}</b>
              </span>
              <span className="soon-face soon-face-back">
                <small>{view.kicker}</small>
                <b>{back}</b>
              </span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

/** The knight gallops along the foot of the page, over fences and past signs that carry the small line. He never gets there. */
const Knight: Design = ({ view }) => {
  const road = useRef<SVGSVGElement>(null);
  const words = view.kicker || view.page.name;
  useEffect(() => {
    if (!road.current) return;
    return startRide(road.current, words, reduced());
  }, [words]);
  return (
    <main className="soon" style={{ background: BLUE_CARD }}>
      <Brand page={view.page} className="p-6 sm:p-10 lg:p-14" />
      <div className="relative px-6 pb-8 sm:px-10 lg:max-w-4xl lg:px-14">
        <Words view={view} size="md" />
      </div>
      <div className="relative mt-auto max-h-[34vh] min-h-[27vh] flex-1">
        <svg ref={road} className="soon-ride absolute inset-0 size-full" aria-hidden />
      </div>
    </main>
  );
};

const DESIGNS: Record<Exclude<ComingSoonDesign, "poster">, Design> = {
  circle: Circle,
  tape: Tape,
  type: Type,
  spotlight: Spotlight,
  artboard: Artboard,
  blueprint: Blueprint,
  stuck: Stuck,
  sign: Sign,
  knight: Knight,
};

export default function SoonDesign({ design, view }: { design: Exclude<ComingSoonDesign, "poster">; view: SoonView }) {
  const Drawn = DESIGNS[design];
  // A design keeps what it counts and where its pieces are: changing to another starts afresh.
  return <Drawn key={design} view={view} />;
}
