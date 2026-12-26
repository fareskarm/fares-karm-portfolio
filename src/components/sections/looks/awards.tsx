// The other looks of Awards (content/looks.ts). The one the site was built with,
// "spotlight", is sections/Awards.tsx. Every look says the same things: how many awards
// there are, and each one's year, title and who gave it.

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import SampleTag from "@/components/SampleTag";
import Awards from "@/components/sections/Awards";
import type { LookOf } from "@/content/looks";
import { useContent, type SiteContent } from "@/content/store";
import styles from "./awards.module.css";
import { column, headline, kicker, section, two } from "./kit";
import { RailButton, SeeAll } from "./parts";

type Award = SiteContent["awards"][number];

/** How many show before "See all", as in the built look. */
const FIRST = 6;

const useAwards = () => useContent().awards.filter((award) => !award.hidden);

/** The shown part of the list, and the button that opens the rest (nothing when there is no rest). */
function useFirst(awards: Award[]) {
  const [all, setAll] = useState(false);
  const visible = all ? awards : awards.slice(0, FIRST);
  const more = visible.length < awards.length && <SeeAll onClick={() => setAll(true)}>See all {awards.length} awards</SeeAll>;
  return { visible, more };
}

/** The section around a look: its anchor, its column, and the headline with the count over it. */
function Frame({ count, children }: { count: number; children: ReactNode }) {
  return (
    <section id="awards" className={section}>
      <div className={column}>
        <p className={`flex items-baseline gap-3 ${kicker}`}>
          Awards
          <span className="font-medium text-muted">{count}</span>
        </p>
        <h2 className={`${headline} max-w-3xl`}>Recognition along the way.</h2>
        {children}
      </div>
    </section>
  );
}

