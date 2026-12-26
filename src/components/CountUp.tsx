import { useEffect, useRef, useState } from "react";
import { whenReached } from "@/lib/reach";

/**
 * A number that counts up from zero when the visitor reaches it, and again each time
 * they come back to it. Numbers inside one `data-count-group` start together, when the
 * group is reached, instead of one row after the other.
 */
export default function CountUp({ value, duration = 1200 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      setShown(0);
    };
    const count = () => {
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        setShown(Math.round(value * (1 - (1 - p) ** 3)));
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    reset();
    const stop = whenReached(el.closest("[data-count-group]") ?? el, count, { onLeave: reset });
    return () => {
      stop();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <>
      <span ref={ref} className="tabular-nums" aria-hidden>
        {shown}
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}
