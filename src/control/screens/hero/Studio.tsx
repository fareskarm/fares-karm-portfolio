import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Monitor, Pause, Play, Redo2, Smartphone, Undo2, X } from "lucide-react";
import { END_OVERS, SCENE_OVERS, type OverId, type OverItem, type SceneLayer } from "@/content/hero-film";
import type { HeroContent, SceneItem } from "@/content/parts";
import { useDraft } from "../../draftContext";
import { inserted, moved, newId } from "../../listTools";
import { sectionChoices } from "../../sections";
import { PUBLISH } from "../../publish";
import { s } from "../../strings";
import { Chip, IconButton } from "../../ui";
import { EndPanel, FilmPanel, JoinPanel, ScenePanel, Tabs, type FilmTab, type SceneTab } from "./panels";
import OverPanel from "./OverPanel";
import { hideOver, isHidden, spotFor } from "./overs";
import { Picture } from "./controls";
import { useShots } from "./useShots";
import Stage, { type Device } from "./Stage";
import Timeline from "./Timeline";

const t = s.hero.studio;

/** What is picked: the side panel shows its settings, and only those. */
type Picked =
  | { what: "film" }
  | { what: "scene"; id: string; piece?: string }
  /** The move out of a scene. */
  | { what: "join"; id: string }
  | { what: "end" }
  /** Something written over the picture. */
  | { what: "over"; id: OverId }
  /** A scene that is about to be added, after another. */
  | { what: "new"; at: number };

/** Two edits of the same thing this close together are one step of Undo. */
const ONE_STEP = 900;

