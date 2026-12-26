import { useEffect, useId, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { s } from "../strings";
import { IconButton, SearchBox } from "../ui";
import PageFrame from "./effects/PageFrame";

const t = s.sections.look;
const tag = "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[0.5625rem] font-semibold uppercase tracking-[0.12em]";

/**
 * A window that picks the look of one part of the page: the part itself in a box, live, and
 * beside it the looks it can wear. A press on a look puts it in the draft, and the box
 * follows. Used for a section (Sections, its pencil) and for the header and the footer.
 * There is no "random" here on purpose: which look a part wears is the owner's to pick.
 */
export default function LookWindow({
  kicker,
  title,
  note,
  frameNote,
  src,
  looks,
  names,
  picked,
  live,
  warning,
  settings,
  links,
  onChange,
  onClose,
}: {
  kicker: string;
  title: string;
  /** What the looks are, over the list. */
  note: string;
  /** What the box shows, under it. */
  frameNote: string;
  /** The address of the page in the box. */
  src: string;
  /** The first is the look the part was built with. */
  looks: readonly string[];
  names: Record<string, { name: string; about: string }>;
  picked: string;
  /** The look visitors see today, so a pick that is not published yet can be told apart. */
  live: string;
  warning?: string;
  /** Over the looks: what else can be set for this part. */
  settings?: ReactNode;
  /** Under the box: ways on from here. */
  links?: ReactNode;
  onChange: (look: string) => void;
  onClose: () => void;
}) {
  const headingId = useId();
  const [search, setSearch] = useState("");
  const asked = search.trim().toLowerCase();
  const shown = looks.filter((look) => !asked || [names[look].name, names[look].about].some((text) => text.toLowerCase().includes(asked)));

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
    <div className="control-layer fixed inset-0 z-50 grid place-items-center p-2 sm:p-5">
      <div className="absolute inset-0 animate-[control-fade_0.2s_ease-out] bg-black/60" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="relative flex max-h-full w-full max-w-[96rem] animate-[control-rise_0.25s_ease-out] flex-col overflow-hidden rounded-3xl border border-line bg-bg shadow-2xl lg:h-full"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-accent">{kicker}</p>
            <h2 id={headingId} className="mt-1 truncate text-2xl font-extrabold tracking-tight">
              {title}
            </h2>
          </div>
          <IconButton label={s.close} onClick={onClose} className="-mr-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>

        {/* On a wide screen the two sides scroll apart, so the part stays in view while the
            list of looks is gone through; on a narrow one the whole window scrolls. */}
        <div className="quiet-scroll grid min-h-0 flex-1 gap-x-7 gap-y-6 overflow-y-auto px-5 py-6 sm:px-7 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          {/* The part itself comes first on a narrow screen: it is what is being judged.
              No wider than lets the whole box fit the height of the window. */}
          <div className="quiet-scroll mx-auto w-full min-w-0 lg:order-2 lg:max-w-[max(24rem,calc((100dvh-24rem)*1.6))] lg:overflow-y-auto">
            <PageFrame src={src} title={title} note={frameNote} />
            {links && <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">{links}</div>}
          </div>

          <div className="quiet-scroll min-w-0 lg:overflow-y-auto lg:pr-1">
            <p className="text-sm leading-relaxed text-muted">{note}</p>
            {warning && <p className="mt-3 rounded-xl border border-dashed border-line px-3.5 py-2.5 text-sm leading-relaxed text-muted">{warning}</p>}
            {settings}
            <SearchBox value={search} onChange={setSearch} label={t.search} className="mt-4 sm:!w-full" />
            <div role="group" aria-label={kicker} className="mt-3 grid gap-2">
              {shown.map((look) => {
                const on = look === picked;
                return (
                  <button
                    key={look}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onChange(look)}
                    className={`rounded-2xl border p-4 text-left -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                      on ? "border-accent bg-accent/10" : "border-line hover:border-accent"
                    }`}
                  >
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                      <span className="mr-auto font-semibold">{names[look].name}</span>
                      {look === looks[0] && <span className={`${tag} border-line text-muted`}>{t.built}</span>}
                      {look === live && <span className={`${tag} border-accent text-accent`}>{t.now}</span>}
                    </span>
                    <span className="mt-1.5 block text-sm leading-snug text-muted">{names[look].about}</span>
                  </button>
                );
              })}
            </div>
            {!shown.length && <p className="mt-3 text-sm text-muted">{t.none}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line px-5 py-4 sm:px-7">
          <p className="text-sm text-muted">{t.saved}</p>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-solid rounded-full px-6 py-2.5 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