/** "Quiet lines": no cards at all. Two columns of short lines, the year a small mark. */
function Lines() {
  const awards = useAwards();
  const { visible, more } = useFirst(awards);
  if (!awards.length) return null;
  const half = Math.ceil(visible.length / 2);
  const columns = [visible.slice(0, half), visible.slice(half)].filter((each) => each.length);
  return (
    <Frame count={awards.length}>
      <div className="mt-14 grid gap-x-14 md:mt-20 md:grid-cols-2">
        {columns.map((each, at) => (
          // On a phone the two lists follow each other, and the first one's last line is the line between them.
          <ol key={at} start={at * half + 1} className={at ? "md:border-t md:border-line" : "border-t border-line"}>
            {each.map((award) => (
              <li key={award.id} className={`${styles.line} grid grid-cols-[3.5rem_1fr] items-baseline gap-x-5 border-b border-line py-6 md:py-7`}>
                <span className="font-mono text-sm font-semibold text-accent">{award.year}</span>
                <div className={styles.lineText}>
                  <h3 className="text-xl font-semibold leading-snug tracking-tight text-balance md:text-2xl">{award.title}</h3>
                  <p className="mt-1.5 text-muted">{award.issuer}</p>
                  {award.sample && (
                    <p className="mt-3">
                      <SampleTag />
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ))}
      </div>
      {more}
    </Frame>
  );
}

/**
 * "Shelf": separate glass cards on one line that is moved sideways, strung on a thread of
 * dots. Two round buttons move it a card at a time; a finger just swipes. The shelf holds
 * every award, so there is no "See all".
 */
function Shelf() {
  const awards = useAwards();
  const rail = useRef<HTMLOListElement>(null);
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
  }, [awards.length]);

  const step = (by: number) => {
    const el = rail.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: by * (card.offsetWidth + 16), behavior: reduceMotion ? "instant" : "smooth" });
  };

  if (!awards.length) return null;
  return (
    <Frame count={awards.length}>
      <div className="mt-14 md:mt-20">
        <ol
          ref={rail}
          style={{ "--fade-start": ends.start ? 1 : 0, "--fade-end": ends.end ? 1 : 0 } as CSSProperties}
          className={`${styles.rail} -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-8 pt-2 sm:-mx-6 sm:scroll-px-6 sm:px-6`}
        >
          {awards.map((award, index) => (
            <li key={award.id} className="flex w-[17rem] shrink-0 snap-start flex-col md:w-[19.5rem]">
              {/* The thread: it runs on through the gap to the next card. */}
              <div className={`relative h-px bg-line ${index < awards.length - 1 ? "-mr-4" : ""}`} aria-hidden>
                <span className="absolute left-0 top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-accent" />
              </div>
              <div className={`${styles.fills} glass mt-6 flex flex-1 flex-col rounded-3xl p-7`}>
                <p className="year-outline text-6xl font-extrabold leading-none tracking-tight md:text-7xl">{award.year}</p>
                <h3 className="mt-9 text-xl font-semibold leading-tight tracking-tight text-balance md:text-2xl">{award.title}</h3>
                <p className="mt-2 text-muted">{award.issuer}</p>
                {award.sample && (
                  <p className="mt-auto pt-6">
                    <SampleTag />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
        {/* With every card in view there is nowhere to move to, so no buttons. */}
        {!(ends.start && ends.end) && (
          <div className="-mt-2 flex justify-end gap-2">
            <RailButton to="back" label="Earlier awards" disabled={ends.start} onClick={() => step(-1)} />
            <RailButton to="on" label="More awards" disabled={ends.end} onClick={() => step(1)} />
          </div>
        )}
      </div>
    </Frame>
  );
}

/**
 * "Big years": a row for each award, its year drawn very large beside it as an outline
 * that fills while the row is pointed at. A phone has nothing to point with, so there the
 * year of the row at the middle of the screen is the one that fills.
 */
function Years() {
  const awards = useAwards();
  const { visible, more } = useFirst(awards);
  const list = useRef<HTMLOListElement>(null);
  const [mid, setMid] = useState<string | null>(null);

  useEffect(() => {
    const el = list.current;
    if (!el || !matchMedia("(hover: none)").matches) return;
    // Only a thin band across the middle of the screen counts, so one row at a time is in it.
    const watch = new IntersectionObserver(
      (entries) => {
        const inBand = entries.find((entry) => entry.isIntersecting);
        if (inBand) setMid((inBand.target as HTMLElement).dataset.id ?? null);
      },
      { rootMargin: "-46% 0px -46% 0px" },
    );
    for (const row of el.children) watch.observe(row);
    return () => watch.disconnect();
  }, [visible.length]);

  if (!awards.length) return null;
  return (
    <Frame count={awards.length}>
      <ol ref={list} className="mt-12 border-t border-line md:mt-16">
        {visible.map((award, index) => (
          <li
            key={award.id}
            data-id={award.id}
            data-on={mid === award.id}
            className={`${styles.fills} grid items-center gap-x-10 gap-y-5 border-b border-line py-8 md:grid-cols-12 md:py-10`}
          >
            <p className="year-outline text-[5.5rem] font-extrabold leading-[0.85] tracking-tight md:col-span-5 md:text-[7.5rem] lg:text-[9.5rem]">
              {award.year}
            </p>
            <div className="md:col-span-7">
              <p className="font-mono text-xs text-muted" aria-hidden>
                {two(index + 1)}
              </p>
              <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-balance md:text-4xl">{award.title}</h3>
              <p className="mt-2 text-lg text-muted">{award.issuer}</p>
              {award.sample && (
                <p className="mt-4">
                  <SampleTag />
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {more}
    </Frame>
  );
}

/** How many cards of the deck show an edge behind the one in front. */
const BEHIND = 2;

/**
 * "Deck": one card in front and the edges of the next ones behind it. The two buttons, the
 * left and right arrow keys, and a tap on the deck bring another card to the front; after
 * the last comes the first again. The deck holds every award, so there is no "See all".
 */
function Deck() {
  const awards = useAwards();
  const [on, setOn] = useState(0);
  if (!awards.length) return null;

  const count = awards.length;
  const at = Math.min(on, count - 1);
  const move = (by: number) => setOn((at + by + count) % count);
  // Left and right only: up and down still scroll the page.
  const keys = (event: KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  };

  return (
    <Frame count={count}>
      <div onKeyDown={keys} className="mt-14 grid items-center gap-x-12 gap-y-8 md:mt-20 md:grid-cols-12">
        {/* The buttons are the deck's controls for a keyboard and a screen reader; a press
            on the deck itself is the same "next" for a mouse or a finger. */}
        <div
          role="group"
          aria-roledescription="carousel"
          aria-label="Awards, one at a time"
          tabIndex={0}
          onClick={() => count > 1 && move(1)}
          className={`grid rounded-3xl outline-offset-8 focus-visible:outline-2 focus-visible:outline-accent md:col-span-8 ${
            count > 1 ? "cursor-pointer pr-10 md:pr-14" : ""
          }`}
        >
          {awards.map((award, index) => {
            // How far behind the front card this one lies: 0 is the front.
            const depth = (index - at + count) % count;
            const front = depth === 0;
            const place = Math.min(depth, BEHIND + 1);
            return (
              // Solid cards (.gloss): a see-through one would show the card under it.
              <article
                key={award.id}
                aria-hidden={!front}
                style={{
                  transform: `translateX(${place * 1.25}rem) scale(${1 - place * 0.07})`,
                  zIndex: count - depth,
                  opacity: depth > BEHIND ? 0 : 1,
                }}
                className={`${styles.card} gloss col-start-1 row-start-1 min-h-[21rem] rounded-3xl md:min-h-[24rem]`}
              >
                {/* Only the front card says anything; the ones behind are edges. */}
                <div data-on={front} className={`${styles.cardText} flex h-full flex-col p-7 md:p-10 ${front ? "" : "opacity-0"}`}>
                  <p className="year-outline text-7xl font-extrabold leading-none tracking-tight md:text-9xl">{award.year}</p>
                  <h3 className="mt-auto pt-10 text-2xl font-semibold leading-tight tracking-tight text-balance md:text-4xl">{award.title}</h3>
                  <p className="mt-2.5 text-lg text-muted">{award.issuer}</p>
                  {award.sample && (
                    <p className="mt-5">
                      <SampleTag />
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-6 md:col-span-4 md:flex-col md:items-start md:justify-center md:gap-8">
          <p className="font-mono text-sm text-muted" aria-live="polite">
            <span className="sr-only">Award </span>
            <span className="font-display text-5xl font-extrabold tracking-tight text-fg md:text-7xl">{two(at + 1)}</span>
            <span className="ml-2">/ {two(count)}</span>
          </p>
          {/* Where the front card stands in the deck, as a part of a hairline. */}
          <div className="hidden h-px w-full max-w-[14rem] bg-line md:block" aria-hidden>
            <div className="h-px bg-accent transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${((at + 1) / count) * 100}%` }} />
          </div>
          {count > 1 && (
            <div className="flex gap-2">
              <RailButton to="back" label="The award before" onClick={() => move(-1)} />
              <RailButton to="on" label="The next award" onClick={() => move(1)} />
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/**
 * "Table": a compact table of year, award and who gave it. On a phone the third column
 * would squeeze the titles, so there the giver stands under its award instead.
 */
function Table() {
  const awards = useAwards();
  const { visible, more } = useFirst(awards);
  if (!awards.length) return null;
  const head = "pb-3 text-left font-mono text-xs font-medium uppercase tracking-[0.16em] text-muted";
  return (
    <Frame count={awards.length}>
      <table className="mt-12 w-full border-collapse md:mt-16">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={`${head} w-20 md:w-32`}>
              Year
            </th>
            <th scope="col" className={head}>
              Award
            </th>
            <th scope="col" className={`${head} hidden md:table-cell`}>
              Given by
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((award) => (
            <tr key={award.id} className="border-b border-line transition-colors hover:bg-fg/[0.04]">
              <td className="py-4 align-baseline font-mono text-sm font-semibold text-accent">{award.year}</td>
              <th scope="row" className="py-4 pr-4 text-left align-baseline font-semibold tracking-tight md:text-lg">
                <span className="mr-3">{award.title}</span>
                {award.sample && <SampleTag />}
                <span className="mt-1 block text-sm font-normal tracking-normal text-muted md:hidden">{award.issuer}</span>
              </th>
              <td className="hidden py-4 align-baseline text-muted md:table-cell">{award.issuer}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {more}
    </Frame>
  );
}

const looks: Record<Exclude<LookOf<"awards">, "spotlight">, ComponentType> = {
  lines: Lines,
  shelf: Shelf,
  years: Years,
  deck: Deck,
  table: Table,
};

export default function AwardsLooks({ look }: { look: string }) {
  const Look = (looks as Partial<Record<string, ComponentType>>)[look] ?? Awards;
  return <Look />;
}
