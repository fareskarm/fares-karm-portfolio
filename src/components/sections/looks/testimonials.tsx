// The other looks of Testimonials (content/looks.ts). The one the site was built with,
// "steps", is sections/Testimonials.tsx. Every look says the same things: the same headline,
// and each person's words, name and role.

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import SampleTag from "@/components/SampleTag";
import Testimonials from "@/components/sections/Testimonials";
import type { LookOf } from "@/content/looks";
import { useContent, type SiteContent } from "@/content/store";
import { whileVisible } from "@/lib/reach";
import { column, headline, initials, kicker, section, two } from "./kit";
import { RailButton, SeeAll } from "./parts";
import styles from "./testimonials.module.css";

type Voice = SiteContent["testimonials"][number];

/** How many show before "See all", as in the built look. */
const FIRST = 6;

const useVoices = () => useContent().testimonials.filter((item) => !item.hidden);

/** The shown part of the list, and the button that opens the rest (nothing when there is no rest). */
function useFirst(voices: Voice[]) {
  const [all, setAll] = useState(false);
  const visible = all ? voices : voices.slice(0, FIRST);
  const more = visible.length < voices.length && <SeeAll onClick={() => setAll(true)}>See all {voices.length} testimonials</SeeAll>;
  return { visible, more };
}

function Head({ className = "max-w-3xl" }: { className?: string }) {
  return (
    <>
      <p className={kicker}>In their words</p>
      <h2 className={`${headline} ${className}`}>What it is like to work with me.</h2>
    </>
  );
}

/** The section around a look: its anchor, its column and the headline over it. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <section id="testimonials" className={section}>
      <div className={column}>
        <Head />
        {children}
      </div>
    </section>
  );
}

/** Who said it: their initials on a disc, then the name and the role. */
function Person({ voice }: { voice: Voice }) {
  return (
    <div className="flex items-center gap-3.5">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/15 font-mono text-sm font-semibold text-accent" aria-hidden>
        {initials(voice.name)}
      </span>
      <p className="min-w-0">
        <span className="block font-semibold">{voice.name}</span>
        <span className="block text-sm text-muted">{voice.role}</span>
      </p>
      {voice.sample && (
        <span className="ml-auto">
          <SampleTag />
        </span>
      )}
    </div>
  );
}

/**
 * "One voice": one quote at a time, set large, and under it the people as a row of tabs.
 * The line over the one speaking fills while their turn lasts, then the next takes over.
 * It waits while the mouse or the keyboard is on it and while it is off the screen; with
 * motion turned down nothing moves on by itself. Every voice is here, so there is no "See all".
 */
