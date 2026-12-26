import { useState, type FormEvent } from "react";
import { FolderPlus, Lock, Plus, Trash2 } from "lucide-react";
import { s } from "./strings";
import { Chip, Dialog, IconButton, TabRow } from "./ui";
import type { Media } from "./useMedia";
import { ALL_FOLDERS, type MediaFilter } from "./useMediaFilter";

const t = s.media;
const f = t.folder;

const count = "font-mono text-xs font-medium opacity-60";

/** The folders as one row of tabs, which scrolls sideways when they do not fit. */
export function FolderTabs({ filter, className }: { filter: MediaFilter; className?: string }) {
  return (
    <TabRow label={f.list} className={className}>
      {[{ key: ALL_FOLDERS, name: t.all, count: filter.total }, ...filter.folders].map((folder) => (
        <Chip key={folder.key} small on={filter.folder === folder.key} onClick={() => filter.setFolder(folder.key)}>
          {folder.name}
          <span className={`ml-1.5 ${count}`}>{folder.count}</span>
        </Chip>
      ))}
    </TabRow>
  );
}

/** Whether a name is already a folder's, whatever the capitals. `except` is the folder being renamed. */
const taken = (media: Media, name: string, except?: string) =>
  media.folders.some((folder) => folder.key !== except && folder.name.trim().toLowerCase() === name.trim().toLowerCase());

/** A field and a button that make a folder. `onAdded` is told its key. */
export function NewFolder({ media, onAdded, compact }: { media: Media; onAdded?: (key: string) => void; compact?: boolean }) {
  const [open, setOpen] = useState(!compact);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // Inside the form of an editor: this one must not save that one.
    event.stopPropagation();
    const label = name.trim();
    if (!label) return setError(f.errors.name);
    if (taken(media, label)) return setError(f.errors.taken);
    setBusy(true);
    try {
      const folder = await media.addFolder(label);
      setName("");
      setError("");
      if (compact) setOpen(false);
      onAdded?.(folder.key);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : f.errors.failed);
    }
    setBusy(false);
  };

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-accent -outline-offset-2 hover:bg-fg/8 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <FolderPlus className="size-4 shrink-0" aria-hidden />
        {f.new}
      </button>
    );

  return (
    <form onSubmit={submit} noValidate>
      <div className={compact ? "space-y-2" : "flex gap-2"}>
        <input
          autoFocus={compact}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          aria-label={f.name}
          aria-invalid={!!error}
          placeholder={f.newExample}
          maxLength={60}
          className="control-input"
        />
        <button
          type="submit"
          disabled={busy}
          className={`btn btn-line inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60 ${
            compact ? "w-full" : ""
          }`}
        >
          <Plus className="size-4" aria-hidden />
          {f.add}
        </button>
      </div>
      <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)] empty:hidden">
        {error}
      </p>
    </form>
  );
}

/** The folders down the side of the picker: which one is open, and so where an upload goes. */
export function FolderSide({ filter, media }: { filter: MediaFilter; media: Media }) {
  return (
    <nav aria-label={f.list} className="flex h-full flex-col">
      <p className="px-3 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-muted">{f.list}</p>
      <ul className="quiet-scroll mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {[{ key: ALL_FOLDERS, name: t.all, count: filter.total }, ...filter.folders].map((folder) => {
          const on = filter.folder === folder.key;
          return (
            <li key={folder.key}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => filter.setFolder(folder.key)}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  on ? "bg-fg font-semibold text-bg" : "font-medium hover:bg-fg/8"
                }`}
              >
                <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                <span className={count}>{folder.count}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 border-t border-line pt-2">
        <NewFolder media={media} compact onAdded={filter.setFolder} />
      </div>
    </nav>
  );
}

/** One folder of the window below: its name to change, how much it holds, and its delete. */
function FolderLine({ media, filter, folderKey }: { media: Media; filter: MediaFilter; folderKey: string }) {
  const folder = filter.folders.find((entry) => entry.key === folderKey)!;
  const [name, setName] = useState(folder.name);
  const [error, setError] = useState("");

  const save = async () => {
    const label = name.trim();
    if (label === folder.name) return setName(label);
    if (!label) return setError(f.errors.name);
    if (taken(media, label, folder.key)) return setError(f.errors.taken);
    try {
      await media.renameFolder(folder.key, label);
      setName(label);
      setError("");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : f.errors.failed);
    }
  };

  const remove = async () => {
    try {
      await media.removeFolder(folder.key);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : f.errors.failed);
    }
  };

  const why = folder.fixed ? f.fixed : folder.count ? f.notEmpty : "";
  return (
    <li>
      <div className="flex items-center gap-2">
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          onBlur={() => void save()}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          aria-label={f.rename(folder.name)}
          aria-invalid={!!error}
          maxLength={60}
          className="control-input"
        />
        {folder.fixed ? (
          <span title={f.fixed} className="grid size-9 shrink-0 place-items-center text-muted">
            <Lock className="size-4" aria-label={f.fixed} />
          </span>
        ) : (
          <IconButton
            label={why || f.remove(folder.name)}
            disabled={!!why}
            onClick={() => void remove()}
            className="hover:text-[var(--danger)] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-inherit"
          >
            <Trash2 className="size-[1.125rem]" aria-hidden />
          </IconButton>
        )}
      </div>
      <p className="mt-1 px-1 text-xs text-muted">
        {f.count(folder.count)}
        {folder.fixed && ` · ${f.builtIn}`}
      </p>
      <p role="alert" className="mt-1 px-1 text-sm font-medium text-[var(--danger)] empty:hidden">
        {error}
      </p>
    </li>
  );
}

/** The window where folders are renamed, added and deleted. */
export function FoldersDialog({ media, filter, onClose }: { media: Media; filter: MediaFilter; onClose: () => void }) {
  return (
    <Dialog
      title={f.title}
      onClose={onClose}
      actions={
        <button type="button" onClick={onClose} className="btn btn-solid rounded-full px-5 py-2.5 text-sm font-semibold">
          {f.done}
        </button>
      }
    >
      <p className="text-sm">{f.about}</p>
      <ul className="quiet-scroll -mr-2 mt-4 max-h-[45dvh] space-y-3 overflow-y-auto pr-2 text-fg">
        {filter.folders.map((folder) => (
          <FolderLine key={folder.key} media={media} filter={filter} folderKey={folder.key} />
        ))}
      </ul>
      <div className="mt-4 border-t border-line pt-4 text-fg">
        <NewFolder media={media} />
      </div>
    </Dialog>
  );
}
