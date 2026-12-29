import { useEffect, useRef } from "react";
import { ArrowUp } from "@/components/icons";

/**
 * A round button in the bottom corner that follows the page and goes back to
 * the top. The ring around it fills with how far down the page the reader is.
 * It stands on the right, or on the left when a character lives on the site: the right
 * corner is that one's home (components/friends).
 * It stays hidden over the hero, which keeps its own control in that corner, and on a
 * narrow screen while the cookie banner is open, which takes the whole foot there
 * (components/ConsentNotice marks <html> with `data-notice`).
 */
export default function BackToTop({ left = false }: { left?: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const link = ref.current;
    if (!link) return;
    const ring = link.querySelector<SVGCircleElement>("[data-ring]")!;

    let frame = 0;
    const draw = () => {
      frame = 0;
      // The hero is looked up each time: a copy kept from an earlier render may have left
      // the page, and a hero that is not on the page measures as "already passed".
      const hero = document.getElementById("top");
      const past = hero
        ? hero.getBoundingClientRect().bottom < window.innerHeight * 0.5
        : window.scrollY > window.innerHeight;
      link.dataset.show = String(past);
      // The ring is redrawn only while the button shows: over the film it would be a
      // repaint on every frame of the dive, for a button nobody sees.
      if (!past) return;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const done = room > 0 ? Math.min(Math.max(window.scrollY / room, 0), 1) : 0;
      ring.style.strokeDashoffset = (1 - done).toFixed(3);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <a
      ref={ref}
      href="#top"
      data-show="false"
      data-built="box"
      data-liquid
      data-to-top
      aria-label="Back to top"
      title="Back to top"
      // Hidden means out of the tab order too: `invisible` takes it away from the keyboard.
      className={`group invisible fixed bottom-5 ${left ? "left-4 sm:left-6" : "right-4 sm:right-6"} z-40 grid size-12 translate-y-3 place-items-center liquid rounded-full text-fg opacity-0 transition-[opacity,transform,visibility,color] duration-300 hover:text-accent data-[show=true]:visible data-[show=true]:translate-y-0 data-[show=true]:opacity-100 sm:bottom-6 max-lg:[html[data-notice]_&]:invisible max-lg:[html[data-notice]_&]:opacity-0 [html[data-notice=bar]_&]:invisible [html[data-notice=bar]_&]:opacity-0`}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" fill="none" aria-hidden>
        <circle cx="24" cy="24" r="23" stroke="var(--line)" strokeWidth="1.5" />
        <circle
          data-ring
          cx="24"
          cy="24"
          r="23"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset="1"
        />
      </svg>
      <ArrowUp className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
    </a>
  );
}
