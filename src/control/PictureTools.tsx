import { useEffect, useId, useRef, useState } from "react";
import { Images, LoaderCircle, Upload, X } from "lucide-react";
import { ACCEPT, sizeText, uploadPicture } from "./media";
import { FolderSide, FolderTabs } from "./MediaFolders";
import { s } from "./strings";
import { IconButton, SearchBox } from "./ui";
import { useMedia } from "./useMedia";
import { useMediaFilter } from "./useMediaFilter";

const t = s.media;

const button =
  "btn btn-line inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60";

/**
 * The library over the page, to pick one of its pictures. The folders stand down the side:
 * the open one is where the pictures shown come from, and where an upload made here goes.
 * On a narrow screen they are a row of tabs over the pictures instead.
 */
function Picker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const headingId = useId();
  const media = useMedia();
  const { items, error, sending } = media;
  const filter = useMediaFilter(items, media.folders);
  const input = useRef<HTMLInputElement>(null);
  const into = filter.open ?? filter.folders.find((folder) => folder.key === filter.target);

  useEffect(() => {
    // Caught before the panel under it hears it, so Escape closes only the picker.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  // A picture uploaded here is the one wanted: it is picked as soon as it arrives.
  const send = async (file: File | undefined) => {
    if (!file) return;
    const [arrived] = await media.upload([file], filter.target);
    if (arrived) onPick(arrived.url);
  };

  return (
    <div className="control-layer fixed inset-0 z-[70] grid place-items-center p-4">
      <div className="absolute inset-0 animate-[control-fade_0.2s_ease-out] bg-black/60" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="relative flex h-[85dvh] w-full max-w-5xl animate-[control-rise_0.25s_ease-out] flex-col rounded-3xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h2 id={headingId} className="text-xl font-extrabold tracking-tight">
            {t.pickTitle}
          </h2>
          <IconButton label={s.close} onClick={onClose} className="-mr-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>

        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-56 shrink-0 border-r border-line p-3 pt-4 md:block">
            <FolderSide filter={filter} media={media} />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="space-y-3 border-b border-line px-5 py-3">
              {/* A wide window lists the folders at its side: the row is for a narrow one. */}
              <div className="md:hidden">
                <FolderTabs filter={filter} />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <SearchBox value={filter.query} onChange={filter.setQuery} label={t.search} autoFocus className="min-w-0 flex-1 sm:!w-auto" />
                <input
                  ref={input}
                  type="file"
                  accept={ACCEPT}
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden
                  onChange={(event) => {
                    void send(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <button type="button" disabled={sending > 0} onClick={() => input.current?.click()} className={`${button} max-w-full shrink-0`}>
                  {sending > 0 ? <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden /> : <Upload className="size-4 shrink-0" aria-hidden />}
                  <span className="truncate">{sending > 0 ? t.sending : into ? t.uploadInto(into.name) : t.upload}</span>
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {error && <p className="mb-3 text-sm font-medium text-[var(--danger)]">{error}</p>}
              {items && !filter.shown.length && (
                <p className="text-muted">
                  {!items.length ? t.pickEmpty : filter.open && !filter.open.count ? t.emptyFolder : t.none}
                </p>
              )}
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {filter.shown.map((item) => (
                  <li key={item.url}>
                    <button
                      type="button"
                      onClick={() => onPick(item.url)}
                      className="group block w-full rounded-2xl border border-line p-2 text-left -outline-offset-2 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <img src={item.url} alt="" loading="lazy" className="aspect-video w-full rounded-xl bg-fg/5 object-contain" />
                      <span className="mt-2 block truncate text-sm font-medium group-hover:text-accent">{item.name}</span>
                      <span className="block font-mono text-[0.6875rem] text-muted">{sizeText(item.size)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The two ways to fill a picture field without typing an address: send a picture from the
 * device, which lands in the media library and gets its address at once, or pick one that
 * is already there (and, there, choose the folder to send a new one into).
 * `shared`: the picture is for a link's share card, so an upload is kept as JPG.
 */
export default function PictureTools({ onPick, shared }: { onPick: (url: string) => void; shared?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);

  const send = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setSending(true);
    try {
      onPick((await uploadPicture(file, undefined, shared)).url);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t.errors.failed(file.name));
    }
    setSending(false);
  };

  return (
    <div className="mt-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            void send(event.target.files?.[0]);
            // The same file can be chosen again after a failure.
            event.target.value = "";
          }}
        />
        <button type="button" disabled={sending} onClick={() => input.current?.click()} className={button}>
          {sending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="size-4" aria-hidden />
          )}
          {sending ? t.sending : t.upload}
        </button>
        <button type="button" onClick={() => setPicking(true)} className={button}>
          <Images className="size-4" aria-hidden />
          {t.pick}
        </button>
      </div>
      <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)] empty:hidden">
        {error}
      </p>
      {picking && (
        <Picker
          onClose={() => setPicking(false)}
          onPick={(url) => {
            onPick(url);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}
