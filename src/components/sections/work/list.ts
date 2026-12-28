// What the looks of the Work section share that draws nothing: the list behind the tabs,
// and a few small helpers. The shared pieces that draw are in Head.tsx.

import { useMemo, useState } from "react";
import type { Project } from "@/content/projects";
import { useContent } from "@/content/store";
import { projectsShownFirst } from "@/lib/firstShown";

/** "All", or the name of a field. */
export type Filter = string;

const inFilter = (projects: Project[], filter: Filter) =>
  filter === "All" ? projects : projects.filter((project) => project.categories.includes(filter));

/**
 * What every look of the section shows: the tabs with their counts, the tab that is open,
 * its projects, and the part of them a visitor sees before "Show all".
 */
export function useWorkList() {
  const { work } = useContent();
  const [chosen, setFilter] = useState<Filter>("All");
  const [expanded, setExpanded] = useState(false);

  const visible = useMemo(() => work.projects.filter((project) => !project.hidden), [work.projects]);
  // A field with no projects yet gets no tab; it appears by itself once one is added.
  const tabs = useMemo(
    () =>
      ["All", ...work.categories]
        .map((name) => ({ filter: name, count: inFilter(visible, name).length }))
        .filter((tab) => tab.count > 0),
    [visible, work.categories],
  );
  // A field that has just lost its last project has no tab any more: fall back to All.
  const filter = tabs.some((tab) => tab.filter === chosen) ? chosen : "All";
  const all = useMemo(() => inFilter(visible, filter), [visible, filter]);
  const shown = useMemo(() => (expanded ? all : projectsShownFirst(all)), [all, expanded]);

  return {
    tabs,
    filter,
    all,
    shown,
    /** Opens another tab, folded again to what shows first. */
    pick: (next: Filter) => {
      setFilter(next);
      setExpanded(false);
    },
    showAll: () => setExpanded(true),
  };
}

/** On a phone the tabs scroll sideways: this brings the pressed one to the middle of its row. */
export function centreTab(button: HTMLButtonElement) {
  const row = button.parentElement;
  if (!row) return;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  row.scrollTo({
    left: button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2,
    behavior: reduceMotion ? "instant" : "smooth",
  });
}

/** What a screen reader is told when the tab or the fold changes. */
export const shownNote = (shown: number, all: number, filter: Filter) =>
  `Showing ${shown} of ${all} ${all === 1 ? "project" : "projects"}${filter === "All" ? "" : ` in ${filter}`}`;

/** What the button of a project says, by where the project is shown. */
export const viewLabel = (project: Project) =>
  project.source === "youtube" ? "View on YouTube" : project.source === "behance" ? "View on Behance" : project.action || "View project";
