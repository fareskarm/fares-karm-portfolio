import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { DRAWN, REST } from "@/content/draw";
import type { RandomKey, RandomSetting } from "@/content/random";
import { useDraft } from "../draftContext";
import { s } from "../strings";
import { Chip, Follows, SearchBox, Switch } from "../ui";

const t = s.random;

/** What each design is called, where its own picker names it. */
const LABELS: Record<RandomKey, Record<string, string>> = {
  skin: s.identity.skin.options,
  pointer: s.effects.pointer.options,
  backdrop: s.effects.backdrop.options,
  falling: s.effects.falling.options,
  button: s.effects.button.options,
  cards: s.effects.cards.options,
  corners: s.effects.corners.options,
  menu: s.chrome.menu.options,
  preloader: s.effects.preloader.names,
  notFound: s.effects.notFound.names,
  comingSoon: s.settings.soon.names,
  signIn: s.login.layouts,
  consent: s.tracking.consent.looks,
  friend: s.effects.friend.names,
};

/**
 * "Random" for one thing the dashboard picks a design of: a switch, and while it is on, the
 * designs as chips to take out of the draw or put back. It sits under the thing's own
 * picker, and again in Settings, where all of them are in one list. Every visitor gets a
 * different one, kept for the visit.
 *
 * The chips are behind a line that opens and closes, shut to begin with. `float` is for the
 * list in Settings, where the rows stand two abreast: there the chips open over the page,
 * like a menu, so the row beside and the rows under stay where they are.
 */
export default function RandomRow({ name, title, hint, float = false }: { name: RandomKey; title?: string; hint?: string; float?: boolean }) {
  const { content, change } = useDraft();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const drawId = useId();
  const set = content.page.random[name];
  const on = set?.on === true;
  const ids = DRAWN[name];
  const labels = LABELS[name];
  const out = (set?.out ?? []).filter((id) => ids.includes(id));
  const left = ids.length - out.length;
  const save = (next: RandomSetting) => change((now) => ({ ...now, page: { ...now.page, random: { ...now.page.random, [name]: next } } }));

  const asked = search.trim().toLowerCase();
  const shown = ids.filter((id) => !asked || (labels[id] ?? id).toLowerCase().includes(asked));
  const press = (id: string) => {
    if (out.includes(id)) return save({ on: true, out: out.filter((other) => other !== id) });
    // The last one stays: a draw of nothing is no draw.
    if (left > 1) save({ on: true, out: [...out, id] });
  };

  // A menu shuts when something else is pressed, and on Escape.
  const floating = float && on && open;
  useEffect(() => {
    if (!floating) return;
    const away = (event: PointerEvent) => {
      if (!row.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [floating]);

  const draw = (
    <>
      {out.length > 0 && (
        <button type="button" onClick={() => save({ on: true, out: [] })} className="block text-sm font-semibold text-accent underline-offset-4 hover:underline">
          {t.all}
        </button>
      )}
      {ids.length > 8 && <SearchBox value={search} onChange={setSearch} label={t.search} />}
      <div role="group" aria-label={t.inDraw(left, ids.length)} className="flex flex-wrap gap-2">
        {shown.map((id) => (
          <Chip key={id} small on={!out.includes(id)} onClick={() => press(id)}>
            {labels[id] ?? id}
          </Chip>
        ))}
      </div>
      {!shown.length && <p className="text-sm text-muted">{t.none}</p>}
      <p className="text-sm leading-relaxed text-muted">
        {left === 1 ? t.last : t.press} {t.below}
      </p>
    </>
  );

  return (
    <div ref={row} className="relative rounded-2xl border border-dashed border-line p-4">
      {/* Switched on for the first time, the designs that are "nothing" start out of the draw. */}
      <Switch label={title ?? t.label} hint={hint ?? t.hint} checked={on} onChange={(next) => save({ on: next, out: set?.out ?? REST[name] ?? [] })} />
      {on && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={drawId}
          onClick={() => setOpen(!open)}
          className={`mt-3 flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left text-sm font-semibold -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
            open ? "border-accent text-accent" : "border-line hover:border-accent hover:text-accent"
          }`}
        >
          {t.inDraw(left, ids.length)}
          <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
      )}
      {on &&
        open &&
        (float ? (
          <div
            id={drawId}
            className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(28rem,70vh)] animate-[control-rise_0.2s_ease-out] space-y-4 overflow-y-auto rounded-2xl border border-line bg-bg p-4 shadow-[0_30px_60px_-20px_rgba(5,8,15,0.7)] motion-reduce:animate-none"
          >
            {draw}
          </div>
        ) : (
          <div id={drawId}>
            <Follows>{draw}</Follows>
          </div>
        ))}
    </div>
  );
}
