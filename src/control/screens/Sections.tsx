import { useEffect, useId, useState } from "react";
import {
  CirclePlay,
  CodeXml,
  Columns2,
  Eye,
  EyeOff,
  Film,
  GalleryHorizontalEnd,
  GripVertical,
  Hash,
  Images,
  LayoutGrid,
  Lock,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  Type,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { firstLook } from "@/content/looks";
import {
  builtInPage,
  emptySection,
  isBuiltInSection,
  SECTION_IDS,
  SECTION_KINDS,
  type CustomSection,
  type PageSection,
  type SectionId,
  type SectionKind,
} from "@/content/page";
import { useDraft } from "../draftContext";
import { sectionChoices, sectionName } from "../sections";
import { s } from "../strings";
import { IconButton, Kicker } from "../ui";
import { useSortable } from "../useSortable";
import SectionEditor from "./SectionEditor";
import SectionLook from "./SectionLook";

const t = s.sections;
const tag = "shrink-0 rounded-full border px-2.5 py-1 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em]";

const icons: Record<SectionKind, LucideIcon> = {
  text: Type,
  split: Columns2,
  cards: LayoutGrid,
  logos: GalleryHorizontalEnd,
  gallery: Images,
  video: CirclePlay,
  numbers: Hash,
  cta: Megaphone,
  code: CodeXml,
};

/** The window that asks what kind of section to add. */
function KindPicker({ onPick, onClose }: { onPick: (kind: SectionKind) => void; onClose: () => void }) {
  const headingId = useId();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="control-layer fixed inset-0 z-[60] grid place-items-center p-4">
      <div className="absolute inset-0 animate-[control-fade_0.2s_ease-out] bg-black/60" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="relative flex max-h-[88dvh] w-full max-w-3xl animate-[control-rise_0.25s_ease-out] flex-col rounded-3xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div>
            <h2 id={headingId} className="text-xl font-extrabold tracking-tight">
              {t.addTitle}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.addNote}</p>
          </div>
          <IconButton label={s.close} onClick={onClose} className="-mr-2 -mt-1">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>
        <ul className="quiet-scroll mt-4 grid gap-2.5 overflow-y-auto px-6 pb-6 sm:grid-cols-2 md:grid-cols-3">
          {SECTION_KINDS.map((kind) => {
            const Icon = icons[kind];
            return (
              <li key={kind}>
                <button
                  type="button"
                  onClick={() => onPick(kind)}
                  className="group flex h-full w-full flex-col rounded-2xl border border-line bg-bg p-4 text-left -outline-offset-2 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Icon className="size-6 text-accent" aria-hidden />
                  <span className="mt-3 text-lg font-bold leading-tight tracking-tight group-hover:text-accent">{t.kinds[kind].name}</span>
                  <span className="mt-1 text-sm leading-snug text-muted">{t.kinds[kind].about}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/**
 * The page from top to bottom: drag a section to move it, hide one, bring it back, and add
 * new ones from a set of ready kinds or from the owner's own code. An added section is
 * filled and changed here, not in the Content menu.
 */
export default function Sections() {
  const { content, change } = useDraft();
  const { sections, links } = content.page;
  const [adding, setAdding] = useState(false);
  // The id of the section open by its pencil: an added one in the editor that fills it, a
  // built-in one in the window that picks its look.
  const [editing, setEditing] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<{ section: PageSection; index: number } | null>(null);

  const edit = (next: (list: PageSection[]) => PageSection[]) =>
    change((now) => ({ ...now, page: { ...now.page, sections: next(now.page.sections) } }));

  const sortable = useSortable((id, to) =>
    edit((list) => {
      const from = list.findIndex((section) => section.id === id);
      if (from < 0 || from === to) return list;
      const moved = [...list];
      moved.splice(to, 0, moved.splice(from, 1)[0]);
      return moved;
    }),
  );

  const add = (kind: SectionKind) => {
    // "Cards", then "Cards 2": a name of its own, so two of a kind can be told apart.
    const base = t.kinds[kind].name;
    const names = new Set(sections.map(sectionName));
    let name = base;
    for (let count = 2; names.has(name); count++) name = `${base} ${count}`;
    const section: PageSection = { id: `custom-${Date.now().toString(36)}`, custom: emptySection(kind, name) };
    // Contact closes the page: a new section goes just above it, or last if Contact is not last.
    edit((list) => (list.at(-1)?.id === "contact" ? [...list.slice(0, -1), section, list.at(-1)!] : [...list, section]));
    setAdding(false);
    setEditing(section.id);
  };

  const remove = (id: string) => {
    const index = sections.findIndex((section) => section.id === id);
    if (index < 0) return;
    setDeleted({ section: sections[index], index });
    edit((list) => list.filter((section) => section.id !== id));
  };
  const undo = () => {
    if (!deleted) return;
    edit((list) => [...list.slice(0, deleted.index), deleted.section, ...list.slice(deleted.index)]);
    setDeleted(null);
  };
  // The way back from a delete stays for a few seconds.
  useEffect(() => {
    if (!deleted) return;
    const timer = window.setTimeout(() => setDeleted(null), 9000);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  const hiddenCount = sections.filter((section) => section.hidden).length;
  // The built-in sections as they are now, against how the site was built: an added section
  // is not part of that, and "back to the built-in order" leaves it where the page ends.
  // The look and the lines set for a section are not part of the order, and going back keeps them.
  const own = sections.filter((section) => !section.custom);
  const builtInOrder = own.length === SECTION_IDS.length && own.every((section, index) => section.id === SECTION_IDS[index] && !section.hidden);
  // The sections a header link leads to: hiding one takes its link out of the header.
  const linked = new Set(links.filter((link) => !link.hidden).map((link) => link.href));
  const open = sections.find((section): section is PageSection & { custom: CustomSection } => section.id === editing && !!section.custom);
  const styling = sections.find((section): section is PageSection & { id: SectionId } => section.id === editing && isBuiltInSection(section.id));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <Kicker>{s.groups.site}</Kicker>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{t.title}</h1>
          <p className="mt-3 text-muted">{t.count(sections.length - hiddenCount + 1, hiddenCount)}</p>
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="btn btn-solid inline-flex items-center gap-2 rounded-full py-3 pl-4 pr-6 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Plus className="size-5" aria-hidden />
          {t.add}
        </button>
      </div>
      <p className="mt-8 rounded-2xl border border-line bg-surface/50 p-4 text-sm leading-relaxed text-muted sm:p-5">{t.note}</p>

      {/* The film opens the page whatever the order: it is edited on its own screen. */}
      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-dashed border-line p-2.5 sm:gap-4 sm:p-3">
        <span className="grid h-11 w-7 shrink-0 place-items-center text-muted">
          <Lock className="size-4" aria-hidden />
        </span>
        <Film className="size-5 shrink-0 text-accent" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold leading-tight tracking-tight">{t.hero}</p>
          <p className="mt-0.5 text-sm text-muted">{t.heroNote}</p>
        </div>
        <span className={`${tag} border-line text-muted`}>{t.locked}</span>
      </div>

      <ul ref={sortable.listRef} className="mt-2 space-y-2">
        {sections.map((section, index) => {
          const name = sectionName(section);
          const lifted = sortable.dragging === section.id;
          return (
            <li
              key={section.id}
              data-row={section.id}
              className={`flex items-center gap-3 rounded-2xl border bg-surface/50 p-2.5 transition-[box-shadow,border-color,opacity] sm:gap-4 sm:p-3 ${
                lifted ? "relative z-10 border-accent shadow-2xl" : "border-line"
              } ${section.hidden ? "opacity-60" : ""}`}
            >
              <button
                type="button"
                aria-label={t.drag(name)}
                title={t.drag(name)}
                {...sortable.handle(section.id)}
                className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                  lifted ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <GripVertical className="size-5" aria-hidden />
              </button>
              <span className="w-6 shrink-0 font-mono text-xs text-muted">{String(index + 2).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold leading-tight tracking-tight">{name}</p>
                {section.custom && t.kinds[section.custom.kind].name !== name && (
                  <p className="mt-0.5 truncate text-sm text-muted">{t.kinds[section.custom.kind].name}</p>
                )}
              </div>
              {section.custom && <span className={`${tag} hidden border-accent text-accent sm:block`}>{t.added}</span>}
              {linked.has(`#${section.id}`) && <span className={`${tag} hidden border-line text-muted sm:block`}>{t.inHeader}</span>}
              {section.hidden && <span className={`${tag} border-dashed border-line text-muted`}>{t.hidden}</span>}
              <div className="flex shrink-0 items-center">
                <IconButton
                  label={section.hidden ? t.show(name) : t.hide(name)}
                  aria-pressed={!!section.hidden}
                  onClick={() =>
                    edit((list) =>
                      list.map((other) => {
                        if (other.id !== section.id) return other;
                        const { hidden, ...rest } = other;
                        return hidden ? rest : { ...rest, hidden: true };
                      }),
                    )
                  }
                >
                  {section.hidden ? <EyeOff className="size-[1.125rem]" aria-hidden /> : <Eye className="size-[1.125rem] text-muted" aria-hidden />}
                </IconButton>
                {/* An added section opens to be filled; a built-in one to pick how it looks. */}
                <IconButton label={t.edit(name)} onClick={() => setEditing(section.id)}>
                  <Pencil className="size-[1.125rem]" aria-hidden />
                </IconButton>
                {section.custom && (
                  <IconButton label={t.remove(name)} onClick={() => remove(section.id)} className="hover:text-[var(--danger)]">
                    <Trash2 className="size-[1.125rem]" aria-hidden />
                  </IconButton>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {!builtInOrder && (
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() =>
              edit((list) => [
                ...builtInPage.sections.map((built) => {
                  const { look, lines } = list.find((section) => section.id === built.id) ?? {};
                  return { ...built, ...(look ? { look } : {}), ...(lines ? { lines } : {}) };
                }),
                ...list.filter((section) => section.custom),
              ])
            }
            className="rounded-full px-3 py-2 text-sm font-medium text-muted underline-offset-4 outline-offset-2 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t.reset}
          </button>
        </div>
      )}

      {adding && <KindPicker onPick={add} onClose={() => setAdding(false)} />}

      {open && (
        <SectionEditor
          key={open.id}
          section={open}
          places={sectionChoices(sections.filter((section) => section.id !== open.id))}
          onChange={(custom) => edit((list) => list.map((section) => (section.id === open.id ? { ...section, custom } : section)))}
          onClose={() => setEditing(null)}
        />
      )}

      {styling && (
        <SectionLook
          key={styling.id}
          id={styling.id}
          look={styling.look}
          hidden={styling.hidden}
          onChange={(look) =>
            edit((list) =>
              list.map((section) => {
                if (section.id !== styling.id) return section;
                const { look: _was, ...rest } = section;
                // The look a section was built with is not written down: it is what "no pick" means.
                return look === firstLook(styling.id) ? rest : { ...rest, look };
              }),
            )
          }
          onClose={() => setEditing(null)}
        />
      )}

      {deleted && (
        <div className="control-layer pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
          <p
            role="status"
            className="pointer-events-auto flex animate-[control-rise_0.25s_ease-out] items-center gap-3 rounded-full bg-fg py-2 pl-5 pr-2 text-sm font-medium text-bg shadow-2xl"
          >
            <span className="max-w-[60vw] truncate">{t.removed(sectionName(deleted.section))}</span>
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
