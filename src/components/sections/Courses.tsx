import { useState } from "react";
import type { Course } from "@/content/learning";
import { useContent } from "@/content/store";
import { coursesShownFirst } from "@/lib/firstShown";
import styles from "./Courses.module.css";

const yearOf = (course: Course) => course.date.slice(-4);
const monthOf = (course: Course) => course.date.slice(0, -5);
const two = (count: number) => String(count).padStart(2, "0");

// Only a few lines show; the others wait behind "See all", so the section stays short
// however many courses are added. Starred courses are the ones that show; with no star it
// is the latest few (lib/firstShown.ts).

/**
 * The courses as the index of a book: one wide line each, from the first course to the
 * latest, the year set large at the end of the line.
 */
export default function Courses() {
  const { courses } = useContent();
  const [all, setAll] = useState(false);
  // The list is kept in the order it reads, from the first course to the latest. Hidden
  // courses are left out, and the number in the heading is the count of the rest.
  const inOrder = courses.filter((course) => !course.hidden);
  if (!inOrder.length) return null;

  const visible = all ? inOrder : coursesShownFirst(inOrder);
  const folded = inOrder.length - visible.length;

  return (
    <section id="courses" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">Courses</p>
            <h2 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
              Still learning, on purpose.
            </h2>
          </div>
          <p className="max-w-xs text-lg leading-relaxed text-muted">
            {inOrder.length} {inOrder.length === 1 ? "course" : "courses"} since {yearOf(inOrder[0])}, and the list keeps growing.
          </p>
        </div>

        <div className="mt-12 md:mt-16">
          <ol className="border-t border-line">
            {visible.map((course) => (
              <li
                key={course.id}
                className={`${styles.row} grid grid-cols-[2rem_1fr] items-center gap-x-4 border-b border-line py-6 md:grid-cols-[3.5rem_1fr_auto] md:gap-x-8 md:py-7`}
              >
                <span className="self-start pt-2 font-mono text-xs text-muted md:pt-3">
                  {two(inOrder.indexOf(course) + 1)}
                </span>
                <div className={styles.rowText}>
                  <p className="font-display text-2xl font-semibold leading-tight tracking-tight md:text-4xl">{course.title}</p>
                  <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-muted">
                    {monthOf(course)} <span className="md:sr-only">{yearOf(course)}</span> · {course.provider}
                  </p>
                  {course.topics && <p className="mt-2 max-w-xl text-muted">{course.topics}</p>}
                </div>
                <span
                  className="year-outline hidden text-6xl font-extrabold leading-none tracking-tight md:block lg:text-7xl"
                  aria-hidden
                >
                  {yearOf(course)}
                </span>
              </li>
            ))}
          </ol>
          {/* Under the list, in the middle, like "Show all projects" under its pile. */}
          {folded > 0 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setAll(true)}
                className="btn btn-line inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
              >
                See all {inOrder.length} courses
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
