import { useEffect, useRef, useState, type ComponentType } from "react";
import Courses from "@/components/sections/Courses";
import type { Course } from "@/content/learning";
import type { LookOf } from "@/content/looks";
import { useContent } from "@/content/store";
import { coursesShownFirst } from "@/lib/firstShown";
import styles from "./courses.module.css";
import { column, headline, kicker, section, two } from "./kit";
import { RailButton, SeeAll } from "./parts";

// The other looks of the Courses section (content/looks.ts). All of them show what the
// built index shows: every course that is not hidden, with its provider, its month and
// year and what it covered, and the same few first with the rest behind "See all"
// (lib/firstShown.ts). Only the shelf holds them all at once: it is moved sideways.

type Item = Course & { id: string };

// A course's date is "Mar 2024".
const yearOf = (course: Course) => course.date.slice(-4);
const monthOf = (course: Course) => course.date.slice(0, -5);

/** The courses as the built index keeps them: from the first to the latest, hidden ones left out. */
function useCourses() {
  const { courses } = useContent();
  const [all, setAll] = useState(false);
  const inOrder: Item[] = courses.filter((course) => !course.hidden);
  const visible = all ? inOrder : coursesShownFirst(inOrder);
  return { inOrder, visible, folded: inOrder.length - visible.length, showAll: () => setAll(true) };
}

/** The words over every look: the same as over the built index. */
function Head({ courses, aside }: { courses: Item[]; aside?: boolean }) {
  const count = (
    <p className="max-w-xs text-lg leading-relaxed text-muted">
      {courses.length} {courses.length === 1 ? "course" : "courses"} since {yearOf(courses[0])}, and the list keeps growing.
    </p>
  );
  const words = (
    <div>
      <p className={kicker}>Courses</p>
      <h2 className={`${headline} max-w-xl`}>Still learning, on purpose.</h2>
    </div>
  );
  // At the side of a look the count sits under the headline; over one, at the end of its line.
  if (aside)
    return (
      <div>
        {words}
        <div className="mt-6">{count}</div>
      </div>
    );
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
      {words}
      {count}
    </div>
  );
}

function More({ folded, total, onClick }: { folded: number; total: number; onClick: () => void }) {
  if (folded <= 0) return null;
  return <SeeAll onClick={onClick}>See all {total} courses</SeeAll>;
}

/** A glass card for each course, its year drawn large on it. */
function Cards() {
  const { inOrder, visible, folded, showAll } = useCourses();
  if (!inOrder.length) return null;
  return (
    <section id="courses" className={section}>
      <div className={column}>
        <Head courses={inOrder} />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 md:mt-16 md:gap-5 lg:grid-cols-3">
          {visible.map((course) => (
            <li key={course.id} className={`${styles.lit} glass flex min-h-72 flex-col rounded-3xl p-7 md:p-8`}>
              <p className="flex items-baseline justify-between gap-4 font-mono text-xs text-muted">
                <span>{two(inOrder.indexOf(course) + 1)}</span>
                <span className="uppercase tracking-[0.16em]">{monthOf(course)}</span>
              </p>
              <p className="year-outline mt-4 text-7xl font-extrabold leading-none tracking-tight" aria-hidden>
                {yearOf(course)}
              </p>
              <div className="mt-auto pt-8">
                <h3 className="text-2xl font-semibold leading-tight tracking-tight text-balance">{course.title}</h3>
                <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-muted">
                  {course.provider} <span className="sr-only">, {course.date}</span>
                </p>
                {course.topics && <p className="mt-3 leading-relaxed text-muted">{course.topics}</p>}
              </div>
            </li>
          ))}
        </ol>
        <More folded={folded} total={inOrder.length} onClick={showAll} />
      </div>
    </section>
  );
}

