// When does something that moves get to start? Not when its first pixel touches the
// bottom of the screen, and not while the page is flying past it on the way to another
// section (a menu link scrolls through everything in between). It starts once it is
// properly on screen and the visitor has stopped there.

interface Options {
  /** How long it must stay in view before it counts, in ms. Rules out a scroll flying past. */
  dwell?: number;
  /** How much of it must be inside the reading area: 0 to 1. */
  amount?: number;
  /** Called once it has left the screen completely. After that it can be reached again. */
  onLeave?: () => void;
}

/**
 * Calls `onReach` each time the element is reached: well inside the screen (clear of the
 * bottom fifth, where things are still arriving) and still there a moment later.
 * Returns the function that stops watching.
 */
export function whenReached(el: Element, onReach: () => void, { dwell = 280, amount = 0.6, onLeave }: Options = {}) {
  let timer = 0;
  let reached = false;

  const arriving = new IntersectionObserver(
    ([entry]) => {
      clearTimeout(timer);
      if (!entry.isIntersecting || reached) return;
      timer = window.setTimeout(() => {
        reached = true;
        onReach();
      }, dwell);
    },
    { rootMargin: "-8% 0px -20% 0px", threshold: amount },
  );
  const leaving = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting || !reached) return;
    reached = false;
    onLeave?.();
  });

  arriving.observe(el);
  leaving.observe(el);
  return () => {
    clearTimeout(timer);
    arriving.disconnect();
    leaving.disconnect();
  };
}

/** Tells `set` whether any part of the element is on screen. Returns the function that stops watching. */
export function whileVisible(el: Element, set: (visible: boolean) => void) {
  const observer = new IntersectionObserver(([entry]) => set(entry.isIntersecting));
  observer.observe(el);
  return () => observer.disconnect();
}