/** The hero's studio: the film itself, live, with everything that makes it within reach. */
export default function Studio({ start, onClose }: { start?: string; onClose: () => void }) {
  const { content, change, state } = useDraft();
  const { hero } = content;
  const film = hero.film;
  const shown = useMemo(() => hero.scenes.filter((scene) => !scene.hidden), [hero.scenes]);
  const shots = useShots(shown.map((scene) => scene.photo ?? ""));
  const places = useMemo(() => sectionChoices(content.page.sections), [content.page.sections]);

  const frame = useRef<HTMLIFrameElement>(null);
  const scrub = useRef<HTMLInputElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [picked, setPicked] = useState<Picked>(() => (start ? { what: "scene", id: start } : { what: "film" }));
  const [filmTab, setFilmTab] = useState<FilmTab>("looks");
  const [sceneTab, setSceneTab] = useState<SceneTab>("scene");
  const [playing, setPlaying] = useState(false);
  /** The scene the film is nearest to, by its place among those that show. */
  const [near, setNear] = useState(0);

  // ---- Changing the film, and going back ----

  const past = useRef<HeroContent[]>([]);
  const future = useRef<HeroContent[]>([]);
  const lastEdit = useRef({ what: "", at: 0 });
  /** How many steps there are each way, for the two buttons. */
  const [steps, setSteps] = useState({ back: 0, on: 0 });
  const count = () => setSteps({ back: past.current.length, on: future.current.length });

  const edit = useCallback(
    (what: string, next: (hero: HeroContent) => HeroContent) => {
      const now = Date.now();
      const same = lastEdit.current.what === what && now - lastEdit.current.at < ONE_STEP;
      lastEdit.current = { what, at: now };
      change((before) => {
        const after = next(before.hero);
        if (after === before.hero) return before;
        if (!same) past.current = [...past.current.slice(-99), before.hero];
        future.current = [];
        return { ...before, hero: after };
      });
      count();
    },
    [change],
  );
  const travel = useCallback(
    (from: typeof past, to: typeof past) => {
      const then = from.current.at(-1);
      if (!then) return;
      from.current = from.current.slice(0, -1);
      lastEdit.current = { what: "", at: 0 };
      change((before) => {
        to.current = [...to.current, before.hero];
        return { ...before, hero: then };
      });
      count();
    },
    [change],
  );
  const undo = useCallback(() => travel(past, future), [travel]);
  const redo = useCallback(() => travel(future, past), [travel]);

  const setScene = (id: string, patch: Partial<SceneItem>, what: string) =>
    edit(`${id}-${what}`, (now) => ({ ...now, scenes: now.scenes.map((scene) => (scene.id === id ? { ...scene, ...patch } : scene)) }));
  const setLayers = (id: string, what: string, next: (layers: SceneLayer[]) => SceneLayer[]) =>
    edit(`${id}-${what}`, (now) => ({ ...now, scenes: now.scenes.map((scene) => (scene.id === id ? { ...scene, layers: next(scene.layers ?? []) } : scene)) }));

  // ---- The film in the middle ----

  const running = () => frame.current?.contentWindow?.heroFilm?.film;
  const placeOf = (id: string) => shown.findIndex((scene) => scene.id === id);
  const stand = (place: number) => place >= 0 && running()?.stand(place);
  const pickScene = (id: string, piece?: string) => {
    if (picked.what !== "scene" || picked.id !== id || piece !== picked.piece) setPicked({ what: "scene", id, piece });
    if (piece) setSceneTab("pieces");
    if (Math.abs(near - placeOf(id)) > 0 || !piece) stand(placeOf(id));
  };
  // A pick is played once the film has taken it up.
  const show = (place: number) => window.setTimeout(() => running()?.join(place), 150);
  const showHere = () => show(Math.min(near, shown.length - 1));

  /** Puts a scene in another place, and the film goes with it. */
  const reorder = (from: number, to: number) => {
    const next = moved(hero.scenes, from, to);
    edit("order", (now) => ({ ...now, scenes: next }));
    const place = next.filter((one) => !one.hidden).indexOf(hero.scenes[from]);
    if (place >= 0) window.setTimeout(() => running()?.stand(place), 150);
  };

  // The film opens on the scene it was opened from.
  const began = useRef(false);
  const onPlace = useCallback(
    (place: number) => {
      if (scrub.current && document.activeElement !== scrub.current) scrub.current.value = String(place);
      setNear(Math.round(place));
      if (began.current) return;
      began.current = true;
      const at = shown.findIndex((scene) => scene.id === start);
      if (at > 0) window.setTimeout(() => frame.current?.contentWindow?.heroFilm?.film?.stand(at), 60);
    },
    [shown, start],
  );

  // ---- What is written over the picture ----

  /** The scene whose words are in hand: the one the film stands on. */
  const spoken = shown[Math.min(near, shown.length - 1)] as SceneItem | undefined;
  const ownOf = (id: OverId) => ((SCENE_OVERS as readonly string[]).includes(id) ? spoken?.over?.[id] : undefined);
  const itemOf = (id: OverId): OverItem => ownOf(id) ?? film.over?.[id] ?? {};
  /** Changes one of them: in the scene that has its own, or in the whole film. */
  const setOver = (id: OverId, patch: Partial<OverItem>, name: string) => {
    if (spoken && ownOf(id)) return setScene(spoken.id, { over: { ...spoken.over, [id]: { ...itemOf(id), ...patch } } }, `over-${id}-${name}`);
    edit(`over-${id}-${name}`, (now) => ({ ...now, film: { ...now.film, over: { ...now.film.over, [id]: { ...now.film.over?.[id], ...patch } } } }));
  };
  const setFilm = (patch: Partial<HeroContent["film"]>, name: string) => edit(name, (now) => ({ ...now, film: { ...now.film, ...patch } }));
  const pickOver = (id: OverId) => {
    if (picked.what !== "over" || picked.id !== id) setPicked({ what: "over", id });
    // The film stands where it can be seen.
    if ((END_OVERS as readonly string[]).includes(id)) {
      if (near < shown.length) stand(shown.length);
    } else if (id === "hint") {
      if (near > 0) stand(0);
    } else if (near >= shown.length) stand(shown.length - 1);
  };
  const toggleOver = (id: OverId) => {
    const hidden = !isHidden(id, film, spoken);
    if (spoken && ownOf(id)) setScene(spoken.id, hideOver(id, hidden, film, spoken).scene!, `over-${id}-hide`);
    else setFilm(hideOver(id, hidden, film).film!, `over-${id}-hide`);
  };

  // ---- Keys ----

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      // A window over the studio (a question, the picture library) has the keys to itself.
      if (event.defaultPrevented || document.querySelectorAll('[role="dialog"]').length > 1) return;
      const typing = event.target instanceof HTMLElement && !!event.target.closest("input:not([type=range]), textarea, select");
      if ((event.ctrlKey || event.metaKey) && !typing) {
        const key = event.key.toLowerCase();
        if (key === "z" || key === "y") {
          event.preventDefault();
          if (key === "y" || event.shiftKey) redo();
          else undo();
        }
        return;
      }
      if (event.key === "Escape" && !typing) setPicked((now) => (now.what === "scene" && now.piece ? { what: "scene", id: now.id } : { what: "film" }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // ---- What is picked, as it is now ----

  // A scene that Undo took away is no longer picked.
  const scene = picked.what === "scene" || picked.what === "join" ? hero.scenes.find((one) => one.id === picked.id) : undefined;
  const what = (picked.what === "scene" || picked.what === "join") && !scene ? "film" : picked.what;
  const at = scene ? hero.scenes.indexOf(scene) : -1;
  const piece = picked.what === "scene" && sceneTab === "pieces" ? picked.piece : undefined;
  const here = near >= shown.length ? "end" : (shown[near]?.id ?? "end");

  const heading =
    picked.what === "over" ? t.overNames[picked.id] : what === "film" ? t.film : what === "end" ? t.ending : what === "new" ? s.hero.newTitle : what === "join" ? t.joinTitle : scene?.title || s.hero.editTitle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.name}
      className="control-layer fixed inset-0 z-50 flex animate-[control-fade_0.2s_ease-out] flex-col bg-bg"
    >
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3 py-2 sm:px-4">
        <IconButton label={t.close} onClick={onClose}>
          <X className="size-5" aria-hidden />
        </IconButton>
        <p className="mr-1 text-base font-extrabold tracking-tight">{t.name}</p>
        <IconButton label={t.undo} disabled={!steps.back} onClick={undo} className="disabled:opacity-30">
          <Undo2 className="size-[1.125rem]" aria-hidden />
        </IconButton>
        <IconButton label={t.redo} disabled={!steps.on} onClick={redo} className="disabled:opacity-30">
          <Redo2 className="size-[1.125rem]" aria-hidden />
        </IconButton>
        <span className="hidden text-sm text-muted sm:inline" aria-live="polite">
          {state === "saving" ? t.saving : state === "failed" ? t.failed : t.saved}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          {(["desktop", "phone"] as const).map((id) => (
            <IconButton key={id} label={t.devices[id]} aria-pressed={device === id} onClick={() => setDevice(id)} className={device === id ? "bg-fg text-bg hover:bg-fg" : ""}>
              {id === "desktop" ? <Monitor className="size-[1.125rem]" aria-hidden /> : <Smartphone className="size-[1.125rem]" aria-hidden />}
            </IconButton>
          ))}
          <a href="/?preview#top" target="fk-preview" className="btn btn-line ml-1 hidden items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold sm:inline-flex">
            {s.bar.preview}
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
          <button type="button" onClick={() => window.dispatchEvent(new Event(PUBLISH))} className="btn btn-solid rounded-full px-5 py-2 text-sm font-semibold">
            {s.bar.publish}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex min-h-0 min-w-0 flex-[3] flex-col lg:flex-1">
          <div className="min-h-0 flex-1 bg-surface/60 p-2 sm:p-4">
            <Stage
              frame={frame}
              content={content}
              scenes={shown}
              device={device}
              piece={piece}
              opening={what === "scene" && sceneTab === "opening" ? scene?.id : undefined}
              onPlace={onPlace}
              onPlaying={setPlaying}
              onPick={pickScene}
              onPiece={(id, layer, patch) => setLayers(id, `${layer}-${Object.keys(patch).join()}`, (layers) => layers.map((one) => (one.id === layer ? { ...one, ...patch } : one)))}
              onDeletePiece={(id, layer) => {
                setLayers(id, "remove", (layers) => layers.filter((one) => one.id !== layer));
                setPicked({ what: "scene", id });
              }}
              onPortal={(id, portal) => setScene(id, { portal }, "portal")}
              over={picked.what === "over" ? picked.id : undefined}
              spotOf={(id) => spotFor(itemOf(id), device)}
              onOver={pickOver}
              onSpot={(id, spot) => setOver(id, { [device]: spot }, "spot")}
              onHideOver={toggleOver}
            />
          </div>
          <div className="border-t border-line">
            <div className="flex items-center gap-3 px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  // From the closing card it starts over.
                  if (!playing && near >= shown.length) stand(0);
                  running()?.toggle();
                }}
                className="btn btn-line inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold"
              >
                {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                {playing ? t.pause : t.play}
              </button>
              <input
                ref={scrub}
                type="range"
                aria-label={t.scrub}
                min={0}
                max={shown.length}
                step={0.002}
                defaultValue={0}
                onChange={(event) => stand(Number(event.target.value))}
                onPointerUp={(event) => event.currentTarget.blur()}
                className="min-w-0 flex-1 accent-[var(--accent)]"
              />
              <Chip small on={what === "film"} onClick={() => setPicked({ what: "film" })} className="shrink-0">
                {t.film}
              </Chip>
            </div>
            <Timeline
              scenes={hero.scenes}
              film={film}
              here={here}
              picked={what === "scene" ? scene?.id : undefined}
              joined={what === "join" ? scene?.id : undefined}
              ending={what === "end"}
              onScene={(id) => pickScene(id)}
              onJoin={(id) => {
                setPicked({ what: "join", id });
                running()?.join(placeOf(id));
              }}
              onEnd={() => {
                setPicked({ what: "end" });
                stand(shown.length);
              }}
              onAdd={() => setPicked({ what: "new", at: at >= 0 ? at + 1 : hero.scenes.length })}
              onMove={reorder}
            />
          </div>
        </div>

        <aside className="flex min-h-0 flex-[2] flex-col border-t border-line lg:w-[25rem] lg:flex-none lg:border-l lg:border-t-0">
          <div className="border-b border-line px-4 pb-3 pt-3.5">
            <h2 className="mb-2.5 truncate text-lg font-extrabold tracking-tight">{heading}</h2>
            {what === "film" && <Tabs label={t.film} tabs={t.filmTabs} value={filmTab} onChange={setFilmTab} />}
            {what === "scene" && (
              <Tabs
                label={heading}
                tabs={t.sceneTabs}
                value={sceneTab}
                onChange={(next) => {
                  setSceneTab(next);
                  // The opening is placed on the picture standing still.
                  if (scene) stand(placeOf(scene.id));
                }}
              />
            )}
          </div>
          <div key={`${what}-${picked.what === "over" ? picked.id : scene?.id}-${what === "film" ? filmTab : sceneTab}`} className="quiet-scroll min-h-0 flex-1 overflow-y-auto px-4 py-5">
            {what === "film" && <FilmPanel film={film} shots={shots} tab={filmTab} onChange={setFilm} onShow={showHere} onOver={pickOver} />}
            {picked.what === "over" && (
              <OverPanel
                id={picked.id}
                hero={hero}
                scene={spoken}
                item={itemOf(picked.id)}
                own={!!ownOf(picked.id)}
                hidden={isHidden(picked.id, film, spoken)}
                device={device}
                onChange={(patch, name) => setOver(picked.id, patch, name)}
                onReset={() => {
                  if (spoken && ownOf(picked.id)) setScene(spoken.id, { over: { ...spoken.over, [picked.id]: {} } }, "over-reset");
                  else setFilm({ over: { ...film.over, [picked.id]: undefined } }, "over-reset");
                }}
                onOwn={(own) => spoken && setScene(spoken.id, { over: { ...spoken.over, [picked.id]: own ? { ...film.over?.[picked.id] } : undefined } }, "over-own")}
                onHide={() => toggleOver(picked.id)}
                onFilm={setFilm}
                onScene={(patch, name) => spoken && setScene(spoken.id, patch, name)}
                onHero={(patch, name) => edit(name, (now) => ({ ...now, ...patch }))}
                onBack={() => {
                  setFilmTab("words");
                  setPicked({ what: "film" });
                }}
              />
            )}
            {what === "scene" && scene && (
              <ScenePanel
                scene={scene}
                film={film}
                tab={sceneTab}
                piece={piece}
                first={at === 0}
                last={at === hero.scenes.length - 1}
                onChange={(patch, name) => setScene(scene.id, patch, name)}
                onPiece={(id) => setPicked({ what: "scene", id: scene.id, piece: id })}
                onOpening={() => setSceneTab("opening")}
                onOver={pickOver}
                onFilm={setFilm}
                onMove={(by) => reorder(at, at + by)}
                onCopy={() => {
                  const copy = { ...scene, id: newId("scene"), layers: scene.layers?.map((layer) => ({ ...layer, id: newId("piece") })) };
                  edit("copy", (now) => ({ ...now, scenes: inserted(now.scenes, at + 1, copy) }));
                  setPicked({ what: "scene", id: copy.id });
                }}
                onDelete={() => {
                  edit("delete", (now) => ({ ...now, scenes: now.scenes.filter((one) => one.id !== scene.id) }));
                  setPicked({ what: "film" });
                }}
              />
            )}
            {what === "join" && scene && (
              <JoinPanel
                scene={scene}
                film={film}
                shots={shots}
                onPlay={() => running()?.join(placeOf(scene.id))}
                onPick={(next) => {
                  setScene(scene.id, { next }, "next");
                  show(placeOf(scene.id));
                }}
              />
            )}
            {what === "end" && <EndPanel hero={hero} places={places} onChange={(patch, name) => edit(name, (now) => ({ ...now, ...patch }))} onOver={pickOver} />}
            {picked.what === "new" && (
              <Picture
                label={t.photo}
                hint={t.newHint}
                onPick={(photo) => {
                  const fresh: SceneItem = {
                    id: newId("scene"),
                    title: "",
                    line: "",
                    shot: "",
                    photo,
                    portal: { cx: 0.5, cy: 0.5, w: 0.26, h: 0.26, label: "" },
                    tint: ["#274a86", "#0c1d3a"],
                    // The camera rolls one way, then the other, from one photograph to the next.
                    tilt: hero.scenes.length % 2 ? 2 : -2,
                    // A new picture has nowhere to dive into until a place is picked on it.
                    flat: true,
                  };
                  edit("new", (now) => ({ ...now, scenes: inserted(now.scenes, picked.at, fresh) }));
                  setSceneTab("scene");
                  setPicked({ what: "scene", id: fresh.id });
                  const place = hero.scenes.slice(0, picked.at).filter((one) => !one.hidden).length;
                  window.setTimeout(() => running()?.stand(place), 150);
                }}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
