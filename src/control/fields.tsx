// The fields the content screens are made of: a line, a few lines, a picture, a list of
// short lines, a list of links, and the side panel an item of a list is edited in.

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { GripVertical, Plus, Trash2, X } from "lucide-react";
import type { LinkItem } from "@/content/parts";
import PictureTools from "./PictureTools";
import { s } from "./strings";
import { Field, IconButton } from "./ui";
import { useSortable } from "./useSortable";

const t = s.fields;

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Keys for the lines of a TextList. They only have to differ from one another on this page.
let lines = 0;
const lineKey = () => `line-${++lines}`;

/** One line of text. */
export function Line({
  label,
  hint,
  error,
  value,
  example,
  onChange,
  dir,
  inputMode,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  example?: string;
  onChange: (next: string) => void;
  /** "rtl" for a line written in Arabic. */
  dir?: "rtl";
  inputMode?: "url" | "email" | "numeric" | "tel";
}) {
  return (
    <Field label={label} hint={hint} error={error}>
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          dir={dir}
          lang={dir ? "ar" : undefined}
          inputMode={inputMode}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={example}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="control-input"
        />
      )}
    </Field>
  );
}

/** A few lines of text. */
export function Text({
  label,
  hint,
  error,
  value,
  example,
  rows = 4,
  onChange,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  /** Shown in grey while nothing is written. */
  example?: string;
  rows?: number;
  onChange: (next: string) => void;
}) {
  return (
    <Field label={label} hint={hint} error={error}>
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          rows={rows}
          value={value}
          placeholder={example}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="control-input resize-y"
        />
      )}
    </Field>
  );
}

/** A quiet button that reads as a link: "Add a link", "Remove". */
export function TextLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 text-sm font-medium text-accent underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      {children}
    </button>
  );
}

/** The button under a list that adds one more to it. */
export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn btn-line mt-3 inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <Plus className="size-4" aria-hidden />
      {children}
    </button>
  );
}

/** A picture: the one chosen, if there is one, and the two ways to get one. */
export function PictureField({
  label,
  hint,
  error,
  value,
  onChange,
  wide,
  dark,
  shared,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (next: string) => void;
  /** Shown larger, as a wide picture: a cover, a photograph of the film. */
  wide?: boolean;
  /** Read by other services (a link's share card): an upload is kept as JPG. */
  shared?: boolean;
  /** On a dark ground: for a cut-out that is light. */
  dark?: boolean;
}) {
  // The address that failed to load, so the message goes once the address changes.
  const [broken, setBroken] = useState("");
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      {hint && <p className="mt-1 text-sm leading-snug text-muted">{hint}</p>}
      {value ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {broken === value ? (
            <p className="text-sm font-medium text-[var(--danger)]">{t.pictureBroken}</p>
          ) : (
            <img
              src={value}
              alt=""
              onError={() => setBroken(value)}
              className={`rounded-xl border border-line object-contain ${dark ? "bg-[var(--brand-navy)]" : "bg-bg"} ${
                wide ? "aspect-video w-full max-w-xs object-cover" : "h-20 w-auto max-w-40 p-1"
              }`}
            />
          )}
          <TextLink onClick={() => onChange("")}>{t.pictureRemove}</TextLink>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">{t.pictureNone}</p>
      )}
      <PictureTools onPick={onChange} shared={shared} />
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
};

/**
 * A list of short lines (chips, facts, steps) or of paragraphs: type each, drag to
 * reorder, delete, add one more. The site shows them in this order.
 */
export function TextList({
  label,
  hint,
  values,
  onChange,
  one,
  add,
  paragraphs,
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (next: string[]) => void;
  /** What one of them is called: "Chip", "Paragraph". */
  one: string;
  /** The words of the button that adds one. */
  add: string;
  /** Each is a few lines, not one. */
  paragraphs?: boolean;
}) {
  // A key for each line, so a line keeps its field (and the cursor in it) when it moves.
  // Lines changed from outside (another tab, a discarded draft) get fresh keys.
  const [keys, setKeys] = useState(() => values.map(lineKey));
  const ids = keys.length === values.length ? keys : values.map((_, index) => keys[index] ?? lineKey());
  if (ids !== keys) setKeys(ids);
  // The line just added takes the cursor.
  const [fresh, setFresh] = useState("");

  const sortable = useSortable((id, to) => {
    const from = ids.indexOf(id);
    if (from < 0 || from === to) return;
    setKeys(moved(ids, from, to));
    onChange(moved(values, from, to));
  });

  return (
    <div>
      <p className="text-sm font-semibold">
        {label} <span className="ml-1 font-mono text-xs font-medium text-muted">{values.length}</span>
      </p>
      {hint && <p className="mt-1 text-sm leading-snug text-muted">{hint}</p>}
      <ul ref={sortable.listRef} className="mt-3 space-y-2">
        {values.map((value, index) => {
          const id = ids[index];
          const name = `${one} ${index + 1}`;
          const lifted = sortable.dragging === id;
          const set = (next: string) => onChange(values.map((other, at) => (at === index ? next : other)));
          return (
            <li
              key={id}
              data-row={id}
              className={`flex gap-1 rounded-2xl ${paragraphs ? "items-start" : "items-center"} ${lifted ? "relative z-10" : ""}`}
            >
              <button
                type="button"
                aria-label={t.move(name)}
                title={t.move(name)}
                {...sortable.handle(id)}
                className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                  lifted ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <GripVertical className="size-5" aria-hidden />
              </button>
              {paragraphs ? (
                <textarea
                  rows={4}
                  aria-label={name}
                  autoFocus={fresh === id}
                  value={value}
                  onChange={(event) => set(event.target.value)}
                  className={`control-input min-w-0 flex-1 resize-y ${lifted ? "!border-accent shadow-2xl" : ""}`}
                />
              ) : (
                <input
                  aria-label={name}
                  autoFocus={fresh === id}
                  value={value}
                  onChange={(event) => set(event.target.value)}
                  className={`control-input min-w-0 flex-1 ${lifted ? "!border-accent shadow-2xl" : ""}`}
                />
              )}
              <IconButton
                label={t.remove(name)}
                onClick={() => {
                  setKeys(ids.filter((_, at) => at !== index));
                  onChange(values.filter((_, at) => at !== index));
                }}
                className="mt-1 hover:text-[var(--danger)]"
              >
                <Trash2 className="size-[1.125rem]" aria-hidden />
              </IconButton>
            </li>
          );
        })}
      </ul>
      <AddButton
        onClick={() => {
          const id = lineKey();
          setFresh(id);
          setKeys([...ids, id]);
          onChange([...values, ""]);
        }}
      >
        {add}
      </AddButton>
    </div>
  );
}

