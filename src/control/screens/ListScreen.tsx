import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff, GripVertical, Pencil, Plus, Star, Trash2, Undo2, X } from "lucide-react";
import PictureTools from "../PictureTools";
import { s } from "../strings";
import { Chip, Field, IconButton, Kicker, SearchBox, Switch } from "../ui";
import { useSortable } from "../useSortable";

const t = s.list;

/** What every item of an editable list can carry. */
interface Item {
  id: string;
  hidden?: boolean;
  featured?: boolean;
  /** A placeholder the site marks "Sample". Editing it makes it real. */
  sample?: boolean;
}

/** The names of an item's text fields. */
type TextKey<T> = { [K in keyof T]-?: T[K] extends string | undefined ? K : never }[keyof T] & string;

/** One field of the form that edits an item. */
export interface FieldDef<T> {
  key: TextKey<T>;
  label: string;
  hint?: string;
  example?: string;
  /** A single line (the default), a few lines, or the address of a picture, shown under the field. */
  kind?: "line" | "text" | "picture";
  /**
   * Ready answers, shown as choices to press. With them the field is typed in only after
   * "Other" is pressed (`other` is that choice's name).
   */
  choices?: { value: string; label: string }[];
  other?: string;
  required?: boolean;
  /** Returns what is wrong with a value that is not empty, or nothing. */
  check?: (value: string) => string | undefined;
}

/** The words of one list screen. */
export interface ListWords {
  title: string;
  /** One, and many: "course", "courses". */
  noun: readonly [string, string];
  add: string;
  newTitle: string;
  editTitle: string;
  remove: string;
  /** A line under the heading on how the list shows on the site. */
  note?: string;
  /** The line over the heading, where it is not "Content". */
  kicker?: string;
}

type Values = Record<string, string>;

const read = (item: object | null, key: string) => (item ? ((item as Values)[key] ?? "") : "");

