// The other looks of Experience (content/looks.ts). The one the site was built with, "dial",
// is sections/Experience.tsx. Every look says the same things: the same headline, and each
// role's title, place, period, steps, note, festivals, link and track. The dial's own line
// about turning it ("lead") is left out: there is no dial here to turn.

import { useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import Experience from "@/components/sections/Experience";
// The track tones, the swatch, the chip and the festival number are the dial's own, so a
// track is the same colour in every look.
import tone from "@/components/sections/Experience.module.css";
import { RoleTabs } from "@/components/sections/experience/RoleTabs";
import { useRoleTabs } from "@/components/sections/experience/tabs";
import { NOW, period, point, startYear, today } from "@/components/sections/experience/when";
import { tracks } from "@/content/experience";
import type { LookOf } from "@/content/looks";
import { shownRoles, type ExperienceContent, type RoleItem } from "@/content/parts";
import { useContent } from "@/content/store";
import { rolesShownFirst } from "@/lib/firstShown";
import { column, headline, kicker, section, two } from "./kit";
import { Out, SeeAll } from "./parts";
import styles from "./experience.module.css";

type LookProps = {
  experience: ExperienceContent;
  /** The roles of the open tab. */
  roles: RoleItem[];
  /** Every role, whatever the tab: what the years of a chart are measured from. */
  every: RoleItem[];
  /** The name of the open tab. Empty under "All". */
  tabName: string;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The roles with the latest on top. The list is kept in the dial's order (the first is the
 * innermost ring), which is not promised to be the order of the years, so it is sorted by
 * when each role began; two that began together keep the later of the list first.
 */
const latestFirst = (roles: RoleItem[]) =>
  [...roles].reverse().sort((a, b) => point(b.start, "start") - point(a.start, "start"));

/** What a group of one track is headed: the tab's name when the whole tab is that one group, else the track's own. */
const headingFor = (groups: number, tabName: string) => (groups === 1 && tabName ? tabName : undefined);

/** The tracks that have a role to show, in their own order. */
const tracksOf = (roles: RoleItem[]) => tracks.filter((track) => roles.some((role) => role.track === track.id));

/**
 * Which roles show before "See all", by the same rule as the list beside the dial (the
 * starred ones, or the latest few), and the button that opens the rest.
 */
function useFirst(roles: RoleItem[]) {
  const [all, setAll] = useState(false);
  const first = useMemo(() => new Set(rolesShownFirst(roles).map((role) => role.id)), [roles]);
  const whole = all || first.size === roles.length;
  const shows = (role: RoleItem) => whole || first.has(role.id);
  const more = !whole && <SeeAll onClick={() => setAll(true)}>See all {roles.length} roles</SeeAll>;
  return { shows, more };
}

/** The section around a look: its anchor, its column, and the headline and the tabs over it. */
function Frame({ experience, tabs, children }: { experience: ExperienceContent; tabs: ReactNode; children: ReactNode }) {
  return (
    <section id="experience" className={section}>
      <div className={column}>
        <p className={kicker}>{experience.kicker}</p>
        <h2 className={`${headline} max-w-3xl`}>{experience.headline}</h2>
        {tabs}
        {children}
      </div>
    </section>
  );
}

// Where a role stands today, said the way the list beside the dial says it.
type State = "soon" | "on" | "paused" | "ended";
const stateNow = (role: RoleItem): State => {
  if (point(role.start, "start") > NOW) return "soon";
  if (role.end && point(role.end, "end") < NOW) return "ended";
  if (role.pausedFrom && point(role.pausedFrom, "start") <= NOW) return "paused";
  return "on";
};
const stateText = (role: RoleItem, state: State) => {
  if (state === "soon") return `From ${startYear(role)}`;
  if (state === "ended") return `Ended ${role.end!.slice(0, 4)}`;
  if (state === "paused") return "Paused";
  return role.track === "education" ? "Studying" : "Active";
};

/** "Active", "Paused", "Ended 2022". The chip takes its colours from the row around it, as in the built list. */
function Chip({ role }: { role: RoleItem }) {
  const state = stateNow(role);
  return (
    <span className={`inline-flex ${tone.row}`} data-state={state}>
      <span className={tone.chip}>{stateText(role, state)}</span>
    </span>
  );
}

/** The track a role belongs to: its swatch in the track's tone, and its name. */
function TrackTag({ role, experience, className = "" }: { role: RoleItem; experience: ExperienceContent; className?: string }) {
  return (
    <p className={`flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted ${tone[role.track]} ${className}`}>
      <span className={`shrink-0 ${tone.swatch}`} />
      {experience.tracks[role.track]}
    </p>
  );
}

const periodText = "font-mono text-xs uppercase tracking-[0.16em] text-muted";

/**
 * What a role says under its title and place: the steps he went through, the note, the
 * link and the festivals. `end` sets the wrapped lines against the right edge, for the
 * side of the timeline that reads towards the line.
 */
function More({ role, end = false }: { role: RoleItem; end?: boolean }) {
  const side = end ? "md:justify-end" : "";
  return (
    <>
      {!!role.steps?.length && (
        <p className={`mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-muted ${side}`}>
          {role.steps.map((step, at) => (
            <span key={at} className="flex items-center gap-2">
              {at > 0 && <span aria-hidden>→</span>}
              <span className={at === role.steps!.length - 1 ? "font-semibold text-accent" : ""}>{step}</span>
            </span>
          ))}
        </p>
      )}
      {role.note && <p className="mt-3 text-sm leading-relaxed text-muted">{role.note}</p>}
      {role.link && (
        <p className="mt-3">
          <a
            href={role.link.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 border-b border-accent pb-0.5 text-sm font-semibold outline-offset-4 transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            {role.link.label}
            <Out className="size-3.5" />
          </a>
        </p>
      )}
      {!!role.marks?.length && (
        <p className={`mt-4 flex flex-wrap items-center gap-2 ${side}`} aria-hidden>
          {role.marks.map((mark, at) => (
            <span key={at} data-kind={mark.kind} className={tone.festival}>
              {mark.label}
            </span>
          ))}
          <span className="ml-1 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-muted">Solid: lead or deputy · Outline: supervised</span>
        </p>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------------
// Timeline: one line down the page, the latest role on top, the roles on either side of it.

function Timeline({ experience, roles }: LookProps) {
  const { shows, more } = useFirst(roles);
  return (
    <>
      <div className="relative mt-14 md:mt-20">
        {/* The line: down the left edge on a phone, down the middle from a tablet up. */}
        <span aria-hidden className="absolute inset-y-0 left-[0.3125rem] border-l border-line md:left-1/2" />
        <ol>
          {latestFirst(roles)
            .filter(shows)
            .map((role, index) => (
              <Stop key={role.id} role={role} experience={experience} left={index % 2 === 0} />
            ))}
        </ol>
      </div>
      {more}
    </>
  );
}

/** A role on the timeline: its words on one side of the line, the year it began on the other. */
function Stop({ role, experience, left }: { role: RoleItem; experience: ExperienceContent; left: boolean }) {
  // The outlined year fills in while its role is pointed at or holds the focus.
  const [on, setOn] = useState(false);
  return (
    <li
      className="relative grid gap-x-16 pb-12 pl-9 last:pb-0 md:grid-cols-2 md:pb-16 md:pl-0"
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onFocus={() => setOn(true)}
      onBlur={() => setOn(false)}
    >
      {/* The stop itself, in the tone of the role's track. Filled with the page, so the line does not show through it. */}
      <span
        aria-hidden
        className={`absolute left-0 top-2 md:left-1/2 md:top-3 md:-translate-x-1/2 ${tone[role.track]}`}
      >
        <span className={tone.swatch} style={{ background: "var(--bg)" }} />
      </span>

      <div data-on={on} aria-hidden className={`md:row-start-1 ${left ? "md:col-start-2" : "md:col-start-1 md:text-right"}`}>
        <p className="year-outline text-5xl font-extrabold leading-none tracking-tight md:text-7xl">{startYear(role)}</p>
      </div>

      <div className={`mt-4 md:row-start-1 md:mt-0 ${left ? "md:col-start-1 md:text-right" : "md:col-start-2"}`}>
        <TrackTag role={role} experience={experience} className={left ? "md:justify-end" : ""} />
        <div className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 ${left ? "md:justify-end" : ""}`}>
          <p className={periodText}>{period(role)}</p>
          <Chip role={role} />
        </div>
        <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-tight">{role.title}</h3>
        <p className="mt-1 text-muted">{role.org}</p>
        <More role={role} end={left} />
      </div>
    </li>
  );
}

// ---------------------------------------------------------------------------------------
// Lanes: a bar for each role across the years, so the roles that ran together are seen.

function Lanes({ experience, roles, every, tabName }: LookProps) {
  // The chart runs from the first role to the end of this year, as the dial does. It keeps
  // those years under every tab, so a bar stays where it was.
  const first = Math.min(today.getFullYear(), Math.floor(Math.min(...every.map((role) => point(role.start, "start")))));
  const span = today.getFullYear() + 1 - first;
  const heading = headingFor(tracksOf(roles).length, tabName);
  const years = Array.from({ length: span }, (_, index) => first + index);
  // A long career cannot name every year: the same thinning as around the dial.
  const labelEvery = span <= 12 ? 1 : span <= 24 ? 2 : 5;
  /** A point in time as a distance across the chart, in percent. */
  const across = (time: number) => ((clamp(time, first, first + span) - first) / span) * 100;

  // The role whose details show under the chart: the latest one until a bar is picked.
  const [picked, setPicked] = useState<string>();
  const shown = roles.find((role) => role.id === picked) ?? roles[roles.length - 1];

  // On a phone the chart is taller than the screen, so a tap on a bar would change a card
  // nobody can see: after a tap the card is brought into sight. Only a finger does this.
  // Under a mouse the page would move the bars away from the pointer, and the keyboard's
  // focus would be carried off the screen.
  const cardRef = useRef<HTMLDivElement>(null);
  const byFinger = useRef(false);
  const press = (id: string) => {
    setPicked(id);
    if (!byFinger.current) return;
    byFinger.current = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => cardRef.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }));
  };

  return (
    <>
      <p className="mt-10 font-mono text-xs uppercase tracking-[0.12em] text-muted md:mt-14">
        <span className="md:hidden">Swipe the chart sideways. Tap a bar for its role.</span>
        <span className="hidden md:inline">Point at a bar for its role.</span>
      </p>

      {/* On a phone the chart is wider than the screen and moves sideways inside this box,
          out to the edges of the screen; the page itself stays still. */}
      <div
        className={`-mx-4 mt-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0 ${styles.bare}`}
        onPointerDown={(event) => {
          byFinger.current = event.pointerType === "touch";
        }}
        // A finger that went on to swipe the chart did not tap anything.
        onPointerCancel={() => {
          byFinger.current = false;
        }}
      >
        <div className="min-w-[46rem]">
          <div className="relative h-8 border-b border-line" aria-hidden>
            {years.map(
              (year) =>
                year % labelEvery === 0 && (
                  <span key={year} className="absolute top-0 pl-1.5 font-mono text-xs text-muted" style={{ left: `${across(year)}%` }}>
                    {year}
                  </span>
                ),
            )}
          </div>

          {tracksOf(roles).map((track) => {
            const own = roles.filter((role) => role.track === track.id);
            return (
              <div key={track.id} className={`pt-5 ${tone[track.id]}`}>
                {/* The name of the track stays in sight while the chart moves under it. */}
                <p className="sticky left-0 flex w-max items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted">
                  <span className={tone.swatch} />
                  {heading ?? experience.tracks[track.id]}
                  <span className="text-[0.6875rem]">{two(own.length)}</span>
                </p>
                <div className="relative mt-2">
                  {/* A hairline down the lanes where every year begins. */}
                  <div className="absolute inset-0" aria-hidden>
                    {years.map((year) => (
                      <span key={year} className="absolute inset-y-0 border-l border-line" style={{ left: `${across(year)}%` }} />
                    ))}
                  </div>
                  <ul className="relative">
                    {own.map((role) => (
                      <Lane
                        key={role.id}
                        role={role}
                        on={role.id === shown.id}
                        across={across}
                        point={() => setPicked(role.id)}
                        press={() => press(role.id)}
                      />
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
          <div className="mt-3 border-t border-line" aria-hidden />
        </div>
      </div>

      {/* The role of the picked bar. Tall enough for the longest, so the page under it does
          not jump as the pointer crosses the bars. */}
      <div ref={cardRef} className={`glass mt-8 scroll-mb-6 rounded-3xl p-6 md:min-h-60 md:p-8 ${tone.row}`} aria-live="polite">
        <div key={shown.id} className={`grid gap-x-12 gap-y-5 md:grid-cols-12 ${styles.arrive}`}>
          <div className="md:col-span-5">
            <TrackTag role={shown} experience={experience} />
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className={periodText}>{period(shown)}</p>
              <Chip role={shown} />
            </div>
            <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-tight md:text-3xl">{shown.title}</h3>
            <p className="mt-2 text-muted">{shown.org}</p>
          </div>
          <div className="md:col-span-7 md:-mt-3">
            <More role={shown} />
          </div>
        </div>
      </div>
    </>
  );
}

/** The lane of one role: its name over its bar. The whole lane is the button, so a short bar is no harder to hit. */
function Lane({
  role,
  on,
  across,
  point: pointAt,
  press,
}: {
  role: RoleItem;
  on: boolean;
  across: (time: number) => number;
  /** The pointer or the focus came to this lane. */
  point: () => void;
  /** The lane was pressed or tapped. */
  press: () => void;
}) {
  // The same reading of a role's dates as the dial: it ends today if it is still running,
  // and its working part ends where it was put on hold.
  const from = Math.min(point(role.start, "start"), NOW);
  const to = Math.max(from, role.end ? Math.min(point(role.end, "end"), NOW) : NOW);
  const live = role.pausedFrom ? clamp(point(role.pausedFrom, "start"), from, to) : to;
  const left = across(from);
  const right = across(to);
  // The name starts where the bar starts. A role that began late in the chart has no room
  // for that, so its name ends where its bar ends.
  const late = left > 55;

  return (
    <li className="relative h-[3.25rem]">
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${role.title}, ${role.org}, ${period(role)}`}
        onMouseEnter={pointAt}
        onFocus={pointAt}
        onClick={press}
        className="absolute inset-0 w-full cursor-pointer rounded-lg -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span
          className="absolute top-2 whitespace-nowrap text-sm leading-none"
          style={late ? { right: `${100 - right}%` } : { left: `${left}%` }}
        >
          <span className={`font-semibold transition-colors ${on ? "text-accent" : ""}`}>{role.title}</span>
          <span className="ml-2 font-mono text-xs text-muted">{period(role)}</span>
        </span>
        <span data-on={on} className={`absolute inset-x-0 bottom-2.5 block h-2.5 ${styles.lane}`}>
          <span
            className="absolute inset-y-0 rounded-full"
            style={{ left: `${left}%`, width: `max(${across(live) - left}%, 0.625rem)`, background: "var(--tone)" }}
          />
          {live < to && (
            <span
              className={`absolute inset-y-0 rounded-full ${styles.hold}`}
              style={{ left: `calc(${across(live)}% + 0.25rem)`, right: `${100 - right}%` }}
            />
          )}
          {/* Festivals are held early in the year. */}
          {role.marks?.map((mark, at) => (
            <span key={at} data-kind={mark.kind} className={styles.dot} style={{ left: `${across(mark.year + 0.2)}%` }} />
          ))}
        </span>
      </button>
    </li>
  );
}

// ---------------------------------------------------------------------------------------
// Lines: the way a CV reads. The period at the side, the role beside it, hairlines between.

function Lines({ experience, roles }: LookProps) {
  const { shows, more } = useFirst(roles);
  return (
    <>
      <ol className="mt-12 border-t border-line md:mt-16">
        {latestFirst(roles)
          .filter(shows)
          .map((role) => (
            // Three parts that change places with the width: stacked on a phone; the period
            // at the side from a tablet up; and on a wide screen the track at the far side.
            <li
              key={role.id}
              className={`grid gap-x-10 gap-y-3 border-b border-line py-7 md:grid-cols-[11rem_minmax(0,1fr)] md:py-9 lg:grid-cols-[13rem_minmax(0,1fr)_11rem] ${styles.line} ${tone.row}`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:row-span-2 md:block lg:row-span-1">
                <p className="font-mono text-sm uppercase tracking-[0.14em]">{period(role)}</p>
                <p className="md:mt-3">
                  <Chip role={role} />
                </p>
              </div>
              <TrackTag role={role} experience={experience} className="self-start lg:col-start-3 lg:row-start-1 lg:justify-end lg:pt-1.5" />
              <div className="md:col-start-2 lg:row-start-1">
                <h3 className="text-xl font-semibold leading-tight tracking-tight md:text-2xl">{role.title}</h3>
                <p className="mt-1 text-muted">{role.org}</p>
                <More role={role} />
              </div>
            </li>
          ))}
      </ol>
      {more}
    </>
  );
}

// ---------------------------------------------------------------------------------------
// Cards: a glass card for each role, marked in the colour of its track.

function Cards({ experience, roles }: LookProps) {
  const { shows, more } = useFirst(roles);
  return (
    <>
      <ul className="mt-12 grid gap-5 md:mt-16 md:grid-cols-2">
        {latestFirst(roles)
          .filter(shows)
          .map((role) => (
            <li key={role.id} className={`glass rounded-3xl p-6 md:p-8 ${tone[role.track]} ${tone.row}`}>
              <div className="flex items-start justify-between gap-4">
                {/* The mark of its track: a bar in the track's tone over the track's name. */}
                <div>
                  <span aria-hidden className="block h-1.5 w-12 rounded-full" style={{ background: "var(--tone)" }} />
                  <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-muted">{experience.tracks[role.track]}</p>
                </div>
                <Chip role={role} />
              </div>
              <p className={`mt-8 ${periodText}`}>{period(role)}</p>
              <h3 className="mt-2 text-2xl font-semibold leading-tight tracking-tight">{role.title}</h3>
              <p className="mt-1 text-muted">{role.org}</p>
              <More role={role} />
            </li>
          ))}
      </ul>
      {more}
    </>
  );
}

// ---------------------------------------------------------------------------------------
// Three columns: a column for each track.

// The columns side by side on a wide screen: as many as there are tracks with a role.
const columnsFor = ["", "", "lg:grid-cols-2", "lg:grid-cols-3"];

function Tracks({ experience, roles, tabName }: LookProps) {
  const { shows, more } = useFirst(roles);
  const groups = tracksOf(roles);
  const heading = headingFor(groups.length, tabName);
  return (
    <>
      <div className={`mt-12 grid gap-x-10 gap-y-14 md:mt-16 ${columnsFor[groups.length] ?? ""}`}>
        {groups.map((track) => {
          const own = latestFirst(roles.filter((role) => role.track === track.id));
          return (
            <div key={track.id} className={tone[track.id]}>
              {/* The head of a column: a rule in the track's tone, its name, and how many roles it holds. */}
              <div className="flex items-baseline justify-between gap-4 border-t-2 pt-4" style={{ borderColor: "var(--tone)" }}>
                <h3 className="text-2xl font-extrabold tracking-tight">{heading ?? experience.tracks[track.id]}</h3>
                <p className="font-mono text-xs text-muted">{two(own.length)}</p>
              </div>
              {/* Every role of the track is named in its column, so no column stands empty.
                  The roles that show first are told in full; the others keep to a line each
                  until "See all" opens them. */}
              <ol className={`mt-5 ${groups.length === 1 ? "lg:grid lg:grid-cols-2 lg:gap-x-10" : ""}`}>
                {own.map((role) =>
                  shows(role) ? (
                    <li key={role.id} className={`border-t border-line py-6 ${tone.row}`}>
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <p className={periodText}>{period(role)}</p>
                        <Chip role={role} />
                      </div>
                      <h4 className="mt-2 text-lg font-semibold leading-snug tracking-tight">{role.title}</h4>
                      <p className="mt-1 text-sm text-muted">{role.org}</p>
                      <More role={role} />
                    </li>
                  ) : (
                    <li key={role.id} className="flex items-baseline justify-between gap-4 border-t border-line py-4">
                      <p className="min-w-0">
                        <span className="block font-medium leading-snug">{role.title}</span>
                        <span className="mt-0.5 block text-sm text-muted">{role.org}</span>
                      </p>
                      <p className={`shrink-0 ${periodText}`}>{period(role)}</p>
                    </li>
                  ),
                )}
              </ol>
            </div>
          );
        })}
      </div>
      {more}
    </>
  );
}

const looks: Record<Exclude<LookOf<"experience">, "dial">, ComponentType<LookProps>> = {
  timeline: Timeline,
  lanes: Lanes,
  lines: Lines,
  cards: Cards,
  tracks: Tracks,
};

/** The look asked for. A key that is not one of them draws the built dial; with no role to show, the section leaves the page. */
export default function ExperienceLooks({ look }: { look: string }) {
  const { experience } = useContent();
  const roles = useMemo(() => shownRoles(experience), [experience]);
  if (!Object.hasOwn(looks, look)) return <Experience />;
  return roles.length ? <Filtered look={looks[look as keyof typeof looks]} experience={experience} roles={roles} /> : null;
}

/** A look under its tabs. Each tab draws the look afresh, folded again to what shows first. */
function Filtered({ look: Look, experience, roles }: { look: ComponentType<LookProps>; experience: ExperienceContent; roles: RoleItem[] }) {
  const { tabs, tab, name, shown, pick } = useRoleTabs(experience, roles);
  // The roles arrive softly after a tab is pressed, not when the page opens.
  const [pressed, setPressed] = useState(false);
  return (
    <Frame
      experience={experience}
      tabs={
        <RoleTabs
          tabs={tabs}
          tab={tab}
          onPick={(next) => {
            setPressed(true);
            pick(next);
          }}
        />
      }
    >
      <div key={tab} className={pressed ? styles.arrive : undefined}>
        <Look experience={experience} roles={shown} every={roles} tabName={name} />
      </div>
    </Frame>
  );
}
