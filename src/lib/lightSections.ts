// On a phone, a section that is far from the screen is left alone by the browser: not styled,
// not laid out, not painted, until the visitor comes near it. The page is some twenty screens
// long, and while a thumb scrolls it the browser otherwise keeps repainting far more of it than
// is seen: skipping the rest took about a fifth off the work of every scrolled frame.
//
// Each section is first measured as it really is, and keeps that height while it is skipped,
// so the page is exactly as long as before: a menu link lands where it should and the
// scrollbar does not jump. It is measured again when the screen changes width or the page's
// content does.
//
// Only where the pointer is a finger. A desktop has the power to spare, and there a skipped
// section would also be skipped by the browser's own "find in page" until it is reached.

const SECTIONS = "main > section:not(#top)";

export function startLightSections(): () => void {
  if (!matchMedia("(pointer: coarse)").matches || !CSS.supports("content-visibility", "auto")) return () => {};
  const root = document.documentElement;
  let timer = 0;
  let wide = innerWidth;

  const measure = () => {
    timer = 0;
    const main = document.querySelector("main");
    if (!main) return;
    // Everything is drawn for a moment, so that what is measured is the real thing.
    root.removeAttribute("data-light");
    const sections = [...document.querySelectorAll<HTMLElement>(SECTIONS)];
    // What is kept is the height of what is inside: the section's own padding and border
    // stay on it while it is skipped, and counting them twice made the page 166px too long.
    const heights = sections.map((section) => {
      const style = getComputedStyle(section);
      const frame = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"] as const;
      return section.getBoundingClientRect().height - frame.reduce((sum, side) => sum + (parseFloat(style[side]) || 0), 0);
    });
    sections.forEach((section, index) => section.style.setProperty("contain-intrinsic-block-size", `auto ${Math.max(0, heights[index]).toFixed(1)}px`));
    root.dataset.light = "true";
  };
  /** Measures once the page has been still for a moment: never in the middle of something. */
  const soon = (wait: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(measure, wait);
  };
  const onResize = () => {
    // A phone's bars coming and going change the height only: nothing reflows.
    if (innerWidth === wide) return;
    wide = innerWidth;
    soon(400);
  };
  // A link to a section (the menu's) has to land exactly on it, and what a section holds can
  // change while it is skipped (the published copy arriving). So for the length of a jump
  // the whole page is drawn again, as it is on a desktop, and measured once it has stopped.
  let settle = 0;
  const landed = () => {
    window.clearTimeout(settle);
    window.removeEventListener("scroll", moving);
    measure();
  };
  const moving = () => {
    window.clearTimeout(settle);
    settle = window.setTimeout(landed, 260);
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!target) return;
    window.clearTimeout(timer);
    timer = 0;
    root.removeAttribute("data-light");
    window.clearTimeout(settle);
    window.addEventListener("scroll", moving, { passive: true });
    settle = window.setTimeout(landed, 1200);
  };
  document.addEventListener("click", onClick, true);

  // Sections come and go with the content (the published copy arrives after the built one).
  const watcher = new MutationObserver(() => soon(600));
  const main = document.querySelector("main");
  if (main) watcher.observe(main, { childList: true });

  soon(1500);
  document.fonts?.ready.then(() => soon(700));
  window.addEventListener("resize", onResize);
  return () => {
    window.clearTimeout(timer);
    window.clearTimeout(settle);
    window.removeEventListener("scroll", moving);
    document.removeEventListener("click", onClick, true);
    watcher.disconnect();
    window.removeEventListener("resize", onResize);
    root.removeAttribute("data-light");
  };
}
