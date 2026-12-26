// The other looks of Skills and tools (content/looks.ts). The one the site was built with,
// "strip", is sections/Toolkit.tsx. Every look draws both parts: the skills in their groups,
// and the tools with their count, each tool's logo on a disc that is always white.

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import Toolkit, { ToolStrip } from "@/components/sections/Toolkit";
import type { LookOf } from "@/content/looks";
import { toolCount } from "@/content/parts";
import { useContent, type SiteContent } from "@/content/store";
import { whileVisible } from "@/lib/reach";
import { column, headline, kicker, section, two } from "./kit";
import styles from "./skills.module.css";

type SkillGroup = SiteContent["toolkit"]["skills"][number];
type ToolGroup = SiteContent["toolkit"]["tools"][number];
type Tool = ToolGroup["items"][number];

/** What every look starts from: the shown groups of both parts, and the words over them. */
function useToolkit() {
  const { toolkit } = useContent();
  return {
    toolkit,
    skills: toolkit.skills.filter((group) => !group.hidden),
    tools: toolkit.tools.filter((group) => !group.hidden),
    count: toolCount(toolkit),
  };
}

/** "Dynamic Yield" -> "DY", "CapCut" -> "Ca": what a tool without a logo shows instead. */
const toolInitials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).replace(/^./, (c) => c.toUpperCase());
};

/** Always a white disc: logos keep their own colours in the dark and the light theme. */
function Disc({ tool, size = "md" }: { tool: Tool; size?: "sm" | "md" | "lg" }) {
  const disc = { sm: "size-7", md: "size-9", lg: "size-12" }[size];
  const mark = { sm: "size-4", md: "size-5", lg: "size-7" }[size];
  const letters = { sm: "text-[0.625rem]", md: "text-xs", lg: "text-sm" }[size];
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-white ring-1 ring-black/10 ${disc}`}>
      {tool.logo ? (
        <img src={tool.logo} alt="" loading="lazy" decoding="async" className={`object-contain ${mark}`} />
      ) : (
        <span className={`font-bold leading-none text-[#0c1d3a] ${letters}`} aria-hidden>
          {toolInitials(tool.name)}
        </span>
      )}
    </span>
  );
}

/** A tool as a pill: its disc, then its name. */
function Pill({ tool }: { tool: Tool }) {
  return (
    <li className="flex items-center gap-2.5 rounded-full border border-line py-1.5 pl-1.5 pr-4 font-medium transition-colors hover:border-accent">
      <Disc tool={tool} />
      {tool.name}
    </li>
  );
}

/** The section around a look: its anchor, its column and the headline over it. */
function Frame({ children }: { children: ReactNode }) {
  const { toolkit } = useContent();
  return (
    <section id="skills" className={section}>
      <div className={column}>
        <p className={kicker}>{toolkit.kicker}</p>
        <h2 className={`${headline} max-w-3xl`}>{toolkit.headline}</h2>
        {children}
      </div>
    </section>
  );
}

/** The small title over a part: "Skills", or "Tools" with how many there are. */
function PartTitle({ children, count, className }: { children: ReactNode; count?: number; className: string }) {
  return (
    <h3 className={`flex items-baseline gap-3 ${kicker} ${className}`}>
      {children}
      {count !== undefined && <span className="font-medium text-muted">{count}</span>}
    </h3>
  );
}

