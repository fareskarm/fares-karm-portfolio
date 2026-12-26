import { useState } from "react";
import { SearchBox } from "../ui";

/**
 * A list of designs to pick one from: a search box, and each design as a button with its
 * name, a line about it and a small tag. Used where there are too many for a row of chips.
 */
export default function DesignList<Id extends string>({
  ids,
  value,
  onChange,
  names,
  about,
  tag,
  label,
  search: searchLabel,
  none,
}: {
  ids: readonly Id[];
  value: Id;
  onChange: (next: Id) => void;
  names: Record<Id, string>;
  about: Record<Id, string>;
  /** The small line at the foot of each button. */
  tag: (id: Id) => string;
  /** What the list is, for a screen reader. */
  label: string;
  search: string;
  none: string;
}) {
  const [search, setSearch] = useState("");
  const asked = search.trim().toLowerCase();
  const shown = ids.filter((id) => !asked || [names[id], about[id], tag(id)].some((text) => text.toLowerCase().includes(asked)));
  return (
    <div>
      <SearchBox value={search} onChange={setSearch} label={searchLabel} />
      <div role="group" aria-label={label} className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {shown.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={`rounded-2xl border p-4 text-left -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
              value === id ? "border-accent bg-accent/10" : "border-line hover:border-accent"
            }`}
          >
            <span className="block font-semibold">{names[id]}</span>
            <span className="mt-1.5 block text-sm leading-snug text-muted">{about[id]}</span>
            <span className="mt-2.5 block font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em] text-muted">{tag(id)}</span>
          </button>
        ))}
      </div>
      {!shown.length && <p className="mt-4 text-sm text-muted">{none}</p>}
    </div>
  );
}
