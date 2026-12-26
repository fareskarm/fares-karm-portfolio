// The pieces every look of the Work section draws the same: its headline with the two
// links, and the buttons of the filter tabs.

import { Arrow } from "@/components/icons";
import { behanceProfile, youtubeChannel } from "@/content/projects";
import type { Filter } from "./list";

/** The section's small line, its headline, and the two links to everything else. */
export function WorkHead() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">Selected work</p>
        <h2 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
          Brands, products and films.
        </h2>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        {[
          { label: "Everything on Behance", href: behanceProfile },
          { label: "Films on YouTube", href: youtubeChannel },
        ].map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-2 border-b border-line pb-1 font-medium transition-colors hover:border-accent hover:text-accent"
          >
            {link.label}
            <Arrow className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        ))}
      </div>
    </div>
  );
}

/** The filter tabs, as the buttons of a row: each field with the number of projects in it. */
export function WorkTabs({
  tabs,
  filter,
  onChoose,
}: {
  tabs: { filter: Filter; count: number }[];
  filter: Filter;
  onChoose: (next: Filter, button: HTMLButtonElement) => void;
}) {
  return tabs.map((tab) => {
    const active = tab.filter === filter;
    return (
      <button
        key={tab.filter}
        type="button"
        aria-pressed={active}
        onClick={(event) => onChoose(tab.filter, event.currentTarget)}
        className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
          active ? "border-fg bg-fg text-bg" : "border-line hover:border-accent hover:text-accent"
        }`}
      >
        {tab.filter}
        <span className={`font-mono text-xs font-medium ${active ? "opacity-60" : "text-muted"}`}>{tab.count}</span>
      </button>
    );
  });
}
