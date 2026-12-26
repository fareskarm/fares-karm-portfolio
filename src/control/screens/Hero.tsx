import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Lock, Pencil } from "lucide-react";
import { ARCH } from "@/components/hero/covers";
import type { CoverWay, Portal, SceneCover } from "@/content/hero-scenes";
import type { HeroContent, SceneItem } from "@/content/parts";
import { useDraft } from "../draftContext";
import { EditorPanel, Line, PictureField, TextLink } from "../fields";
import { sectionChoices } from "../sections";
import { s } from "../strings";
import { Choice, IconButton, Panel, Switch } from "../ui";
import ListScreen from "./ListScreen";
import { Where } from "./SectionEditor";

const t = s.hero;
const f = t.fields;

/** The smallest and the largest a box can be, as a part of the photograph's width or height. */
const MIN = 0.08;
const MAX = 0.8;
/** The closing card's colours, as the film draws it. */
const CARD = "linear-gradient(135deg, #5bb9c4 0%, #3f8fb8 45%, #2a62a6 100%)";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 10000) / 10000;

/** A box by its four edges, each a part of the photograph from 0 to 1. */
interface Edges {
  l: number;
  t: number;
  r: number;
  b: number;
}
const edgesOf = (portal: Portal): Edges => {
  const h = portal.h ?? portal.w;
  return { l: portal.cx - portal.w / 2, r: portal.cx + portal.w / 2, t: portal.cy - h / 2, b: portal.cy + h / 2 };
};
const withEdges = (portal: Portal, { l, t, r, b }: Edges): Portal => ({
  ...portal,
  cx: round((l + r) / 2),
  cy: round((t + b) / 2),
  w: round(r - l),
  h: round(b - t),
});

/** A circle on a 16:9 photograph: its height, as a part of the picture, is this many times its width. */
const TALL = 16 / 9;
/** The largest circle about a point that stays inside the photograph, by its height. */
const roomFor = (cx: number, cy: number) => Math.min(MAX, 2 * Math.min(cy, 1 - cy, cx * TALL, (1 - cx) * TALL));
const circleAt = (portal: Portal, h: number): Portal => {
  const size = clamp(h, MIN * TALL, MAX);
  // Close to an edge the centre gives way, so the smallest circle still fits.
  const cx = clamp(portal.cx, size / TALL / 2, 1 - size / TALL / 2);
  const cy = clamp(portal.cy, size / 2, 1 - size / 2);
  return { ...portal, shape: "circle", cx: round(cx), cy: round(cy), w: round(size / TALL), h: round(size) };
};

/** The outline of a box on the photograph, as the film cuts it. */
const outlineOf = (portal: Portal) => {
  if (portal.shape === "circle") return "50%";
  if (portal.shape !== "arch") return undefined;
  const head = Math.min(100, ((portal.w * TALL * ARCH) / (portal.h ?? portal.w)) * 100);
  return `50% 50% 0 0 / ${head}% ${head}% 0 0`;
};

/** What shows inside a box: the next photograph with its own box, and so on down to the closing card. */
interface Layer {
  photo?: string;
  tint?: [string, string];
  portal?: Portal;
  cover?: SceneCover;
}

/**
 * The inside of a box, drawn the way the film draws it: the next photograph laid over
 * the box so that it covers it, cut to the box's shape, with its own box inside it.
 */
function Inside({ box, layers, card }: { box: Portal; layers: Layer[]; card: string }) {
  const [next, ...rest] = layers;
  const h = box.h ?? box.w;
  const cover = Math.max(box.w, h);
  return (
    <span
      className="pointer-events-none absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 overflow-hidden"
      style={{ width: `${(cover / box.w) * 100}%`, height: `${(cover / h) * 100}%` }}
    >
      {!next ? (
        // The film's last card: its colours, and its large line.
        <span className="absolute inset-0 grid place-items-center text-center" style={{ background: CARD }}>
          <span className="px-1 text-[0.5rem] font-extrabold leading-none text-white sm:text-[0.625rem]">{card}</span>
        </span>
      ) : (
        <>
          {next.photo ? (
            <img src={next.photo} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
          ) : (
            <span
              className="absolute inset-0"
              style={{ background: `radial-gradient(circle, ${next.tint?.[0] ?? "#274a86"}, ${next.tint?.[1] ?? "#0c1d3a"})` }}
            />
          )}
          {next.portal && (
            <span
              className="absolute block overflow-hidden"
              style={{
                borderRadius: outlineOf(next.portal),
                left: `${(next.portal.cx - next.portal.w / 2) * 100}%`,
                top: `${(next.portal.cy - (next.portal.h ?? next.portal.w) / 2) * 100}%`,
                width: `${next.portal.w * 100}%`,
                height: `${(next.portal.h ?? next.portal.w) * 100}%`,
              }}
            >
              {next.cover?.pictures[0] ? (
                <img src={next.cover.pictures[0]} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
              ) : (
                <Inside box={next.portal} layers={rest} card={card} />
              )}
            </span>
          )}
        </>
      )}
    </span>
  );
}

