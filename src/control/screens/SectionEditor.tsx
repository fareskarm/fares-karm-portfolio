import { useEffect, useId, useState, type ReactNode } from "react";
import { GripVertical, Plus, Trash2, X } from "lucide-react";
import type { CustomSection, PageSection, SectionItem } from "@/content/page";
import { videoOf } from "@/lib/video";
import PictureTools from "../PictureTools";
import { s } from "../strings";
import { Chip, Choice, Field, Follows, IconButton, Switch } from "../ui";
import { useSortable } from "../useSortable";

const t = s.sections.editor;

/** Which parts each kind of section has. The form shows these and nothing else. */
const parts: Record<CustomSection["kind"], { head: boolean; text?: "text" | "lead"; button?: boolean; items?: boolean }> = {
  text: { head: true, text: "text", button: true },
  split: { head: true, text: "text", button: true },
  cards: { head: true, text: "lead", items: true },
  logos: { head: true, items: true },
  gallery: { head: true, text: "lead", items: true },
  video: { head: true, text: "lead" },
  numbers: { head: true, items: true },
  cta: { head: true, text: "text", button: true },
  code: { head: false },
};

const newId = () => `item-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const emptyItem = (): SectionItem => ({ id: newId(), title: "", text: "", picture: "", link: "" });

function Line({
  label,
  hint,
  value,
  example,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  example?: string;
  onChange: (next: string) => void;
}) {
  return (
    <Field label={label} hint={hint}>
      {({ id, describedBy }) => (
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={example}
          aria-describedby={describedBy}
          className="control-input"
        />
      )}
    </Field>
  );
}

function TextLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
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

/** A picture field: the picture if there is one, and the two ways to get one. */
function Picture({ label, value, onChange }: { label: string; value: string; onChange: (next: string) => void }) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      {value ? (
        <div className="mt-2 flex items-center gap-3">
          <img src={value} alt="" className="h-16 w-auto max-w-40 rounded-xl border border-line bg-bg object-contain p-1" />
          <TextLink onClick={() => onChange("")}>{t.pictureRemove}</TextLink>
        </div>
      ) : (
        <p className="mt-1 text-sm text-muted">{t.pictureNone}</p>
      )}
      <PictureTools onPick={onChange} />
    </div>
  );
}

/** Where a link leads: a section of the page, picked by name, or another address, typed. */
export function Where({
  label,
  value,
  places,
  onChange,
}: {
  label: string;
  value: string;
  places: { value: string; label: string }[];
  onChange: (next: string) => void;
}) {
  const [typing, setTyping] = useState(() => !!value && !places.some((place) => place.value === value));
  return (
    <Field label={label}>
      {({ id }) => (
        <>
          <div className="flex flex-wrap gap-2">
            {places.map((place) => (
              <Chip
                key={place.value}
                small
                on={!typing && value === place.value}
                onClick={() => {
                  setTyping(false);
                  onChange(place.value);
                }}
              >
                {place.label}
              </Chip>
            ))}
            <Chip
              small
              on={typing}
              onClick={() => {
                if (typing) return;
                setTyping(true);
                onChange("");
              }}
            >
              {t.otherAddress}
            </Chip>
          </div>
          {typing && (
            <input
              id={id}
              autoFocus
              inputMode="url"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={t.addressExample}
              className="control-input mt-3 animate-[control-rise_0.25s_ease-out]"
            />
          )}
        </>
      )}
    </Field>
  );
}

/** The cards, brands, pictures or numbers of a section: add, fill, reorder, delete. */
function Items({ section, set }: { section: CustomSection; set: (patch: Partial<CustomSection>) => void }) {
  const words = t.items[section.kind];
  // The optional parts of an item that were asked for and are still empty: "item id:part".
  const [asked, setAsked] = useState<string[]>([]);
  const edit = (next: (list: SectionItem[]) => SectionItem[]) => set({ items: next(section.items) });
  const patch = (id: string, change: Partial<SectionItem>) =>
    edit((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const sortable = useSortable((id, to) =>
    edit((list) => {
      const from = list.findIndex((item) => item.id === id);
      if (from < 0 || from === to) return list;
      const moved = [...list];
      moved.splice(to, 0, moved.splice(from, 1)[0]);
      return moved;
    }),
  );

  const isGallery = section.kind === "gallery";
  const isNumbers = section.kind === "numbers";
  const pictureWord = section.kind === "logos" ? t.itemLogo : t.itemPicture;

  return (
    <div>
      <p className="text-sm font-semibold">
        {words.title} <span className="ml-1 font-mono text-xs font-medium text-muted">{section.items.length}</span>
      </p>
      {isNumbers && <p className="mt-1 text-sm text-muted">{t.onlyReal}</p>}
      {!section.items.length && <p className="mt-2 text-sm text-muted">{t.noItems}</p>}

      <ul ref={sortable.listRef} className="mt-3 space-y-3">
        {section.items.map((item, index) => {
          const name = item.title.trim() || `${words.one} ${index + 1}`;
          const lifted = sortable.dragging === item.id;
          const shows = (part: "picture" | "link") => !!item[part] || asked.includes(`${item.id}:${part}`);
          const ask = (part: "picture" | "link") => setAsked((now) => [...now, `${item.id}:${part}`]);
          return (
            <li
              key={item.id}
              data-row={item.id}
              className={`rounded-2xl border bg-surface/50 p-3 transition-[box-shadow,border-color] ${
                lifted ? "relative z-10 border-accent shadow-2xl" : "border-line"
              }`}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={t.moveItem(name)}
                  title={t.moveItem(name)}
                  {...sortable.handle(item.id)}
                  className={`grid h-9 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                    lifted ? "cursor-grabbing" : "cursor-grab"
                  }`}
                >
                  <GripVertical className="size-5" aria-hidden />
                </button>
                {isGallery && item.picture && (
                  <img src={item.picture} alt="" className="h-9 w-14 shrink-0 rounded-lg border border-line bg-bg object-cover" />
                )}
                <p className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</p>
                <IconButton
                  label={t.removeItem(name)}
                  onClick={() => edit((list) => list.filter((other) => other.id !== item.id))}
                  className="hover:text-[var(--danger)]"
                >
                  <Trash2 className="size-[1.125rem]" aria-hidden />
                </IconButton>
              </div>

              <div className="mt-3 space-y-4 pl-9">
                <Line
                  label={words.name}
                  value={item.title}
                  example={isNumbers ? t.numberExample : undefined}
                  onChange={(title) => patch(item.id, { title })}
                />
                {words.text &&
                  (isNumbers ? (
                    <Line label={words.text} value={item.text} example={t.numberTextExample} onChange={(text) => patch(item.id, { text })} />
                  ) : (
                    <Field label={words.text}>
                      {({ id }) => (
                        <textarea
                          id={id}
                          rows={3}
                          value={item.text}
                          onChange={(event) => patch(item.id, { text: event.target.value })}
                          className="control-input resize-y"
                        />
                      )}
                    </Field>
                  ))}

                {/* A gallery's picture is the item itself. Elsewhere a picture and a link are asked for. */}
                {!isNumbers && !isGallery && shows("picture") && (
                  <Picture label={pictureWord} value={item.picture} onChange={(picture) => patch(item.id, { picture })} />
                )}
                {isGallery && <Picture label={t.itemPicture} value={item.picture} onChange={(picture) => patch(item.id, { picture })} />}
                {!isNumbers && shows("link") && (
                  <Line label={t.itemLink} value={item.link} example={t.addressExample} onChange={(link) => patch(item.id, { link })} />
                )}
                {!isNumbers && (!shows("link") || (!isGallery && !shows("picture"))) && (
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {!isGallery && !shows("picture") && (
                      <TextLink onClick={() => ask("picture")}>
                        <Plus className="size-4" aria-hidden />
                        {section.kind === "logos" ? t.addLogo : t.addPicture}
                      </TextLink>
                    )}
                    {!shows("link") && (
                      <TextLink onClick={() => ask("link")}>
                        <Plus className="size-4" aria-hidden />
                        {t.addLink}
                      </TextLink>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {isGallery ? (
        // A picture is chosen first, and that makes its item: there is never an empty one.
        <div className="mt-3">
          <p className="text-sm font-semibold">{words.add}</p>
          <PictureTools onPick={(picture) => edit((list) => [...list, { ...emptyItem(), picture }])} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => edit((list) => [...list, emptyItem()])}
          className="btn btn-line mt-3 inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Plus className="size-4" aria-hidden />
          {words.add}
        </button>
      )}
    </div>
  );
}

/**
 * The panel that fills a section added from Sections. It asks only for what its kind
 * shows, and what one answer opens (a button's word and link, a card's picture) appears
 * under that answer. Every change goes straight into the draft.
 */
export default function SectionEditor({
  section,
  places,
  onChange,
  onClose,
}: {
  section: PageSection & { custom: CustomSection };
  /** The other sections of the page, for a button to lead to. */
  places: { value: string; label: string }[];
  onChange: (custom: CustomSection) => void;
  onClose: () => void;
}) {
  const headingId = useId();
  const { custom } = section;
  const has = parts[custom.kind];
  const set = (patch: Partial<CustomSection>) => onChange({ ...custom, ...patch });
  // The button as it was when its switch was turned off.
  const [keptButton, setKeptButton] = useState(custom.button);
  const video = custom.video.trim();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="control-layer fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 animate-[control-fade_0.2s_ease-out] bg-black/60" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="relative flex h-full w-full max-w-xl animate-[control-slide_0.3s_cubic-bezier(0.22,1,0.36,1)] flex-col border-l border-line bg-bg"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2 id={headingId} className="truncate text-2xl font-extrabold tracking-tight">
              {t.title}
            </h2>
            <p className="mt-1 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-accent">
              {t.kind}: {s.sections.kinds[custom.kind].name}
            </p>
          </div>
          <IconButton label={s.close} onClick={onClose} className="-mr-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
          <Line label={t.name} hint={t.nameHint} value={custom.name} onChange={(name) => set({ name })} />

          {has.head && (
            <>
              <Line label={t.kicker} value={custom.kicker} example={t.kickerExample} onChange={(kicker) => set({ kicker })} />
              <Line label={t.heading} value={custom.heading} onChange={(heading) => set({ heading })} />
            </>
          )}

          {has.text && (
            <Field label={has.text === "lead" ? t.lead : t.text} hint={has.text === "text" ? t.textHint : undefined}>
              {({ id, describedBy }) => (
                <textarea
                  id={id}
                  rows={has.text === "lead" ? 2 : 6}
                  value={custom.text}
                  onChange={(event) => set({ text: event.target.value })}
                  aria-describedby={describedBy}
                  className="control-input resize-y"
                />
              )}
            </Field>
          )}

          {custom.kind === "split" && (
            <>
              <Picture label={t.picture} value={custom.picture} onChange={(picture) => set({ picture })} />
              <Choice title={t.side} value={custom.side} options={t.sides} onChange={(side) => set({ side })} />
            </>
          )}

          {custom.kind === "video" && (
            <Field label={t.video} hint={t.videoHint} error={video && !videoOf(video) ? t.videoBad : undefined}>
              {({ id, describedBy, invalid }) => (
                <>
                  <input
                    id={id}
                    inputMode="url"
                    value={custom.video}
                    onChange={(event) => set({ video: event.target.value })}
                    placeholder={t.addressExample}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                    className="control-input"
                  />
                  {video && videoOf(video) && <p className="mt-1.5 text-sm font-medium text-accent">{t.videoGood}</p>}
                </>
              )}
            </Field>
          )}

          {has.items && <Items section={custom} set={set} />}

          {has.button && (
            <div>
              <Switch
                label={t.button}
                hint={t.buttonHint}
                checked={!!custom.button}
                onChange={(on) => {
                  if (on) return set({ button: keptButton ?? { label: "", href: "" } });
                  setKeptButton(custom.button);
                  set({ button: null });
                }}
              />
              {custom.button && (
                <Follows>
                  <Line
                    label={t.buttonLabel}
                    value={custom.button.label}
                    example={t.buttonLabelExample}
                    onChange={(label) => set({ button: { ...custom.button!, label } })}
                  />
                  <Where
                    label={t.buttonHref}
                    value={custom.button.href}
                    places={places}
                    onChange={(href) => set({ button: { ...custom.button!, href } })}
                  />
                </Follows>
              )}
            </div>
          )}

          {custom.kind === "code" && (
            <>
              <Field label={t.code} hint={t.codeHint}>
                {({ id, describedBy }) => (
                  <textarea
                    id={id}
                    rows={16}
                    spellCheck={false}
                    value={custom.code}
                    onChange={(event) => set({ code: event.target.value })}
                    aria-describedby={describedBy}
                    className="control-input resize-y font-mono !text-[0.8125rem]"
                  />
                )}
              </Field>
              <Switch label={t.wide} hint={t.wideHint} checked={custom.wide} onChange={(wide) => set({ wide })} />
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 sm:px-7">
          <p className="min-w-0 flex-1 basis-56 text-sm text-muted">{t.saved}</p>
          <button type="button" onClick={onClose} className="btn btn-solid ml-auto rounded-full px-6 py-2.5 text-sm font-semibold">
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
