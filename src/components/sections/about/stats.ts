import { STAT_IDS, statShown, toolCount, type StatId } from "@/content/parts";
import { useContent } from "@/content/store";

const THIS_YEAR = new Date().getFullYear();

/** One number of About as it is drawn: what stands before the figure, the figure, what stands after, and its line. */
export interface Stat {
  id: StatId;
  before: string;
  /** null when what was typed in the number's place has no number in it: `before` is then all of it. */
  number: number | null;
  after: string;
  label: string;
}

/**
 * The numbers of About that show, in their order. Every look of the section reads them
 * here, so they follow the same rules whichever look is worn.
 */
export function useStats(): Stat[] {
  const { about, work, clients, toolkit } = useContent();
  // Every number is counted: add a project, a brand or a tool and it follows.
  const counted: Record<StatId, number> = {
    years: about.careerStartYear >= 1950 ? Math.max(0, THIS_YEAR - about.careerStartYear) : 0,
    projects: work.projects.filter((project) => !project.hidden).length,
    brands: clients.filter((client) => !client.hidden).length,
    tools: toolCount(toolkit),
  };
  // Unless one was typed in its place ("+20"): then that is what shows.
  return STAT_IDS.filter((id) => !about.stats[id].hidden).map((id) => ({
    id,
    ...statShown(about.stats[id].value, counted[id]),
    label: about.stats[id].label,
  }));
}
