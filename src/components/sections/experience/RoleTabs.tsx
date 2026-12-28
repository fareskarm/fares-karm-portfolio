import { TabButton } from "@/components/sections/TabButton";
import { centreTab } from "@/components/sections/work/list";
import type { RoleTab } from "./tabs";

/** The row of tabs over the roles. On a phone it is one line that scrolls sideways, out to the edges of the screen. */
export function RoleTabs({ tabs, tab, onPick }: { tabs: RoleTab[]; tab: string; onPick: (next: string) => void }) {
  // "All" alone has nothing to filter.
  if (tabs.length < 2) return null;
  return (
    <div
      role="group"
      aria-label="Filter roles by kind"
      className="relative -mx-4 mt-10 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mt-12 [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((one) => (
        <TabButton
          key={one.id}
          label={one.label}
          count={one.count}
          active={one.id === tab}
          onChoose={(button) => {
            centreTab(button);
            onPick(one.id);
          }}
        />
      ))}
    </div>
  );
}
