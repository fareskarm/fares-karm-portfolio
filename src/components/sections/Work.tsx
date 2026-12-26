import { useEffect, useRef, useState } from "react";
import { WorkHead, WorkTabs } from "@/components/sections/work/Head";
import { centreTab, shownNote, useWorkList, type Filter } from "@/components/sections/work/list";
import WorkStack from "@/components/sections/work/WorkStack";

export default function Work() {
  const { tabs, filter, all, shown, pick, showAll } = useWorkList();

  // The tabs stay under the site header while the cards are scrolled.
  const startRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const start = startRef.current;
    const bar = barRef.current;
    if (!start || !bar) return;
    let frame = 0;
    // Whether the bar sticks and where: read when the window changes, not on every frame of a scroll.
    let sticks = false;
    let top = 0;
    const measure = () => {
      const style = getComputedStyle(bar);
      sticks = style.position === "sticky";
      top = parseFloat(style.top) || 0;
    };
    // Away from the section the bar is not pinned and nothing is measured: the page scrolls a long way past it.
    let near = false;
    const update = () => {
      frame = 0;
      setPinned(near && sticks && start.getBoundingClientRect().top < top);
    };
    const schedule = () => {
      if (near && !frame) frame = requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      if (!frame) frame = requestAnimationFrame(update);
    };
    const section = start.closest("section") ?? start;
    const watcher = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (!frame) frame = requestAnimationFrame(update);
    });
    watcher.observe(section);
    measure();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
    };
  }, []);

  const choose = (next: Filter, button: HTMLButtonElement) => {
    centreTab(button);
    if (next === filter) return;
    // Chosen from deep inside the pile: go back to where the pile starts,
    // so the new field is read from its first card.
    const start = startRef.current;
    const bar = barRef.current;
    if (start && bar) {
      const top = start.getBoundingClientRect().top;
      const pin = parseFloat(getComputedStyle(bar).top);
      if (top < pin) window.scrollTo({ top: window.scrollY + top - pin, behavior: "instant" });
    }
    pick(next);
  };

  return (
    <section id="work">
      <div className="mx-auto max-w-6xl px-4 pb-7 section-t sm:px-6 md:pb-11">
        <WorkHead />
      </div>

      <div ref={startRef} aria-hidden />
      <div
        ref={barRef}
        className="pointer-events-none z-30 px-2.5 py-1.5 sm:px-[1.125rem] [@media(min-height:480px)]:sticky [@media(min-height:480px)]:top-[4.5rem]"
      >
        {/* Pinned, the tabs sit in a capsule of liquid glass under the header's. */}
        <div className="mx-auto max-w-6xl">
        <div
          data-liquid={pinned ? "" : undefined}
          className={`pointer-events-auto flex w-fit max-w-full gap-2 overflow-x-auto rounded-full p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            pinned ? "liquid" : ""
          }`}
          role="group"
          aria-label="Filter projects by field"
        >
          <WorkTabs tabs={tabs} filter={filter} onChoose={choose} />
        </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {shownNote(shown.length, all.length, filter)}
        </p>
      </div>

      {/* The key rebuilds the pile for each tab, so the cards start fresh and rise in again. */}
      <WorkStack key={filter} projects={shown}>
        {shown.length < all.length && (
          <div className="mt-10 flex justify-center md:mt-14">
            <button
              type="button"
              onClick={showAll}
              className="btn btn-line inline-flex items-center rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
            >
              Show all {all.length} projects
            </button>
          </div>
        )}
      </WorkStack>
    </section>
  );
}
