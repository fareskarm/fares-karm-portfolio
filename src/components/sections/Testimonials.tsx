import { useState } from "react";
import SampleTag from "@/components/SampleTag";
import { useContent } from "@/content/store";

/** How many show before "See all". */
const FIRST = 6;
/** Each card of a row of three sits a step lower than the one before it. */
const STEP = ["", "lg:mt-10", "lg:mt-20"];

/** "Sherif El-Shahat" -> "SE": what stands on a person's disc. */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

/**
 * What people say about working with the owner: a glass card for each person, apart from
 * each other and stepped down across the row. With no testimonials in the list, the section
 * is not there.
 */
export default function Testimonials() {
  const testimonials = useContent().testimonials.filter((item) => !item.hidden);
  const [all, setAll] = useState(false);
  if (!testimonials.length) return null;

  const visible = all ? testimonials : testimonials.slice(0, FIRST);

  return (
    <section id="testimonials" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">In their words</p>
        <h2 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
          What it is like to work with me.
        </h2>

        <ul className="mt-12 grid gap-5 md:mt-16 md:grid-cols-2 lg:grid-cols-3 lg:items-start">
          {visible.map((item, index) => (
            <li key={item.id} className={`glass flex flex-col rounded-3xl p-7 md:p-8 ${STEP[index % 3]}`}>
              <p className="h-7 font-display text-6xl font-extrabold leading-none text-accent" aria-hidden>
                “
              </p>
              <blockquote className="mt-5 text-xl font-medium leading-snug tracking-tight text-pretty">{item.quote}</blockquote>
              <div className="mt-8 flex items-center gap-3.5 border-t border-line pt-6">
                <span
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/15 font-mono text-sm font-semibold text-accent"
                  aria-hidden
                >
                  {initials(item.name)}
                </span>
                <p className="min-w-0">
                  <span className="block font-semibold">{item.name}</span>
                  <span className="block text-sm text-muted">{item.role}</span>
                </p>
                {item.sample && (
                  <span className="ml-auto">
                    <SampleTag />
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
        {/* Under the cards, in the middle, like "Show all projects" under its pile. */}
        {visible.length < testimonials.length && (
          <div className="mt-10 flex justify-center lg:mt-14">
            <button
              type="button"
              onClick={() => setAll(true)}
              className="btn btn-line inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
            >
              See all {testimonials.length} testimonials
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
