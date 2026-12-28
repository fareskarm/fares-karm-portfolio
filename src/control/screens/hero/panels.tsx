// What stands at the side of the studio: the settings of whatever is picked, and only those.

import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Copy, Eye, EyeOff, Image as ImageIcon, Play, Trash2, Type } from "lucide-react";
import {
  ALIGNS,
  CAPTIONS,
  END_OVERS,
  ENDS,
  FRAMES,
  GRADES,
  LOOKS,
  LOOK_IDS,
  MOTIONS,
  OVERS,
  PLACES,
  SCENE_OVERS,
  SHAPES,
  STORIES,
  WEIGHTS,
  type Cut,
  type FilmSettings,
  type FilmStyle,
  type OverId,
  type SceneLayer,
} from "@/content/hero-film";
import type { CoverWay } from "@/content/hero-scenes";
import type { HeroContent, SceneItem } from "@/content/parts";
import { INK, inkOf } from "@/components/hero/layers";
import { Line, PictureField, Text } from "../../fields";
import { inserted, moved, newId } from "../../listTools";
import PictureTools from "../../PictureTools";
import { s } from "../../strings";
import { Chip, Choice, Dialog, IconButton, SearchBox, Switch, TabRow } from "../../ui";
import { Where } from "../SectionEditor";
import { reshaped } from "./opening";
import ColourWheel from "./ColourWheel";
import Sample from "./Sample";
import { OverList } from "./OverPanel";
import { BRAND, options, small, type SetFilm } from "./overs";
import { CutPicker, EffectPicker, Picture, SampleCard, Slider } from "./controls";

const t = s.hero.studio;
const f = s.hero.fields;

/** A row of tabs at the top of a panel. */
export function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: Record<string, string>; value: T; onChange: (next: T) => void }) {
  return (
    <TabRow label={label} className="-mx-1 px-1">
      <div className="flex w-max gap-1.5">
        {Object.entries(tabs).map(([id, name]) => (
          <Chip key={id} small on={id === value} onClick={() => onChange(id as T)}>
            {name}
          </Chip>
        ))}
      </div>
    </TabRow>
  );
}

export type FilmTab = "looks" | "story" | "effects" | "words" | "pace";

