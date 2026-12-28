// The settings of one thing over the picture: a title, the dots, the buttons, the closing
// card's words. And the list they are picked from.

import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import {
  ALIGNS,
  BUTTON_LOOKS,
  BUTTON_SHAPES,
  DOT_LOOKS,
  SCENE_OVERS,
  WEIGHTS,
  filmWords,
  type FilmSettings,
  type OverId,
  type OverItem,
} from "@/content/hero-film";
import type { HeroContent, SceneItem } from "@/content/parts";
import { inkOf } from "@/components/hero/layers";
import { Line, Text } from "../../fields";
import { s } from "../../strings";
import { Choice, IconButton, SearchBox, Switch } from "../../ui";
import ColourWheel from "./ColourWheel";
import { Slider } from "./controls";
import { BRAND, hideOver, isHidden, options, small, spotFor, type SetFilm } from "./overs";

const t = s.hero.studio;

/** The colours they were built in, for the wheel to start from. */
const BUILT: Partial<Record<OverId, [ink: string, ink2: string]>> = {
  chapter: ["#5bc4c0", ""],
  dots: ["#b9bec7", "#f5c84b"],
  buttons: ["#ffffff", "#14243f"],
  links: ["#ffffff", "#14243f"],
};

export function OverList({
  ids,
  film,
  scene,
  search,
  onPick,
  onFilm,
  onScene,
}: {
  ids: readonly OverId[];
  film: FilmSettings;
  /** The scene whose own words are listed. */
  scene?: SceneItem;
  search?: boolean;
  onPick: (id: OverId) => void;
  onFilm: SetFilm;
  onScene?: (patch: Partial<SceneItem>, what: string) => void;
}) {
  const [asked, setAsked] = useState("");
  const list = ids.filter((id) => t.overNames[id].toLowerCase().includes(asked.trim().toLowerCase()));
  return (
    <div>
      {search && <SearchBox value={asked} onChange={setAsked} label={t.findOver} className="mb-3 sm:!w-full" />}
      {list.length === 0 && <p className="text-sm text-muted">{t.noOver}</p>}
      <ul className="space-y-1.5">
        {list.map((id) => {
          const hidden = isHidden(id, film, scene);
          return (
            <li key={id} className="flex items-center gap-1 rounded-xl border border-line bg-surface/50 pr-1">
              <button
                type="button"
                onClick={() => onPick(id)}
                className={`min-w-0 flex-1 truncate rounded-xl px-3 py-2.5 text-left text-sm font-semibold -outline-offset-2 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent ${hidden ? "text-muted line-through" : ""}`}
              >
                {t.overNames[id]}
              </button>
              <IconButton
                label={`${hidden ? t.showPiece : t.hidePiece}: ${t.overNames[id]}`}
                onClick={() => {
                  const next = hideOver(id, !hidden, film, scene?.over?.[id] ? scene : undefined);
                  if (next.scene) onScene?.(next.scene, `over-${id}-hide`);
                  else onFilm(next.film!, `over-${id}-hide`);
                }}
              >
                {hidden ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </IconButton>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function OverPanel({
  id,
  hero,
  scene,
  item,
  own,
  hidden,
  device,
  onChange,
  onReset,
  onOwn,
  onHide,
  onFilm,
  onScene,
  onHero,
  onBack,
}: {
  id: OverId;
  hero: HeroContent;
  /** The scene the film stands on. */
  scene?: SceneItem;
  item: OverItem;
  /** Whether that scene has its own settings for it. */
  own: boolean;
  hidden: boolean;
  device: "desktop" | "phone";
  onChange: (patch: Partial<OverItem>, what: string) => void;
  onReset: () => void;
  onOwn: (own: boolean) => void;
  onHide: () => void;
  onFilm: SetFilm;
  onScene: (patch: Partial<SceneItem>, what: string) => void;
  onHero: (patch: Partial<HeroContent>, what: string) => void;
  onBack: () => void;
}) {
  const { film, end } = hero;
  const [which, setWhich] = useState<"ink" | "ink2">("ink");
  const ofScene = (SCENE_OVERS as readonly string[]).includes(id);
  const spot = spotFor(item, device);
  const built = filmWords({ ...film, words: { chapter: "", hint: "", play: "", pause: "", skip: "", more: "" } });
  const label = (name: keyof FilmSettings["words"]) => (
    <Line
      key={name}
      label={t.labelNames[name]}
      hint={t.labelsNote}
      value={film.words[name]}
      example={built[name]}
      onChange={(text) => onFilm({ words: { ...film.words, [name]: text } }, `words-${name}`)}
    />
  );
  const [ink, ink2] = BUILT[id] ?? ["#f3f6f8", ""];
  // Two colours where there are two things to colour.
  const second = id === "dots" ? t.dotColours : id === "links" || (id === "buttons" && item.look === "solid") ? t.buttonColours : undefined;
  const now = second ? which : "ink";
  const wheel = (
    <ColourWheel
      key={now}
      label={t.ink}
      value={item[now] ? inkOf(item[now]) : now === "ink" ? ink : ink2}
      swatches={BRAND}
      onChange={(hex) => onChange({ [now]: hex }, now)}
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" onClick={onBack} className={`${small} mr-auto`}>
          <ArrowLeft className="size-4" aria-hidden />
          {t.overBack}
        </button>
        <IconButton label={hidden ? t.showPiece : t.hidePiece} onClick={onHide}>
          {hidden ? <EyeOff className="size-[1.125rem]" aria-hidden /> : <Eye className="size-[1.125rem]" aria-hidden />}
        </IconButton>
      </div>

      {id === "title" && scene && <Line label={t.title} value={scene.title} onChange={(title) => onScene({ title }, "title")} />}
      {id === "line" && scene && <Text label={t.line} rows={2} value={scene.line} onChange={(line) => onScene({ line }, "line")} />}
      {id === "headline" && <Line label={s.hero.end.headline} value={end.headline} onChange={(headline) => onHero({ end: { ...end, headline } }, "headline")} />}
      {id === "subline" && <Line label={s.hero.end.line} value={end.line} onChange={(line) => onHero({ end: { ...end, line } }, "end-line")} />}
      {ofScene && scene && (
        <Choice title={t.scope} value={own ? "scene" : "film"} options={t.scopes} notes={t.scopeNotes} onChange={(way) => (way === "scene") !== own && onOwn(way === "scene")} />
      )}

      {id === "buttons" && (
        <>
          <Slider
            label={t.playSpeed}
            hint={t.playSpeedNote}
            min={0.8}
            max={8}
            step={0.2}
            value={film.play}
            shown={t.seconds(film.play.toFixed(1))}
            onChange={(play) => onFilm({ play }, "play")}
          />
          <div>
            <Slider
              label={t.skipSpeed}
              min={0}
              max={5}
              step={0.1}
              value={film.glide ?? 1}
              shown={film.glide === undefined ? t.skipOwn : film.glide === 0 ? t.skipAtOnce : t.seconds(film.glide.toFixed(1))}
              onChange={(glide) => onFilm({ glide }, "glide")}
            />
            {film.glide !== undefined && (
              <button type="button" onClick={() => onFilm({ glide: undefined }, "glide-own")} className={`${small} mt-2`}>
                {t.skipOwnButton}
              </button>
            )}
          </div>
        </>
      )}

      {id === "dots" && (
        <>
          <Choice title={t.dotLook} value={item.look ?? "dots"} options={options(DOT_LOOKS, t.dotLooks)} onChange={(look) => onChange({ look: look as OverItem["look"] }, "look")} />
          <Choice
            title={t.dotWay}
            value={item.row ? "row" : "column"}
            options={t.dotWays}
            // Laid the other way they start from another place, so the old move no longer fits.
            onChange={(way) => onChange({ row: way === "row" || undefined, desktop: item.desktop && { ...item.desktop, x: 0, y: 0 }, phone: item.phone && { ...item.phone, x: 0, y: 0 } }, "row")}
          />
        </>
      )}
      {(id === "buttons" || id === "links") && (
        <>
          {id === "buttons" && (
            <>
              <Choice title={t.buttonLook} value={item.look ?? "glass"} options={options(BUTTON_LOOKS, t.buttonLooks)} onChange={(look) => onChange({ look: look === "glass" ? undefined : (look as OverItem["look"]) }, "look")} />
              <Choice title={t.buttonOnly} value={item.only ?? "both"} options={t.buttonOnlys} onChange={(only) => onChange({ only: only === "both" ? undefined : (only as OverItem["only"]) }, "only")} />
              <Switch label={t.bare} checked={!!item.bare} onChange={(on) => onChange({ bare: on || undefined }, "bare")} />
            </>
          )}
          <Choice title={t.buttonShape} value={item.shape ?? "pill"} options={options(BUTTON_SHAPES, t.buttonShapes)} onChange={(shape) => onChange({ shape: shape as OverItem["shape"] }, "shape")} />
          {!item.only && <Choice title={t.buttonWay} value={item.row ? "column" : "row"} options={t.buttonWays} onChange={(way) => onChange({ row: way === "column" || undefined }, "row")} />}
        </>
      )}

      {second ? (
        <Choice title={t.whichColour} value={now} options={second} onChange={(next) => setWhich(next as "ink" | "ink2")}>
          {wheel}
        </Choice>
      ) : (
        wheel
      )}

      {["title", "line", "headline", "subline", "chapter", "hint", "buttons", "more"].includes(id) && (
        <Choice
          title={t.weight}
          value={item.weight ?? (id === "title" || id === "headline" ? "heavy" : id === "line" || id === "subline" ? "light" : "bold")}
          options={options(WEIGHTS, t.weights)}
          onChange={(weight) => onChange({ weight }, "weight")}
        />
      )}
      {["title", "line", "headline", "subline"].includes(id) && (
        <>
          {(id === "title" || id === "headline") && (
            <Choice title={t.fill} value={item.fill ?? "solid"} options={t.fills} onChange={(fill) => onChange({ fill: fill === "outline" ? "outline" : undefined }, "fill")} />
          )}
          <Choice title={t.caps} value={item.caps ? "caps" : "own"} options={t.capsWays} onChange={(way) => onChange({ caps: way === "caps" || undefined }, "caps")} />
          <Choice
            title={t.align}
            value={item.align ?? (film.place === "centre" || id === "headline" || id === "subline" ? "center" : "left")}
            options={options(ALIGNS, t.aligns)}
            onChange={(align) => onChange({ align }, "align")}
          />
        </>
      )}

      <div>
        <Slider
          label={t.overSize}
          min={40}
          max={400}
          step={5}
          value={Math.round(spot.size * 100)}
          shown={t.percent(Math.round(spot.size * 100))}
          hint={t.overDevice[device]}
          onChange={(size) => onChange({ [device]: { ...spot, size: size / 100 } }, "spot")}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!spot.x && !spot.y} onClick={() => onChange({ [device]: { ...spot, x: 0, y: 0 } }, "home")} className={small}>
            {t.overHome}
          </button>
          <button type="button" disabled={Object.values(item).every((value) => value === undefined)} onClick={onReset} className={small}>
            {t.overReset}
          </button>
        </div>
      </div>

      {id === "chapter" && label("chapter")}
      {id === "hint" && label("hint")}
      {id === "more" && label("more")}
      {id === "buttons" && (["play", "pause", "skip"] as const).map(label)}
    </div>
  );
}
