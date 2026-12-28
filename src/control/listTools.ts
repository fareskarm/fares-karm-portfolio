/** A new id for an item of an editable list. */
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** The list with one of its items in another place. */
export const moved = <T>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
};

/** The list with an item put in at a place. */
export const inserted = <T>(list: T[], at: number, item: T) => [...list.slice(0, at), item, ...list.slice(at)];