/** The settings of the whole film. */
export function FilmPanel({
  film,
  shots,
  tab,
  onChange,
  onShow,
  onOver,
}: {
  film: FilmSettings;
  shots: HTMLCanvasElement[];
  tab: FilmTab;
  /** `what`: the setting being changed, so one slide of a slider is one step of Undo. */
  onChange: (patch: Partial<FilmSettings>, what: string) => void;
  /** Plays one move of the film, to see what was just picked. */
  onShow: () => void;
  /** Takes up one of the things over the picture. */
  onOver: (id: OverId) => void;
}) {
  if (tab === "looks") {
    const wears = (look: FilmStyle) => (Object.keys(look) as (keyof FilmStyle)[]).every((key) => JSON.stringify(film[key]) === JSON.stringify(look[key]));
    return (
      <div>
        <p className="text-sm leading-relaxed text-muted">{t.looksNote}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {LOOK_IDS.map((id) => {
            const look: FilmStyle = LOOKS[id];
            return (
              <SampleCard
                key={id}
                on={wears(look)}
                name={t.looks[id].name}
                about={t.looks[id].about}
                onClick={() => {
                  onChange(look, "look");
                  onShow();
                }}
              >
                <Sample shots={shots} story={look.story} cut={look.cut} grade={look.grade} effects={look.effects} />
              </SampleCard>
            );
          })}
        </div>
      </div>
    );
  }
  if (tab === "story")
    return (
      <div className="space-y-7">
        <div>
          <p className="text-sm font-semibold">{t.story}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {STORIES.map((id) => (
              <SampleCard
                key={id}
                on={film.story === id}
                name={t.stories[id].name}
                about={t.stories[id].about}
                onClick={() => {
                  onChange({ story: id }, "story");
                  onShow();
                }}
              >
                <Sample shots={shots} story={id} cut="mix" />
              </SampleCard>
            ))}
          </div>
        </div>
        {(film.story === "cuts" || film.story === "dive") && (
          <div>
            <p className="text-sm font-semibold">{film.story === "cuts" ? t.cut : t.cutDive}</p>
            <p className="mb-3 mt-1 text-sm leading-snug text-muted">{t.cutNote}</p>
            <CutPicker
              shots={shots}
              value={film.cut}
              mix
              onPick={(cut) => {
                onChange({ cut }, "cut");
                if (film.story === "cuts") onShow();
              }}
            />
          </div>
        )}
      </div>
    );
  if (tab === "effects")
    return (
      <EffectPicker
        grade={film.grade}
        effects={film.effects}
        onGrade={(grade) => onChange({ grade }, "grade")}
        onEffects={(effects) => onChange({ effects }, "effects")}
      />
    );
  if (tab === "words")
    return (
      <div className="space-y-7">
        <div>
          <p className="text-sm font-semibold">{t.overs}</p>
          <p className="mb-3 mt-1 text-sm leading-snug text-muted">{t.oversNote}</p>
          <OverList ids={OVERS} film={film} search onPick={onOver} onFilm={onChange} />
        </div>
        <Choice
          title={t.caption}
          value={film.caption}
          options={options(CAPTIONS, t.captions)}
          onChange={(caption) => {
            onChange({ caption }, "caption");
            onShow();
          }}
        />
        <Choice title={t.place} value={film.place} options={options(PLACES, t.places)} onChange={(place) => onChange({ place }, "place")} />
        <Slider label={t.shade} value={film.shade} step={5} shown={t.percent(film.shade)} onChange={(shade) => onChange({ shade }, "shade")} />
      </div>
    );
  return (
    <div className="space-y-7">
      <Slider label={t.pace} hint={t.paceNote} min={0.4} max={2} step={0.05} value={film.pace} shown={t.paceUnit(film.pace.toFixed(2))} onChange={(pace) => onChange({ pace }, "pace")} />
      <Slider label={t.hold} min={0} max={0.6} step={0.02} value={film.hold} shown={t.percent(Math.round(film.hold * 100))} onChange={(hold) => onChange({ hold }, "hold")} />
      <Slider label={t.auto} min={1} max={8} step={0.2} value={film.play} shown={t.seconds(film.play.toFixed(1))} onChange={(play) => onChange({ play }, "play")} />
    </div>
  );
}

export type SceneTab = "scene" | "pieces" | "opening" | "effects";
type SetScene = (patch: Partial<SceneItem>, what: string) => void;