/** The side panel that edits one item, or a new one. */
function ItemEditor<T extends Item>({
  words,
  fields,
  item,
  canStar,
  onSave,
  onDelete,
  onClose,
}: {
  words: ListWords;
  fields: FieldDef<T>[];
  /** The item being edited, or nothing for a new one. */
  item: T | null;
  canStar: boolean;
  onSave: (values: Values, flags: { featured: boolean; hidden: boolean }) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const headingId = useId();
  const [values, setValues] = useState<Values>(() =>
    Object.fromEntries(fields.map((field) => [field.key, read(item, field.key)])),
  );
  const [featured, setFeatured] = useState(!!item?.featured);
  const [hidden, setHidden] = useState(!!item?.hidden);
  const [tried, setTried] = useState(false);
  // The picture address that failed to load, so the message goes once the address changes.
  const [broken, setBroken] = useState("");
  // The fields with ready answers that are being typed in instead: "Other" was pressed, or
  // the item already holds an answer that is not one of the choices.
  const [typed, setTyped] = useState<string[]>(() =>
    fields
      .filter((field) => {
        const value = read(item, field.key);
        return field.choices && value && !field.choices.some((choice) => choice.value === value);
      })
      .map((field) => field.key),
  );

  const dirty =
    fields.some((field) => values[field.key] !== read(item, field.key)) ||
    featured !== !!item?.featured ||
    hidden !== !!item?.hidden;

  const problem = (field: FieldDef<T>) => {
    const value = values[field.key].trim();
    if (!value) return field.required ? t.required : undefined;
    return field.check?.(value);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (fields.some(problem)) return;
    onSave(values, { featured, hidden });
  };

  // Escape closes the panel, unless that would throw away something typed.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !dirty && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, onClose]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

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
            {item ? words.editTitle : words.newTitle}
          </h2>
          <IconButton label={s.close} onClick={onClose} className="-mr-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
          {item?.sample && <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">{t.sampleEdit}</p>}

          {fields.map((field, index) => {
            const value = values[field.key];
            const set = (next: string) => setValues((now) => ({ ...now, [field.key]: next }));
            const address = value.trim();
            const open = typed.includes(field.key);
            return (
              <Field key={field.key} label={field.label} hint={field.hint} error={tried ? problem(field) : undefined}>
                {({ id, describedBy, invalid }) =>
                  field.choices ? (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {field.choices.map((choice) => (
                          <Chip
                            key={choice.value}
                            on={!open && value === choice.value}
                            onClick={() => {
                              setTyped((now) => now.filter((key) => key !== field.key));
                              set(choice.value);
                            }}
                          >
                            {choice.label}
                          </Chip>
                        ))}
                        <Chip
                          on={open}
                          onClick={() => {
                            if (open) return;
                            setTyped((now) => [...now, field.key]);
                            set("");
                          }}
                        >
                          {field.other ?? t.other}
                        </Chip>
                      </div>
                      {/* Only once "Other" is chosen: the choices above need no typing. */}
                      {open && (
                        <input
                          id={id}
                          autoFocus
                          value={value}
                          onChange={(event) => set(event.target.value)}
                          placeholder={field.example}
                          aria-invalid={invalid}
                          aria-describedby={describedBy}
                          className="control-input mt-3 animate-[control-rise_0.25s_ease-out]"
                        />
                      )}
                    </>
                  ) : field.kind === "text" ? (
                    <textarea
                      id={id}
                      rows={4}
                      autoFocus={index === 0}
                      value={value}
                      onChange={(event) => set(event.target.value)}
                      placeholder={field.example}
                      aria-invalid={invalid}
                      aria-describedby={describedBy}
                      className="control-input resize-y"
                    />
                  ) : (
                    <>
                      <input
                        id={id}
                        autoFocus={index === 0}
                        inputMode={field.kind === "picture" ? "url" : undefined}
                        value={value}
                        onChange={(event) => set(event.target.value)}
                        placeholder={field.example}
                        aria-invalid={invalid}
                        aria-describedby={describedBy}
                        className="control-input"
                      />
                      {field.kind === "picture" && <PictureTools onPick={set} />}
                      {field.kind === "picture" &&
                        address &&
                        (broken === address ? (
                          <p className="mt-2 text-sm font-medium text-[var(--danger)]">{t.pictureBroken}</p>
                        ) : (
                          <img
                            src={address}
                            alt=""
                            onError={() => setBroken(address)}
                            className="mt-3 h-16 w-auto max-w-full rounded-xl border border-line bg-white object-contain p-2"
                          />
                        ))}
                    </>
                  )
                }
              </Field>
            );
          })}

          <div className="space-y-4 rounded-2xl border border-line p-4">
            {canStar && <Switch label={t.starred} hint={t.starredHint} checked={featured} onChange={setFeatured} />}
            <Switch label={t.hidden} hint={t.hiddenHint} checked={hidden} onChange={setHidden} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 sm:px-7">
          {item && (
            <button
              type="button"
              onClick={onDelete}
              className="rounded-full px-3 py-2 text-sm font-medium text-[var(--danger)] underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {words.remove}
            </button>
          )}
          <button type="button" onClick={onClose} className="btn btn-line ml-auto rounded-full px-5 py-2.5 text-sm font-semibold">
            {t.cancel}
          </button>
          <button type="submit" className="btn btn-solid rounded-full px-6 py-2.5 text-sm font-semibold">
            {item ? t.save : words.add}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * One screen for any simple list of the site: add, edit, reorder, hide and delete its
 * items, and star them where the section has a "See all" button.
 */
export default function ListScreen<T extends Item>({
  words,
  items,
  onChange,
  fields = [],
  primary,
  secondary,
  picture,
  onWhite,
  star,
  addAt = "end",
  idPrefix,
  children,
  lead,
  editor,
  searchText,
  embedded,
}: {
  /** The list is one panel of another screen: it takes a panel's heading in place of the screen's. */
  embedded?: boolean;
  /** More of the same screen, drawn under the list. */
  children?: ReactNode;
  /** Drawn between the heading and the list: what the list is part of. */
  lead?: ReactNode;
  words: ListWords;
  items: T[];
  onChange: (edit: (list: T[]) => T[]) => void;
  /** The fields of the form that edits an item. Left out when the screen brings its own form (`editor`). */
  fields?: FieldDef<T>[];
  /**
   * A form of the screen's own, for an item the plain fields cannot hold (choices that
   * open other fields, lists inside the item). It gets the item, or nothing for a new one,
   * and answers with the whole item to keep; a new one is given its id here.
   */
  editor?: (props: { item: T | null; onSave: (next: T) => void; onDelete: () => void; onClose: () => void }) => ReactNode;
  /** With a form of its own: the text of an item that the search looks in. */
  searchText?: (item: T) => string;
  /** The line that names an item in its row, and the smaller line under it. */
  primary: (item: T) => string;
  secondary?: (item: T) => string;
  /** The address of a small picture for the row, if the item has one. */
  picture?: (item: T) => string | undefined;
  /** Logos are shown on white, as the site shows them. */
  onWhite?: boolean;
  /** For a section with "See all": the rule in words, and what shows before the button. */
  star?: { rule: string; shownFirst: (visible: T[]) => T[] };
  /** Where a new item lands. */
  addAt?: "start" | "end";
  idPrefix: string;
}) {
  const [query, setQuery] = useState("");
  // The item open in the editor; `null` inside means a new one.
  const [editing, setEditing] = useState<{ item: T | null } | null>(null);
  const [deleted, setDeleted] = useState<{ item: T; index: number } | null>(null);

  const listed = useMemo(() => {
    const words = query.trim().toLowerCase();
    if (!words) return items;
    return items.filter((item) =>
      searchText
        ? searchText(item).toLowerCase().includes(words)
        : fields.some((field) => read(item, field.key).toLowerCase().includes(words)),
    );
  }, [items, fields, searchText, query]);

  const onSite = useMemo(() => items.filter((item) => !item.hidden), [items]);
  const first = useMemo(
    () => new Set((star ? star.shownFirst(onSite) : onSite).map((item) => item.id)),
    [star, onSite],
  );

  const patch = (id: string, change: Partial<Item>) =>
    onChange((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const sortable = useSortable((id, to) =>
    onChange((list) => {
      const from = list.findIndex((item) => item.id === id);
      if (from < 0 || from === to) return list;
      const next = [...list];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    }),
  );

  const save = (values: Values, flags: { featured: boolean; hidden: boolean }) => {
    const before = editing?.item ?? null;
    const changed = fields.some((field) => values[field.key] !== read(before, field.key));
    const next = {
      ...(before ?? { id: `${idPrefix}-${Date.now().toString(36)}` }),
      ...Object.fromEntries(fields.map((field) => [field.key, values[field.key].trim() || undefined])),
      featured: flags.featured || undefined,
      hidden: flags.hidden || undefined,
      // A placeholder that was rewritten is real from now on.
      sample: changed ? undefined : before?.sample,
    } as T;
    if (before) onChange((list) => list.map((item) => (item.id === before.id ? next : item)));
    else onChange((list) => (addAt === "start" ? [next, ...list] : [...list, next]));
    setEditing(null);
  };

  /** Keeps an item that the screen's own form built. */
  const keep = (built: T) => {
    const before = editing?.item ?? null;
    const next = { ...built, id: before?.id ?? `${idPrefix}-${Date.now().toString(36)}` };
    if (before) onChange((list) => list.map((item) => (item.id === before.id ? next : item)));
    else onChange((list) => (addAt === "start" ? [next, ...list] : [...list, next]));
    setEditing(null);
  };

  const remove = (id: string) => {
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return;
    setDeleted({ item: items[index], index });
    onChange((list) => list.filter((item) => item.id !== id));
    setEditing(null);
  };

  const undo = () => {
    if (!deleted) return;
    onChange((list) => [...list.slice(0, deleted.index), deleted.item, ...list.slice(deleted.index)]);
    setDeleted(null);
  };

  // The way back from a delete stays for a few seconds.
  useEffect(() => {
    if (!deleted) return;
    const timer = window.setTimeout(() => setDeleted(null), 9000);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  const hiddenCount = items.length - onSite.length;
  const starred = items.filter((item) => item.featured).length;
  const canDrag = !query.trim();
  const noun = (count: number) => words.noun[count === 1 ? 0 : 1];

  const counts = [
    `${items.length} ${noun(items.length)}`,
    ...(star ? [t.starredCount(starred)] : []),
    ...(hiddenCount ? [t.hiddenCount(hiddenCount)] : []),
  ].join(" · ");

  return (
    <div>
      {embedded ? (
        // Inside another screen's panel: the panel's heading, and a quieter button.
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">{words.title}</h2>
            <p className="mt-1 text-sm text-muted">{counts}</p>
          </div>
          <button
            type="button"
            onClick={() => setEditing({ item: null })}
            className="btn btn-line inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Plus className="size-4" aria-hidden />
            {words.add}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <Kicker>{words.kicker ?? t.kicker}</Kicker>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{words.title}</h1>
            <p className="mt-3 text-muted">{counts}</p>
          </div>
          <button
            type="button"
            onClick={() => setEditing({ item: null })}
            className="btn btn-solid inline-flex items-center gap-2 rounded-full py-3 pl-4 pr-6 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Plus className="size-5" aria-hidden />
            {words.add}
          </button>
        </div>
      )}

      {lead}

      {/* Inside a panel a note is one quiet line: a box in a box would be too much. */}
      {words.note && embedded && !star && <p className="mt-3 text-sm leading-relaxed text-muted">{words.note}</p>}
      {(star || (words.note && !embedded)) && (
        <div className={`${lead ? "mt-4" : "mt-8"} rounded-2xl border border-line bg-surface/50 p-4 sm:p-5`}>
          {star ? (
            <>
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Star className="size-4 fill-[var(--brand-yellow)] text-[var(--brand-yellow)]" aria-hidden />
                {t.ruleTitle}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{star.rule}</p>
              <p className="mt-1.5 text-sm font-medium" aria-live="polite">
                {t.view(first.size, onSite.length - first.size)}
              </p>
            </>
          ) : (
            <p className="text-sm leading-relaxed text-muted">{words.note}</p>
          )}
        </div>
      )}

      {/* There whenever the list has more than one item, so it sits in the same place on every screen. */}
      {items.length > 1 && <SearchBox value={query} onChange={setQuery} label={t.search} className="mt-6" />}
      {!canDrag && <p className="mt-3 text-sm text-muted">{t.noDrag}</p>}

      <ul ref={sortable.listRef} className="mt-4 space-y-2">
        {listed.map((item) => {
          const lifted = sortable.dragging === item.id;
          const name = primary(item);
          const src = picture?.(item);
          const tag = item.hidden ? t.hidden : star ? (first.has(item.id) ? t.first : t.behind) : null;
          return (
            <li
              key={item.id}
              data-row={item.id}
              className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border bg-surface/50 p-2.5 transition-[box-shadow,border-color,opacity] sm:flex-nowrap sm:gap-x-4 sm:p-3 ${
                lifted ? "relative z-10 border-accent shadow-2xl" : "border-line"
              } ${item.hidden ? "opacity-60" : ""}`}
            >
              {canDrag && (
                <button
                  type="button"
                  aria-label={t.drag(name)}
                  title={t.drag(name)}
                  {...sortable.handle(item.id)}
                  className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                    lifted ? "cursor-grabbing" : "cursor-grab"
                  }`}
                >
                  <GripVertical className="size-5" aria-hidden />
                </button>
              )}

              {src && (
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className={`h-11 w-16 shrink-0 rounded-lg border border-line object-contain p-1 ${onWhite ? "bg-white" : "bg-surface"}`}
                />
              )}

              <div className="min-w-0 flex-1 basis-40">
                <p className="line-clamp-2 text-lg font-bold leading-tight tracking-tight">{name}</p>
                {secondary && <p className="mt-0.5 truncate text-sm text-muted">{secondary(item)}</p>}
              </div>

              {item.sample && (
                <span className="shrink-0 rounded-full bg-[var(--brand-yellow)] px-2.5 py-1 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--brand-navy)]">
                  {t.sample}
                </span>
              )}
              {tag && (
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] ${
                    tag === t.first ? "border-accent text-accent" : "border-line text-muted"
                  } ${item.hidden ? "border-dashed" : ""}`}
                >
                  {tag}
                </span>
              )}

              <div className="ml-auto flex shrink-0 items-center">
                {star && (
                  <IconButton
                    label={item.featured ? t.unstar : t.star}
                    aria-pressed={!!item.featured}
                    onClick={() => patch(item.id, { featured: item.featured ? undefined : true })}
                  >
                    <Star
                      className={`size-[1.125rem] ${
                        item.featured ? "fill-[var(--brand-yellow)] text-[var(--brand-yellow)]" : "text-muted"
                      }`}
                      aria-hidden
                    />
                  </IconButton>
                )}
                <IconButton
                  label={item.hidden ? t.show : t.hide}
                  aria-pressed={!!item.hidden}
                  onClick={() => patch(item.id, { hidden: item.hidden ? undefined : true })}
                >
                  {item.hidden ? (
                    <EyeOff className="size-[1.125rem]" aria-hidden />
                  ) : (
                    <Eye className="size-[1.125rem] text-muted" aria-hidden />
                  )}
                </IconButton>
                <IconButton label={`${t.edit}: ${name}`} onClick={() => setEditing({ item })}>
                  <Pencil className="size-[1.125rem]" aria-hidden />
                </IconButton>
                <IconButton label={`${t.remove}: ${name}`} onClick={() => remove(item.id)} className="hover:text-[var(--danger)]">
                  <Trash2 className="size-[1.125rem]" aria-hidden />
                </IconButton>
              </div>
            </li>
          );
        })}
      </ul>
      {!listed.length && (
        <p className={`${embedded ? "mt-4" : "mt-10"} text-center text-muted`}>
          {items.length ? t.none : t.empty(words.noun[1], words.add)}
        </p>
      )}

      {children}

      {editing &&
        editor?.({
          item: editing.item,
          onSave: keep,
          onDelete: () => editing.item && remove(editing.item.id),
          onClose: () => setEditing(null),
        })}
      {editing && !editor && (
        <ItemEditor
          key={editing.item?.id ?? "new"}
          words={words}
          fields={fields}
          item={editing.item}
          canStar={!!star}
          onSave={save}
          onDelete={() => editing.item && remove(editing.item.id)}
          onClose={() => setEditing(null)}
        />
      )}

      {deleted && (
        <div className="control-layer pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
          <p
            role="status"
            className="pointer-events-auto flex animate-[control-rise_0.25s_ease-out] items-center gap-3 rounded-full bg-fg py-2 pl-5 pr-2 text-sm font-medium text-bg shadow-2xl"
          >
            <span className="max-w-[60vw] truncate">{t.removed(primary(deleted.item))}</span>
            <button
              type="button"
              onClick={undo}
              className="inline-flex items-center gap-1.5 rounded-full bg-bg px-3.5 py-1.5 font-semibold text-fg outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Undo2 className="size-4" aria-hidden />
              {t.undo}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
