import { useEffect, useRef } from "react";
import { toolCount } from "@/content/parts";
import { useContent, type SiteContent } from "@/content/store";
import { whileVisible } from "@/lib/reach";

type Tool = SiteContent["toolkit"]["tools"][number]["items"][number];

/** "Dynamic Yield" -> "DY", "CapCut" -> "Ca": what a tool without a logo shows instead. */
const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).replace(/^./, (c) => c.toUpperCase());
};

const kicker ="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent";

/**
 * The tools as two lines of round tiles that move sideways for ever, like the brands strip:
 * every tool one after the other, with no group names between them (the groups still order
 * the tools and are what the dashboard edits). The lines stop under the mouse and follow the strip speed
 * of Effects (index.css, [data-strip]): set to "still" they wrap and stand.
 * Exported for the "Big type" look (looks/skills.tsx), which keeps this strip as it is.
 */
export function ToolStrip({ tools }: { tools: Tool[] }) {
  // The lines stand still until they are on screen, and stop again once they have left it.
  const strips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strips.current;
    if (!el) return;
    return whileVisible(el, (visible) => {
      el.dataset.run = String(visible);
    });
  }, []);

  // Two lines when there are tools enough for both: the first half over the second.
  const half = tools.length >= 8 ? Math.ceil(tools.length / 2) : tools.length;
  const rows = [tools.slice(0, half), tools.slice(half)].filter((row) => row.length);
  const list =
    "flex shrink-0 items-center gap-3 pr-3 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:pr-0";
  const tiles = (row: Tool[]) =>
    row.map((tool) => (
      <li
        key={tool.id}
        className="glass-lite flex shrink-0 items-center gap-3 rounded-full py-2 pl-2 pr-5 text-lg font-semibold tracking-tight"
      >
        {/* Always a white disc: logos keep their own colours in the dark and the light theme. */}
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white ring-1 ring-black/10">
          {tool.logo ? (
            <img src={tool.logo} alt="" loading="lazy" decoding="async" className="size-5 object-contain" />
          ) : (
            <span className="text-xs font-bold leading-none text-[#0c1d3a]" aria-hidden>
              {initials(tool.name)}
            </span>
          )}
        </span>
        <span className="whitespace-nowrap">{tool.name}</span>
      </li>
    ));

  return (
    // Out of the column, across the whole screen, as the brands strip is. The edges fade
    // out, so tiles do not pop in and out at the sides. The room under the tiles is for
    // their shadows and is taken back, so the section ends where the tiles do.
    <div
      ref={strips}
      data-run="false"
      className="strip strip-tiles group mx-[calc(50%-50vw)] -mb-4 mt-8 grid gap-3 overflow-hidden py-4 motion-safe:[mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)] motion-reduce:px-4"
    >
      {rows.map((row, index) => (
        <div
          key={index}
          className={`strip-row flex w-max hover:[animation-play-state:paused] group-data-[run=false]:[animation-play-state:paused] motion-reduce:w-auto ${
            index % 2 ? "motion-safe:animate-[marquee_70s_linear_infinite_reverse]" : "motion-safe:animate-[marquee_70s_linear_infinite]"
          }`}
        >
          {/* One real list, then copies that only fill the line: a short line would otherwise
              leave a gap on a wide screen before it comes round again. Four in all, so that
              moving by half the width still lands on an identical picture. */}
          <ul className={list}>{tiles(row)}</ul>
          {[1, 2, 3].map((copy) => (
            <ul key={copy} className={`${list} motion-reduce:hidden`} aria-hidden>
              {tiles(row)}
            </ul>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Toolkit() {
  const { toolkit } = useContent();
  const skills = toolkit.skills.filter((group) => !group.hidden);
  const tools = toolkit.tools.filter((group) => !group.hidden);

  return (
    <section id="skills" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <p className={kicker}>{toolkit.kicker}</p>
        <h2 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
          {toolkit.headline}
        </h2>

        {skills.length > 0 && (
          <>
            <h3 className={`mt-14 md:mt-20 ${kicker}`}>Skills</h3>
            <dl className="mt-6 divide-y divide-line border-y border-line">
              {skills.map((group) => (
                <div key={group.id} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-12 md:py-7">
                  <dt className="text-xl font-semibold tracking-tight md:col-span-4">{group.title}</dt>
                  <dd className="md:col-span-8">
                    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-lg text-muted">
                      {group.items.map((item, index) => (
                        // The dot belongs to the item before it, so a wrapped line never starts with one.
                        <li
                          key={index}
                          className="whitespace-nowrap not-last:after:ml-5 not-last:after:text-fg/30 not-last:after:content-['·']"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}

        {tools.length > 0 && (
          <>
            <h3 className={`mt-16 flex items-baseline gap-3 md:mt-24 ${kicker}`}>
              Tools
              <span className="font-medium text-muted">{toolCount(toolkit)}</span>
            </h3>
            <ToolStrip tools={tools.flatMap((group) => group.items)} />
          </>
        )}
      </div>
    </section>
  );
}
