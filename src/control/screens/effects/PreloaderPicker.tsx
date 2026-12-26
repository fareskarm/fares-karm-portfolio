import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { PageSettings } from "@/content/page";
import { PRELOADERS, PRELOADER_TAGS, preloaderTags, type Preloader, type PreloaderId, type PreloaderTag } from "@/content/preloader";
import { lookVariables } from "@/content/theme";
import { preloader as engine } from "@/lib/preloader";
import { Text } from "../../fields";
import { s } from "../../strings";
import { Chip, Choice, Follows, SearchBox, Switch, TabRow } from "../../ui";

const t = s.effects.preloader;

/** The screens the preview stands for: a laptop's and a phone's, in CSS pixels. */
const SCREEN = { wide: [1280, 800], tall: [390, 800] } as const;

/**
 * The picked design, playing in a box: drawn by the same script that draws it on the live
 * page (src/preloader/engine.js), in the site's own colours, over the hero's first
 * photograph, which is what it uncovers there. It is drawn at a real screen's size and
 * shrunk to fit, so what shows is that screen exactly, down to where a line would be cut.
 * It plays once, then waits to be played again.
 */
function Stage({ page, photo, design }: { page: PageSettings; photo: string; design: PreloaderId }) {
  const frame = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);
  const [width, height] = tall ? SCREEN.tall : SCREEN.wide;
  // How much the screen is shrunk to fit its frame.
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const box = frame.current;
    if (!box) return;
    const fit = () => setScale(box.clientWidth / width);
    fit();
    const sized = new ResizeObserver(fit);
    sized.observe(box);
    return () => sized.disconnect();
  }, [width]);
  const [turn, setTurn] = useState(0);
  const [ended, setEnded] = useState("");
  const run = `${design}:${tall}:${turn}`;
  // Read when a play starts: a line being typed does not start it over at every letter.
  const pageRef = useRef(page);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  useEffect(() => {
    const api = engine();
    if (!api || !host.current) return;
    const now = pageRef.current;
    const playing = api.mount(host.current, design, {
      box: true,
      force: true,
      name: now.name,
      motto: now.footer.motto,
      logo: now.logo.src,
      lines: now.preloader.lines,
      vars: lookVariables(now.theme, "dark"),
    });
    let live = true;
    void playing.finish().then(() => {
      if (live) setEnded(run);
    });
    return () => {
      live = false;
      playing.remove();
    };
  }, [design, run]);

  const seconds = ((engine()?.time(design) ?? 0) / 1000).toFixed(1);

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <p className="mr-auto font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-muted">{t.preview}</p>
        <Chip small on={!tall} onClick={() => setTall(false)}>
          {t.wide}
        </Chip>
        <Chip small on={tall} onClick={() => setTall(true)}>
          {t.tall}
        </Chip>
      </div>
      <div
        ref={frame}
        className={`relative mx-auto mt-2 overflow-hidden rounded-2xl border border-line bg-black ${tall ? "w-56" : "w-full"}`}
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div ref={host} className="absolute left-0 top-0 origin-top-left overflow-hidden" style={{ width, height, transform: `scale(${scale})` }}>
          {photo && <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />}
        </div>
        {!engine() && <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted">{t.missing}</p>}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{t.time(seconds)}</p>
        <button
          type="button"
          onClick={() => setTurn(turn + 1)}
          className="btn btn-line inline-flex shrink-0 items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <RotateCcw className={`size-4 ${ended === run ? "" : "animate-spin [animation-direction:reverse] motion-reduce:animate-none"}`} aria-hidden />
          {t.again}
        </button>
      </div>
    </div>
  );
}

/**
 * The preloader: on or off, which of the designs, with the picked one playing beside
 * the list, how often a visitor gets it, and the lines of the one design that is written.
 */
export default function PreloaderPicker({ page, photo, onChange }: { page: PageSettings; photo: string; onChange: (patch: Partial<Preloader>) => void }) {
  const set = page.preloader;
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState<PreloaderTag | "all">("all");
  const asked = search.trim().toLowerCase();
  const shown = PRELOADERS.filter(
    (id) =>
      (tag === "all" || preloaderTags[id].includes(tag)) &&
      (!asked || [t.names[id], t.about[id], ...preloaderTags[id].map((one) => t.tags[one])].some((text) => text.toLowerCase().includes(asked))),
  );

  return (
    <div>
      <Switch label={t.title} hint={t.hint} checked={set.on} onChange={(on) => onChange({ on })} />
      {set.on && (
        <Follows>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="xl:order-2">
              <div className="xl:sticky xl:top-24">
                <Stage page={page} photo={photo} design={set.design} />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <SearchBox value={search} onChange={setSearch} label={t.search} />
                <TabRow label={t.tagsLabel} className="min-w-0 flex-1">
                  {(["all", ...PRELOADER_TAGS] as const).map((one) => (
                    <Chip key={one} small on={tag === one} onClick={() => setTag(one)}>
                      {t.tags[one]}
                    </Chip>
                  ))}
                </TabRow>
              </div>
              <div role="group" aria-label={t.title} className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {shown.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={set.design === id}
                    onClick={() => onChange({ design: id })}
                    className={`rounded-2xl border p-4 text-left -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                      set.design === id ? "border-accent bg-accent/10" : "border-line hover:border-accent"
                    }`}
                  >
                    {/* A long name with three kinds does not fit one line: the kinds drop under the name. */}
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <span className="font-semibold">{t.names[id]}</span>
                      <span className="font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em] text-muted">
                        {preloaderTags[id].map((one) => t.tags[one]).join(" · ")}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-sm leading-snug text-muted">{t.about[id]}</span>
                  </button>
                ))}
              </div>
              {!shown.length && <p className="mt-4 text-sm text-muted">{t.none}</p>}
            </div>
          </div>

          {set.design === "excuses" && <Text label={t.lines} hint={t.linesHint} rows={6} value={set.lines} onChange={(lines) => onChange({ lines })} />}
          <Choice title={t.often.title} value={set.often} options={t.often.options} notes={t.often.notes} onChange={(often) => onChange({ often })} />
          <p className="text-sm leading-relaxed text-muted">{t.rules}</p>
        </Follows>
      )}
    </div>
  );
}