/** Gathered by year: the year large at the side, its courses beside it. */
function Years() {
  const { inOrder, visible, folded, showAll } = useCourses();
  if (!inOrder.length) return null;
  // The years in the order the courses come in, each with its own courses.
  const years = [...new Set(visible.map(yearOf))].map((year) => ({ year, courses: visible.filter((course) => yearOf(course) === year) }));

  return (
    <section id="courses" className={section}>
      <div className={column}>
        <Head courses={inOrder} />
        <div className="mt-12 md:mt-16">
          {years.map(({ year, courses }) => (
            <section key={year} aria-label={year} className={`${styles.lit} grid gap-x-10 gap-y-4 border-t border-line py-8 md:grid-cols-12 md:py-10`}>
              <div className="md:col-span-4">
                {/* The year stays in view while its courses are read. */}
                <div className="flex items-baseline justify-between gap-4 md:sticky md:top-24 md:block">
                  <p className="year-outline text-6xl font-extrabold leading-none tracking-tight md:text-7xl lg:text-8xl">{year}</p>
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted md:mt-4">
                    {two(courses.length)} {courses.length === 1 ? "course" : "courses"}
                  </p>
                </div>
              </div>
              <ol className="divide-y divide-line md:col-span-8">
                {courses.map((course) => (
                  <li key={course.id} className="py-5 first:pt-0 last:pb-0">
                    <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                      {monthOf(course)} · {course.provider}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-tight md:text-3xl">{course.title}</h3>
                    {course.topics && <p className="mt-2 max-w-xl text-muted">{course.topics}</p>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
          <div className="border-t border-line" />
        </div>
        <More folded={folded} total={inOrder.length} onClick={showAll} />
      </div>
    </section>
  );
}

/**
 * Cards on one line, moved sideways by the arrows or a swipe. The shelf holds every course,
 * so it has no "See all", and it starts at the latest: that is the end a visitor sees first.
 */
function Rail() {
  const { inOrder } = useCourses();
  const rail = useRef<HTMLOListElement>(null);
  // Which ends of the shelf have more behind them: an arrow with nowhere to go is switched off.
  const [more, setMore] = useState({ back: false, on: true });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const read = () => setMore({ back: el.scrollLeft > 4, on: el.scrollLeft < el.scrollWidth - el.clientWidth - 4 });
    read();
    el.addEventListener("scroll", read, { passive: true });
    const sized = new ResizeObserver(read);
    sized.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      sized.disconnect();
    };
  }, [inOrder.length]);

  if (!inOrder.length) return null;
  const latestFirst = [...inOrder].reverse();
  const move = (by: 1 | -1) => {
    const el = rail.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: by * (card.getBoundingClientRect().width + 16), behavior: reduceMotion ? "instant" : "smooth" });
  };

  return (
    <section id="courses" className={section}>
      <div className={column}>
        <Head courses={inOrder} />
        {/* The line runs out to both edges of the screen on a phone, so a card is seen to go on past it. */}
        <ol
          ref={rail}
          tabIndex={0}
          aria-label="Courses, the latest first"
          // An end with more behind it fades out, so a card is seen to go on rather than be cut.
          style={{
            maskImage: `linear-gradient(to right, ${more.back ? "transparent" : "#000"}, #000 1.25rem, #000 calc(100% - 2.5rem), ${more.on ? "transparent" : "#000"})`,
          }}
          className={`${styles.rail} -mx-4 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-6 outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mt-16`}
        >
          {latestFirst.map((course) => (
            <li key={course.id} className="relative w-[17rem] shrink-0 snap-start pt-9 md:w-[20rem]">
              {/* The cards hang from one hairline, each from a point of its own. */}
              <span className="absolute -right-4 left-0 top-[0.4375rem] h-px bg-line" aria-hidden />
              <span className="absolute left-7 top-0.5 size-2.5 rounded-full bg-accent" aria-hidden />
              <article className={`${styles.lit} glass flex h-full min-h-72 flex-col rounded-3xl p-7`}>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">{monthOf(course)}</p>
                <p className="year-outline mt-3 text-6xl font-extrabold leading-none tracking-tight" aria-hidden>
                  {yearOf(course)}
                </p>
                <div className="mt-auto pt-8">
                  <h3 className="text-xl font-semibold leading-tight tracking-tight text-balance md:text-2xl">{course.title}</h3>
                  <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-muted">
                    {course.provider} <span className="sr-only">, {course.date}</span>
                  </p>
                  {course.topics && <p className="mt-3 text-sm leading-relaxed text-muted">{course.topics}</p>}
                </div>
              </article>
            </li>
          ))}
        </ol>
        <div className="mt-2 flex items-center justify-between gap-4">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">Latest first</p>
          <div className="flex gap-2">
            <RailButton to="back" label="Later courses" disabled={!more.back} onClick={() => move(-1)} />
            <RailButton to="on" label="Earlier courses" disabled={!more.on} onClick={() => move(1)} />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * A compact table: course, provider, date. On a phone a table of three columns has no
 * room, so each line stacks its cells; it is still read out as a table.
 */
function Table() {
  const { inOrder, visible, folded, showAll } = useCourses();
  if (!inOrder.length) return null;
  const head = "pb-3 text-left font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-muted";
  return (
    <section id="courses" className={section}>
      <div className={column}>
        <Head courses={inOrder} />
        <table className="mt-12 block w-full border-collapse md:mt-16 md:table">
          <thead className="sr-only md:not-sr-only md:table-header-group">
            <tr>
              <th scope="col" className={`${head} w-14`}>
                No.
              </th>
              <th scope="col" className={head}>
                Course
              </th>
              <th scope="col" className={`${head} md:w-52`}>
                Provider
              </th>
              <th scope="col" className={`${head} md:w-32 md:text-right`}>
                Date
              </th>
            </tr>
          </thead>
          <tbody className="block border-t border-line md:table-row-group">
            {visible.map((course) => (
              <tr
                key={course.id}
                className={`${styles.line} grid grid-cols-[2rem_1fr] gap-x-4 gap-y-1 border-b border-line py-4 md:table-row md:py-0`}
              >
                <td className="row-span-3 pt-1 align-top font-mono text-xs text-muted md:py-4 md:pt-5">{two(inOrder.indexOf(course) + 1)}</td>
                <th scope="row" className="text-left align-top font-normal md:py-4 md:pr-8">
                  <span className="block text-lg font-semibold leading-snug tracking-tight">{course.title}</span>
                  {course.topics && <span className="mt-1 block text-sm leading-relaxed text-muted">{course.topics}</span>}
                </th>
                <td className="align-top text-muted md:py-4 md:pr-8 md:pt-[1.125rem]">{course.provider}</td>
                <td className="align-top font-mono text-xs uppercase tracking-[0.16em] text-muted md:whitespace-nowrap md:py-4 md:pt-5 md:text-right">
                  {course.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <More folded={folded} total={inOrder.length} onClick={showAll} />
      </div>
    </section>
  );
}

/**
 * A line down the page with a point for each course, the latest at the top. The headline
 * stays at the side while the line is followed; a year is written where it begins.
 */
function Path() {
  const { inOrder, visible, folded, showAll } = useCourses();
  if (!inOrder.length) return null;
  const latestFirst = [...visible].reverse();
  return (
    <section id="courses" className={section}>
      <div className={`${column} grid gap-x-12 gap-y-12 md:grid-cols-12`}>
        <div className="md:col-span-5">
          <div className="md:sticky md:top-28">
            <Head courses={inOrder} aside />
          </div>
        </div>
        <div className="md:col-span-7">
          <ol>
            {latestFirst.map((course, index) => {
              const opensYear = index === 0 || yearOf(latestFirst[index - 1]) !== yearOf(course);
              return (
                <li key={course.id} className="grid grid-cols-[4.25rem_1fr] md:grid-cols-[6.5rem_1fr]">
                  <p className="pr-4 pt-1 text-right font-display text-lg font-extrabold leading-none tracking-tight md:pr-6 md:pt-0.5 md:text-3xl">
                    {opensYear ? yearOf(course) : <span className="sr-only">{yearOf(course)}</span>}
                  </p>
                  {/* The line is the left edge of each course; the last one lets it fade out. */}
                  <div
                    className={`relative border-l pb-10 pl-5 md:pl-9 ${
                      index === latestFirst.length - 1 ? "border-transparent [border-image:linear-gradient(to_bottom,var(--line),transparent)_1]" : "border-line"
                    }`}
                  >
                    <span
                      className={`absolute -left-[0.3125rem] top-1.5 size-[0.5625rem] rounded-full md:top-2.5 ${
                        opensYear ? "bg-accent" : "border border-accent bg-bg"
                      }`}
                      aria-hidden
                    />
                    <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                      {monthOf(course)} · {course.provider}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-tight md:text-3xl">{course.title}</h3>
                    {course.topics && <p className="mt-2 max-w-xl text-muted">{course.topics}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
          {folded > 0 && (
            <SeeAll onClick={showAll} className="mt-2">
              See all {inOrder.length} courses
            </SeeAll>
          )}
        </div>
      </div>
    </section>
  );
}

const looks: Partial<Record<LookOf<"courses">, ComponentType>> = {
  cards: Cards,
  years: Years,
  rail: Rail,
  table: Table,
  path: Path,
};

export default function CoursesLooks({ look }: { look: string }) {
  const Look = looks[look as LookOf<"courses">] ?? Courses;
  return <Look />;
}
