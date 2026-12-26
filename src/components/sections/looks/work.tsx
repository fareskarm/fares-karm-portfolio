// The other looks of the Work section (content/looks.ts): Grid, Index, Reel, Lead and grid,
// Mosaic. The one it was built with, the pile, is components/sections/Work.tsx. Every look
// shows the same thing: the headline and its two links, the filter tabs, the projects of the
// open tab, and "Show all" under them. Only how the projects are laid out changes.

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Arrow, PlayBadge } from "@/components/icons";
import SampleTag from "@/components/SampleTag";
import Work from "@/components/sections/Work";
import { WorkHead, WorkTabs } from "@/components/sections/work/Head";
import { centreTab, shownNote, useWorkList, viewLabel } from "@/components/sections/work/list";
import type { LookOf } from "@/content/looks";
import { whoPrefix, type Project } from "@/content/projects";
import { two } from "./kit";
import { Out, RailButton, SeeAll } from "./parts";
import styles from "./work.module.css";

type List = ReturnType<typeof useWorkList>;

const focus = "outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent";

/**
 * What stands around the projects in every look: the headline, the tabs, and "Show all"
 * under the list. `wide` leaves the list the whole width of the screen (the reel).
 */
function Frame({ list, wide, children }: { list: List; wide?: boolean; children: ReactNode }) {
  const { tabs, filter, all, shown, pick, showAll } = list;
  return (
    <section id="work">
      <div className="mx-auto max-w-6xl px-4 pb-7 section-t sm:px-6 md:pb-11">
        <WorkHead />
      </div>

      <div className="mx-auto max-w-6xl px-2.5 sm:px-[1.125rem]">
        {/* A row of tabs never wraps: on a narrow screen it is moved sideways. */}
        <div
          role="group"
          aria-label="Filter projects by field"
          className="flex w-fit max-w-full gap-2 overflow-x-auto rounded-full p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <WorkTabs
            tabs={tabs}
            filter={filter}
            onChoose={(next, button) => {
              centreTab(button);
              if (next !== filter) pick(next);
            }}
          />
        </div>
        <p className="sr-only" aria-live="polite">
          {shownNote(shown.length, all.length, filter)}
        </p>
      </div>

      {/* The key rebuilds the list for each tab, so it starts fresh and rises in again. */}
      <div
        key={filter}
        className={`section-b pt-7 motion-safe:animate-[work-in_0.45s_ease-out] md:pt-11 ${wide ? "" : "mx-auto max-w-6xl px-4 sm:px-6"}`}
      >
        {children}
        {shown.length < all.length && (
          <SeeAll onClick={showAll} className="mt-10 px-4 md:mt-14">
            Show all {all.length} projects
          </SeeAll>
        )}
      </div>
    </section>
  );
}

/** A project's picture, with the play button over a film's. `small` is for a thumbnail. */
function Cover({ project, className = "aspect-video", small }: { project: Project; className?: string; small?: boolean }) {
  return (
    <div data-pointer-lens className={`relative overflow-hidden ${small ? "rounded-xl" : "rounded-2xl"}`}>
      <img
        src={project.cover}
        alt={project.coverAlt}
        width={1280}
        height={720}
        loading="lazy"
        decoding="async"
        className={`w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none ${className}`}
      />
      {project.source === "youtube" &&
        (small ? (
          // The play button is made for a large cover: on a thumbnail it is drawn smaller.
          <span className="absolute inset-0 scale-[0.4]">
            <PlayBadge />
          </span>
        ) : (
          <PlayBadge />
        ))}
    </div>
  );
}

function Label({ project }: { project: Project }) {
  return (
    <span className="shrink-0 rounded-full border border-line px-3 py-1 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.12em]">
      {project.label}
    </span>
  );
}

