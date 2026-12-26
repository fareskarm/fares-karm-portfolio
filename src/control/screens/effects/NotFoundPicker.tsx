import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { NOT_FOUND, notFoundWords, wordsOf, type NotFound, type NotFoundWords } from "@/content/notFound";
import { mountNotFound } from "@/notfound";
import { Line, Text } from "../../fields";
import { s } from "../../strings";
import { SearchBox } from "../../ui";
import ScreenStage from "./ScreenStage";

const t = s.effects.notFound;

/**
 * The page a visitor gets at an address the site does not have: which of the designs, with
 * the picked one live beside the list, and what it says. The words belong to the design:
 * each keeps its own, so trying another one loses nothing.
 */
export default function NotFoundPicker({ value, onChange }: { value: NotFound; onChange: (next: NotFound) => void }) {
  const [search, setSearch] = useState("");
  const asked = search.trim().toLowerCase();
  const shown = NOT_FOUND.filter((id) => !asked || [t.names[id], t.about[id], notFoundWords[id].button].some((text) => text.toLowerCase().includes(asked)));

  const design = value.design;
  const own = value.words[design] ?? {};
  const base = notFoundWords[design];
  const write = (part: keyof NotFoundWords, text: string) => {
    const next = { ...own, [part]: text };
    if (!text.trim()) delete next[part];
    const words = { ...value.words, [design]: next };
    if (!Object.keys(next).length) delete words[design];
    onChange({ ...value, words });
  };
  const changed = Object.keys(own).length > 0;

  return (
    <div>
      <p className="font-semibold">{t.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{t.hint}</p>

      <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="xl:order-2">
          <div className="xl:sticky xl:top-24">
            <ScreenStage
              stamp={JSON.stringify([design, wordsOf(value)])}
              note={t.live}
              draw={(host) => mountNotFound(host, design, wordsOf(value), { still: true })}
            />
            <a
              href="/page-not-found?preview"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline"
            >
              {t.open}
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>
        </div>

        <div className="min-w-0">
          <SearchBox value={search} onChange={setSearch} label={t.search} />
          <div role="group" aria-label={t.title} className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {shown.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={design === id}
                onClick={() => onChange({ ...value, design: id })}
                className={`rounded-2xl border p-4 text-left -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  design === id ? "border-accent bg-accent/10" : "border-line hover:border-accent"
                }`}
              >
                <span className="block font-semibold">{t.names[id]}</span>
                <span className="mt-1.5 block text-sm leading-snug text-muted">{t.about[id]}</span>
                <span className="mt-2.5 block font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em] text-muted">
                  {wordsOf(value, id).button}
                </span>
              </button>
            ))}
          </div>
          {!shown.length && <p className="mt-4 text-sm text-muted">{t.none}</p>}

          <div className="mt-7 space-y-5 border-l-2 border-accent/40 pl-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-semibold">{t.words(t.names[design])}</p>
              {changed && (
                <button
                  type="button"
                  onClick={() => {
                    const words = { ...value.words };
                    delete words[design];
                    onChange({ ...value, words });
                  }}
                  className="text-sm font-semibold text-accent underline-offset-4 hover:underline"
                >
                  {t.reset}
                </button>
              )}
            </div>
            <Line label={t.button} hint={t.buttonHint} value={own.button ?? ""} example={base.button} onChange={(text) => write("button", text)} />
            <Line label={t.headline} value={own.title ?? ""} example={base.title} onChange={(text) => write("title", text)} />
            <Text label={t.line} hint={t.wordsHint} rows={2} value={own.line ?? ""} example={base.line} onChange={(text) => write("line", text)} />
          </div>
        </div>
      </div>
    </div>
  );
}
