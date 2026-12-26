import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { s } from "./strings";

/** A label, an optional line of help, the control, and its error. */
export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  /** Given the id to put on the control, and the id of its help and error text. */
  children: (ids: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode;
}) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm leading-snug text-muted">
          {hint}
        </p>
      )}
      <div className="mt-2">{children({ id, describedBy, invalid: !!error })}</div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

/** A rounded choice that is either picked or not. */
export function Chip({
  on,
  small,
  className = "",
  children,
  ...rest
}: { on: boolean; small?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`rounded-full border font-semibold -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
        small ? "px-3 py-1.5 text-[0.8125rem]" : "px-4 py-2 text-sm"
      } ${on ? "border-fg bg-fg text-bg" : "border-line hover:border-accent hover:text-accent"} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * A row of tabs that never wraps: when they do not fit they scroll sideways, by touch, by
 * the mouse wheel, or by pressing a tab that is half out of view. The edge that has more
 * behind it fades out (control.css, ".tab-row"). Every row of tabs uses it.
 */
export function TabRow({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const mark = () => {
      const before = row.scrollLeft > 2;
      const after = row.scrollWidth - row.clientWidth - row.scrollLeft > 2;
      row.dataset.fade = before && after ? "both" : before ? "start" : after ? "end" : "none";
    };
    // The wheel moves the row sideways while it has somewhere to go; at either end the
    // page scrolls as usual.
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const room = row.scrollWidth - row.clientWidth;
      if (room <= 0 || (event.deltaY < 0 ? row.scrollLeft <= 0 : row.scrollLeft >= room - 1)) return;
      event.preventDefault();
      row.scrollLeft += event.deltaY;
    };
    mark();
    const sized = new ResizeObserver(mark);
    sized.observe(row);
    const changed = new MutationObserver(mark);
    changed.observe(row, { childList: true, subtree: true, characterData: true });
    row.addEventListener("scroll", mark, { passive: true });
    row.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      sized.disconnect();
      changed.disconnect();
      row.removeEventListener("scroll", mark);
      row.removeEventListener("wheel", onWheel);
    };
  }, []);

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={`tab-row ${className}`}
      onClick={(event) =>
        (event.target as Element).closest("button, a")?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" })
      }
    >
      {children}
    </div>
  );
}

/** What a choice opens up: it sits under the choice, tied to it by a line. */
export function Follows({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 animate-[control-rise_0.25s_ease-out] space-y-5 border-l-2 border-accent/40 pl-4 motion-reduce:animate-none">
      {children}
    </div>
  );
}

/**
 * One question of a settings screen, answered by pressing a choice. Under the choices sits
 * what the picked one means, and whatever else it asks for (`children`).
 */
export function Choice<T extends string>({
  title,
  value,
  options,
  notes,
  onChange,
  children,
}: {
  title: string;
  value: T;
  /** The choices in order: what is stored, and the words on the chip. */
  options: Record<string, string>;
  /** A line for each choice, shown while it is the picked one. */
  notes?: Record<string, string>;
  onChange: (next: T) => void;
  children?: ReactNode;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{title}</p>
      <div role="group" aria-label={title} className="mt-2 flex flex-wrap gap-2">
        {Object.entries(options).map(([key, label]) => (
          <Chip key={key} on={key === value} onClick={() => onChange(key as T)}>
            {label}
          </Chip>
        ))}
      </div>
      {(notes?.[value] || children) && (
        <Follows key={value}>
          {notes?.[value] && <p className="text-sm leading-relaxed text-muted">{notes[value]}</p>}
          {children}
        </Follows>
      )}
    </div>
  );
}

/** A titled block of a settings screen. */
export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface/50 p-5 sm:p-6">
      {title && <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>}
      <div className={title ? "mt-5 space-y-7" : "space-y-7"}>{children}</div>
    </section>
  );
}

/** The top of a settings screen: the group it is in, its name, and a line on what it does. */
export function ScreenHead({ kicker, title, lead }: { kicker: string; title: string; lead?: string }) {
  return (
    <div>
      <Kicker>{kicker}</Kicker>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{title}</h1>
      {lead && <p className="mt-3 max-w-2xl leading-relaxed text-muted">{lead}</p>}
    </div>
  );
}

/** The search field that sits over a list. `label` says what it searches. */
export function SearchBox({
  value,
  onChange,
  label,
  autoFocus,
  className = "",
}: {
  value: string;
  onChange: (next: string) => void;
  label: string;
  /** Takes the cursor when it appears: for a search that opens over the page. */
  autoFocus?: boolean;
  className?: string;
}) {
  return (
    <label className={`relative block w-full sm:w-72 ${className}`}>
      <span className="sr-only">{label}</span>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        className="control-input !rounded-full !pl-10"
      />
    </label>
  );
}

/** A round button that is only an icon. `label` is what it does, for the tooltip and for screen readers. */
export function IconButton({
  label,
  className = "",
  children,
  ...rest
}: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-9 shrink-0 place-items-center rounded-full outline-offset-2 transition-colors hover:bg-fg/8 focus-visible:outline-2 focus-visible:outline-accent ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** An on/off switch with its label and a line saying what it does. */
export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p id={id} className="text-sm font-semibold">
          {label}
        </p>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
          checked ? "bg-accent" : "bg-fg/20"
        }`}
      >
        <span
          className={`absolute left-1 top-1 size-5 rounded-full bg-bg shadow transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  );
}

/** A small question or notice over the page, with its buttons. */
export function Dialog({
  title,
  children,
  actions,
  onClose,
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
  onClose: () => void;
}) {
  const id = useId();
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
        aria-labelledby={id}
        className="relative w-full max-w-md animate-[control-rise_0.25s_ease-out] rounded-3xl border border-line bg-surface p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={id} className="text-xl font-extrabold tracking-tight">
            {title}
          </h2>
          <IconButton label={s.close} onClick={onClose} className="-mr-2 -mt-1.5">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>
        <div className="mt-3 leading-relaxed text-muted">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-3">{actions}</div>
      </div>
    </div>
  );
}

/** The mono, upper-case line that sits over a heading everywhere on the site. */
export function Kicker({ children }: { children: ReactNode }) {
  return <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">{children}</p>;
}