type Grip = "move" | "nw" | "ne" | "sw" | "se";
const corners: { grip: Exclude<Grip, "move">; place: string; cursor: string }[] = [
  { grip: "nw", place: "-left-2 -top-2", cursor: "cursor-nwse-resize" },
  { grip: "ne", place: "-right-2 -top-2", cursor: "cursor-nesw-resize" },
  { grip: "sw", place: "-bottom-2 -left-2", cursor: "cursor-nesw-resize" },
  { grip: "se", place: "-bottom-2 -right-2", cursor: "cursor-nwse-resize" },
];

/**
 * The photograph with the box the camera dives into. The box is dragged to its spot and
 * sized by its corners, and shows inside it what the film will show there: the next
 * photograph, with the one after that inside its own box.
 */
function ZoomPoint({
  photo,
  portal,
  cover,
  layers,
  card,
  onChange,
}: {
  photo: string;
  portal: Portal;
  /** What stands in the box at first. */
  cover?: SceneCover;
  /** The photographs that follow this one, nearest first. Empty: the closing card comes next. */
  layers: Layer[];
  card: string;
  onChange: (next: Portal) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ grip: Grip; x: number; y: number; from: Edges } | null>(null);
  const [held, setHeld] = useState(false);
  const edges = edgesOf(portal);
  const circle = portal.shape === "circle";

  const start = (grip: Grip) => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    // The arrow keys carry on from where the mouse left the box.
    event.currentTarget.closest<HTMLElement>("[role=group]")?.focus({ preventScroll: true });
    drag.current = { grip, x: event.clientX, y: event.clientY, from: edges };
    setHeld(true);
  };
  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const now = drag.current;
    const box = frame.current?.getBoundingClientRect();
    if (!now || !box) return;
    const dx = (event.clientX - now.x) / box.width;
    const dy = (event.clientY - now.y) / box.height;
    const { l, t: top, r, b } = now.from;
    if (now.grip === "move") {
      // The whole box, kept inside the photograph.
      const sx = clamp(dx, -l, 1 - r);
      const sy = clamp(dy, -top, 1 - b);
      return onChange(withEdges(portal, { l: l + sx, r: r + sx, t: top + sy, b: b + sy }));
    }
    // A corner moves its two edges; the opposite corner stays where it is.
    const next = { ...now.from };
    if (now.grip.includes("w")) next.l = clamp(l + dx, Math.max(0, r - MAX), r - MIN);
    if (now.grip.includes("e")) next.r = clamp(r + dx, l + MIN, Math.min(1, l + MAX));
    if (now.grip.includes("n")) next.t = clamp(top + dy, Math.max(0, b - MAX), b - MIN);
    if (now.grip.includes("s")) next.b = clamp(b + dy, top + MIN, Math.min(1, top + MAX));
    if (circle) {
      // The opposite corner stays, and the circle takes the size between the two ways the corner was pulled.
      const west = now.grip.includes("w");
      const north = now.grip.includes("n");
      const room = Math.min(MAX, (west ? r : 1 - l) * TALL, north ? b : 1 - top);
      const h = clamp(((next.r - next.l) * TALL + next.b - next.t) / 2, MIN * TALL, room);
      if (west) next.l = r - h / TALL;
      else next.r = l + h / TALL;
      if (north) next.t = b - h;
      else next.b = top + h;
    }
    onChange(withEdges(portal, next));
  };
  const stop = () => {
    drag.current = null;
    setHeld(false);
  };

  // Arrow keys move the box by a hundredth; with Shift they size it about its middle.
  const onKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    const [x, y] = step.map((part) => part * 0.01);
    const { l, t: top, r, b } = edges;
    if (!event.shiftKey) {
      const sx = clamp(x, -l, 1 - r);
      const sy = clamp(y, -top, 1 - b);
      return onChange(withEdges(portal, { l: l + sx, r: r + sx, t: top + sy, b: b + sy }));
    }
    if (circle) return onChange(circleAt(portal, Math.min(b - top + (x + y) * 2, roomFor(portal.cx, portal.cy))));
    const w = clamp(r - l + x * 2, MIN, Math.min(MAX, 2 * Math.min(portal.cx, 1 - portal.cx)));
    const h = clamp(b - top + y * 2, MIN, Math.min(MAX, 2 * Math.min(portal.cy, 1 - portal.cy)));
    onChange(withEdges(portal, { l: portal.cx - w / 2, r: portal.cx + w / 2, t: portal.cy - h / 2, b: portal.cy + h / 2 }));
  };

  return (
    <div
      ref={frame}
      className="relative aspect-video w-full touch-none select-none overflow-hidden rounded-2xl border border-line bg-[#05080f]"
    >
      <img src={photo} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
      {/* The photograph outside the box is dimmed a little, so the box reads at once. */}
      <div
        role="group"
        tabIndex={0}
        aria-label={f.pointBox}
        title={f.pointBox}
        onPointerDown={start("move")}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onKeyDown={onKey}
        className={`absolute outline-2 outline-offset-0 outline-[var(--brand-yellow)] shadow-[0_0_0_100vmax_rgba(5,8,15,0.45)] focus-visible:outline-4 ${
          held ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{
          borderRadius: outlineOf(portal),
          left: `${edges.l * 100}%`,
          top: `${edges.t * 100}%`,
          width: `${(edges.r - edges.l) * 100}%`,
          height: `${(edges.b - edges.t) * 100}%`,
        }}
      >
        <span className="absolute inset-0 block overflow-hidden" style={{ borderRadius: outlineOf(portal) }}>
          {cover?.pictures[0] ? (
            <img
              src={cover.pictures[0]}
              alt=""
              draggable={false}
              className={`pointer-events-none absolute inset-0 size-full object-cover ${cover.opens === "page" ? "object-top" : ""}`}
            />
          ) : (
            <Inside box={portal} layers={layers} card={card} />
          )}
        </span>
        {corners.map((corner) => (
          <span
            key={corner.grip}
            aria-hidden
            title={f.pointCorner}
            // A corner only starts its drag: the moves that follow rise to the box, which handles them.
            onPointerDown={start(corner.grip)}
            className={`absolute size-4 rounded-full border-2 border-[var(--brand-navy)] bg-[var(--brand-yellow)] ${
              circle ? "-translate-x-1/2 -translate-y-1/2" : corner.place
            } ${corner.cursor}`}
            // On a circle they sit on its line, at the four slants.
            style={
              circle
                ? { left: corner.grip.includes("w") ? "14.65%" : "85.35%", top: corner.grip.includes("n") ? "14.65%" : "85.35%" }
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}

const emptyScene = (count: number): SceneItem => ({
  id: "",
  title: "",
  line: "",
  shot: "",
  portal: { cx: 0.5, cy: 0.5, w: 0.26, h: 0.26, label: "" },
  tint: ["#274a86", "#0c1d3a"],
  // The camera rolls one way, then the other, from one photograph to the next.
  tilt: count % 2 ? 2 : -2,
});

/**
 * One photograph of the film. The photograph comes first, because the box is placed on
 * it; then the words of its chapter, and how the camera rolls as it dives.
 */
function SceneEditor({
  scene,
  count,
  after,
  card,
  onSave,
  onDelete,
  onClose,
}: {
  scene: SceneItem | null;
  /** How many photographs the film has, for a new one's defaults. */
  count: number;
  /** The photographs that follow this one in the film, nearest first. */
  after: SceneItem[];
  /** The closing card's large line. */
  card: string;
  onSave: (next: SceneItem) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const before = useMemo(() => scene ?? emptyScene(count), [scene, count]);
  const [form, setForm] = useState(before);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<SceneItem>) => setForm((now) => ({ ...now, ...patch }));
  const built: SceneItem = { ...form, title: form.title.trim(), line: form.line.trim(), photo: form.photo || undefined };
  const tilt = form.tilt === 0 ? "none" : form.tilt < 0 ? "left" : "right";
  const next = after[0];
  const cover = form.cover;
  const setCover = (way: CoverWay | "none") =>
    set({ cover: way === "none" ? undefined : { pictures: cover?.pictures ?? [], opens: way } });
  /** One picture of the cover changed, added after the last, or taken out (an empty address). */
  const setPicture = (at: number, src: string) => {
    if (!cover) return;
    const pictures = [...cover.pictures];
    if (src) pictures[at] = src;
    else pictures.splice(at, 1);
    set({ cover: { ...cover, pictures } });
  };
  /** The rectangle a circle took the place of, so going back finds it as it was. */
  const rectangle = useRef<Pick<Portal, "w" | "h"> | null>(null);
  const setShape = (shape: "rectangle" | "circle" | "arch") => {
    const { portal } = form;
    if (shape === (portal.shape ?? "rectangle")) return;
    if (shape === "circle") {
      const h = portal.h ?? portal.w;
      rectangle.current = { w: portal.w, h: portal.h };
      return set({ portal: circleAt(portal, Math.min(Math.max(h, portal.w * TALL), roomFor(portal.cx, portal.cy))) });
    }
    const { shape: before, ...rest } = portal;
    const { w, h = w } = (before === "circle" && rectangle.current) || portal;
    set({
      portal: { ...rest, ...(shape === "arch" && { shape }), w, h, cx: round(clamp(portal.cx, w / 2, 1 - w / 2)), cy: round(clamp(portal.cy, h / 2, 1 - h / 2)) },
    });
  };

  return (
    <EditorPanel
      title={scene ? t.editTitle : t.newTitle}
      dirty={JSON.stringify(built) !== JSON.stringify(before)}
      saveLabel={scene ? s.list.save : t.add}
      removeLabel={scene ? t.remove : undefined}
      onSave={() => {
        setTried(true);
        if (built.photo && built.title) onSave(built);
      }}
      onDelete={onDelete}
      onClose={onClose}
    >
      {form.photo ? (
        <div>
          <p className="text-sm font-semibold">{f.point}</p>
          <p className="mt-1 text-sm leading-snug text-muted">{f.pointHint}</p>
          <div className="mt-3">
            <Choice title={f.shape} value={form.portal.shape ?? "rectangle"} options={f.shapes} onChange={setShape} />
          </div>
          <div className="mt-3">
            <ZoomPoint
              photo={form.photo}
              portal={form.portal}
              cover={form.cover?.opens === "iris" ? undefined : form.cover}
              layers={after}
              card={card}
              onChange={(portal) => set({ portal })}
            />
          </div>
          <p className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-muted">
            <span>
              {cover?.pictures[0] && cover.opens !== "iris" ? f.pointCover : f.pointInside(next ? next.title || t.noun[0] : f.lastCard)}
            </span>
            <TextLink onClick={() => set({ portal: { ...form.portal, cx: 0.5, cy: 0.5 } })}>{f.center}</TextLink>
          </p>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">{f.needsPhoto}</p>
      )}

      <Choice title={f.cover} value={cover?.opens ?? "none"} options={f.covers} onChange={(way) => setCover(way as CoverWay | "none")}>
        {cover && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-muted">{f.coverHint}</p>
            {cover.opens !== "iris" &&
              // A page scrolls alone. The others may hold several pictures, and offer one more until six.
              [...cover.pictures, ""].slice(0, cover.opens === "page" ? 1 : 6).map((src, at) => (
                <PictureField
                  key={at}
                  label={at ? f.coverMore : f.coverPicture}
                  hint={at && !src ? f.coverMoreHint : undefined}
                  value={src}
                  onChange={(picture) => setPicture(at, picture)}
                />
              ))}
          </div>
        )}
      </Choice>

      <PictureField
        label={f.photo}
        hint={f.photoHint}
        error={tried && !built.photo ? t.errors.photo : undefined}
        value={form.photo ?? ""}
        onChange={(photo) => set({ photo })}
      />

      <Line
        label={f.title}
        error={tried && !built.title ? t.errors.title : undefined}
        value={form.title}
        example={f.titleExample}
        onChange={(title) => set({ title })}
      />
      <Line label={f.line} hint={f.lineHint} value={form.line} onChange={(line) => set({ line })} />

      <Choice
        title={f.tilt}
        value={tilt}
        options={f.tilts}
        onChange={(way) => set({ tilt: way === "none" ? 0 : (Math.abs(form.tilt) || 2) * (way === "left" ? -1 : 1) })}
      />

      <div className="rounded-2xl border border-line p-4">
        <Switch
          label={s.list.hidden}
          hint={s.list.hiddenHint}
          checked={!!form.hidden}
          onChange={(on) => set({ hidden: on || undefined })}
        />
      </div>
    </EditorPanel>
  );
}

/**
 * The opening film: its photographs as a list in the order the camera dives through
 * them, and under the list the card the film ends on.
 */
export default function Hero() {
  const { content, change } = useDraft();
  const { hero } = content;
  const set = (patch: Partial<HeroContent>) => change((now) => ({ ...now, hero: { ...now.hero, ...patch } }));
  const setEnd = (patch: Partial<HeroContent["end"]>) => set({ end: { ...hero.end, ...patch } });
  const places = useMemo(() => sectionChoices(content.page.sections), [content.page.sections]);
  const shown = hero.scenes.filter((scene) => !scene.hidden);
  const closing = useRef<HTMLDivElement>(null);

  return (
    <ListScreen
      words={t}
      items={hero.scenes}
      onChange={(edit) => change((now) => ({ ...now, hero: { ...now.hero, scenes: edit(now.hero.scenes) } }))}
      primary={(scene) => scene.title}
      secondary={(scene) => scene.line}
      picture={(scene) => scene.photo}
      searchText={(scene) => `${scene.title} ${scene.line}`}
      idPrefix="scene"
      editor={({ item, onSave, onDelete, onClose }) => {
        // What the film shows after this photograph: the ones that follow it and are not hidden.
        const at = item ? hero.scenes.findIndex((scene) => scene.id === item.id) : hero.scenes.length;
        return (
          <SceneEditor
            key={item?.id ?? "new"}
            scene={item}
            count={shown.length}
            after={hero.scenes.slice(at + 1).filter((scene) => !scene.hidden)}
            card={hero.end.headline}
            onSave={onSave}
            onDelete={onDelete}
            onClose={onClose}
          />
        );
      }}
    >
      {/* The film's last stop, in the list's own place for it: it has no handle, no eye and no bin. */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-dashed border-line bg-surface/50 p-2.5 sm:flex-nowrap sm:gap-x-4 sm:p-3">
        <span className="grid h-11 w-7 shrink-0 place-items-center text-muted">
          <Lock className="size-4" aria-hidden />
        </span>
        <span className="h-11 w-16 shrink-0 rounded-lg border border-line" style={{ background: CARD }} aria-hidden />
        <div className="min-w-0 flex-1 basis-40">
          <p className="line-clamp-2 text-lg font-bold leading-tight tracking-tight">{hero.end.headline || t.end.title}</p>
          <p className="mt-0.5 truncate text-sm text-muted">{hero.end.headline ? t.end.title : hero.end.line}</p>
        </div>
        <span className="shrink-0 rounded-full border border-line px-2.5 py-1 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-muted">
          {t.end.fixed}
        </span>
        <IconButton label={t.end.edit} onClick={() => closing.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          <Pencil className="size-[1.125rem]" aria-hidden />
        </IconButton>
      </div>

      <div ref={closing} className="mt-10 scroll-mt-24">
        <Panel title={t.end.title}>
          <p className="text-sm leading-relaxed text-muted">{t.end.about}</p>
          <Line label={t.end.headline} value={hero.end.headline} onChange={(headline) => setEnd({ headline })} />
          <Line label={t.end.line} value={hero.end.line} onChange={(line) => setEnd({ line })} />

          {(["primary", "secondary"] as const).map((which) => {
            const button = hero.end[which];
            return (
              <div key={which} className="space-y-4 rounded-2xl border border-line p-4">
                <p className="text-sm font-semibold">{t.end[which]}</p>
                <Line
                  label={t.end.label}
                  hint={t.end.labelHint}
                  value={button.label}
                  onChange={(label) => setEnd({ [which]: { ...button, label } })}
                />
                {/* A button with no words is not drawn, so it has nowhere to lead. */}
                {button.label.trim() && (
                  <Where label={t.end.href} value={button.href} places={places} onChange={(href) => setEnd({ [which]: { ...button, href } })} />
                )}
              </div>
            );
          })}

          <Line label={t.end.heading} hint={t.end.headingHint} value={hero.heading} onChange={(heading) => set({ heading })} />
        </Panel>
      </div>
    </ListScreen>
  );
}
