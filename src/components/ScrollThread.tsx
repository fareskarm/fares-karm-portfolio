import { useEffect, useRef } from "react";

/** Space kept clear above and below the capsule, its shortest length, and how long it stays lit after a scroll. */
const PAD = 8;
const MIN = 44;
const IDLE = 900;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * The page's scrollbar, redrawn as a thread on the right edge: a hairline with a capsule
 * in the brand's teal and blue. It rests thin and dim, lights up and thickens while the
 * page moves or the pointer is near it, and stretches a little with the speed of the
 * scroll. It can be dragged, and a click on the line jumps there. On a touch screen the
 * device's own scrollbar is kept.
 * Its looks are in index.css, under "Scrolling".
 */
export default function ScrollThread() {
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const capsule = rail.firstElementChild as HTMLElement;
    const root = document.documentElement;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");

    root.classList.add("has-thread");
    rail.hidden = false;

    let frame = 0;
    let idle = 0;
    let held = false;
    /** Where on the capsule it was taken hold of, from its top. */
    let grip = 0;
    let stretch = 1;
    let lastY = window.scrollY;
    let lastTime = performance.now();
    // The capsule's length, how far it can travel, and how far the page can scroll.
    let size = 0;
    let travel = 0;
    let room = 0;

    const draw = () => {
      frame = 0;
      const view = window.innerHeight;
      const track = view - PAD * 2;
      room = root.scrollHeight - view;
      // A page that fits the screen has nothing to scroll: no thread.
      rail.style.visibility = room < 2 ? "hidden" : "";
      size = Math.max(MIN, (track * view) / root.scrollHeight);
      travel = track - size;
      const done = room > 0 ? clamp(window.scrollY / room) : 0;
      capsule.style.height = `${size}px`;
      capsule.style.transform = `translateY(${PAD + travel * done}px) scaleY(${stretch})`;
      // The stretch eases back to rest over the next frames.
      if (stretch > 1.002) {
        stretch += (1 - stretch) * 0.14;
        frame = requestAnimationFrame(draw);
      } else stretch = 1;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const wake = () => {
      rail.dataset.active = "";
      window.clearTimeout(idle);
      idle = window.setTimeout(() => !held && delete rail.dataset.active, IDLE);
    };

    const onScroll = () => {
      const now = performance.now();
      const speed = Math.abs(window.scrollY - lastY) / Math.max(now - lastTime, 1);
      lastY = window.scrollY;
      lastTime = now;
      // Under the hand it keeps its length, so it stays where it is held.
      if (!held && !calm.matches) stretch = Math.max(stretch, 1 + Math.min(speed * 0.05, 0.45));
      wake();
      schedule();
    };

    const follow = (pointerY: number) => {
      if (travel <= 0) return;
      window.scrollTo({ top: clamp((pointerY - PAD - grip) / travel) * room, behavior: "instant" });
    };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || room < 2) return;
      event.preventDefault();
      const box = capsule.getBoundingClientRect();
      // On the capsule, the point taken stays under the pointer; on the line, its middle comes there.
      grip = event.clientY >= box.top && event.clientY <= box.bottom ? event.clientY - box.top : size / 2;
      held = true;
      stretch = 1;
      rail.setPointerCapture(event.pointerId);
      rail.dataset.active = "";
      rail.dataset.held = "";
      follow(event.clientY);
    };
    const onMove = (event: PointerEvent) => held && follow(event.clientY);
    const onUp = () => {
      if (!held) return;
      held = false;
      delete rail.dataset.held;
      wake();
    };

    // The page grows and shrinks ("See all", a filter tab): the capsule's length follows.
    const watcher = new ResizeObserver(schedule);
    watcher.observe(document.body);

    draw();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    rail.addEventListener("pointerdown", onDown);
    rail.addEventListener("pointermove", onMove);
    rail.addEventListener("pointerup", onUp);
    rail.addEventListener("pointercancel", onUp);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(idle);
      watcher.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      rail.removeEventListener("pointerdown", onDown);
      rail.removeEventListener("pointermove", onMove);
      rail.removeEventListener("pointerup", onUp);
      rail.removeEventListener("pointercancel", onUp);
      root.classList.remove("has-thread");
      rail.hidden = true;
    };
  }, []);

  // Not for the keyboard or a screen reader: the page itself scrolls with the keys as always.
  return (
    <div ref={railRef} hidden aria-hidden className="scroll-thread" data-built="fade">
      <div className="scroll-thread-capsule" />
    </div>
  );
}
