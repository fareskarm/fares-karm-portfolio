import { useEffect, useRef, type ReactNode } from "react";
import { Arrow, PlayBadge } from "@/components/icons";
import Picture from "@/components/Picture";
import SampleTag from "@/components/SampleTag";
import { whoPrefix, type Project } from "@/content/projects";
import { viewLabel } from "./list";

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const pad = (value: number) => String(value).padStart(2, "0");

/** How many cards on top of one still push it further back. */
const MAX_DEPTH = 3;

/** How many card edges show above the front card. Later cards rest at the same height. */
const MAX_EDGES = 4;

function ProjectCard({ project, index, total }: { project: Project; index: number; total: number }) {
  const view = viewLabel(project);

  return (
    <li
      data-card
      className="[@media(min-height:680px)]:sticky"
      // Each card stops a little lower than the one before, so the pile shows its edges.
      // A long list stops stepping down, so the front card always fits on screen.
      style={{ top: `calc(var(--stack-top) + ${Math.min(index, MAX_EDGES)} * var(--stack-gap))` }}
    >
      <a
        href={project.href}
        target="_blank"
        rel="noreferrer"
        data-card-body
        className="group relative grid origin-top gap-x-8 gap-y-4 overflow-hidden gloss rounded-3xl p-3 [--glass-shadow:0_-18px_50px_-28px_rgba(0,0,0,0.55)] outline-offset-4 will-change-transform focus-visible:outline-2 focus-visible:outline-accent sm:p-4 md:grid-cols-12 md:p-5"
      >
        <div data-pointer-lens className="relative overflow-hidden rounded-2xl md:order-2 md:col-span-8">
          <Picture
            src={project.cover}
            alt={project.coverAlt}
            width={1280}
            height={720}
            sizes="(min-width: 48rem) 45rem, 92vw"
            loading="lazy"
            decoding="async"
            className="aspect-video w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
          />
          {project.source === "youtube" && <PlayBadge />}
        </div>

        <div className="flex flex-col justify-between gap-6 px-2 pb-2 md:order-1 md:col-span-4 md:px-3 md:py-3">
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-xs text-muted">
              {pad(index + 1)} / {pad(total)}
            </p>
            <span className="rounded-full border border-line px-3 py-1 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.12em]">
              {project.label}
            </span>
          </div>

          <div>
            <h3 className="text-3xl font-extrabold leading-[1.05] tracking-tight text-balance md:text-4xl lg:text-5xl">
              {project.title}
            </h3>
            <p className="mt-3 text-muted">{project.discipline}</p>
            {project.company && (
              <p className="mt-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                {whoPrefix[project.label]} {project.company}
              </p>
            )}
            {project.result && (
              <p className="mt-4 border-l-2 border-accent pl-3 text-sm leading-relaxed">
                {project.result.text} {project.result.sample && <SampleTag />}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-sm text-muted">{project.year}</p>
            <span className="btn btn-line btn-led inline-flex items-center gap-2 rounded-full py-2 pl-4 pr-3 text-sm font-semibold">
              {view}
              <Arrow className="size-4" />
            </span>
          </div>
        </div>

        {/* Fades the card toward the page colour as other cards pile on top of it. */}
        <span data-card-shade className="pointer-events-none absolute inset-0 bg-bg opacity-0" aria-hidden />
      </a>
    </li>
  );
}

/** Large cards that stay in place while the next one slides over them, like a deck. */
/** `children` is shown under the pile, e.g. a "show all" button. */
export default function WorkStack({ projects, children }: { projects: Project[]; children?: ReactNode }) {
  const listRef = useRef<HTMLUListElement>(null);

  // Pushes a card back (smaller, dimmer) while the cards after it slide over it.
  useEffect(() => {
    const list = listRef.current;
    if (!list || !projects.length) return;

    const cards = [...list.querySelectorAll<HTMLElement>("[data-card]")];
    const bodies = cards.map((card) => card.querySelector<HTMLElement>("[data-card-body]")!);
    const shades = cards.map((card) => card.querySelector<HTMLElement>("[data-card-shade]")!);
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    // Whether the cards pile, and where each one rests: read when the window changes, not
    // on every frame of a scroll. Asking the browser for a style makes it stop and work one out.
    let stacking = false;
    let rests: number[] = [];
    /** The pile is on screen or about to be. Away from it nothing here runs: the page scrolls a long way past it. */
    let near = false;

    const measure = () => {
      stacking = !reduceMotion.matches && getComputedStyle(cards[0]).position === "sticky";
      rests = cards.map((card) => parseFloat(getComputedStyle(card).top) || 0);
    };

    const update = () => {
      frame = 0;
      const viewport = window.innerHeight;

      // How far each card has travelled from the bottom of the screen to its resting place.
      const arrived = cards.map((card, i) => clamp((viewport - card.getBoundingClientRect().top) / (viewport - rests[i])));

      cards.forEach((_, i) => {
        let depth = 0;
        if (stacking) for (let j = i + 1; j < cards.length; j++) depth += arrived[j];
        depth = Math.min(depth, MAX_DEPTH);
        bodies[i].style.transform = depth ? `scale(${1 - depth * 0.035})` : "";
        shades[i].style.opacity = String(depth * 0.2);
      });
    };

    const schedule = () => {
      if (near && !frame) frame = requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      if (!frame) frame = requestAnimationFrame(update);
    };
    const watcher = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        schedule();
      },
      { rootMargin: "60% 0px" },
    );
    watcher.observe(list);

    measure();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    reduceMotion.addEventListener("change", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      reduceMotion.removeEventListener("change", remeasure);
    };
    // Runs again when the list of projects changes, to pick up the new cards.
  }, [projects]);

  return (
    <div className="mx-auto max-w-6xl px-4 section-b pt-7 motion-safe:animate-[work-in_0.45s_ease-out] sm:px-6 md:pt-11">
      <ul
        ref={listRef}
        // The pile rests under the site header and the pinned tabs (4rem + about 4rem).
        className="grid gap-6 [--stack-gap:0.5rem] [--stack-top:8.5rem] md:gap-10 md:[--stack-gap:0.875rem] md:[--stack-top:8.75rem]"
      >
        {projects.map((project, index) => (
          <ProjectCard key={project.id} project={project} index={index} total={projects.length} />
        ))}
      </ul>
      {children}
    </div>
  );
}
