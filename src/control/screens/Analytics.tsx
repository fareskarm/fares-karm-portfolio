import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { KEEP_DAYS, type TrackingSettings } from "@/content/site-settings";
import { getPublished } from "@/content/store";
import { linked } from "@/lib/linked";
import type { Visit } from "@/lib/visits";
import { backend } from "../data/backend";
import { useDraft } from "../draftContext";
import { s } from "../strings";
import { Chip, Choice, Dialog, Follows, Panel, ScreenHead, Switch, TabRow } from "../ui";

const t = s.analytics;

type Range = keyof typeof t.range.options;
const DAYS: Record<Exclude<Range, "custom">, number> = { today: 1, week: 7, month: 30, quarter: 90 };
/** The most columns the chart draws. */
const MOST_DAYS = 92;

const dayName = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });
const two = (value: number) => String(value).padStart(2, "0");
/** A moment as its day, the way a date field writes it: "2026-12-23". */
const iso = (ms: number) => {
  const date = new Date(ms);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
};
const startOfDay = (ms: number) => {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};
/** The start of the day `days` after the day of `ms`. By the calendar, so a clock change does not shift it. */
const addDays = (ms: number, days: number) => {
  const date = new Date(startOfDay(ms));
  date.setDate(date.getDate() + days);
  return date.getTime();
};
const duration = (seconds: number) =>
  seconds < 60 ? `${Math.round(seconds)}s` : `${Math.floor(seconds / 60)}m ${two(Math.round(seconds % 60))}s`;
const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "0%");

interface Column {
  key: string;
  label: string;
  count: number;
}

/**
 * Visits over time: one thin column for each day (or hour), one colour, a quiet scale at
 * the side. Pointing at a column names it and gives its number; the same numbers are in
 * the table under the chart.
 */
