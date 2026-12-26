// The class names and small helpers the looks of every section share, so a headline is the
// same thing wherever it stands. A look may set its own differently when that is its point.
// The shared pieces that draw something are in parts.tsx.

/** The small line over a headline. */
export const kicker = "font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent";
/** A section's headline. Add the width it should keep ("max-w-3xl"). */
export const headline = "mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl";
/**
 * The section itself: where a header link lands on it. No line across its top: sections
 * follow one another with room alone between them.
 */
export const section = "scroll-mt-16";
/** The column a section's content keeps to, with the room above and below it. */
export const column = "mx-auto max-w-6xl px-4 section-y sm:px-6";

/** 3 -> "03". */
export const two = (count: number) => String(count).padStart(2, "0");

/** "Sherif El-Shahat" -> "SE": what stands on a person's disc. */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
