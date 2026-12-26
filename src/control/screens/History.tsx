import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { SiteContent } from "@/content/store";
import { backend, type Version } from "../data/backend";
import { useDraft } from "../draftContext";
import { Line } from "../fields";
import { useSession } from "../marks";
import { s } from "../strings";
import { Dialog, Follows, IconButton, Panel, ScreenHead, SearchBox } from "../ui";

const t = s.history;

/** How many the "delete the older ones" button leaves. */
const KEEP = 5;
const when = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

type Area = keyof typeof t.areas;
const AREAS = Object.keys(t.areas) as Area[];
/** Each part of the content as text, so two copies can be told apart part by part. */
const parts = (content: SiteContent) => Object.fromEntries(AREAS.map((area) => [area, JSON.stringify(content[area])])) as Record<Area, string>;

type Ask = { kind: "restore" | "remove"; version: Version } | { kind: "trim" };

/**
 * Kept copies of the whole content. One is kept by pressing the button, and one is kept
 * for him before a restore or a loaded backup replaces the draft, so neither can lose
 * work. Each row says what it differs from the draft in, which is how he tells them apart.
 */
export default function History() {
  const { content, change } = useDraft();
  const session = useSession();
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [query, setQuery] = useState("");
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; label: string } | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => setVersions((await backend?.versions.list()) ?? []), []);
  useEffect(() => {
    void backend?.versions.list().then(setVersions);
  }, []);

  const keep = async (kind: Version["kind"], label: string) => {
    setError("");
    try {
      await backend?.versions.add({ by: session.name, label, kind, content });
      return true;
    } catch {
      setError(t.keep.full);
      return false;
    }
  };

  const now = useMemo(() => parts(content), [content]);
  const rows = useMemo(
    () =>
      (versions ?? []).map((version) => {
        const then = parts(version.content);
        return { version, differs: AREAS.filter((area) => then[area] !== now[area]).map((area) => t.areas[area]) };
      }),
    [versions, now],
  );
  const wanted = query.trim().toLowerCase();
  const found = rows.filter(({ version }) =>
    `${version.label} ${when.format(version.at)} ${version.by} ${t.kinds[version.kind]}`.toLowerCase().includes(wanted),
  );

  return (
    <div>
      <ScreenHead kicker={s.groups.team} title={t.title} lead={t.lead} />
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
        {backend?.kind === "remote" ? t.autoOn : t.auto} {backend?.kind === "local" && t.local}
      </p>

      <div className="mt-8">
        <Panel>
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-auto text-sm font-semibold">{t.count(versions?.length ?? 0)}</p>
            {(versions?.length ?? 0) > 3 && <SearchBox value={query} onChange={setQuery} label={t.search} />}
            <button
              type="button"
              onClick={() => setNaming(true)}
              className="btn btn-solid inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Plus className="size-4" aria-hidden />
              {t.keep.button}
            </button>
          </div>

          {naming && (
            <Follows>
              <form
                className="space-y-4"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (!(await keep("manual", name.trim()))) return;
                  setName("");
                  setNaming(false);
                  await load();
                }}
              >
                <Line label={t.keep.name} hint={t.keep.nameHint} value={name} onChange={setName} />
                <div className="flex gap-3">
                  <button type="submit" className="btn btn-solid rounded-full px-5 py-2 text-sm font-semibold">
                    {t.keep.save}
                  </button>
                  <button type="button" onClick={() => setNaming(false)} className="btn btn-line rounded-full px-5 py-2 text-sm font-semibold">
                    {s.list.cancel}
                  </button>
                </div>
              </form>
            </Follows>
          )}
          {error && (
            <p role="alert" className="text-sm font-medium text-[var(--danger)]">
              {error}
            </p>
          )}

          {versions !== null && versions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line p-6 text-muted">{t.none}</p>
          ) : found.length === 0 && versions !== null ? (
            <p className="text-muted">{s.list.none}</p>
          ) : (
            <ul className="divide-y divide-line rounded-2xl border border-line bg-bg">
              {found.map(({ version, differs }) => (
                <li key={version.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                  <div className="min-w-0 flex-1 basis-64">
                    {renaming?.id === version.id ? (
                      <form
                        className="flex flex-wrap items-center gap-2"
                        onSubmit={async (event) => {
                          event.preventDefault();
                          await backend?.versions.rename(version.id, renaming.label.trim());
                          setRenaming(null);
                          await load();
                        }}
                      >
                        <input
                          autoFocus
                          aria-label={t.keep.name}
                          value={renaming.label}
                          onChange={(event) => setRenaming({ id: version.id, label: event.target.value })}
                          className="control-input max-w-xs"
                        />
                        <button type="submit" className="btn btn-solid rounded-full px-4 py-2 text-sm font-semibold">
                          {t.renameSave}
                        </button>
                        <button type="button" onClick={() => setRenaming(null)} className="btn btn-line rounded-full px-4 py-2 text-sm font-semibold">
                          {s.list.cancel}
                        </button>
                      </form>
                    ) : (
                      <p className="truncate font-semibold">{version.label || when.format(version.at)}</p>
                    )}
                    <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted">
                      <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em]">
                        {t.kinds[version.kind]}
                      </span>
                      {version.label && <span>{when.format(version.at)}</span>}
                      <span>{t.by(version.by)}</span>
                    </p>
                    <p className="mt-1.5 text-sm leading-snug text-muted">{differs.length ? t.differs(differs.join(", ")) : t.same}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={differs.length === 0}
                      onClick={() => setAsk({ kind: "restore", version })}
                      className="btn btn-line inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40"
                    >
                      <RotateCcw className="size-4" aria-hidden />
                      {t.restore}
                    </button>
                    <IconButton label={t.rename} onClick={() => setRenaming({ id: version.id, label: version.label })}>
                      <Pencil className="size-[1.125rem]" aria-hidden />
                    </IconButton>
                    <IconButton label={t.remove} onClick={() => setAsk({ kind: "remove", version })}>
                      <Trash2 className="size-[1.125rem]" aria-hidden />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {(versions?.length ?? 0) > KEEP && (
            <button
              type="button"
              onClick={() => setAsk({ kind: "trim" })}
              className="rounded-full border border-[var(--danger)]/50 px-4 py-2 text-sm font-semibold text-[var(--danger)] outline-offset-2 transition-colors hover:bg-[var(--danger)]/10 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {t.trim(KEEP)}
            </button>
          )}
        </Panel>
      </div>

      {ask && (
        <Dialog
          title={ask.kind === "restore" ? t.restoreTitle : ask.kind === "remove" ? t.removeTitle : t.trimTitle}
          onClose={() => setAsk(null)}
          actions={
            <>
              <button type="button" onClick={() => setAsk(null)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.list.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (ask.kind === "restore") {
                    // The draft as it stands is kept first: a restore can always be undone.
                    if (!(await keep("restore", ""))) return setAsk(null);
                    const { content: old } = ask.version;
                    change(() => old);
                  } else if (ask.kind === "remove") await backend?.versions.remove(ask.version.id);
                  else await backend?.versions.trim(KEEP);
                  setAsk(null);
                  await load();
                }}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold ${ask.kind === "restore" ? "btn btn-solid" : "bg-[var(--danger)] text-bg"}`}
              >
                {ask.kind === "restore" ? t.restore : ask.kind === "remove" ? t.remove : t.trim(KEEP)}
              </button>
            </>
          }
        >
          {ask.kind === "restore"
            ? t.restoreBody
            : ask.kind === "remove"
              ? t.removeBody
              : t.trimBody((versions?.length ?? 0) - KEEP)}
        </Dialog>
      )}
    </div>
  );
}