function Columns({ title, columns, unit }: { title: string; columns: Column[]; unit: string }) {
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(1, ...columns.map((column) => column.count));
  // A scale that ends on a number that halves cleanly.
  const scale = top <= 4 ? 4 : Math.ceil(top / 4) * 4;
  const pointed = at === null ? null : columns[at];
  const place = at === null ? 0 : (at + 0.5) / columns.length;

  return (
    <figure>
      <figcaption className="text-sm font-semibold">{title}</figcaption>
      <div className="relative mt-4 pl-8">
        <div className="relative flex h-44 items-end gap-0.5 border-b border-line" onMouseLeave={() => setAt(null)}>
          {[1, 0.5].map((share) => (
            <span key={share} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${share * 100}%` }}>
              <span className="absolute -left-8 w-6 -translate-y-1/2 text-right text-[0.6875rem] tabular-nums text-muted">{scale * share}</span>
            </span>
          ))}
          {columns.map((column, index) => (
            <div key={column.key} className="relative flex h-full min-w-0 flex-1 items-end justify-center" onMouseEnter={() => setAt(index)}>
              <span
                className={`w-full max-w-7 rounded-t-[4px] transition-colors ${at === null || at === index ? "bg-accent" : "bg-accent/45"}`}
                style={{ height: `${(column.count / scale) * 100}%`, minHeight: column.count ? 3 : 0 }}
              />
            </div>
          ))}
          {pointed && (
            <p
              role="status"
              className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1.5 text-xs font-medium text-bg shadow-lg"
              style={{ left: `${place * 100}%`, translate: place < 0.15 ? "0" : place > 0.85 ? "-100%" : "-50%" }}
            >
              {pointed.label} · <span className="tabular-nums">{t.ofVisits(pointed.count)}</span>
            </p>
          )}
        </div>
        <div className="mt-2 flex justify-between text-[0.6875rem] text-muted">
          <span>{columns[0]?.label}</span>
          {columns.length > 2 && <span>{columns[Math.floor(columns.length / 2)].label}</span>}
          <span>{columns[columns.length - 1]?.label}</span>
        </div>
      </div>
      <details className="mt-4">
        <summary className="w-fit cursor-pointer text-sm font-medium text-accent underline-offset-4 hover:underline">{t.table}</summary>
        <div className="quiet-scroll mt-3 max-h-64 max-w-sm overflow-y-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface text-left text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">{unit}</th>
                <th className="px-3 py-2 text-right font-medium">{t.tiles.visits}</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((column) => (
                <tr key={column.key} className="border-t border-line">
                  <td className="px-3 py-1.5">{column.label}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{column.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** A list of things and how many visits each holds: its name, a bar, its number and its share. */
function Shares({ rows, total }: { rows: { name: string; count: number }[]; total: number }) {
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.name} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
          <span className="truncate" title={row.name}>
            {row.name}
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-fg/10">
            <span className="block h-full rounded-full bg-accent" style={{ width: total ? `${(row.count / total) * 100}%` : 0 }} />
          </span>
          <span className="w-20 text-right tabular-nums text-muted">
            <span className="font-semibold text-fg">{row.count}</span> · {percent(row.count, total)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The most common values of something, largest first, the rest left out. */
function ranked(values: string[], most = 6) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, most);
}

/**
 * What the site's own counter saw: how many came, for how long, how far they got and
 * from where, for the period chosen at the top. Under it, the counter's own settings.
 */
export default function Analytics() {
  const { content, change } = useDraft();
  const { tracking } = content.site;
  const set = (patch: Partial<TrackingSettings>) =>
    change((now) => ({ ...now, site: { ...now.site, tracking: { ...now.site.tracking, ...patch } } }));

  // When the numbers were last read. Refresh moves it on.
  const [now, setNow] = useState(() => Date.now());
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [range, setRange] = useState<Range>("week");
  const [from, setFrom] = useState(() => iso(addDays(Date.now(), -6)));
  const [to, setTo] = useState(() => iso(Date.now()));
  const [asking, setAsking] = useState(false);

  // Visits older than the days that are kept leave when this screen opens. The days are
  // the published ones: a number still in the draft deletes nothing.
  useEffect(() => {
    void backend?.visits.prune?.(getPublished().site.tracking.keepDays).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    void backend?.visits.list().then(
      (list) => live && setVisits(list),
      () => live && setVisits([]),
    );
    return () => {
      live = false;
    };
  }, [now]);

  // The first and the last moment of the period.
  const [start, end] = useMemo(() => {
    if (range !== "custom") return [addDays(now, 1 - DAYS[range]), now];
    const one = Date.parse(`${from}T00:00:00`);
    const other = Date.parse(`${to}T00:00:00`);
    if (Number.isNaN(one) || Number.isNaN(other)) return [addDays(now, -6), now];
    return [Math.min(one, other), addDays(Math.max(one, other), 1) - 1];
  }, [range, from, to, now]);

  const shown = useMemo(() => (visits ?? []).filter((visit) => visit.at >= start && visit.at <= end), [visits, start, end]);

  // One column for each hour of a single day, or for each day of a longer period.
  const oneDay = iso(start) === iso(end);
  const columns = useMemo<Column[]>(() => {
    if (oneDay)
      return Array.from({ length: 24 }, (_, hour) => ({
        key: String(hour),
        label: `${two(hour)}:00`,
        count: shown.filter((visit) => new Date(visit.at).getHours() === hour).length,
      }));
    const perDay = new Map<string, number>();
    for (const visit of shown) perDay.set(iso(visit.at), (perDay.get(iso(visit.at)) ?? 0) + 1);
    const days: Column[] = [];
    for (let day = startOfDay(start); day <= end && days.length < MOST_DAYS; day = addDays(day, 1))
      days.push({ key: iso(day), label: dayName.format(day), count: perDay.get(iso(day)) ?? 0 });
    return days;
  }, [shown, start, end, oneDay]);

  const total = shown.length;
  const seconds = total ? shown.reduce((sum, visit) => sum + visit.seconds, 0) / total : 0;
  const past = shown.filter((visit) => visit.reached.some((id) => id !== "top")).length;
  const reachedEnd = shown.filter((visit) => visit.reached.includes("contact")).length;

  // The page's sections in its own order, the opening film first.
  const reach = [
    { name: t.reach.top, count: shown.filter((visit) => visit.reached.includes("top")).length },
    ...content.page.sections
      .filter((section) => !section.hidden)
      .map((section) => ({
        name: section.custom?.name || s.sectionNames[section.id as keyof typeof s.sectionNames] || section.id,
        count: shown.filter((visit) => visit.reached.includes(section.id)).length,
      })),
  ];

  return (
    <div>
      <ScreenHead kicker={s.groups.insights} title={t.title} lead={t.lead} />
      {backend?.kind === "local" && (
        <p className="mt-4 max-w-2xl rounded-2xl border border-dashed border-line px-4 py-3 text-sm leading-relaxed text-muted">
          {linked ? (
            <>
              <span className="mr-2 inline-block rounded-full bg-[var(--brand-yellow)] px-2.5 py-0.5 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--brand-navy)]">
                {t.sampleTag}
              </span>
              {t.sample}
            </>
          ) : (
            t.local
          )}
        </p>
      )}

      {/* The period, in one row over everything it filters. */}
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
        <TabRow label={t.range.label} className="min-w-0 flex-1">
          {(Object.keys(t.range.options) as Range[]).map((option) => (
            <Chip key={option} small on={option === range} onClick={() => setRange(option)}>
              {t.range.options[option]}
            </Chip>
          ))}
        </TabRow>
        <button
          type="button"
          onClick={() => setNow(Date.now())}
          className="btn btn-line inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <RefreshCw className="size-4" aria-hidden />
          {t.refresh}
        </button>
      </div>
      {range === "custom" && (
        <div className="mt-4 flex flex-wrap gap-4 animate-[control-rise_0.25s_ease-out]">
          <label className="text-sm font-semibold">
            {t.range.from}
            <input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="control-input mt-2 block" />
          </label>
          <label className="text-sm font-semibold">
            {t.range.to}
            <input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} className="control-input mt-2 block" />
          </label>
          {/* A date cleared or half typed: the numbers below fall back, and say so. */}
          {(Number.isNaN(Date.parse(`${from}T00:00:00`)) || Number.isNaN(Date.parse(`${to}T00:00:00`))) && (
            <p role="status" className="basis-full text-sm text-muted">
              {t.range.unset}
            </p>
          )}
        </div>
      )}

      <div className="mt-6 space-y-6">
        {visits !== null && total === 0 ? (
          <p className="rounded-3xl border border-dashed border-line p-6 text-muted sm:p-8">{visits.length ? t.none : t.noneYet}</p>
        ) : (
          <>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { name: t.tiles.visits, value: String(total), note: "" },
                { name: t.tiles.time, value: duration(seconds), note: "" },
                { name: t.tiles.past, value: percent(past, total), note: t.ofVisits(past) },
                { name: t.tiles.end, value: percent(reachedEnd, total), note: t.ofVisits(reachedEnd) },
              ].map((tile) => (
                <div key={tile.name} className="rounded-3xl border border-line bg-surface/50 p-5">
                  <dt className="text-sm text-muted">{tile.name}</dt>
                  <dd className="mt-2 font-display text-4xl font-extrabold tracking-tight tabular-nums">{tile.value}</dd>
                  {tile.note && <dd className="mt-1 text-sm text-muted">{tile.note}</dd>}
                </div>
              ))}
            </dl>

            <Panel>
              <Columns title={oneDay ? t.perHour : t.perDay} columns={columns} unit={oneDay ? t.hour : t.day} />
            </Panel>

            <Panel title={t.reach.title}>
              <p className="-mt-3 text-sm leading-relaxed text-muted">{t.reach.about}</p>
              <Shares rows={reach} total={total} />
            </Panel>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title={t.sources.title}>
                <p className="-mt-3 text-sm leading-relaxed text-muted">{t.sources.about}</p>
                <Shares rows={ranked(shown.map((visit) => visit.from || t.sources.direct))} total={total} />
              </Panel>
              <Panel title={t.devices.title}>
                <Shares
                  rows={(["desktop", "phone", "tablet"] as const).map((device) => ({
                    name: t.devices.names[device],
                    count: shown.filter((visit) => visit.device === device).length,
                  }))}
                  total={total}
                />
                <div>
                  <h3 className="text-sm font-semibold">{t.zones.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{t.zones.about}</p>
                  <div className="mt-3">
                    <Shares rows={ranked(shown.map((visit) => visit.zone || t.zones.unknown), 4)} total={total} />
                  </div>
                </div>
              </Panel>
            </div>
          </>
        )}

        <Panel title={t.counting.title}>
          <div>
            <Switch label={t.counting.on} hint={t.counting.onHint} checked={tracking.counter} onChange={(counter) => set({ counter })} />
            {!tracking.counter && (
              <Follows>
                <p className="text-sm text-muted">{t.counting.off}</p>
              </Follows>
            )}
          </div>
          <Choice
            title={t.counting.keep}
            value={String(tracking.keepDays)}
            options={Object.fromEntries(KEEP_DAYS.map((days) => [String(days), t.counting.days(days)]))}
            notes={Object.fromEntries(KEEP_DAYS.map((days) => [String(days), t.counting.keepNote]))}
            onChange={(days: string) => set({ keepDays: Number(days) })}
          />
          <button
            type="button"
            disabled={!visits?.length}
            onClick={() => setAsking(true)}
            className="rounded-full border border-[var(--danger)]/50 px-4 py-2 text-sm font-semibold text-[var(--danger)] outline-offset-2 transition-colors hover:bg-[var(--danger)]/10 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40"
          >
            {t.counting.clear}
          </button>
        </Panel>
      </div>

      {asking && (
        <Dialog
          title={t.counting.clearTitle}
          onClose={() => setAsking(false)}
          actions={
            <>
              <button type="button" onClick={() => setAsking(false)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.list.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await backend?.visits.clear();
                  setAsking(false);
                  setNow(Date.now());
                }}
                className="rounded-full bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-bg"
              >
                {t.counting.clear}
              </button>
            </>
          }
        >
          {t.counting.clearBody}
        </Dialog>
      )}
    </div>
  );
}
