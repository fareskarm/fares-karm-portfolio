import { useEffect, useRef } from "react";
import type { Effects } from "@/content/theme";
import { startFalling } from "./drift";

/**
 * What drifts down the page by itself (Effects → In the air): snow, the seasons, and the
 * funny ones. A canvas of its own, fixed behind the page beside the one that answers to the
 * mouse, or over the page when it is set so. It takes no clicks either way. `behind` keeps
 * it behind whatever is set: the dashboard uses it, where it must not fall over a form.
 * Words stay behind too, whatever is set: text falling over the page's own text reads as noise.
 * `boxed` draws it inside its parent instead of over the screen: the dashboard's sample of it.
 */
export default function Falling({ effects, behind = false, boxed = false }: { effects: Effects; behind?: boolean; boxed?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { falling, fallingAmount, fallingEmoji, fallingWords } = effects;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const stop = startFalling(canvas, ctx, effects, boxed);
    return () => {
      stop();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    // Only what the falling reads restarts it, not every other effect.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [falling, fallingAmount, fallingEmoji, fallingWords]);

  if (falling === "none") return null;
  const front = effects.fallingFront && !behind && falling !== "words";
  return <canvas ref={ref} className={`${boxed ? "falling-boxed" : "falling"} ${front ? "falling-front" : ""}`} aria-hidden />;
}
