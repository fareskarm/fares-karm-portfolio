// How the brands of the Clients section are cut into moving lines.

/** The most lines that can be set. */
export const MAX_LINES = 20;
/** With nothing set: two, or one for a list too short to fill both. */
export const DEFAULT_LINES = 2;

export const isLines = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_LINES;

/** A list cut into lines as even as they can be, in its order. Never more lines than items. */
export function cut<T>(items: T[], lines: number): T[][] {
  const count = Math.min(lines, items.length);
  return Array.from({ length: count }, (_, line) =>
    items.slice(Math.round((line * items.length) / count), Math.round(((line + 1) * items.length) / count)),
  );
}

/** How many times a line must hold its items to be wider than a wide screen, so it never runs out. */
export const timesToFill = (items: number, enough: number) => Math.max(1, Math.ceil(enough / items));
