// The tabs of the Experience section: every role, or the roles put under one tab in the
// dashboard. Every look of the section uses this list, so a tab holds the same roles in all.

import { useMemo, useState } from "react";
import type { ExperienceContent, RoleItem } from "@/content/parts";

/** The tab every role is under. The others are known by the id they have in the content. */
export const ALL = "all";

export const underTab = (role: RoleItem, tab: string) => tab === ALL || !!role.tabs?.includes(tab);

export interface RoleTab {
  id: string;
  label: string;
  count: number;
}

export function useRoleTabs(experience: ExperienceContent, roles: RoleItem[]) {
  const [chosen, pick] = useState(ALL);
  // A tab with no role does not show; it appears by itself once a role is put under it.
  const tabs = useMemo<RoleTab[]>(
    () =>
      [{ id: ALL, label: "All" }, ...experience.tabs]
        .map((tab) => ({ ...tab, count: roles.filter((role) => underTab(role, tab.id)).length }))
        .filter((tab) => tab.count > 0),
    [experience.tabs, roles],
  );
  const open = tabs.find((tab) => tab.id === chosen) ?? tabs[0];
  const tab = open?.id ?? ALL;
  const shown = useMemo(() => roles.filter((role) => underTab(role, tab)), [roles, tab]);
  /** `name` is empty under "All". */
  return { tabs, tab, name: tab === ALL ? "" : open.label, shown, pick };
}