function OneVoice() {
  const voices = useVoices();
  const [on, setOn] = useState(0);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const at = Math.min(on, voices.length - 1);

  useEffect(() => {
    if (!box.current) return;
    return whileVisible(box.current, setSeen);
  }, []);

  // With more people than fit, the row of tabs follows the one speaking. Only the row is
  // moved, never the page: the turn also passes while the tabs are below the screen's edge.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.children[at] as HTMLElement | undefined;
    if (!row || !tab) return;
    const rowBox = row.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    if (tabBox.left >= rowBox.left && tabBox.right <= rowBox.right) return;
    const edge = parseFloat(getComputedStyle(row).paddingLeft);
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: row.scrollLeft + tabBox.left - rowBox.left - edge, behavior: reduceMotion ? "instant" : "smooth" });
  }, [at]);

  if (!voices.length) return null;
  return (
    <Frame>
      <div
        ref={box}
        data-run={seen && !held}
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        // A press leaves the focus on its tab; only a keyboard's focus holds the turn.
        onFocus={(event) => event.target.matches(":focus-visible") && setHeld(true)}
        onBlur={() => setHeld(false)}
        className="mt-10 md:mt-14"
      >
        <p className="h-10 font-display text-7xl font-extrabold leading-none text-accent md:h-12 md:text-8xl" aria-hidden>
          “
        </p>
        {/* Every quote sits in the same cell, so the tabs under them never move. */}
        <div className="mt-4 grid">
          {voices.map((item, index) => (
            <blockquote
              key={item.id}
              data-on={index === at}
              aria-hidden={index !== at}
              className={`${styles.voice} col-start-1 row-start-1 max-w-5xl font-display text-2xl font-semibold leading-snug tracking-tight text-pretty md:text-4xl md:leading-[1.2] lg:text-[2.75rem]`}
            >
              {item.quote}
            </blockquote>
          ))}
        </div>

        {/* A row of tabs never wraps: with many people it scrolls sideways. */}
        <div ref={tabs} className={`${styles.bare} -mx-4 mt-10 flex overflow-x-auto px-4 sm:-mx-6 sm:px-6 md:mt-14`}>
          {voices.map((item, index) => {
            const active = index === at;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setOn(index)}
                className="group relative min-w-[13rem] flex-1 shrink-0 border-t border-line pb-1 pr-8 pt-5 text-left -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
              >
                {active && (
                  <span
                    key={at}
                    onAnimationEnd={() => voices.length > 1 && setOn((at + 1) % voices.length)}
                    className={`${styles.turn} absolute inset-x-0 -top-px h-0.5 bg-accent`}
                    aria-hidden
                  />
                )}
                <span className={`block font-semibold transition-colors ${active ? "" : "text-fg/55 group-hover:text-fg"}`}>{item.name}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  {item.role}
                  {item.sample && <SampleTag />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Frame>
  );
}

/** "Lines": who on one side, what they said on the other, hairlines between. No cards. */
function Lines() {
  const voices = useVoices();
  const { visible, more } = useFirst(voices);
  if (!voices.length) return null;
  return (
    <Frame>
      <ul className="mt-12 border-t border-line md:mt-16">
        {visible.map((item, index) => (
          <li key={item.id} className={`${styles.line} grid gap-x-8 gap-y-5 border-b border-line py-8 md:grid-cols-12 md:py-11`}>
            <div className="flex items-baseline gap-5 md:col-span-4">
              <span className="font-mono text-xs text-muted" aria-hidden>
                {two(index + 1)}
              </span>
              <p>
                <span className="block text-lg font-semibold tracking-tight">{item.name}</span>
                <span className="mt-0.5 block text-sm text-muted">{item.role}</span>
                {item.sample && (
                  <span className="mt-3 block">
                    <SampleTag />
                  </span>
                )}
              </p>
            </div>
            <blockquote
              className={`${styles.lineText} text-xl font-medium leading-snug tracking-tight text-pretty md:col-span-8 md:text-[1.75rem] md:leading-[1.3]`}
            >
              “{item.quote}”
            </blockquote>
          </li>
        ))}
      </ul>
      {more}
    </Frame>
  );
}

/**
 * "Rail": wide glass cards on one line that is moved sideways. The two buttons sit beside
 * the headline and move it a card at a time; a finger just swipes. Every voice is on the
 * rail, so there is no "See all".
 */
function Rail() {
  const voices = useVoices();
  const rail = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const read = () => setEnds({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
    read();
    el.addEventListener("scroll", read, { passive: true });
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      watch.disconnect();
    };
  }, [voices.length]);

  const step = (by: number) => {
    const el = rail.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: by * (card.offsetWidth + 20), behavior: reduceMotion ? "instant" : "smooth" });
  };

  if (!voices.length) return null;
  const fits = ends.start && ends.end;
  return (
    <section id="testimonials" className={section}>
      <div className={column}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <Head />
          </div>
          {!fits && (
            <div className="flex gap-2">
              <RailButton to="back" label="Earlier testimonials" disabled={ends.start} onClick={() => step(-1)} />
              <RailButton to="on" label="More testimonials" disabled={ends.end} onClick={() => step(1)} />
            </div>
          )}
        </div>

        <ul
          ref={rail}
          style={{ "--fade-start": ends.start ? 1 : 0, "--fade-end": ends.end ? 1 : 0 } as CSSProperties}
          className={`${styles.rail} -mx-4 mt-10 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-8 pt-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mt-14`}
        >
          {voices.map((item, index) => (
            <li key={item.id} className="glass flex w-[min(84vw,34rem)] shrink-0 snap-start flex-col rounded-3xl p-7 md:p-9">
              <p className="flex items-start justify-between">
                <span className="h-8 font-display text-7xl font-extrabold leading-none text-accent" aria-hidden>
                  “
                </span>
                <span className="font-mono text-xs text-muted" aria-hidden>
                  {two(index + 1)} / {two(voices.length)}
                </span>
              </p>
              <blockquote className="mt-6 text-xl font-medium leading-snug tracking-tight text-pretty md:text-2xl md:leading-[1.35]">{item.quote}</blockquote>
              <div className="mt-auto pt-8">
                <div className="border-t border-line pt-6">
                  <Person voice={item} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * "Lead quote": the first quote large across the page, the others smaller in columns under
 * it. No cards: a hairline over each of the smaller ones is all that parts them.
 */
function Lead() {
  const voices = useVoices();
  const { visible, more } = useFirst(voices);
  if (!voices.length) return null;
  const [first, ...rest] = visible;
  return (
    <Frame>
      <figure className="mt-12 md:mt-16">
        <p className="h-10 font-display text-7xl font-extrabold leading-none text-accent md:h-14 md:text-9xl" aria-hidden>
          “
        </p>
        <blockquote className="mt-5 font-display text-3xl font-semibold leading-[1.18] tracking-tight text-pretty md:text-5xl md:leading-[1.12] lg:text-[3.5rem]">
          {first.quote}
        </blockquote>
        <figcaption className="mt-8 max-w-md md:mt-10">
          <Person voice={first} />
        </figcaption>
      </figure>

      {rest.length > 0 && (
        <ul className={`mt-14 grid gap-x-10 gap-y-10 md:mt-20 ${rest.length === 1 ? "" : rest.length === 2 || rest.length === 4 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
          {rest.map((item) => (
            <li key={item.id} className="flex flex-col border-t border-line pt-7">
              <blockquote className="text-lg leading-relaxed text-pretty">“{item.quote}”</blockquote>
              <p className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-6">
                <span>
                  <span className="block font-semibold">{item.name}</span>
                  <span className="block text-sm text-muted">{item.role}</span>
                </span>
                {item.sample && <SampleTag />}
              </p>
            </li>
          ))}
        </ul>
      )}
      {more}
    </Frame>
  );
}

/**
 * "Headline aside": the headline stays at the side while the quotes run down beside it,
 * each with an accent line down its left. On a phone the headline is simply first.
 */
function Aside() {
  const voices = useVoices();
  const { visible, more } = useFirst(voices);
  if (!voices.length) return null;
  return (
    <section id="testimonials" className={section}>
      <div className={`${column} grid gap-x-14 gap-y-12 lg:grid-cols-12`}>
        <div className="lg:col-span-5">
          {/* Under the site header, and it lets go when the quotes end. */}
          <div className="lg:sticky lg:top-28">
            <Head className="max-w-md lg:text-5xl" />
            <p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-muted">
              {two(voices.length)} {voices.length === 1 ? "voice" : "voices"}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ul className="space-y-12 md:space-y-16">
            {visible.map((item) => (
              <li key={item.id} className="border-l-2 border-accent pl-6 md:pl-9">
                <blockquote className="text-xl font-medium leading-snug tracking-tight text-pretty md:text-[1.75rem] md:leading-[1.32]">
                  {item.quote}
                </blockquote>
                <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="font-semibold">{item.name}</span>
                  <span className="text-sm text-muted">{item.role}</span>
                  {item.sample && <SampleTag />}
                </p>
              </li>
            ))}
          </ul>
          {more}
        </div>
      </div>
    </section>
  );
}

const looks: Record<Exclude<LookOf<"testimonials">, "steps">, ComponentType> = {
  voice: OneVoice,
  lines: Lines,
  rail: Rail,
  lead: Lead,
  aside: Aside,
};

export default function TestimonialsLooks({ look }: { look: string }) {
  const Look = (looks as Partial<Record<string, ComponentType>>)[look] ?? Testimonials;
  return <Look />;
}
