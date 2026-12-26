import { useState } from "react";
import SampleTag from "@/components/SampleTag";
import { useContent } from "@/content/store";
import styles from "./Awards.module.css";

/** How many show before "See all". */
const FIRST = 6;
const two = (count: number) => String(count).padStart(2, "0");

/**
 * The awards as a list, and beside it one glass card that shows the award being pointed at,
 * its year set large. On a phone there is no card: each line says who gave it. With no
 * awards in the list, the section is not there at all.
 */
export default function Awards() {
  const awards = useContent().awards.filter((award) => !award.hidden);
  const [all, setAll] = useState(false);
  const [on, setOn] = useState(0);
  if (!awards.length) return null;

  const visible = all ? awards : awards.slice(0, FIRST);
  const shown = visible[Math.min(on, visible.length - 1)];

  return (
    <section id="awards" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <p className="flex items-baseline gap-3 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Awards
          <span className="font-medium text-muted">{awards.length}</span>
        </p>
        <h2 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
          Recognition along the way.
        </h2>

        <div className="mt-14 grid gap-x-10 md:mt-20 md:grid-cols-12">
          <ol className="border-t border-line md:col-span-7">
            {visible.map((award, index) => {
              const active = award === shown;
              return (
                <li key={award.id} data-on={active} className={`${styles.line} border-b border-line`}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onMouseEnter={() => setOn(index)}
                    onFocus={() => setOn(index)}
                    onClick={() => setOn(index)}
                    className="grid w-full grid-cols-[3.5rem_1fr] items-baseline gap-x-5 py-5 text-left -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent md:grid-cols-[3.5rem_1fr_auto] md:py-6"
                  >
                    {/* The dimming is only where the card is: on a phone every line reads the same. */}
                    <span
                      className={`font-mono text-sm font-semibold transition-colors ${
                        active ? "text-accent" : "text-accent md:text-muted"
                      }`}
                    >
                      {award.year}
                    </span>
                    <span className="block">
                      <span
                        className={`block text-xl font-semibold leading-snug tracking-tight transition-colors md:text-2xl ${
                          active ? "" : "md:text-fg/55"
                        }`}
                      >
                        {award.title}
                      </span>
                      {/* Beside a card that says it, the line keeps to the title. */}
                      <span className="mt-1.5 block text-muted md:hidden">{award.issuer}</span>
                      {award.sample && (
                        <span className="mt-3 block md:hidden">
                          <SampleTag />
                        </span>
                      )}
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className={`hidden size-5 self-center text-accent transition-[opacity,transform] duration-300 md:block ${
                        active ? "" : "-translate-x-2 opacity-0"
                      }`}
                      aria-hidden
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="hidden md:col-span-5 md:block" aria-live="polite">
            <div className="glass flex h-full min-h-[22rem] flex-col rounded-3xl p-9 lg:p-10">
              <p className="flex items-center justify-between font-mono text-xs text-muted">
                <span>
                  {two(visible.indexOf(shown) + 1)} / {two(awards.length)}
                </span>
                {shown.sample && <SampleTag />}
              </p>
              <div key={shown.id} className={`${styles.stageIn} mt-auto pt-10`}>
                <p className="font-display text-[6.5rem] font-extrabold leading-[0.85] tracking-tight lg:text-[8.5rem]">
                  {shown.year}
                </p>
                <h3 className="mt-8 text-3xl font-semibold leading-tight tracking-tight text-balance">{shown.title}</h3>
                <p className="mt-3 text-lg text-muted">{shown.issuer}</p>
              </div>
            </div>
          </div>
        </div>
        {/* Under the list, in the middle, like "Show all projects" under its pile. */}
        {visible.length < awards.length && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setAll(true)}
              className="btn btn-line inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
            >
              See all {awards.length} awards
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