function SceneBasics({
  scene,
  first,
  last,
  onChange,
  onMove,
  onCopy,
  onDelete,
  words,
}: {
  scene: SceneItem;
  first: boolean;
  last: boolean;
  onChange: SetScene;
  onMove: (by: number) => void;
  onCopy: () => void;
  onDelete: () => void;
  /** The list of its words on the picture. */
  words: ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  const time = scene.time ?? 1;
  return (
    <div className="space-y-6">
      <Line label={t.title} value={scene.title} example={f.titleExample} onChange={(title) => onChange({ title }, "title")} />
      <Text label={t.line} rows={2} value={scene.line} onChange={(line) => onChange({ line }, "line")} />
      <div>
        <p className="mb-3 text-sm font-semibold">{t.oversOfScene}</p>
        {words}
      </div>
      <Picture label={t.photo} hint={t.photoHint} src={scene.photo} onPick={(photo) => onChange({ photo }, "photo")} />
      <Slider label={t.time} min={0.5} max={2.5} step={0.1} value={time} shown={t.times(time.toFixed(1))} onChange={(next) => onChange({ time: next === 1 ? undefined : next }, "time")} />
      <Switch label={t.hide} checked={!!scene.hidden} onChange={(on) => onChange({ hidden: on || undefined }, "hidden")} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={first} onClick={() => onMove(-1)} className={small}>
          <ArrowLeft className="size-4" aria-hidden />
          {t.earlier}
        </button>
        <button type="button" disabled={last} onClick={() => onMove(1)} className={small}>
          {t.later}
          <ArrowRight className="size-4" aria-hidden />
        </button>
        <button type="button" onClick={onCopy} className={small}>
          <Copy className="size-4" aria-hidden />
          {t.copy}
        </button>
        <button type="button" onClick={() => setAsking(true)} className={`${small} text-[var(--danger)]`}>
          <Trash2 className="size-4" aria-hidden />
          {t.remove}
        </button>
      </div>
      {asking && (
        <Dialog
          title={t.removeTitle}
          onClose={() => setAsking(false)}
          actions={
            <>
              <button type="button" onClick={() => setAsking(false)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.bar.cancel}
              </button>
              <button type="button" onClick={onDelete} className="rounded-full bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-bg">
                {t.remove}
              </button>
            </>
          }
        >
          {t.removeBody}
        </Dialog>
      )}
    </div>
  );
}

const newLayer = (what: Partial<SceneLayer>): SceneLayer => ({
  id: newId("piece"),
  x: 0.5,
  y: 0.4,
  w: 0.24,
  turn: 0,
  shape: "own",
  frame: "border",
  light: 100,
  warm: 0,
  motion: "still",
  ...what,
});

/** One piece's own settings. */
function PieceEditor({ layer, onChange }: { layer: SceneLayer; onChange: (patch: Partial<SceneLayer>, what: string) => void }) {
  const wordy = layer.src === undefined;
  return (
    <div className="space-y-6">
      {wordy ? (
        <>
          <Text label={t.text} hint={t.textHint} rows={2} value={layer.text ?? ""} onChange={(text) => onChange({ text }, "text")} />
          <ColourWheel label={t.ink} value={inkOf(layer.ink)} swatches={BRAND} onChange={(ink) => onChange({ ink }, "ink")} />
          <Choice title={t.weight} value={layer.weight ?? "heavy"} options={options(WEIGHTS, t.weights)} onChange={(weight) => onChange({ weight }, "weight")} />
          {/* One line has nothing to stand against. */}
          {layer.text?.trim().includes("\n") && (
            <Choice title={t.align} value={layer.align ?? "center"} options={options(ALIGNS, t.aligns)} onChange={(align) => onChange({ align }, "align")} />
          )}
        </>
      ) : (
        <>
          <Picture label={t.pieceName} src={layer.src} onPick={(src) => onChange({ src }, "src")} />
          <Choice title={t.frameOf} value={layer.frame} options={options(FRAMES, t.frames)} onChange={(frame) => onChange({ frame }, "frame")} />
          <Choice title={t.shape} value={layer.shape} options={options(SHAPES.filter((shape) => shape !== "place" || layer.ratio), t.shapes)} onChange={(shape) => onChange({ shape }, "shape")} />
          <Choice
            title={t.colours}
            value={layer.tint ? "one" : "own"}
            options={t.coloured}
            notes={{ one: t.colouredNote }}
            onChange={(way) => onChange({ tint: way === "one" ? INK.yellow : undefined }, "tint")}
          >
            {layer.tint && <ColourWheel label={t.ink} value={inkOf(layer.tint)} swatches={BRAND} onChange={(tint) => onChange({ tint }, "tint")} />}
          </Choice>
        </>
      )}
      <Choice title={t.motion} value={layer.motion} options={options(MOTIONS, t.motions)} notes={t.motionNotes} onChange={(motion) => onChange({ motion }, "motion")} />
      <Slider label={t.size} min={2} max={120} value={Math.round(layer.w * 100)} shown={t.percent(Math.round(layer.w * 100))} onChange={(w) => onChange({ w: w / 100 }, "w")} />
      <Slider label={t.turn} min={-180} max={180} step={0.5} value={layer.turn} shown={t.degrees(layer.turn)} onChange={(turn) => onChange({ turn }, "turn")} />
      <Slider label={t.light} min={10} value={layer.light} shown={t.percent(layer.light)} onChange={(light) => onChange({ light }, "light")} />
      <Slider label={t.warm} value={layer.warm} shown={t.percent(layer.warm)} onChange={(warm) => onChange({ warm }, "warm")} />
    </div>
  );
}

function Pieces({
  scene,
  piece,
  onPick,
  onChange,
  onOpening,
}: {
  scene: SceneItem;
  piece?: string;
  onPick: (id?: string) => void;
  onChange: (next: SceneLayer[], what: string) => void;
  onOpening: () => void;
}) {
  const layers = scene.layers ?? [];
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const at = layers.findIndex((layer) => layer.id === piece);
  const layer = layers[at];
  const add = (what: Partial<SceneLayer>) => {
    const next = newLayer(what);
    onChange([...layers, next], "add");
    onPick(next.id);
    setAdding(false);
  };
  if (layer)
    return (
      <div>
        <div className="mb-5 flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => onPick(undefined)} className={`${small} mr-auto`}>
            <ArrowLeft className="size-4" aria-hidden />
            {t.back}
          </button>
          <IconButton label={t.front} disabled={at === layers.length - 1} onClick={() => onChange(moved(layers, at, at + 1), "order")} className="disabled:opacity-30">
            <ChevronUp className="size-[1.125rem]" aria-hidden />
          </IconButton>
          <IconButton label={t.behind} disabled={at === 0} onClick={() => onChange(moved(layers, at, at - 1), "order")} className="disabled:opacity-30">
            <ChevronDown className="size-[1.125rem]" aria-hidden />
          </IconButton>
          <IconButton
            label={t.copyPiece}
            onClick={() => {
              const copy = { ...layer, id: newId("piece"), x: layer.x + 0.03, y: layer.y + 0.04 };
              onChange(inserted(layers, at + 1, copy), "copy");
              onPick(copy.id);
            }}
          >
            <Copy className="size-[1.125rem]" aria-hidden />
          </IconButton>
          <IconButton
            label={t.removePiece}
            onClick={() => {
              onChange(layers.filter((other) => other !== layer), "remove");
              onPick(undefined);
            }}
            className="hover:text-[var(--danger)]"
          >
            <Trash2 className="size-[1.125rem]" aria-hidden />
          </IconButton>
        </div>
        <PieceEditor
          key={layer.id}
          layer={layer}
          onChange={(patch, what) => onChange(layers.map((other) => (other === layer ? { ...layer, ...patch } : other)), `${layer.id}-${what}`)}
        />
      </div>
    );
  const asked = search.trim().toLowerCase();
  const nameOf = (one: SceneLayer) => one.text?.split("\n")[0] || (one.src ? decodeURIComponent(one.src.split("/").pop()!.replace(/\.\w+$/, "")).replace(/[-_]+/g, " ") : t.pieceWords);
  // The one in front comes first, as it lies on the picture.
  const list = [...layers].reverse().filter((one) => nameOf(one).toLowerCase().includes(asked));
  return (
    <div>
      <p className="text-sm leading-relaxed text-muted">{t.piecesNote}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)} className={small}>
          <ImageIcon className="size-4" aria-hidden />
          {t.addPicture}
        </button>
        <button type="button" onClick={() => add({ text: t.newWords, ink: "white", frame: "none", w: 0.3 })} className={small}>
          <Type className="size-4" aria-hidden />
          {t.addWords}
        </button>
      </div>
      {adding && <PictureTools onPick={(src) => add({ src })} />}
      {layers.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">{t.noPieces}</p>
      ) : (
        <>
          <SearchBox value={search} onChange={setSearch} label={t.findPiece} className="mt-5 sm:!w-full" />
          {list.length === 0 && <p className="mt-3 text-sm text-muted">{t.noPiece}</p>}
          <ul className="mt-3 space-y-1.5">
            {list.map((one) => (
              <li key={one.id} className="flex items-center gap-1 rounded-xl border border-line bg-surface/50 pr-1">
                <button
                  type="button"
                  onClick={() => onPick(one.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 text-left -outline-offset-2 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="grid h-10 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#05080f] text-white">
                    {one.src ? <img src={one.src} alt="" className="size-full object-cover" /> : <Type className="size-4" aria-hidden />}
                  </span>
                  <span className={`truncate text-sm font-semibold ${one.hidden ? "text-muted line-through" : ""}`}>{nameOf(one)}</span>
                </button>
                <IconButton
                  label={one.hidden ? t.showPiece : t.hidePiece}
                  onClick={() => onChange(layers.map((other) => (other === one ? { ...one, hidden: !one.hidden || undefined } : other)), "hide")}
                >
                  {one.hidden ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </IconButton>
              </li>
            ))}
          </ul>
        </>
      )}
      {!scene.flat && (
        <div className="mt-7">
          <p className="text-sm font-semibold">{t.inOpening}</p>
          <p className="mt-1 text-sm leading-snug text-muted">{t.inOpeningNote}</p>
          <button
            type="button"
            onClick={onOpening}
            className="mt-3 flex w-full items-center gap-3 rounded-xl border border-line bg-surface/50 p-1.5 text-left outline-offset-2 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            {scene.cover?.pictures.map((src, i) => (
              <img key={i} src={src} alt="" className="h-10 w-14 shrink-0 rounded-lg bg-[#05080f] object-cover" />
            ))}
            <span className="min-w-0 flex-1 truncate px-1 py-2 text-sm font-semibold">{scene.cover ? f.covers[scene.cover.opens] : t.inOpeningNext}</span>
            <ArrowRight className="mr-2 size-4 shrink-0" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

function Opening({ scene, story, onChange }: { scene: SceneItem; story: FilmSettings["story"]; onChange: SetScene }) {
  const { cover } = scene;
  /** One picture of the cover changed, added after the last, or taken out (an empty address). */
  const setPicture = (at: number, src: string) => {
    if (!cover) return;
    const pictures = [...cover.pictures];
    if (src) pictures[at] = src;
    else pictures.splice(at, 1);
    onChange({ cover: { ...cover, pictures } }, "cover-picture");
  };
  return (
    <div className="space-y-6">
      <Choice
        title={t.flat}
        value={scene.flat ? "flat" : "opening"}
        options={t.flats}
        notes={{ flat: t.flatNote }}
        onChange={(way) => onChange({ flat: way === "flat" || undefined }, "flat")}
      />
      {!scene.flat && (
        <>
          <p className="text-sm leading-relaxed text-muted">{t.openingNote}</p>
          {(scene.next || story !== "dive") && <p className="rounded-2xl border border-line p-3 text-sm leading-snug text-muted">{t.openingElsewhere}</p>}
          <Choice title={f.shape} value={scene.portal.shape ?? "rectangle"} options={f.shapes} onChange={(shape) => onChange({ portal: reshaped(scene.portal, shape) }, "shape")} />
          <Choice
            title={f.cover}
            value={cover?.opens ?? "none"}
            options={f.covers}
            onChange={(way: CoverWay | "none") => onChange({ cover: way === "none" ? undefined : { pictures: cover?.pictures ?? [], opens: way } }, "cover")}
          >
            {cover && (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-muted">{f.coverHint}</p>
                {cover.opens !== "iris" &&
                  // A page scrolls alone. The others may hold several pictures, and offer one more until six.
                  [...cover.pictures, ""]
                    .slice(0, cover.opens === "page" ? 1 : 6)
                    .map((src, at) => (
                      <PictureField key={at} label={at ? f.coverMore : f.coverPicture} hint={at && !src ? f.coverMoreHint : undefined} value={src} onChange={(picture) => setPicture(at, picture)} />
                    ))}
              </div>
            )}
          </Choice>
          <Slider label={t.roll} min={-8} max={8} step={0.5} value={scene.tilt} shown={t.degrees(scene.tilt)} onChange={(tilt) => onChange({ tilt }, "tilt")} />
        </>
      )}
    </div>
  );
}

/** The settings of one scene. */
export function ScenePanel({
  scene,
  film,
  tab,
  piece,
  first,
  last,
  onChange,
  onPiece,
  onOpening,
  onOver,
  onFilm,
  onMove,
  onCopy,
  onDelete,
}: {
  scene: SceneItem;
  film: FilmSettings;
  tab: SceneTab;
  piece?: string;
  first: boolean;
  last: boolean;
  onChange: SetScene;
  onPiece: (id?: string) => void;
  /** Asked for from the list of pieces: the opening's own settings. */
  onOpening: () => void;
  onOver: (id: OverId) => void;
  onFilm: SetFilm;
  onMove: (by: number) => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  if (tab === "pieces")
    return <Pieces scene={scene} piece={piece} onPick={onPiece} onOpening={onOpening} onChange={(layers, what) => onChange({ layers: layers.length ? layers : undefined }, `piece-${what}`)} />;
  if (tab === "opening") return <Opening scene={scene} story={film.story} onChange={onChange} />;
  if (tab === "effects") {
    const own = !!(scene.grade || scene.effects);
    return (
      <Choice
        title={t.own}
        value={own ? "own" : "film"}
        options={t.owns}
        // Its own starts from what the film wears, so nothing changes until something is changed.
        onChange={(way) => onChange(way === "own" ? { grade: film.grade, effects: film.effects } : { grade: undefined, effects: undefined }, "own")}
      >
        {own && (
          <EffectPicker
            grade={scene.grade && GRADES.includes(scene.grade) ? scene.grade : film.grade}
            effects={scene.effects ?? film.effects}
            onGrade={(grade) => onChange({ grade }, "grade")}
            onEffects={(effects) => onChange({ effects }, "effects")}
          />
        )}
      </Choice>
    );
  }
  return (
    <SceneBasics
      scene={scene}
      first={first}
      last={last}
      onChange={onChange}
      onMove={onMove}
      onCopy={onCopy}
      onDelete={onDelete}
      words={<OverList ids={SCENE_OVERS} film={film} scene={scene} onPick={onOver} onFilm={onFilm} onScene={onChange} />}
    />
  );
}

/** The move between two scenes. */
export function JoinPanel({ scene, film, shots, onPick, onPlay }: { scene: SceneItem; film: FilmSettings; shots: HTMLCanvasElement[]; onPick: (cut: Cut | undefined) => void; onPlay: () => void }) {
  return (
    <div>
      <p className="text-sm leading-relaxed text-muted">{t.joinNote}</p>
      <button type="button" onClick={onPlay} className={`${small} my-4`}>
        <Play className="size-4" aria-hidden />
        {t.joinPlay}
      </button>
      <CutPicker
        shots={shots}
        value={scene.next}
        own={
          <SampleCard on={!scene.next} name={t.joinOwn} about={film.story === "dive" && scene.flat ? t.cuts[film.cut] : t.stories[film.story].name} onClick={() => onPick(undefined)}>
            <Sample shots={shots} story={film.story === "dive" && scene.flat ? "cuts" : film.story} cut={film.cut} />
          </SampleCard>
        }
        onPick={(cut) => cut !== "mix" && onPick(cut)}
      />
    </div>
  );
}

/** The card the film ends on. */
export function EndPanel({
  hero,
  places,
  onChange,
  onOver,
}: {
  hero: HeroContent;
  places: { value: string; label: string }[];
  onChange: (patch: Partial<HeroContent>, what: string) => void;
  onOver: (id: OverId) => void;
}) {
  const e = s.hero.end;
  const setEnd = (patch: Partial<HeroContent["end"]>, what: string) => onChange({ end: { ...hero.end, ...patch } }, what);
  return (
    <div className="space-y-6">
      <p className="text-sm leading-relaxed text-muted">{e.about}</p>
      <Choice title={t.endLook} value={hero.film.end} options={options(ENDS, t.endLooks)} onChange={(end) => onChange({ film: { ...hero.film, end } }, "end-look")} />
      <Line label={e.headline} value={hero.end.headline} onChange={(headline) => setEnd({ headline }, "headline")} />
      <Line label={e.line} value={hero.end.line} onChange={(line) => setEnd({ line }, "end-line")} />
      <div>
        <p className="mb-3 text-sm font-semibold">{t.overs}</p>
        <OverList ids={END_OVERS} film={hero.film} onPick={onOver} onFilm={(patch, what) => onChange({ film: { ...hero.film, ...patch } }, what)} />
      </div>
      {(["primary", "secondary"] as const).map((which) => {
        const button = hero.end[which];
        return (
          <div key={which} className="space-y-4 rounded-2xl border border-line p-4">
            <p className="text-sm font-semibold">{e[which]}</p>
            <Line label={e.label} hint={e.labelHint} value={button.label} onChange={(label) => setEnd({ [which]: { ...button, label } }, `${which}-label`)} />
            {/* A button with no words is not drawn, so it has nowhere to lead. */}
            {button.label.trim() && <Where label={e.href} value={button.href} places={places} onChange={(href) => setEnd({ [which]: { ...button, href } }, `${which}-href`)} />}
          </div>
        );
      })}
      <Line label={e.heading} hint={e.headingHint} value={hero.heading} onChange={(heading) => onChange({ heading }, "heading")} />
    </div>
  );
}