/** Who the work was with, and the one line on what it changed, when the project has them. */
function Who({ project, className = "mt-2" }: { project: Project; className?: string }) {
  if (!project.company) return null;
  return (
    <p className={`font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent ${className}`}>
      {whoPrefix[project.label]} {project.company}
    </p>
  );
}
function Result({ project, className = "mt-4" }: { project: Project; className?: string }) {
  if (!project.result) return null;
  return (
    <p className={`border-l-2 border-accent pl-3 text-sm leading-relaxed ${className}`}>
      {project.result.text} {project.result.sample && <SampleTag />}
    </p>
  );
}

/** The last line of a card: the year, and where a press on the card leads. */
function Foot({ project, button }: { project: Project; button?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="font-mono text-sm text-muted">{project.year}</p>
      {button ? (
        <span className="btn btn-line btn-led inline-flex items-center gap-2 rounded-full py-2 pl-4 pr-3 text-sm font-semibold">
          {viewLabel(project)}
          <Arrow className="size-4" />
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold transition-colors group-hover:text-accent">
          {viewLabel(project)}
          <Out />
        </span>
      )}
    </div>
  );
}

const link = (project: Project) => ({ href: project.href, target: "_blank", rel: "noreferrer" });

// ───────────────────────────────────────────────────────────────────────────── Grid

/** A card that stands by itself: the picture on top, the words under it. */
function GridCard({
  project,
  index,
  total,
  compact,
  className,
}: {
  project: Project;
  index: number;
  total: number;
  compact?: boolean;
  className?: string;
}) {
  return (
    <li className={className}>
      <a {...link(project)} className={`group glass flex h-full flex-col rounded-3xl p-3 ${compact ? "" : "sm:p-4"} ${focus}`}>
        <Cover project={project} />
        <div className={`flex flex-1 flex-col px-2 pb-2 pt-5 ${compact ? "" : "sm:px-3"}`}>
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-xs text-muted">
              {two(index + 1)} / {two(total)}
            </p>
            <Label project={project} />
          </div>
          <h3
            className={`mt-4 font-extrabold leading-[1.08] tracking-tight text-balance ${compact ? "text-xl md:text-2xl" : "text-2xl md:text-3xl"}`}
          >
            {project.title}
          </h3>
          <p className={`mt-2 text-muted ${compact ? "text-sm" : ""}`}>{project.discipline}</p>
          <Who project={project} />
          <Result project={project} />
          <div className="mt-auto pt-6">
            <Foot project={project} />
          </div>
        </div>
      </a>
    </li>
  );
}

/** Two cards a row: more projects on the screen at once than the pile shows. */
function Grid() {
  const list = useWorkList();
  return (
    <Frame list={list}>
      <ul className="grid gap-6 md:grid-cols-2 md:gap-7">
        {list.shown.map((project, index) => (
          <GridCard key={project.id} project={project} index={index} total={list.shown.length} />
        ))}
      </ul>
    </Frame>
  );
}

// ───────────────────────────────────────────────────────────────────────────── Index

/**
 * The projects as lines, and beside the list one card that shows the project being pointed
 * at or reached by the keyboard. On a phone there is no room for the card and nothing to
 * point with: each line carries a small picture and all of its own words.
 */
