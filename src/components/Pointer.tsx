import { useEffect, useRef, type CSSProperties } from "react";
import { isFramed } from "@/content/preview";

// Over a picture marked like this, the ring opens into a lens that inverts its colours.
// Only pictures: over buttons and links the pointer stays as it is.
const LENS = "[data-pointer-lens]";
// Over a field that is typed in, the pointer steps aside for the browser's own text
// cursor: placing the caret between two letters needs it. The stylesheet has the same list.
const TEXT =
  'input:not([type="range"], [type="checkbox"], [type="radio"], [type="file"], [type="color"], [type="button"], [type="submit"]), textarea';

// How many dots the "comet" pointer trails behind it.
const TAIL = 6;

/**
 * The site's pointer: a dot that is the real pointer, a ring that trails it, and a tail of
 * smaller dots. The stylesheet makes every pointer of Effects out of these three, and shows
 * only the parts the one that is on needs (data-pointer on <html>, index.css). Only for a
 * real mouse: on a phone or tablet nothing here runs. With reduced motion nothing trails.
 * A page shown in a box of the dashboard draws none: the dashboard's own crosses the box.
 */
export default function Pointer() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const tailRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    // Where the mouse is, and where the ring has got to on its way there.
    let x = 0;
    let y = 0;
    let ringX = 0;
    let ringY = 0;
    const tail = Array.from({ length: TAIL }, () => ({ x: 0, y: 0 }));
    let frame = 0;
    let seen = false;

    // With `translate`, not `transform`: the stylesheet grows the ring with `scale`, and
    // `scale` multiplies a transform's distances too, which threw the ring off the screen.
    const place = (node: HTMLElement | null, left: number, top: number) => {
      if (node) node.style.translate = `${left}px ${top}px`;
    };

    const tick = () => {
      frame = 0;
      const ease = still ? 1 : 0.22;
      ringX += (x - ringX) * ease;
      ringY += (y - ringY) * ease;
      place(ringRef.current, ringX, ringY);
      let moving = Math.abs(x - ringX) + Math.abs(y - ringY) > 0.4;
      // The comet's tail: each dot follows the one before it.
      if (root.dataset.pointer === "comet") {
        let aheadX = x;
        let aheadY = y;
        tail.forEach((dot, index) => {
          const pull = still ? 1 : 0.36;
          dot.x += (aheadX - dot.x) * pull;
          dot.y += (aheadY - dot.y) * pull;
          place(tailRefs.current[index], dot.x, dot.y);
          if (Math.abs(aheadX - dot.x) + Math.abs(aheadY - dot.y) > 0.4) moving = true;
          aheadX = dot.x;
          aheadY = dot.y;
        });
      }
      // Keep going only while something is still on its way.
      if (moving) frame = requestAnimationFrame(tick);
    };

    const overPicture = (target: EventTarget | Element | null) => {
      wrap.dataset.lens = String(target instanceof Element && !!target.closest(LENS));
      wrap.dataset.text = String(target instanceof Element && target.matches(TEXT));
    };
    // The page can move under a mouse that is standing still.
    let checking = 0;
    const scrolled = () => {
      if (!seen || checking) return;
      checking = requestAnimationFrame(() => {
        checking = 0;
        overPicture(document.elementFromPoint(x, y));
      });
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      overPicture(event.target);
      if (!seen) {
        seen = true;
        ringX = x;
        ringY = y;
        for (const dot of tail) Object.assign(dot, { x, y });
      }
      // The dot is the real pointer: it is never behind the mouse.
      place(dotRef.current, x, y);
      wrap.dataset.show = "true";
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const press = () => (wrap.dataset.down = "true");
    const release = () => (wrap.dataset.down = "false");
    const leave = () => (wrap.dataset.show = "false");

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("scroll", scrolled, { passive: true });
    root.addEventListener("mouseleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(checking);
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      root.removeEventListener("mouseleave", leave);
    };
  }, []);

  if (isFramed()) return null;
  const tail = Array.from({ length: TAIL }, (_, index) => index);
  return (
    <div ref={wrapRef} className="pointer" aria-hidden>
      <span ref={ringRef} className="pointer-ring" />
      {tail.map((index) => (
        <span
          key={index}
          ref={(node) => {
            tailRefs.current[index] = node;
          }}
          className="pointer-tail"
          style={{ "--i": index } as CSSProperties}
        />
      ))}
      <span ref={dotRef} className="pointer-dot" />
    </div>
  );
}
