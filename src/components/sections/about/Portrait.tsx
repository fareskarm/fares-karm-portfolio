import Picture from "@/components/Picture";
import { useEffect, useRef } from "react";
import LogoMark from "@/components/LogoMark";
import { useContent } from "@/content/store";
import { whenReached } from "@/lib/reach";
import styles from "./Portrait.module.css";

/** The logo behind him: the built-in mark as a faint shape, or his own logo, as faint. */
function Mark() {
  const { logo } = useContent().page;
  return logo.src ? (
    <span className={styles.mark}>
      <img src={logo.src} alt="" className="block w-full opacity-[0.13]" />
    </span>
  ) : (
    <LogoMark className={styles.mark} />
  );
}

interface Props {
  /** A cut-out with a transparent background, cropped flat along its bottom edge. */
  src: string;
  alt: string;
  /** The label over the picture: his name, and a short line under it. */
  name: string;
  place: string;
}

/**
 * The portrait: the owner cut out of a photo, standing in a card in the logo's colours with
 * the mark behind the figure, whose head rises out of the top of the card.
 *
 * It moves twice. When it is reached, the card opens, the mark turns into place and the
 * figure rises into the frame. After that the three layers (mark, figure, name) follow the
 * mouse by different amounts, so the picture has depth. A phone only gets the first.
 */
export default function Portrait({ src, alt, name, place }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const stopWatching = whenReached(stage, () => (stage.dataset.on = "true"), { amount: 0.45 });

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !matchMedia("(hover: hover) and (pointer: fine)").matches) return stopWatching;

    // Where the mouse is from the middle of the picture, -1 to 1, and where the layers
    // have got to on their way there.
    let aimX = 0;
    let aimY = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    const tick = () => {
      frame = 0;
      x += (aimX - x) * 0.09;
      y += (aimY - y) * 0.09;
      stage.style.setProperty("--depth-x", x.toFixed(3));
      stage.style.setProperty("--depth-y", y.toFixed(3));
      if (Math.abs(aimX - x) + Math.abs(aimY - y) > 0.002) frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || stage.dataset.on !== "true") return;
      const box = stage.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      aimX = Math.max(-1, Math.min((event.clientX - (box.left + box.width / 2)) / (innerWidth / 2), 1));
      aimY = Math.max(-1, Math.min((event.clientY - (box.top + box.height / 2)) / (innerHeight / 2), 1));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      stopWatching();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <figure ref={ref} className={styles.stage} data-on="false">
      <div className={styles.card}>
        <Mark />
      </div>
      <div className={styles.cut}>
        <Picture
          data-pointer-lens
          className={styles.person}
          src={src}
          alt={alt}
          width={1100}
          height={1501}
          sizes="(min-width: 48rem) 30rem, 24rem"
          loading="lazy"
          decoding="async"
        />
      </div>
      <figcaption data-liquid className={`liquid ${styles.tag}`}>
        <span className="font-display font-semibold tracking-tight">{name}</span>
        <span className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] opacity-80">{place}</span>
      </figcaption>
    </figure>
  );
}
