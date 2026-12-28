// The tabs over a section of the site (the fields of Work, the kinds of role in Experience),
// as the dashboard edits them: add one, rename it, move it, delete it.

import { useEffect, useState } from "react";
import { GripVertical, Plus, Trash2, Undo2 } from "lucide-react";
import { TextLink } from "./fields";
import { s } from "./strings";
import { IconButton } from "./ui";
import { useSortable } from "./useSortable";

const t = s.tabs;

export interface EditableTab {
  id: string;
  label: string;
  /** How many items are under it. */
  count: number;
}

/** What is wrong with a tab's name, or nothing. "All" is the site's own first tab. */
const wrongName = (name: string, others: string[]) => {
  if (!name) return t.errors.empty;
  const taken = ["all", ...others.map((other) => other.toLowerCase())];
  return taken.includes(name.toLowerCase()) ? t.errors.taken(name) : undefined;
};

export default function TabsPanel({
  tabs,
  noun,
  about,
  onAdd,
  onRename,
  onMove,
  onRemove,
}: {
  tabs: EditableTab[];
  /** What is under a tab, one and many: "role", "roles". */
  noun: readonly [string, string];
  about: string;
  onAdd: (label: string) => void;
  onRename: (id: string, label: string) => void;
  onMove: (id: string, to: number) => void;
  /** Deletes a tab, and gives back the way to undo it. */
  onRemove: (id: string) => () => void;
}) {
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState("");
  const [error, setError] = useState<string>();
  const [deleted, setDeleted] = useState<{ label: string; undo: () => void } | null>(null);
  const sortable = useSortable((id, to) => {
    if (tabs.findIndex((tab) => tab.id === id) !== to) onMove(id, to);
  });

  // The way back from a delete stays for a few seconds, as in the lists.
  useEffect(() => {
    if (!deleted) return;
    const timer = window.setTimeout(() => setDeleted(null), 9000);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  const add = () => {
    const name = fresh.trim();
    const wrong = wrongName(name, tabs.map((tab) => tab.label));
    setError(wrong);
    if (wrong) return;
    onAdd(name);
    setFresh("");
  };

  return (
    <section aria-label={t.title} className="mt-8 rounded-2xl border border-line bg-surface/50 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold">
          {t.title} <span className="ml-1 font-mono text-xs font-medium text-muted">{tabs.length}</span>
        </p>
        <TextLink onClick={() => setOpen(!open)}>{open ? t.done : t.edit}</TextLink>
      </div>
      {!open && <p className="mt-1.5 text-sm leading-relaxed text-muted">{tabs.map((tab) => tab.label).join(" · ") || t.none}</p>}

      {open && (
        <>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{about}</p>
          <ul ref={sortable.listRef} className="mt-4 space-y-2">
            {tabs.map((tab) => {
              const lifted = sortable.dragging === tab.id;
              return (
                <li key={tab.id} data-row={tab.id} className={`flex items-start gap-1 ${lifted ? "relative z-10" : ""}`}>
                  <button
                    type="button"
                    aria-label={s.fields.move(tab.label)}
                    title={s.fields.move(tab.label)}
                    {...sortable.handle(tab.id)}
                    className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                      lifted ? "cursor-grabbing" : "cursor-grab"
                    }`}
                  >
                    <GripVertical className="size-5" aria-hidden />
                  </button>
                  <TabName
                    key={tab.label}
                    tab={tab}
                    lifted={lifted}
                    others={tabs.filter((other) => other.id !== tab.id).map((other) => other.label)}
                    onRename={(label) => onRename(tab.id, label)}
                  />
                  <p className="w-20 shrink-0 pt-3 text-right font-mono text-xs text-muted">
                    {tab.count} {noun[tab.count === 1 ? 0 : 1]}
                  </p>
                  <IconButton
                    label={s.fields.remove(tab.label)}
                    onClick={() => setDeleted({ label: tab.label, undo: onRemove(tab.id) })}
                    className="mt-1 hover:text-[var(--danger)]"
                  >
                    <Trash2 className="size-[1.125rem]" aria-hidden />
                  </IconButton>
                </li>
              );
            })}
          </ul>

          {deleted && (
            <p role="status" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              {t.removed(deleted.label)}
              <button
                type="button"
                onClick={() => {
                  deleted.undo();
                  setDeleted(null);
                }}
                className="inline-flex items-center gap-1.5 font-semibold text-accent outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Undo2 className="size-4" aria-hidden />
                {t.undo}
              </button>
            </p>
          )}

          <form
            className="mt-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
          >
            <input
              aria-label={t.newName}
              aria-invalid={!!error}
              value={fresh}
              placeholder={t.newName}
              onChange={(event) => {
                setFresh(event.target.value);
                setError(undefined);
              }}
              className="control-input min-w-0 flex-1"
            />
            <button
              type="submit"
              className="btn btn-line inline-flex shrink-0 items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Plus className="size-4" aria-hidden />
              {t.add}
            </button>
          </form>
          {error && (
            <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}

/** The name of a tab. It is taken when he leaves the field or presses Enter, so a half-typed name never meets another tab's. */
function TabName({
  tab,
  others,
  lifted,
  onRename,
}: {
  tab: EditableTab;
  others: string[];
  lifted: boolean;
  onRename: (label: string) => void;
}) {
  const [text, setText] = useState(tab.label);
  const name = text.trim();
  const wrong = wrongName(name, others);
  return (
    <div className="min-w-0 flex-1">
      <input
        aria-label={t.name(tab.label)}
        aria-invalid={!!wrong}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        onBlur={() => {
          // A name that cannot be used goes back to the one it had.
          if (wrong) setText(tab.label);
          else if (name !== tab.label) onRename(name);
        }}
        className={`control-input ${lifted ? "!border-accent shadow-2xl" : ""}`}
      />
      {wrong && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
          {wrong}
        </p>
      )}
    </div>
  );
}
