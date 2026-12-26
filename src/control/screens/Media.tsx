import { useMemo, useRef, useState, type DragEvent } from "react";
import { Check, Copy, LoaderCircle, Trash2, Upload } from "lucide-react";
import { hasUploadHost } from "@/lib/linked";
import type { MediaItem } from "../data/backend";
import { useDraft } from "../draftContext";
import { ACCEPT, sizeText } from "../media";
import MediaFilterBar from "../MediaFilterBar";
import { FoldersDialog } from "../MediaFolders";
import { mediaUse } from "../mediaUse";
import { s } from "../strings";
import { Dialog, IconButton, Kicker } from "../ui";
import { useMedia } from "../useMedia";
import { useMediaFilter } from "../useMediaFilter";

const t = s.media;

/**
 * Every picture of the site: the uploads and the ones it was built with. Add more, find
 * one, copy an address, delete one (a picture in use asks first and names where).
 */
export default function Media() {
  const { content } = useDraft();
  const media = useMedia();
  const { items, error, sending, upload, remove } = media;
  const filter = useMediaFilter(items, media.folders);
  // The folder that is open is where uploads go; with every folder shown, they go to Uploads.
  const into = filter.open;
  const [managing, setManaging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [copied, setCopied] = useState("");
  const [asking, setAsking] = useState<MediaItem | null>(null);

  // Every place of the site that shows a picture, looked up by the picture's address.
  const placesOf = useMemo(() => mediaUse(content), [content]);
  const askingPlaces = asking ? placesOf(asking.url) : [];

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void upload([...event.dataTransfer.files], filter.target);
  };

  const copy = async (item: MediaItem) => {
    await navigator.clipboard.writeText(item.url).catch(() => {});
    setCopied(item.url);
    window.setTimeout(() => setCopied((now) => (now === item.url ? "" : now)), 2000);
  };

  const total = items?.reduce((sum, item) => sum + item.size, 0) ?? 0;

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setOver(false)}
      onDrop={drop}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <Kicker>{s.groups.site}</Kicker>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{t.title}</h1>
          <p className="mt-3 text-muted">{items ? t.count(items.length, sizeText(total)) : t.loading}</p>
        </div>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            void upload([...(event.target.files ?? [])], filter.target);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={sending > 0}
          onClick={() => input.current?.click()}
          className="btn btn-solid inline-flex items-center gap-2 rounded-full py-3 pl-4 pr-6 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
        >
          {sending > 0 ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Upload className="size-5" aria-hidden />}
          {sending > 0 ? t.sendingCount(sending) : into ? t.uploadInto(into.name) : t.uploadMany}
        </button>
      </div>

      <div
        className={`mt-8 rounded-2xl border border-dashed p-4 text-sm leading-relaxed transition-colors sm:p-5 ${
          over ? "border-accent bg-accent/10 text-fg" : "border-line text-muted"
        }`}
      >
        <p>{over ? (into ? t.dropInto(into.name) : t.dropNow) : t.note}</p>
      </div>
      <p role="alert" className="mt-3 text-sm font-medium text-[var(--danger)] empty:hidden">
        {error}
      </p>

      {items && (
        <div className="mt-6">
          <MediaFilterBar filter={filter} onManage={() => setManaging(true)} />
        </div>
      )}
      {items && !filter.shown.length && (
        <p className="mt-12 text-center text-muted">{!items.length ? t.empty : into && !into.count ? t.emptyFolder : t.none}</p>
      )}

      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {filter.shown.map((item) => {
          const places = placesOf(item.url);
          return (
          <li key={item.url} className="flex flex-col rounded-2xl border border-line bg-surface/50 p-2.5">
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              title={t.open}
              className="relative block rounded-xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <img src={item.url} alt="" loading="lazy" decoding="async" className="aspect-video w-full rounded-xl bg-fg/5 object-contain" />
              {places.length > 0 && (
                <span
                  title={places.join("\n")}
                  className="absolute left-2 top-2 rounded-full border border-accent bg-bg px-2 py-0.5 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-accent"
                >
                  {t.used}
                </span>
              )}
            </a>
            <p className="mt-2.5 truncate px-1 text-sm font-semibold" title={item.name}>
              {item.name}
            </p>
            <div className="mt-1 flex items-center gap-2 pl-1">
              <span className="whitespace-nowrap font-mono text-[0.6875rem] text-muted" title={media.folders.find((folder) => folder.key === item.folder)?.name}>
                {sizeText(item.size)}
              </span>
              <span className="ml-auto flex">
                <IconButton label={copied === item.url ? t.copied : `${t.copy}: ${item.name}`} onClick={() => void copy(item)}>
                  {copied === item.url ? (
                    <Check className="size-[1.125rem] text-accent" aria-hidden />
                  ) : (
                    <Copy className="size-[1.125rem]" aria-hidden />
                  )}
                </IconButton>
                <IconButton label={`${t.remove}: ${item.name}`} onClick={() => setAsking(item)} className="hover:text-[var(--danger)]">
                  <Trash2 className="size-[1.125rem]" aria-hidden />
                </IconButton>
              </span>
            </div>
          </li>
          );
        })}
      </ul>

      {managing && <FoldersDialog media={media} filter={filter} onClose={() => setManaging(false)} />}

      {asking && (
        <Dialog
          title={askingPlaces.length ? t.removeUsedTitle : t.removeTitle}
          onClose={() => setAsking(null)}
          actions={
            <>
              <button type="button" onClick={() => setAsking(null)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {t.keep}
              </button>
              <button
                type="button"
                onClick={() => {
                  void remove(asking);
                  setAsking(null);
                }}
                className="rounded-full bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-bg"
              >
                {askingPlaces.length ? t.removeAnyway : t.remove}
              </button>
            </>
          }
        >
          {askingPlaces.length ? (
            <>
              <p>{t.removeUsedLead(asking.name)}</p>
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto font-semibold text-fg">
                {askingPlaces.map((place) => (
                  <li key={place}>{place}</li>
                ))}
              </ul>
              <p className="mt-3">{t.removeUsedAfter}</p>
            </>
          ) : (
            <p>{t.removeBody(asking.name)}</p>
          )}
          <p className="mt-3 text-sm">{asking.site ? t.removeKept : hasUploadHost ? t.removeKeptHost : t.removeGone}</p>
        </Dialog>
      )}
    </div>
  );
}