function IndexList({ projects }: { projects: Project[] }) {
  const [on, setOn] = useState(0);
  const active = projects[Math.min(on, projects.length - 1)];
  if (!active) return null;

  return (
    <div className="grid gap-x-10 md:grid-cols-12">
      <ol className="border-t border-line md:col-span-7">
        {projects.map((project, index) => {
          const lit = project === active;
          return (
            <li key={project.id} data-on={lit} className={`${styles.line} border-b border-line`}>
              <a
                {...link(project)}
                onMouseEnter={() => setOn(index)}
                onFocus={() => setOn(index)}
                className="group grid grid-cols-[5.5rem_1fr] items-center gap-x-4 py-4 -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent md:grid-cols-[2.5rem_1fr_auto] md:gap-x-5 md:py-6"
              >
                <span className="self-start md:hidden">
                  <Cover project={project} small />
                </span>
                <span className={`hidden font-mono text-xs transition-colors md:block ${lit ? "text-accent" : "text-muted"}`}>
                  {two(index + 1)}
                </span>
                <span className="block min-w-0">
                  <span
                    className={`block text-lg font-semibold leading-snug tracking-tight transition-colors md:text-2xl ${lit ? "" : "md:text-fg/55"}`}
                  >
                    {project.title}
                  </span>
                  <span className="mt-1 block text-sm text-muted md:text-base">{project.discipline}</span>
                  {/* Beside a card that says the rest, the line keeps to this much. */}
                  <span className="block md:hidden">
                    <span className="mt-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-muted">
                      {project.label} · {project.year}
                    </span>
                    <Who project={project} className="mt-1.5" />
                    <Result project={project} className="mt-3" />
                  </span>
                </span>
                <span className="hidden items-center gap-4 md:flex">
                  <span className="font-mono text-sm text-muted">{project.year}</span>
                  <Out
                    className={`size-5 text-accent transition-[opacity,transform] duration-300 ${lit ? "" : "translate-y-1 -translate-x-1 opacity-0"}`}
                  />
                </span>
              </a>
            </li>
          );
        })}
      </ol>

      <div className="hidden md:col-span-5 md:block" aria-live="polite">
        {/* It stays on screen while the list is scrolled, under the site's header. */}
        <div className="glass sticky top-24 rounded-3xl p-3 lg:p-4">
          <div key={active.id} className={`group ${styles.stageIn}`}>
            <Cover project={active} />
            <div className="px-2 pb-2 pt-5">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-xs text-muted">
                  {two(projects.indexOf(active) + 1)} / {two(projects.length)}
                </p>
                <Label project={active} />
              </div>
              <h3 className="mt-4 text-2xl font-extrabold leading-[1.08] tracking-tight text-balance lg:text-3xl">{active.title}</h3>
              <p className="mt-2 text-muted">{active.discipline}</p>
              <Who project={active} />
              <Result project={active} />
              <p className="mt-5 flex items-center justify-between gap-4">
                <span className="font-mono text-sm text-muted">{active.year}</span>
                <span className="font-mono text-xs uppercase tracking-[0.12em] text-muted">{viewLabel(active)}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Index() {
  const list = useWorkList();
  return (
    <Frame list={list}>
      <IndexList projects={list.shown} />
    </Frame>
  );
}

// ───────────────────────────────────────────────────────────────────────────── Reel

/**
 * One line of wide cards that is moved sideways: by a swipe, by the wheel, or by the two
 * buttons under it. The line under the cards fills as the reel is run through.
 */
function ReelRail({ projects }: { projects: Project[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const room = el.scrollWidth - el.clientWidth;
      const start = el.scrollLeft < 4;
      const end = el.scrollLeft > room - 4;
      setEnds((was) => (was.start === start && was.end === end ? was : { start, end }));
      // How much of the reel has been seen, written straight onto the line: no redraw per frame.
      if (fill.current) fill.current.style.transform = `scaleX(${Math.min(1, (el.scrollLeft + el.clientWidth) / el.scrollWidth)})`;
    };
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    el.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [projects.length]);

  // The card the buttons are heading for. A second press while the reel is still moving
  // counts from there, not from wherever the reel happens to be at that moment.
  const aim = useRef({ card: 0, at: 0 });

  /** One card on, or one back. */
  const move = (by: 1 | -1) => {
    const el = rail.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const step = card.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 0);
    const now = performance.now();
    const from = now - aim.current.at < 700 ? aim.current.card : Math.round(el.scrollLeft / step);
    const to = Math.max(0, Math.min(projects.length - 1, from + by));
    aim.current = { card: to, at: now };
    el.scrollTo({
      left: to * step,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  return (
    <>
      <ul ref={rail} className={`${styles.rail} flex snap-x snap-mandatory gap-4 overflow-x-auto py-2 md:gap-6`}>
        {projects.map((project, index) => (
          <li key={project.id} className="w-[min(86vw,46rem)] shrink-0 snap-start">
            <a {...link(project)} className={`group gloss flex h-full flex-col rounded-3xl p-3 sm:p-4 ${focus}`}>
              <Cover project={project} />
              <div className="flex flex-1 flex-col gap-x-8 gap-y-5 px-2 pb-2 pt-5 sm:px-3 md:flex-row md:items-end md:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-4">
                    <p className="font-mono text-xs text-muted">
                      {two(index + 1)} / {two(projects.length)}
                    </p>
                    <Label project={project} />
                  </div>
                  <h3 className="mt-4 text-2xl font-extrabold leading-[1.06] tracking-tight text-balance md:text-4xl">{project.title}</h3>
                  <p className="mt-2 text-muted">{project.discipline}</p>
                  <Who project={project} />
                  <Result project={project} />
                </div>
                <div className="mt-auto shrink-0 md:mt-0 md:w-auto">
                  <Foot project={project} button />
                </div>
              </div>
            </a>
          </li>
        ))}
      </ul>

      {/* Hidden, not left out, when every card is already on screen: the line is written to. */}
      <div hidden={ends.start && ends.end} className="mx-auto mt-5 max-w-6xl px-4 sm:px-6 md:mt-7">
        <div className="flex items-center gap-5">
          <span className="relative h-px flex-1 overflow-hidden bg-line" aria-hidden>
            <span ref={fill} className="absolute inset-0 origin-left bg-accent transition-transform duration-300 ease-out motion-reduce:transition-none" />
          </span>
          <div className="flex gap-2">
            <RailButton to="back" label="Earlier projects" disabled={ends.start} onClick={() => move(-1)} />
            <RailButton to="on" label="More projects" disabled={ends.end} onClick={() => move(1)} />
          </div>
        </div>
      </div>
    </>
  );
}

function Reel() {
  const list = useWorkList();
  return (
    <Frame list={list} wide>
      <ReelRail projects={list.shown} />
    </Frame>
  );
}

// ───────────────────────────────────────────────────────────────────────────── Lead and grid

/** The first project of the tab across the whole column, the others three a row under it. */
function Lead() {
  const list = useWorkList();
  const [first, ...rest] = list.shown;
  const total = list.shown.length;
  // Three a row leaves a hole whenever the others do not divide by three. The ones that
  // would be left over go first instead, two a row, so every row is full: 5 is 2 then 3,
  // 4 is 2 then 2.
  const over = rest.length % 3;
  const halves = over === 0 ? 0 : over === 2 ? 2 : rest.length >= 4 ? 4 : 1;
  return (
    <Frame list={list}>
      {first && (
        <a {...link(first)} className={`group gloss block rounded-3xl p-3 sm:p-4 ${focus}`}>
          <Cover project={first} className="aspect-video md:aspect-[21/9]" />
          <div className="grid gap-x-10 gap-y-6 px-2 pb-2 pt-6 sm:px-3 md:grid-cols-12 md:items-end md:pt-8">
            <div className="md:col-span-8">
              <div className="flex items-center gap-4">
                <p className="font-mono text-xs text-muted">
                  {two(1)} / {two(total)}
                </p>
                <Label project={first} />
              </div>
              <h3 className="mt-4 text-3xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-5xl lg:text-6xl">{first.title}</h3>
              <p className="mt-3 text-lg text-muted">{first.discipline}</p>
            </div>
            <div className="md:col-span-4">
              <Who project={first} className="" />
              <Result project={first} />
              <div className="mt-6">
                <Foot project={first} button />
              </div>
            </div>
          </div>
        </a>
      )}
      {rest.length > 0 && (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 md:mt-7 lg:grid-cols-6">
          {rest.map((project, index) => (
            <GridCard
              key={project.id}
              project={project}
              index={index + 1}
              total={total}
              compact
              className={index < halves ? "lg:col-span-3" : "lg:col-span-2"}
            />
          ))}
        </ul>
      )}
    </Frame>
  );
}

// ───────────────────────────────────────────────────────────────────────────── Mosaic

/**
 * The pictures alone, in tiles of two sizes: a large one with two small ones beside it,
 * the large one changing sides from one band to the next. What is left over after the
 * last whole band shares a row of its own.
 */
function Mosaic() {
  const list = useWorkList();
  const projects = list.shown;
  const bands = Math.floor(projects.length / 3);
  const left = projects.length - bands * 3;

  return (
    <Frame list={list}>
      <ul className="grid grid-cols-2 gap-3 md:grid-flow-row-dense md:grid-cols-6 md:gap-4">
        {projects.map((project, index) => {
          const band = Math.floor(index / 3);
          const whole = band < bands;
          const large = whole && index % 3 === 0;
          const flipped = band % 2 === 1;
          // Where the tile sits on a wide screen. On a phone a large tile takes the row
          // and the two small ones share the next.
          const place = !whole
            ? left === 1
              ? "col-span-2 md:col-span-6"
              : "md:col-span-3"
            : large
              ? `col-span-2 md:col-span-4 md:row-span-2 ${flipped ? "md:col-start-3" : "md:col-start-1"}`
              : `md:col-span-2 ${flipped ? "md:col-start-1" : "md:col-start-5"}`;
          const roomy = large || !whole;
          return (
            <li key={project.id} className={place}>
              <a
                {...link(project)}
                data-pointer-lens
                className={`${styles.tile} group relative block h-full overflow-hidden rounded-2xl outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent md:rounded-3xl`}
              >
                <img
                  src={project.cover}
                  alt={project.coverAlt}
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  className={`w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none ${
                    large
                      ? // It is as tall as the two small tiles beside it, whatever they measure.
                        "aspect-video md:absolute md:inset-0 md:aspect-auto md:h-full"
                      : !whole && left === 1
                        ? "aspect-video md:aspect-[3/1]"
                        : "aspect-video"
                  }`}
                />
                {project.source === "youtube" && (
                  <span className={`absolute inset-0 ${roomy ? "" : "scale-50 md:scale-75"}`}>
                    <PlayBadge />
                  </span>
                )}
                <span className={`${styles.veil} absolute inset-x-0 bottom-0 flex flex-col text-white ${roomy ? "p-3.5 pt-10 md:p-6 md:pt-20" : "p-2.5 pt-8 md:p-4 md:pt-14"}`}>
                  <span className={`font-mono uppercase tracking-[0.12em] text-white/70 ${roomy ? "text-[0.6875rem]" : "hidden text-[0.625rem] md:block"}`}>
                    {project.label} · {project.year}
                  </span>
                  <span
                    className={`font-extrabold leading-tight tracking-tight text-balance ${roomy ? "mt-1 text-lg md:mt-1.5 md:text-3xl" : "text-sm md:mt-1 md:text-lg"}`}
                  >
                    {project.title}
                  </span>
                  {/* On a phone the words are always over the picture, so they keep to the name. */}
                  <span className={`hidden text-white/75 md:block ${roomy ? "mt-1 text-base" : "mt-0.5 text-sm"}`}>{project.discipline}</span>
                  {/* Only a large tile has the room for the rest. */}
                  {roomy && project.company && (
                    <span className="mt-2 hidden font-mono text-xs font-semibold uppercase tracking-[0.12em] text-white/85 md:block">
                      {whoPrefix[project.label]} {project.company}
                    </span>
                  )}
                  {roomy && project.result && (
                    <span className="mt-2 hidden max-w-xl border-l-2 border-white/60 pl-3 text-sm leading-relaxed md:block">
                      {project.result.text} {project.result.sample && <SampleTag onColour />}
                    </span>
                  )}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </Frame>
  );
}

const looks: Partial<Record<LookOf<"work">, ComponentType>> = { grid: Grid, index: Index, reel: Reel, lead: Lead, mosaic: Mosaic };

export default function WorkLooks({ look }: { look: string }) {
  const Look = looks[look as LookOf<"work">] ?? Work;
  return <Look />;
}