/** The skills as lines parted by hairlines: the group on one side, what is in it on the other. */
function SkillLines({ skills }: { skills: SkillGroup[] }) {
  return (
    <dl className="mt-6 divide-y divide-line border-y border-line">
      {skills.map((group) => (
        <div key={group.id} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-12 md:py-7">
          <dt className="text-xl font-semibold tracking-tight md:col-span-4">{group.title}</dt>
          <dd className="md:col-span-8">
            <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-lg text-muted">
              {group.items.map((item, index) => (
                // The dot belongs to the item before it, so a wrapped line never starts with one.
                <li key={index} className="whitespace-nowrap not-last:after:ml-5 not-last:after:text-fg/30 not-last:after:content-['·']">
                  {item}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * "All lines": skills and tools both as lines parted by hairlines, each group of tools on a
 * line of its own with how many it holds. No cards and nothing that moves.
 */
function AllLines() {
  const { skills, tools, count } = useToolkit();
  return (
    <Frame>
      {skills.length > 0 && (
        <>
          <PartTitle className="mt-14 md:mt-20">Skills</PartTitle>
          <SkillLines skills={skills} />
        </>
      )}
      {tools.length > 0 && (
        <>
          <PartTitle className="mt-16 md:mt-24" count={count}>
            Tools
          </PartTitle>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {tools.map((group) => (
              <div key={group.id} className="grid gap-x-8 gap-y-4 py-6 md:grid-cols-12 md:items-center md:py-7">
                <dt className="flex items-baseline gap-3 text-xl font-semibold tracking-tight md:col-span-4">
                  {group.title}
                  <span className="font-mono text-xs font-medium text-muted">{two(group.items.length)}</span>
                </dt>
                <dd className="md:col-span-8">
                  <ul className="flex flex-wrap gap-2.5">
                    {group.items.map((tool) => (
                      <Pill key={tool.id} tool={tool} />
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Frame>
  );
}

/**
 * "Tool wall": the skills as lines, then every tool in a square of its own with its logo
 * large. The tabs over the wall pick a group, and the tools of the other groups step back
 * without the wall moving.
 */
function Wall() {
  const { skills, tools, count } = useToolkit();
  const [group, setGroup] = useState<string | null>(null);
  // A group that was hidden in the dashboard while it was chosen is no longer a choice.
  const chosen = tools.some((each) => each.id === group) ? group : null;
  const tab = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
      active ? "border-fg bg-fg text-bg" : "border-line hover:border-accent hover:text-accent"
    }`;
  const tabCount = (active: boolean) => `font-mono text-xs font-medium ${active ? "opacity-60" : "text-muted"}`;

  return (
    <Frame>
      {skills.length > 0 && (
        <>
          <PartTitle className="mt-14 md:mt-20">Skills</PartTitle>
          <SkillLines skills={skills} />
        </>
      )}
      {tools.length > 0 && (
        <>
          <PartTitle className="mt-16 md:mt-24" count={count}>
            Tools
          </PartTitle>
          {/* A row of tabs never wraps: it scrolls sideways. */}
          <div className={`${styles.bare} -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6`}>
            <button type="button" aria-pressed={chosen === null} onClick={() => setGroup(null)} className={tab(chosen === null)}>
              All <span className={tabCount(chosen === null)}>{count}</span>
            </button>
            {tools.map((each) => (
              <button
                key={each.id}
                type="button"
                aria-pressed={chosen === each.id}
                onClick={() => setGroup(chosen === each.id ? null : each.id)}
                className={tab(chosen === each.id)}
              >
                {each.title} <span className={tabCount(chosen === each.id)}>{each.items.length}</span>
              </button>
            ))}
          </div>

          <ul className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 md:gap-3 lg:grid-cols-8">
            {tools.flatMap((each) =>
              each.items.map((tool) => (
                <li
                  key={tool.id}
                  data-off={chosen !== null && chosen !== each.id}
                  className={`${styles.tile} glass flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl p-2 text-center`}
                >
                  <Disc tool={tool} size="lg" />
                  <span className="text-[0.8125rem] font-medium leading-tight md:text-sm">{tool.name}</span>
                </li>
              )),
            )}
          </ul>
        </>
      )}
    </Frame>
  );
}

/**
 * "Cards": a glass card for each group of skills, and one for each group of tools. The
 * cards stand apart from each other; inside one, the items are a short list.
 */
function Cards() {
  const { skills, tools, count } = useToolkit();
  const grid = "mt-6 grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3";
  const card = "glass flex flex-col rounded-3xl p-6 md:p-7";
  return (
    <Frame>
      {skills.length > 0 && (
        <>
          <PartTitle className="mt-14 md:mt-20">Skills</PartTitle>
          <ul className={grid}>
            {skills.map((group, index) => (
              <li key={group.id} className={card}>
                <p className="font-mono text-xs text-muted" aria-hidden>
                  {two(index + 1)}
                </p>
                <h4 className="mt-4 text-2xl font-semibold tracking-tight">{group.title}</h4>
                <ul className="mt-5 space-y-2 border-t border-line pt-5 text-muted">
                  {group.items.map((item, at) => (
                    <li key={at} className="flex items-baseline gap-3">
                      <span className="size-1 shrink-0 -translate-y-1 rounded-full bg-accent" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
      {tools.length > 0 && (
        <>
          <PartTitle className="mt-16 md:mt-24" count={count}>
            Tools
          </PartTitle>
          <ul className={grid}>
            {tools.map((group) => (
              <li key={group.id} className={card}>
                <h4 className="flex items-baseline justify-between gap-3 text-xl font-semibold tracking-tight">
                  {group.title}
                  <span className="font-mono text-xs font-medium text-muted">{two(group.items.length)}</span>
                </h4>
                <ul className="mt-5 space-y-3 border-t border-line pt-5">
                  {group.items.map((tool) => (
                    <li key={tool.id} className="flex items-center gap-3 font-medium">
                      <Disc tool={tool} />
                      {tool.name}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
    </Frame>
  );
}

/**
 * "Two columns": the skills down the left, the tools down the right, a hairline between
 * them. On a phone the tools simply follow the skills.
 */
function Split() {
  const { skills, tools, count } = useToolkit();
  const both = skills.length > 0 && tools.length > 0;
  return (
    <Frame>
      <div className={`mt-14 grid gap-y-16 md:mt-20 ${both ? "lg:grid-cols-2" : ""}`}>
        {skills.length > 0 && (
          <div className={both ? "lg:pr-12" : ""}>
            <PartTitle className="">Skills</PartTitle>
            <dl className="mt-6 border-t border-line">
              {skills.map((group) => (
                <div key={group.id} className="border-b border-line py-6">
                  <dt className="text-xl font-semibold tracking-tight">{group.title}</dt>
                  <dd className="mt-2.5 text-lg leading-relaxed text-muted">
                    <ul className="flex flex-wrap gap-x-4 gap-y-0.5">
                      {group.items.map((item, index) => (
                        <li key={index} className="not-last:after:ml-4 not-last:after:text-fg/30 not-last:after:content-['·']">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {tools.length > 0 && (
          <div className={both ? "lg:border-l lg:border-line lg:pl-12" : ""}>
            <PartTitle className="" count={count}>
              Tools
            </PartTitle>
            <dl className="mt-6 border-t border-line">
              {tools.map((group) => (
                <div key={group.id} className="border-b border-line py-6">
                  <dt className="flex items-baseline gap-3 text-xl font-semibold tracking-tight">
                    {group.title}
                    <span className="font-mono text-xs font-medium text-muted">{two(group.items.length)}</span>
                  </dt>
                  <dd className="mt-4">
                    <ul className="flex flex-wrap gap-2.5">
                      {group.items.map((tool) => (
                        <Pill key={tool.id} tool={tool} />
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </Frame>
  );
}

/**
 * The skills as lines of large type that move sideways for ever, each group led by its
 * name. They stop under the mouse and while they are off the screen, and they follow the
 * strip speed of Effects (index.css, [data-strip]): set to "still", or with motion turned
 * down, they wrap and stand.
 */
function SkillType({ skills }: { skills: SkillGroup[] }) {
  const strips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strips.current;
    if (!el) return;
    return whileVisible(el, (visible) => {
      el.dataset.run = String(visible);
    });
  }, []);

  // Up to three lines, each given whole groups in turn, so a group is never cut in two.
  const lines = Math.min(3, skills.length);
  const rows = Array.from({ length: lines }, (_, line) => skills.filter((_group, index) => index % lines === line));
  const list = `${styles.typeList} flex shrink-0 items-center gap-x-7 pr-7 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-2 motion-reduce:pr-0 md:gap-x-10 md:pr-10`;
  const words = (row: SkillGroup[]) =>
    row.flatMap((group) => [
      <li key={group.id} className={`shrink-0 self-center whitespace-nowrap ${kicker}`}>
        {group.title}
      </li>,
      ...group.items.map((item, index) => (
        <li
          key={`${group.id}-${index}`}
          className={`${styles.typeWord} shrink-0 whitespace-nowrap font-display text-4xl font-extrabold leading-tight tracking-tight md:text-6xl lg:text-7xl ${
            index % 2 ? styles.outline : ""
          }`}
        >
          {item}
        </li>
      )),
    ]);

  return (
    // Out of the column, across the whole screen, as the tools strip under it is.
    <div
      ref={strips}
      data-run="false"
      className="strip group mx-[calc(50%-50vw)] mt-8 grid grid-cols-[minmax(0,1fr)] gap-2 overflow-hidden py-4 motion-safe:[mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)] motion-reduce:gap-8 motion-reduce:px-4 md:gap-4"
    >
      {rows.map((row, index) => (
        <div
          key={index}
          // Slower than the tools: these lines are far longer, and the words are to be read.
          className={`strip-row flex w-max hover:[animation-play-state:paused] group-data-[run=false]:[animation-play-state:paused] motion-reduce:w-auto ${
            index % 2 ? "motion-safe:animate-[marquee_110s_linear_infinite_reverse]" : "motion-safe:animate-[marquee_110s_linear_infinite]"
          }`}
        >
          {/* One real list, then copies that only fill the line (see ToolStrip). */}
          <ul className={list}>{words(row)}</ul>
          {[1, 2, 3].map((copy) => (
            <ul key={copy} className={`${list} motion-reduce:hidden`} aria-hidden>
              {words(row)}
            </ul>
          ))}
        </div>
      ))}
    </div>
  );
}

/** "Big type": the skills set large in running lines, with the tools strip under them. */
function BigType() {
  const { skills, tools, count } = useToolkit();
  return (
    <Frame>
      {skills.length > 0 && (
        <>
          <PartTitle className="mt-14 md:mt-20">Skills</PartTitle>
          <SkillType skills={skills} />
        </>
      )}
      {tools.length > 0 && (
        <>
          <PartTitle className="mt-14 md:mt-20" count={count}>
            Tools
          </PartTitle>
          <ToolStrip tools={tools.flatMap((group) => group.items)} />
        </>
      )}
    </Frame>
  );
}

const looks: Record<Exclude<LookOf<"skills">, "strip">, ComponentType> = {
  lines: AllLines,
  wall: Wall,
  cards: Cards,
  split: Split,
  type: BigType,
};

export default function ToolkitLooks({ look }: { look: string }) {
  const Look = (looks as Partial<Record<string, ComponentType>>)[look] ?? Toolkit;
  return <Look />;
}
