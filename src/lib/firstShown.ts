/**
 * The part of a list a visitor sees before "See all". Starred items decide it: if the list
 * has any, they are what shows, in the list's own order. A list with no star falls back to
 * its usual rule (the first few, or the latest few).
 *
 * The site and the dashboard both call this, so the dashboard can say exactly what a
 * visitor will see first.
 */
export function firstShown<T extends { featured?: boolean }>(items: T[], usual: (items: T[]) => T[]): T[] {
  const starred = items.filter((item) => item.featured);
  return starred.length ? starred : usual(items);
}

/** A tab of the Work section with no starred project shows this many before "Show all". */
export const FIRST_PROJECTS = 6;

/** What a tab of the Work section shows before "Show all". */
export const projectsShownFirst = <T extends { featured?: boolean }>(projects: T[]) =>
  firstShown(projects, (items) => items.slice(0, FIRST_PROJECTS));

/** With no starred course the index shows this many, the latest ones, before "See all". */
export const LATEST_COURSES = 4;

/**
 * What the Courses index shows before "See all". The list runs from the first course to the
 * latest, so the latest few are its end. A list only a couple over the limit is shown whole.
 */
export const coursesShownFirst = <T extends { featured?: boolean }>(courses: T[]) =>
  firstShown(courses, (items) => (items.length > LATEST_COURSES + 2 ? items.slice(-LATEST_COURSES) : items));

/** With no starred role the list beside the dial shows this many, the latest ones, before "See all". */
export const LATEST_ROLES = 4;

/**
 * What the Experience list shows before "See all": about as tall as the dial beside it.
 * The dial itself always draws every role. A list only a couple over the limit is shown whole.
 */
export const rolesShownFirst = <T extends { featured?: boolean }>(roles: T[]) =>
  firstShown(roles, (items) => (items.length > LATEST_ROLES + 2 ? items.slice(-LATEST_ROLES) : items));
