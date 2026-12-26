import { ArrowUpRight, Eye, EyeOff, GripVertical } from "lucide-react";
import { gameWords, offeredGames, offlineWords, type Offline } from "@/content/offline";
import { mountOffline } from "@/offline";
import { Line, Text } from "../../fields";
import { s } from "../../strings";
import { IconButton } from "../../ui";
import { useSortable } from "../../useSortable";
import ScreenStage from "./ScreenStage";

const t = s.effects.offline;

/**
 * The page a visitor gets when the internet is gone: which of its games are offered and in
 * what order, what it says, and the page itself live beside the list, to be played here as
 * a visitor would.
 */
export default function OfflinePicker({ value, name, onChange }: { value: Offline; name: string; onChange: (next: Offline) => void }) {
  const sortable = useSortable((id, to) => {
    const games = [...value.games];
    const from = games.findIndex((game) => game.id === id);
    if (from < 0) return;
    games.splice(to, 0, games.splice(from, 1)[0]);
    onChange({ ...value, games });
  });
  const write = (part: "title" | "line", text: string) => {
    const words = { ...value.words, [part]: text };
    if (!text.trim()) delete words[part];
    onChange({ ...value, words });
  };
  const offered = offeredGames(value).length;

  return (
    <div>
      <p className="font-semibold">{t.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{t.hint}</p>

      {/* The preview is the wider half: a game is played in it. */}
      <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="xl:order-2">
          <div className="xl:sticky xl:top-24">
            <ScreenStage stamp={JSON.stringify([value, name])} note={t.live} draw={(host) => mountOffline(host, value, { name, still: true })} />
            <a
              href="/offline.html?preview"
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
          <p className="font-semibold">{t.games}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{offered ? t.gamesHint(offered, value.games.length) : t.none}</p>
          <ul ref={sortable.listRef} className="mt-3 space-y-2">
            {value.games.map((game, index) => {
              const words = gameWords[game.id];
              const lifted = sortable.dragging === game.id;
              return (
                <li
                  key={game.id}
                  data-row={game.id}
                  className={`flex items-center gap-3 rounded-2xl border bg-surface/50 p-2.5 transition-[box-shadow,border-color,opacity] sm:p-3 ${
                    lifted ? "relative z-10 border-accent shadow-2xl" : "border-line"
                  } ${game.hidden ? "opacity-60" : ""}`}
                >
                  <button
                    type="button"
                    aria-label={t.drag(words.name)}
                    title={t.drag(words.name)}
                    {...sortable.handle(game.id)}
                    className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                      lifted ? "cursor-grabbing" : "cursor-grab"
                    }`}
                  >
                    <GripVertical className="size-5" aria-hidden />
                  </button>
                  <span className="w-5 shrink-0 font-mono text-xs text-muted">{String(index + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight">{words.name}</p>
                    <p className="mt-1 text-sm leading-snug text-muted">{t.about[game.id]}</p>
                  </div>
                  {game.hidden && (
                    <span className="shrink-0 rounded-full border border-dashed border-line px-2.5 py-1 font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em] text-muted">
                      {t.hidden}
                    </span>
                  )}
                  <IconButton
                    label={game.hidden ? t.show(words.name) : t.hide(words.name)}
                    aria-pressed={!!game.hidden}
                    onClick={() =>
                      onChange({
                        ...value,
                        games: value.games.map((other) => (other.id !== game.id ? other : game.hidden ? { id: game.id } : { id: game.id, hidden: true })),
                      })
                    }
                  >
                    {game.hidden ? <EyeOff className="size-[1.125rem]" aria-hidden /> : <Eye className="size-[1.125rem] text-muted" aria-hidden />}
                  </IconButton>
                </li>
              );
            })}
          </ul>

          <div className="mt-7 space-y-5 border-l-2 border-accent/40 pl-4">
            <p className="font-semibold">{t.words}</p>
            <Line label={t.headline} value={value.words.title ?? ""} example={offlineWords.title} onChange={(text) => write("title", text)} />
            <Text label={t.line} hint={t.wordsHint} rows={2} value={value.words.line ?? ""} example={offlineWords.line} onChange={(text) => write("line", text)} />
          </div>
          <p className="mt-6 text-sm leading-relaxed text-muted">{t.when}</p>
        </div>
      </div>
    </div>
  );
}
