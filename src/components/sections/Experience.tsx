import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { tracks } from "@/content/experience";
import { shownRoles, type ExperienceContent, type RoleItem } from "@/content/parts";
import { useContent } from "@/content/store";
import { rolesShownFirst } from "@/lib/firstShown";
import styles from "./Experience.module.css";
// Shared with the other looks of this section (looks/experience.tsx).
import { NOW, period, point, startYear, today } from "./experience/when";
import { ALL, underTab, useRoleTabs } from "./experience/tabs";
import { RoleTabs } from "./experience/RoleTabs";
import { whenReached } from "@/lib/reach";

const kicker = "font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent";
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

// Geometry, in the units of the drawing. Time runs clockwise from the top, with a gap
// at twelve o'clock so the first year and "now" do not touch.
const SIZE = 480;
const C = SIZE / 2;
const GAP = 36;
const TURN = 360 - GAP;
const SWEEP_MS = 5200;
// After a tab is chosen the hand runs over its years at this quicker pace.
const TAB_SWEEP_MS = 1800;
// The rings share the band between these two radii, however many roles there are:
// more roles, thinner rings. Up to 8 roles they keep their full size.
const RING_IN = 62;
const RING_OUT = 195;

const spot = (degrees: number, radius: number) => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return { x: C + radius * Math.cos(radians), y: C + radius * Math.sin(radians) };
};

/**
 * The dial for a list of roles: its years, the size of its rings, and where each role
 * sits on it. Worked out from the roles, so the dashboard can add, move or hide one.
 */
function measure(roles: RoleItem[]) {
  // The dial runs from the first role to the end of this year, so it grows by itself.
  const first = Math.min(today.getFullYear(), Math.floor(Math.min(...roles.map((role) => point(role.start, "start")))));
  const span = today.getFullYear() + 1 - first;
  const years = Array.from({ length: span }, (_, index) => first + index);
  const ringStep = Math.min(19, (RING_OUT - RING_IN) / Math.max(roles.length - 1, 1));
  const ringWidth = clamp(ringStep * 0.58, 2.5, 11);
  // A long career cannot name every year around the rim: past 12 years every second
  // year is named, past 24 every fifth. Every year keeps its tick.
  const labelEvery = span <= 12 ? 1 : span <= 24 ? 2 : 5;

  const angle = (time: number) => GAP / 2 + ((time - first) / span) * TURN;
  const arc = (from: number, to: number, radius: number) => {
    const a = spot(angle(from), radius);
    const b = spot(angle(to), radius);
    const large = angle(to) - angle(from) > 180 ? 1 : 0;
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  };

  // One ring per role, the first role innermost.
  const rings = roles.map((role, index) => {
    const from = Math.min(point(role.start, "start"), NOW);
    const to = Math.max(from, role.end ? Math.min(point(role.end, "end"), NOW) : NOW);
    return {
      role,
      from,
      to,
      /** Where the working part ends: at the pause, if there is one. */
      live: role.pausedFrom ? clamp(point(role.pausedFrom, "start"), from, to) : to,
      radius: RING_IN + index * ringStep,
    };
  });

  return { first, span, years, ringStep, ringWidth, labelEvery, angle, arc, rings };
}
type Ring = ReturnType<typeof measure>["rings"][number];

type State = "soon" | "on" | "paused" | "ended";
const stateAt = (ring: Ring, time: number): State => {
  if (time < ring.from) return "soon";
  if (ring.role.end && time > ring.to) return "ended";
  if (ring.role.pausedFrom && time >= ring.live) return "paused";
  return "on";
};
const chipText = (ring: Ring, state: State) => {
  if (state === "soon") return `From ${startYear(ring.role)}`;
  if (state === "ended") return `Ended ${ring.role.end!.slice(0, 4)}`;
  if (state === "paused") return "Paused";
  return ring.role.track === "education" ? "Studying" : "Active";
};

/** The career as a dial: a ring per role, and a hand that turns to any year. With no role to show, the section leaves the page. */
export default function Experience() {
  const { experience } = useContent();
  const roles = useMemo(() => shownRoles(experience), [experience]);
  return roles.length ? <Dial experience={experience} roles={roles} /> : null;
}

