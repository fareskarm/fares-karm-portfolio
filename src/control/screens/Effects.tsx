import { useEffect, useRef, useState, type ReactNode } from "react";
import { LoaderCircle, Upload } from "lucide-react";
import type { Music, PageSettings } from "@/content/page";
import LogoStrip from "@/components/LogoStrip";
import Falling from "@/components/backdrop/Falling";
import { seasonKind } from "@/components/backdrop/drift";
import { effectAttributes, effects as builtIn, type Effects as Settings } from "@/content/theme";
import { followGlassLight } from "@/lib/glassLight";
import { useDraft } from "../draftContext";
import { Line, Text } from "../fields";
import { SOUND_ACCEPT, uploadSound } from "../media";
import { s } from "../strings";
import FriendPicker from "./effects/FriendPicker";
import NotFoundPicker from "./effects/NotFoundPicker";
import OfflinePicker from "./effects/OfflinePicker";
import PreloaderPicker from "./effects/PreloaderPicker";
import RandomRow from "./RandomRow";
import { Chip, Choice, Field, Panel, ScreenHead, Switch } from "../ui";

const t = s.effects;
type MusicKind = "builtIn" | "own" | "none";

/** A corner of the page to try a choice in: it wears the effects as they are set, whatever the dashboard wears. */
function Sample({ effects, hint, className = "p-5 sm:p-6", children }: { effects: Settings; hint: string; className?: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-muted">
        {t.try} · <span className="normal-case tracking-normal">{hint}</span>
      </p>
      <div
        {...effectAttributes(effects)}
        className={`mt-2 rounded-2xl border border-dashed border-line ${className}`}
        style={{
          backgroundImage:
            "radial-gradient(70% 130% at 0% 0%, color-mix(in srgb, var(--brand-teal) 26%, transparent), transparent 70%), radial-gradient(70% 130% at 100% 100%, color-mix(in srgb, var(--brand-blue) 26%, transparent), transparent 70%)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Everything that moves, lights up or sounds around the content: the pointer and what
 * follows it, the page's glows and corners, how buttons and cards behave, the strips of
 * brands, and the music. Each choice is drawn from the site's own colours and materials.
 */
export default function Effects() {
  const { content, change } = useDraft();
  const { effects, music } = content.page;
  const set = (patch: Partial<PageSettings>) => change((now) => ({ ...now, page: { ...now.page, ...patch } }));
  const pick =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      change((now) => ({ ...now, page: { ...now.page, effects: { ...now.page.effects, [key]: value } } }));
  const setMusic = (patch: Partial<Music>) => set({ music: { ...music, ...patch } });

  // The highlight of the sample card follows the mouse here as it does on the site.
  useEffect(() => followGlassLight(), []);

  const input = useRef<HTMLInputElement>(null);
  // "My own track" picked before a track is there: the built-in theme plays until one arrives.
  const [wantsOwn, setWantsOwn] = useState(false);
  // His track's address, kept while another choice is on, so coming back does not ask for it again.
  const [kept, setKept] = useState(music.src);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const kind: MusicKind = !music.on ? "none" : music.src || wantsOwn ? "own" : "builtIn";
  const pickKind = (next: MusicKind) => {
    setError("");
    if (music.src) setKept(music.src);
    setWantsOwn(next === "own");
    setMusic({ on: next !== "none", src: next === "own" ? music.src || kept : next === "builtIn" ? "" : music.src });
  };

  const send = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setSending(true);
    try {
      const track = await uploadSound(file);
      setKept(track.url);
      setMusic({ on: true, src: track.url });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t.music.errors.failed);
    }
    setSending(false);
  };

  const changed = JSON.stringify(effects) !== JSON.stringify(builtIn);
  const brands = content.clients.filter((client) => !client.hidden);

  return (
    <div>
      <ScreenHead kicker={s.groups.site} title={t.title} lead={t.note} />

      <div className="mt-8 space-y-4">
        {/* A site theme other than the site's own takes over some of what is set here. */}
        {content.page.skin !== "studio" && (
          <p className="rounded-2xl border border-line px-4 py-3 text-sm leading-relaxed text-muted">
            {t.skin(s.identity.skin.options[content.page.skin])}
          </p>
        )}

        <Panel title={t.groups.mouse}>
          <Choice
            title={t.pointer.title}
            value={effects.pointer}
            options={t.pointer.options}
            notes={{ ...t.pointer.notes, theme: t.pointer.byTheme(s.identity.skin.options[content.page.skin], t.pointer.brings[content.page.skin]) }}
            onChange={pick("pointer")}
          >
            {(effects.pointer === "tag" || effects.pointer === "comment") && (
              <div>
                <Line label={t.pointer.name} hint={t.pointer.nameHint} value={effects.pointerName} onChange={pick("pointerName")} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {[content.page.name, ...t.pointer.namePicks].map((name) => (
                    <Chip key={name} small on={effects.pointerName === name} onClick={() => pick("pointerName")(name)}>
                      {name}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
            {effects.pointer === "emoji" && (
              <div>
                <Line label={t.pointer.emoji} hint={t.pointer.emojiHint} value={effects.pointerEmoji} onChange={pick("pointerEmoji")} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {t.pointer.emojiPicks.map((emoji) => (
                    <Chip key={emoji} small on={effects.pointerEmoji === emoji} onClick={() => pick("pointerEmoji")(emoji)}>
                      {emoji}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </Choice>
          <RandomRow name="pointer" />
          <Choice
            title={t.backdrop.title}
            value={effects.backdrop}
            options={t.backdrop.options}
            notes={{ ...t.backdrop.notes, theme: t.backdrop.byTheme(s.identity.skin.options[content.page.skin], t.backdrop.brings[content.page.skin]) }}
            onChange={pick("backdrop")}
          />
          <RandomRow name="backdrop" />
        </Panel>

        <Panel title={t.groups.friend}>
          <FriendPicker
            value={content.page.friend}
            headline={content.hero.end.headline}
            onChange={(friend) => change((now) => ({ ...now, page: { ...now.page, friend } }))}
          />
          {content.page.friend.on && <RandomRow name="friend" hint={t.friend.random} />}
        </Panel>

        <Panel title={t.groups.open}>
          <PreloaderPicker
            page={content.page}
            photo={content.hero.scenes.find((scene) => !scene.hidden && scene.photo)?.photo ?? ""}
            onChange={(patch) => change((now) => ({ ...now, page: { ...now.page, preloader: { ...now.page.preloader, ...patch } } }))}
          />
          {content.page.preloader.on && <RandomRow name="preloader" />}
          <Choice title={t.load.title} value={effects.load} options={t.load.options} notes={t.load.notes} onChange={pick("load")}>
            {effects.load === "build" && (
              <div>
                <Text label={t.load.names} hint={t.load.namesHint} rows={5} value={effects.loadNames} onChange={pick("loadNames")} />
                <p className="mt-3 text-sm leading-relaxed text-muted">{t.load.see}</p>
              </div>
            )}
          </Choice>
        </Panel>

        <Panel title={t.groups.missing}>
          <NotFoundPicker value={content.page.notFound} onChange={(notFound) => change((now) => ({ ...now, page: { ...now.page, notFound } }))} />
          <RandomRow name="notFound" />
        </Panel>

        <Panel title={t.groups.offline}>
          <OfflinePicker
            value={content.page.offline}
            name={content.page.name}
            onChange={(offline) => change((now) => ({ ...now, page: { ...now.page, offline } }))}
          />
        </Panel>

        <Panel title={t.groups.page}>
          <Choice title={t.glow.title} value={effects.glow} options={t.glow.options} notes={t.glow.notes} onChange={pick("glow")} />
          <Choice title={t.corners.title} value={effects.corners} options={t.corners.options} notes={t.corners.notes} onChange={pick("corners")} />
          <RandomRow name="corners" />
          <Choice title={t.scrollbar.title} value={effects.scrollbar} options={t.scrollbar.options} notes={t.scrollbar.notes} onChange={pick("scrollbar")} />
          <Switch label={t.toTop} hint={t.toTopHint} checked={effects.toTop} onChange={pick("toTop")} />
        </Panel>

        <Panel title={t.groups.air}>
          <Choice title={t.falling.title} value={effects.falling} options={t.falling.options} notes={t.falling.notes} onChange={pick("falling")}>
            {effects.falling === "season" && (
              <p className="text-sm font-semibold">{t.falling.today(t.falling.options[seasonKind()])}</p>
            )}
            {effects.falling === "emoji" && (
              <div>
                <Line label={t.falling.emoji} hint={t.falling.emojiHint} value={effects.fallingEmoji} onChange={pick("fallingEmoji")} />
                <p className="mt-4 text-sm font-semibold text-muted">{t.falling.sets}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(t.falling.emojiSets).map(([name, set]) => (
                    <Chip key={name} small on={effects.fallingEmoji === set} onClick={() => pick("fallingEmoji")(set)}>
                      {name}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
            {effects.falling === "words" && (
              <div>
                <Text label={t.falling.words} hint={t.falling.wordsHint} rows={7} value={effects.fallingWords} onChange={pick("fallingWords")} />
                {effects.fallingWords !== builtIn.fallingWords && (
                  <button
                    type="button"
                    onClick={() => pick("fallingWords")(builtIn.fallingWords)}
                    className="mt-2 rounded-full px-3 py-2 text-sm font-medium text-muted underline-offset-4 outline-offset-2 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {t.falling.wordsReset}
                  </button>
                )}
              </div>
            )}
          </Choice>
          <RandomRow name="falling" />
          {/* With nothing in the air there is no amount of it and nowhere for it to be. */}
          {effects.falling !== "none" && (
            <>
              <Choice title={t.falling.amount} value={effects.fallingAmount} options={t.falling.amounts} onChange={pick("fallingAmount")} />
              {effects.falling === "words" ? (
                <p className="text-sm leading-relaxed text-muted">{t.falling.wordsBehind}</p>
              ) : (
                <Switch label={t.falling.front} hint={t.falling.frontHint} checked={effects.fallingFront} onChange={pick("fallingFront")} />
              )}
              <p className="text-sm leading-relaxed text-muted">{t.falling.note}</p>
              {/* A corner of the page with its own share of what falls: as much of it as is set,
                  and behind or in front of the card as it is set. Its ground is solid, so the
                  little that drifts behind the dashboard itself is not mistaken for it. */}
              <Sample effects={effects} hint={t.tryAir} className="relative isolate grid min-h-80 place-items-center overflow-hidden bg-bg p-5 sm:p-6">
                <Falling effects={effects} boxed />
                <div className="glass relative z-[1] max-w-sm rounded-3xl p-6">
                  <p className="text-xl font-extrabold tracking-tight">{t.sample.card}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{effects.fallingFront && effects.falling !== "words" ? t.falling.sampleFront : t.falling.sampleBehind}</p>
                </div>
              </Sample>
            </>
          )}
        </Panel>

        <Panel title={t.groups.buttons}>
          <Choice title={t.button.title} value={effects.button} options={t.button.options} notes={t.button.notes} onChange={pick("button")} />
          <RandomRow name="button" />
          <Sample effects={effects} hint={t.tryButtons}>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-solid rounded-full px-6 py-3 font-semibold">
                {t.sample.main}
              </button>
              <button type="button" className="btn btn-line rounded-full px-6 py-3 font-semibold">
                {t.sample.outline}
              </button>
            </div>
          </Sample>
          <p className="text-sm text-muted">{t.button.colours}</p>
        </Panel>

        <Panel title={t.groups.cards}>
          <Choice title={t.cards.title} value={effects.cards} options={t.cards.options} notes={t.cards.notes} onChange={pick("cards")} />
          <RandomRow name="cards" />
          <Switch label={t.cards.light} hint={t.cards.lightHint} checked={effects.cardLight} onChange={pick("cardLight")} />
          <Sample effects={effects} hint={t.tryCards}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="glass rounded-3xl p-6">
                <p className="text-xl font-extrabold tracking-tight">{t.sample.card}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t.sample.cardText}</p>
              </div>
              <div className="glass-panel grid grid-cols-2 gap-px overflow-hidden rounded-2xl">
                {["01", "02", "03", "04"].map((cell) => (
                  <div key={cell} className="glass-cell p-4">
                    <p className="font-mono text-xs text-muted">{cell}</p>
                    <p className="mt-1 text-sm font-semibold">{t.sample.cell}</p>
                  </div>
                ))}
              </div>
            </div>
          </Sample>
        </Panel>

        <Panel title={t.groups.motion}>
          <Choice title={t.strip.title} value={effects.strip} options={t.strip.options} notes={t.strip.notes} onChange={pick("strip")} />
          {brands.length > 0 && (
            <Sample effects={effects} hint={t.tryStrip} className="overflow-hidden pb-5">
              <LogoStrip brands={brands} />
            </Sample>
          )}
        </Panel>

        <Panel title={t.music.title}>
          <Choice<MusicKind> title={t.music.what} value={kind} options={t.music.kinds} notes={t.music.notes} onChange={pickKind}>
            {kind === "own" && (
              <div>
                <p className="text-sm font-semibold">{music.src ? t.music.playing(music.src.split("/").pop() ?? "") : t.music.noFile}</p>
                {music.src && <audio controls preload="none" src={music.src} className="mt-3 h-10 w-full max-w-sm" />}
                <input
                  ref={input}
                  type="file"
                  accept={SOUND_ACCEPT}
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden
                  onChange={(event) => {
                    void send(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => input.current?.click()}
                  className="btn btn-line mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
                >
                  {sending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
                  {sending ? t.music.sending : music.src ? t.music.replace : t.music.upload}
                </button>
                <p className="mt-2 text-sm text-muted">{t.music.rights}</p>
                <p role="alert" className="mt-2 text-sm font-medium text-[var(--danger)] empty:hidden">
                  {error}
                </p>
              </div>
            )}
            {kind === "own" && music.src && (
              <Field label={t.music.trackTitle} hint={t.music.trackTitleHint}>
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    value={music.title}
                    onChange={(event) => setMusic({ title: event.target.value })}
                    aria-describedby={describedBy}
                    className="control-input"
                  />
                )}
              </Field>
            )}
          </Choice>

          {/* With no music there is nothing to start and nothing to turn down. */}
          {kind !== "none" && (
            <>
              <Switch label={t.music.startsOn} hint={t.music.startsOnHint} checked={music.startsOn} onChange={(startsOn) => setMusic({ startsOn })} />
              <Field label={`${t.music.volume}: ${Math.round(music.volume * 100)}%`} hint={t.music.volumeHint}>
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={music.volume}
                    onChange={(event) => setMusic({ volume: Number(event.target.value) })}
                    aria-describedby={describedBy}
                    className="w-full max-w-sm accent-[var(--accent)]"
                  />
                )}
              </Field>
            </>
          )}
        </Panel>

        {changed && (
          <button
            type="button"
            onClick={() => set({ effects: builtIn })}
            className="rounded-full px-3 py-2 text-sm font-medium text-muted underline-offset-4 outline-offset-2 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t.reset}
          </button>
        )}
      </div>
    </div>
  );
}