/** A list of links, each with its words and where it leads: fill, reorder, delete, add. */
export function LinkList({
  label,
  hint,
  links,
  onChange,
  one,
  add,
}: {
  label: string;
  hint?: string;
  links: LinkItem[];
  onChange: (next: LinkItem[]) => void;
  /** What one of them is called: "Link", "Button". */
  one: string;
  add: string;
}) {
  const [fresh, setFresh] = useState("");
  const patch = (id: string, change: Partial<LinkItem>) =>
    onChange(links.map((link) => (link.id === id ? { ...link, ...change } : link)));

  const sortable = useSortable((id, to) => {
    const from = links.findIndex((link) => link.id === id);
    if (from >= 0 && from !== to) onChange(moved(links, from, to));
  });

  return (
    <div>
      <p className="text-sm font-semibold">
        {label} <span className="ml-1 font-mono text-xs font-medium text-muted">{links.length}</span>
      </p>
      {hint && <p className="mt-1 text-sm leading-snug text-muted">{hint}</p>}
      <ul ref={sortable.listRef} className="mt-3 space-y-2">
        {links.map((link, index) => {
          const name = link.label.trim() || `${one} ${index + 1}`;
          const lifted = sortable.dragging === link.id;
          return (
            <li
              key={link.id}
              data-row={link.id}
              className={`flex items-start gap-1 rounded-2xl border bg-surface/50 p-2 transition-[box-shadow,border-color] ${
                lifted ? "relative z-10 border-accent shadow-2xl" : "border-line"
              }`}
            >
              <button
                type="button"
                aria-label={t.move(name)}
                title={t.move(name)}
                {...sortable.handle(link.id)}
                className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                  lifted ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <GripVertical className="size-5" aria-hidden />
              </button>
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <input
                  aria-label={`${name}: ${t.linkWord}`}
                  autoFocus={fresh === link.id}
                  value={link.label}
                  onChange={(event) => patch(link.id, { label: event.target.value })}
                  placeholder={t.linkWord}
                  className="control-input"
                />
                <input
                  aria-label={`${name}: ${t.linkAddress}`}
                  inputMode="url"
                  value={link.href}
                  onChange={(event) => patch(link.id, { href: event.target.value })}
                  placeholder={t.linkAddressExample}
                  className="control-input"
                />
              </div>
              <IconButton
                label={t.remove(name)}
                onClick={() => onChange(links.filter((other) => other.id !== link.id))}
                className="mt-1 hover:text-[var(--danger)]"
              >
                <Trash2 className="size-[1.125rem]" aria-hidden />
              </IconButton>
            </li>
          );
        })}
      </ul>
      <AddButton
        onClick={() => {
          const id = newId("link");
          setFresh(id);
          onChange([...links, { id, label: "", href: "" }]);
        }}
      >
        {add}
      </AddButton>
    </div>
  );
}

/**
 * The panel that opens beside a list to add an item or change one. It holds its own copy
 * until Save: Cancel, the cross and Escape leave the list as it was.
 */
export function EditorPanel({
  title,
  dirty,
  saveLabel,
  removeLabel,
  onSave,
  onDelete,
  onClose,
  children,
}: {
  title: string;
  /** Something was changed: a click outside, or Escape, no longer closes the panel. */
  dirty: boolean;
  saveLabel: string;
  /** With it, the panel offers to delete the item. */
  removeLabel?: string;
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const headingId = useId();

  useEffect(() => {
    // Escape closes the panel, unless that would throw away something typed, or a
    // smaller window over it (the picture picker) is the one to close.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || dirty || event.defaultPrevented) return;
      if (document.querySelectorAll('[role="dialog"]').length > 1) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, onClose]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onSave();
  };

  return (
    <div className="control-layer fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 animate-[control-fade_0.2s_ease-out] bg-black/60"
        onClick={() => !dirty && onClose()}
        aria-hidden
      />
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="relative flex h-full w-full max-w-xl animate-[control-slide_0.3s_cubic-bezier(0.22,1,0.36,1)] flex-col border-l border-line bg-bg"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <h2 id={headingId} className="text-2xl font-extrabold tracking-tight">
            {title}
          </h2>
          <IconButton label={s.close} onClick={onClose} className="-mr-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 sm:px-7">
          {removeLabel && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="rounded-full px-3 py-2 text-sm font-medium text-[var(--danger)] underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {removeLabel}
            </button>
          )}
          <button type="button" onClick={onClose} className="btn btn-line ml-auto rounded-full px-5 py-2.5 text-sm font-semibold">
            {s.list.cancel}
          </button>
          <button type="submit" className="btn btn-solid rounded-full px-6 py-2.5 text-sm font-semibold">
            {saveLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
