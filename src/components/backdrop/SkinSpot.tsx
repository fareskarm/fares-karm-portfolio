import { useEffect, useRef } from "react";
import type { Skin } from "@/content/theme";

/** The site themes whose paper answers the mouse. Studio has its own effect; Magazine is print. */
const ANSWERS: Skin[] = ["pixel", "cartoon", "blueprint", "neon"];

/**
 * What a site theme's backdrop does under the mouse (index.css, ".skin-spot"): the pixel
 * grid and the cartoon dots light up in a pool around it, the blueprint draws a drafting
 * crosshair through it with its position beside it, and neon carries a glow. One fixed
 * layer behind the page; the mouse's place is written onto it alone, so nothing else on
 * the page is restyled as the mouse moves. Off on touch screens and for reduced motion.
 * It runs only while Effects leaves the mouse to the theme (`backdropOf` in content/theme).
 */
export default function SkinSpot({ skin }: { skin: Skin }) {
  const ref = useRef<HTMLDivElement>(null);
  const answers = ANSWERS.includes(skin);

  useEffect(() => {
    const layer = ref.current;
    if (!layer || !answers) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const read = layer.querySelector<HTMLElement>(".skin-spot-read");
    let frame = 0;
    let x = 0;
    let y = 0;

    const place = () => {
      frame = 0;
      layer.style.setProperty("--mouse-x", `${x}px`);
      layer.style.setProperty("--mouse-y", `${y}px`);
      layer.dataset.on = "true";
      if (read) read.textContent = `X ${String(Math.round(x)).padStart(4, "0")}  Y ${String(Math.round(y)).padStart(4, "0")}`;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      frame ||= requestAnimationFrame(place);
    };
    const onLeave = () => delete layer.dataset.on;

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      delete layer.dataset.on;
    };
  }, [answers, skin]);

  if (!answers) return null;
  return (
    <div ref={ref} className="skin-spot" aria-hidden>
      <div className="skin-spot-pool" />
      {skin === "blueprint" && <span className="skin-spot-read" />}
    </div>
  );
}