function Dial({ experience, roles }: { experience: ExperienceContent; roles: RoleItem[] }) {
  const rootRef = useRef<HTMLElement>(null);
  const dial = useMemo(() => measure(roles), [roles]);
  const { first, years, ringStep, ringWidth, labelEvery, angle, arc, rings } = dial;

  // The list beside the dial shows only the starred roles, or the latest few, about as
  // tall as the dial; the others wait behind "See all". The dial always draws every role.
  // A tab keeps its own roles in the list, and lights their rings on the dial.
  const { tabs, tab, name: tabName, shown, pick: pickTab } = useRoleTabs(experience, roles);
  const shownFirst = useMemo(() => new Set(rolesShownFirst(shown).map((role) => role.id)), [shown]);
  const [all, setAll] = useState(false);
  const whole = all || shownFirst.size === shown.length;

  // The tab as the script of the dial reads it, and the way to tell the script it changed.
  const tabRef = useRef(tab);
  const nameRef = useRef("");
  const turnRef = useRef<() => void>(undefined);
  useEffect(() => {
    nameRef.current = tabName;
    if (tabRef.current === tab) return;
    tabRef.current = tab;
    turnRef.current?.();
  }, [tab, tabName]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const { first, span, angle, rings } = dial;
    const one = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
    const every = <T extends Element>(selector: string) => [...root.querySelectorAll<T>(selector)];

    const face = one<SVGSVGElement>("[data-dial]");
    const hand = one<SVGGElement>("[data-hand]");
    const yearText = one<SVGTextElement>("[data-year]");
    const arcs = every<SVGPathElement>("[data-arc]");
    const marks = every<SVGElement>("[data-mark]");
    const wrap = one<HTMLElement>("[data-dial-wrap]");
    const tip = one<HTMLElement>("[data-tip]");
    const tipTop = one<HTMLElement>("[data-tip-top]");
    const tipTitle = one<HTMLElement>("[data-tip-title]");
    const tipOrg = one<HTMLElement>("[data-tip-org]");
    const count = one<HTMLElement>("[data-count]");
    const countWord = one<HTMLElement>("[data-count-word]");
    const countOf = one<HTMLElement>("[data-count-of]");
    const slider = one<HTMLInputElement>("[data-slider]");
    const replay = one<HTMLButtonElement>("[data-replay]");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (time: number) => {
      const year = String(Math.min(Math.floor(time), today.getFullYear()));
      hand.setAttribute("transform", `rotate(${angle(time).toFixed(2)} ${C} ${C})`);
      yearText.textContent = year;

      const open = tabRef.current;
      let work = 0;
      let volunteer = 0;
      let ofTab = 0;
      rings.forEach((ring, index) => {
        // A role that only just began has no length yet: it shows from its first day.
        const length = ring.live - ring.from;
        const part = length > 0 ? clamp((time - ring.from) / length) : time >= ring.from ? 1 : 0;
        arcs[index].style.strokeDashoffset = String(1 - part);
        arcs[index].dataset.show = String(part > 0);

        if (stateAt(ring, time) !== "on") return;
        if (underTab(ring.role, open)) ofTab += 1;
        if (ring.role.track === "studios") work += 1;
        if (ring.role.track === "scouting") volunteer += 1;
      });
      // With every role shown the count is of work and volunteering; under a tab, of its roles.
      const running = open === ALL ? work + volunteer : ofTab;
      count.textContent = String(running);
      countWord.textContent = `${running === 1 ? "role" : "roles at once"} in ${year}${open === ALL ? ":" : ""}`;
      countOf.textContent = open === ALL ? `${work} work + ${volunteer} volunteer` : nameRef.current;
      for (const mark of marks) mark.dataset.on = String(time >= Number(mark.dataset.mark));
      slider.setAttribute("aria-valuetext", year);
    };

    // `cur` is where the hand is, `target` where it is going. The first time the dial
    // is seen, the hand sweeps from the first year to now by itself.
    let cur = NOW;
    let target = NOW;
    let frame = 0;
    let sweeping = false;
    let sweepStart = 0;
    let sweepFrom = first;
    let sweepMs = SWEEP_MS;
    let touched = false;

    const tick = (time: number) => {
      frame = 0;
      if (sweeping) {
        const progress = clamp((time - sweepStart) / sweepMs);
        cur = sweepFrom + (target - sweepFrom) * progress;
        if (progress >= 1) sweeping = false;
      } else {
        cur += (target - cur) * 0.2;
        if (Math.abs(target - cur) < 0.004) cur = target;
      }
      draw(cur);
      slider.value = String(cur);
      if (sweeping || cur !== target) frame = requestAnimationFrame(tick);
    };
    const run = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    /** Move the hand to a time: at once while dragging, eased after a click. */
    const go = (time: number, eased: boolean) => {
      touched = true;
      sweeping = false;
      target = clamp(time, first, NOW);
      if (eased && !reduce) return run();
      cur = target;
      draw(cur);
      slider.value = String(cur);
    };
    /** Run the hand over the years of the open tab: to today, or to where its last role ended. */
    const sweep = (ms: number) => {
      const under = rings.filter((ring) => underTab(ring.role, tabRef.current));
      const own = under.length ? under : rings;
      const stop = Math.max(...own.map((ring) => ring.to));
      if (reduce) return go(stop, false);
      sweeping = true;
      sweepFrom = tabRef.current === ALL ? first : Math.min(...own.map((ring) => ring.from));
      target = stop;
      sweepMs = ms;
      sweepStart = performance.now();
      run();
    };
    const replayAll = () => sweep(SWEEP_MS);
    turnRef.current = () => {
      touched = true;
      sweep(TAB_SWEEP_MS);
    };

    // The time under the pointer: its angle around the middle of the dial.
    const timeAt = (event: MouseEvent) => {
      const box = face.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const degrees = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      return first + clamp((degrees - GAP / 2) / TURN) * span;
    };
    let dragging = false;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return; // a finger taps instead, so the page can still scroll
      dragging = true;
      face.setPointerCapture(event.pointerId);
      go(timeAt(event), false);
    };
    // The card that names the ring under the pointer: the list may be off screen.
    let tipTimer = 0;
    const hideTip = () => {
      tip.dataset.show = "false";
    };
    const showTip = (event: MouseEvent) => {
      const key = (event.target as Element).closest<SVGElement>("[data-key]")?.dataset.key;
      if (key === undefined) return hideTip();
      const ring = rings[Number(key)];
      tipTop.textContent = `${String(Number(key) + 1).padStart(2, "0")} · ${period(ring.role)}`;
      tipTitle.textContent = ring.role.title;
      tipOrg.textContent = ring.role.org;
      // Beside the pointer, on whichever side has room.
      const box = wrap.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const left = x + 18 + tip.offsetWidth > box.width ? x - tip.offsetWidth - 18 : x + 18;
      tip.style.left = `${Math.max(0, left)}px`;
      tip.style.top = `${Math.min(y + 18, box.height - tip.offsetHeight)}px`;
      tip.dataset.show = "true";
    };
    const onMove = (event: PointerEvent) => {
      if (dragging) go(timeAt(event), false);
      if (event.pointerType === "mouse") showTip(event);
    };
    const onUp = () => {
      dragging = false;
    };
    const onClick = (event: MouseEvent) => {
      go(timeAt(event), true);
      // A finger cannot hover: a tap on a ring names it for a few seconds.
      showTip(event);
      clearTimeout(tipTimer);
      tipTimer = window.setTimeout(() => {
        if (!face.matches(":hover")) hideTip();
      }, 3500);
    };
    const onSlide = () => go(Number(slider.value), false);

    // Pointing at a role, in the list or on the dial, picks out its ring.
    const pick = (key: string | undefined) => {
      if (key === undefined) delete face.dataset.focus;
      else face.dataset.focus = key;
      for (const item of every<HTMLElement | SVGElement>("[data-key]")) {
        if (item.dataset.key === key) item.dataset.hot = "";
        else delete item.dataset.hot;
      }
    };
    const onOver = (event: Event) => pick((event.target as Element).closest<HTMLElement>("[data-key]")?.dataset.key);
    const onLeave = () => pick(undefined);

    draw(cur);
    slider.value = String(cur);

    const stopWatching = whenReached(face, () => {
      if (!touched) sweep(SWEEP_MS);
    });

    face.addEventListener("pointerdown", onDown);
    face.addEventListener("pointermove", onMove);
    face.addEventListener("pointerup", onUp);
    face.addEventListener("pointercancel", onUp);
    face.addEventListener("pointerleave", hideTip);
    face.addEventListener("click", onClick);
    slider.addEventListener("input", onSlide);
    replay.addEventListener("click", replayAll);
    root.addEventListener("mouseover", onOver);
    root.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(tipTimer);
      stopWatching();
      pick(undefined);
      face.removeEventListener("pointerleave", hideTip);
      face.removeEventListener("pointerdown", onDown);
      face.removeEventListener("pointermove", onMove);
      face.removeEventListener("pointerup", onUp);
      face.removeEventListener("pointercancel", onUp);
      face.removeEventListener("click", onClick);
      slider.removeEventListener("input", onSlide);
      replay.removeEventListener("click", replayAll);
      root.removeEventListener("mouseover", onOver);
      root.removeEventListener("mouseleave", onLeave);
    };
  }, [dial]);

  return (
    <section ref={rootRef} id="experience" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <p className={kicker}>{experience.kicker}</p>
        <h2 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
          {experience.headline}
        </h2>
        {experience.lead && <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{experience.lead}</p>}
        <RoleTabs
          tabs={tabs}
          tab={tab}
          onPick={(next) => {
            pickTab(next);
            setAll(false);
          }}
        />

        <div className="mt-10 grid gap-x-16 gap-y-12 md:mt-12 lg:grid-cols-12">
          <div className="self-start lg:col-span-6 lg:[@media(min-height:780px)]:sticky lg:[@media(min-height:780px)]:top-24">
            {/* The picture of the list beside it. The slider below is the control a keyboard or a screen reader uses. */}
            <div data-dial-wrap className="relative mx-auto max-w-[30rem]">
            <svg
              data-dial
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className={styles.dial}
              style={{ "--ring": ringWidth } as CSSProperties}
              aria-hidden
            >
              {years.map((year) => {
                const named = year % labelEvery === 0;
                const inner = spot(angle(year), 207);
                const outer = spot(angle(year), named && labelEvery > 1 ? 218 : 214);
                // With every year named, the name sits in the middle of its year; otherwise on its tick.
                const label = spot(angle(year + (labelEvery > 1 ? 0 : 0.5)), 230);
                return (
                  <g key={year}>
                    <line className={styles.tick} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />
                    {named && (
                      <text className={styles.yearLabel} x={label.x} y={label.y}>
                        {year}
                      </text>
                    )}
                  </g>
                );
              })}

              {rings.map((ring, index) => (
                <g
                  key={ring.role.id}
                  data-off={underTab(ring.role, tab) ? undefined : ""}
                  className={`${styles.ring} ${styles[ring.role.track]}`}
                >
                  <path data-key={index} className={styles.base} d={arc(ring.from, ring.live, ring.radius)} />
                  {ring.live < ring.to && (
                    <path
                      data-key={index}
                      className={`${styles.base} ${styles.hold}`}
                      style={{ strokeDasharray: `1 ${(ringWidth * 1.2).toFixed(1)}` }}
                      d={arc(Math.min(ring.live + 0.12, ring.to), ring.to, ring.radius)}
                    />
                  )}
                  <path
                    data-arc
                    data-key={index}
                    className={styles.arc}
                    pathLength={1}
                    d={arc(ring.from, ring.live, ring.radius)}
                  />
                  {ring.role.marks?.map((mark, at) => {
                    // Festivals are held early in the year.
                    const where = spot(angle(mark.year + 0.2), ring.radius);
                    return (
                      <circle
                        key={at}
                        data-mark={mark.year + 0.2}
                        className={styles.mark}
                        cx={where.x}
                        cy={where.y}
                        r={ringWidth * 0.31}
                        strokeWidth={ringWidth * 0.16}
                        fill={mark.kind === "led" ? "var(--bg)" : "none"}
                      />
                    );
                  })}
                  {/* Unseen and as wide as the lane, so the pointer does not have to land on the thin line. */}
                  <path
                    data-key={index}
                    className={styles.hit}
                    style={{ strokeWidth: ringStep }}
                    d={arc(ring.from, ring.to, ring.radius)}
                  />
                </g>
              ))}

              <g data-hand className={styles.hand}>
                <line x1={C} y1={C - 52} x2={C} y2={C - 204} />
                <circle cx={C} cy={C - 204} r={6.5} />
              </g>
              <circle className={styles.hub} cx={C} cy={C} r={48} />
              <text data-year className={styles.year} x={C} y={C + 1}>
                {today.getFullYear()}
              </text>
            </svg>
            <div data-tip data-show="false" className={styles.tip} aria-hidden>
              <p data-tip-top className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-muted" />
              <p data-tip-title className="mt-1 font-semibold leading-snug tracking-tight" />
              <p data-tip-org className="mt-0.5 text-sm leading-snug text-muted" />
            </div>
            </div>

            <div className="mx-auto mt-6 max-w-[30rem]">
              <div className="flex items-end justify-between gap-6">
                <p className="flex items-center gap-4" aria-live="polite">
                  <span data-count className="font-display text-6xl font-extrabold leading-none tracking-tight tabular-nums">
                    0
                  </span>
                  <span className="text-sm leading-snug text-muted">
                    <span data-count-word />
                    <br />
                    <span data-count-of />
                  </span>
                </p>
                <button
                  data-replay
                  type="button"
                  className="flex items-center gap-2 rounded-full border border-line px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] transition-colors hover:border-fg"
                >
                  <svg viewBox="0 0 12 12" className="size-2.5" fill="currentColor" aria-hidden>
                    <path d="M2 1v10l9-5z" />
                  </svg>
                  Replay
                </button>
              </div>

              <input
                data-slider
                type="range"
                min={first}
                max={NOW}
                step={1 / 12}
                defaultValue={NOW}
                aria-label="Year"
                className={`mt-5 ${styles.slider}`}
              />
              <div className="flex justify-between font-mono text-xs text-muted" aria-hidden>
                <span>{first}</span>
                <span>Now</span>
              </div>

              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs uppercase tracking-[0.12em] text-muted">
                {tracks
                  .filter((track) => shown.some((role) => role.track === track.id))
                  .map((track) => (
                    <li key={track.id} className={`flex items-center gap-2 ${styles[track.id]}`}>
                      <span className={styles.swatch} />
                      {experience.tracks[track.id]}
                    </li>
                  ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-6">
          <ol className="border-b border-line">
            {rings.map((ring, index) => {
              const { role } = ring;
              if (!underTab(role, tab) || (!whole && !shownFirst.has(role.id))) return null;
              return (
                <li
                  key={role.id}
                  data-row
                  data-key={index}
                  data-state={stateAt(ring, NOW)}
                  className={`grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2 border-t border-line py-6 ${styles.row} ${styles[role.track]}`}
                >
                  <p className="flex items-center gap-2 self-start pt-1.5 font-mono text-xs text-muted">
                    <span className={styles.swatch} />
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">{period(role)}</p>
                      <p className={styles.chip}>
                        {chipText(ring, stateAt(ring, NOW))}
                      </p>
                    </div>
                    <p className={`mt-2 text-xl font-semibold tracking-tight ${styles.title}`}>{role.title}</p>
                    <p className="mt-1 text-muted">{role.org}</p>
                    {!!role.steps?.length && (
                      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                        {role.steps.map((step, at) => (
                          <span key={at} className="flex items-center gap-2">
                            {at > 0 && <span aria-hidden>→</span>}
                            <span className={at === role.steps!.length - 1 ? "font-semibold text-accent" : ""}>
                              {step}
                            </span>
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
                          className="inline-flex items-center gap-1.5 border-b border-accent pb-0.5 text-sm font-semibold transition-colors hover:text-accent"
                        >
                          {role.link.label}
                          <span aria-hidden>↗</span>
                        </a>
                      </p>
                    )}
                    {!!role.marks?.length && (
                      <p className="mt-4 flex flex-wrap items-center gap-2" aria-hidden>
                        {role.marks.map((mark, at) => (
                          <span
                            key={at}
                            data-kind={mark.kind}
                            className={styles.festival}
                          >
                            {mark.label}
                          </span>
                        ))}
                        <span className="ml-1 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                          Solid: lead or deputy · Outline: supervised
                        </span>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {/* Under the list, in the middle, where "Show all projects" is under its pile:
              every such button sits under what it opens. */}
          {!whole && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setAll(true)}
                className="btn btn-line inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
              >
                See all {shown.length} roles
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
