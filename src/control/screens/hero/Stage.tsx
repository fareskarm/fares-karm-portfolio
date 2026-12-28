import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { LoaderCircle, RotateCw } from "lucide-react";
import type { SceneLayer } from "@/content/hero-film";
import type { SceneItem } from "@/content/parts";
import type { SiteContent } from "@/content/store";
import { s } from "../../strings";
import { clamp, edgesOf, nudged, outlineOf, pulled, round, type Edges, type Grip } from "./opening";

const t = s.hero.studio;

export type Device = "desktop" | "phone";
/** The screens the film is shown on, in their own points. */
const SCREENS: Record<Device, { w: number; h: number }> = { desktop: { w: 1440, h: 810 }, phone: { w: 390, h: 800 } };

/** A piece and the opening stand on the photograph: this is where it lies in the box, in points. */
interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

const arrow = (key: string) => ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] })[key];

/** One piece on the picture: a box over it that drags it, with a corner to size it and a handle to turn it. */
function PieceBox({
  layer,
  tall,
  area,
  on,
  onPick,
  onChange,
  onDelete,
}: {
  layer: SceneLayer;
  tall: number;
  area: Area;
  on: boolean;
  onPick: () => void;
  onChange: (patch: Partial<SceneLayer>) => void;
  onDelete: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ way: "move" | "size" | "turn"; x: number; y: number; from: SceneLayer; cx: number; cy: number } | null>(null);
  const start = (way: "move" | "size" | "turn") => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    box.current?.focus({ preventScroll: true });
    onPick();
    const at = box.current!.getBoundingClientRect();
    drag.current = { way, x: event.clientX, y: event.clientY, from: layer, cx: (at.left + at.right) / 2, cy: (at.top + at.bottom) / 2 };
  };
  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const now = drag.current;
    if (!now) return;
    if (now.way === "move") {
      let x = clamp(now.from.x + (event.clientX - now.x) / area.w, -0.1, 1.1);
      const y = clamp(now.from.y + (event.clientY - now.y) / area.h, -0.1, 1.1);
      // It catches on the middle of the picture.
      if (Math.abs(x - 0.5) < 0.006) x = 0.5;
      return onChange({ x: round(x), y: round(y) });
    }
    const far = Math.hypot(event.clientX - now.cx, event.clientY - now.cy);
    if (now.way === "size") return onChange({ w: round(clamp(now.from.w * (far / Math.max(8, Math.hypot(now.x - now.cx, now.y - now.cy))), 0.02, 1.2)) });
    let turn = (Math.atan2(event.clientY - now.cy, event.clientX - now.cx) * 180) / Math.PI + 90;
    if (turn > 180) turn -= 360;
    onChange({ turn: Math.abs(turn) < 1.5 ? 0 : Math.round(turn * 2) / 2 });
  };
  const stop = () => {
    drag.current = null;
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      return onDelete();
    }
    const way = arrow(event.key);
    if (!way) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.02 : 0.004;
    onChange({ x: round(layer.x + way[0] * step), y: round(layer.y + way[1] * step) });
  };
  const w = layer.w * area.w;
  return (
    <div
      ref={box}
      role="button"
      tabIndex={0}
      aria-pressed={on}
      aria-label={`${layer.text ? t.pieceWords : t.pieceName}. ${t.moveHandle}`}
      onPointerDown={start("move")}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={onKey}
      onFocus={onPick}
      className={`pointer-events-auto absolute cursor-move touch-none rounded-sm outline-2 outline-offset-2 ${
        on ? "z-10 outline-[var(--brand-yellow)]" : "outline-transparent hover:outline-white/70"
      }`}
      style={{
        left: area.x + layer.x * area.w,
        top: area.y + layer.y * area.h,
        width: w,
        height: w * tall,
        transform: `translate(-50%, -50%) rotate(${layer.turn}deg)`,
      }}
    >
      {on && (
        <>
          <span
            title={t.sizeHandle}
            onPointerDown={start("size")}
            className="absolute -bottom-3.5 -right-3.5 size-6 cursor-nwse-resize rounded-full border-2 border-[var(--brand-navy)] bg-[var(--brand-yellow)]"
          />
          <span
            title={t.turnHandle}
            onPointerDown={start("turn")}
            className="absolute -top-10 left-1/2 grid size-7 -translate-x-1/2 cursor-grab place-items-center rounded-full border-2 border-[var(--brand-navy)] bg-[var(--brand-yellow)] text-[var(--brand-navy)]"
          >
            <RotateCw className="size-3.5" aria-hidden />
          </span>
        </>
      )}
    </div>
  );
}

const corners: { grip: Exclude<Grip, "move">; x: number; y: number; cursor: string }[] = [
  { grip: "nw", x: 0, y: 0, cursor: "cursor-nwse-resize" },
  { grip: "ne", x: 1, y: 0, cursor: "cursor-nesw-resize" },
  { grip: "sw", x: 0, y: 1, cursor: "cursor-nesw-resize" },
  { grip: "se", x: 1, y: 1, cursor: "cursor-nwse-resize" },
];

/** The box the camera dives into, over the live picture. The film itself shows what is inside it. */
function OpeningBox({ scene, area, onChange }: { scene: SceneItem; area: Area; onChange: (portal: SceneItem["portal"]) => void }) {
  const { portal } = scene;
  const drag = useRef<{ grip: Grip; x: number; y: number; from: Edges } | null>(null);
  const edges = edgesOf(portal);
  const start = (grip: Grip) => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.closest<HTMLElement>("[role=group]")?.focus({ preventScroll: true });
    drag.current = { grip, x: event.clientX, y: event.clientY, from: edges };
  };
  const stop = () => {
    drag.current = null;
  };
  // On a circle the corners sit on its line, at the four slants.
  const at = (side: number) => `${(portal.shape === "circle" ? 0.1465 + side * 0.707 : side) * 100}%`;
  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={s.hero.fields.pointBox}
      onPointerDown={start("move")}
      onPointerMove={(event) => {
        const now = drag.current;
        if (now) onChange(pulled(portal, now.from, now.grip, (event.clientX - now.x) / area.w, (event.clientY - now.y) / area.h));
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={(event) => {
        const way = arrow(event.key);
        if (!way) return;
        event.preventDefault();
        onChange(nudged(portal, way[0] * 0.01, way[1] * 0.01, event.shiftKey));
      }}
      className="pointer-events-auto absolute z-20 cursor-move touch-none outline-2 outline-[var(--brand-yellow)] shadow-[0_0_0_100vmax_rgba(5,8,15,0.4)] focus-visible:outline-4"
      style={{
        borderRadius: outlineOf(portal),
        left: area.x + edges.l * area.w,
        top: area.y + edges.t * area.h,
        width: (edges.r - edges.l) * area.w,
        height: (edges.b - edges.t) * area.h,
      }}
    >
      {corners.map((corner) => (
        <span
          key={corner.grip}
          aria-hidden
          title={s.hero.fields.pointCorner}
          onPointerDown={start(corner.grip)}
          className={`absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--brand-navy)] bg-[var(--brand-yellow)] ${corner.cursor}`}
          style={{ left: at(corner.x), top: at(corner.y) }}
        />
      ))}
    </div>
  );
}

/**
 * The middle of the studio: the hero itself, live, at a real screen's size and shrunk to fit.
 * While the film stands on a scene, that scene's pieces can be taken hold of right on it.
 */
export default function Stage({
  frame,
  content,
  scenes,
  device,
  piece,
  opening,
  onPlace,
  onPlaying,
  onPick,
  onPiece,
  onDeletePiece,
  onPortal,
}: {
  frame: RefObject<HTMLIFrameElement | null>;
  content: SiteContent;
  /** The scenes that show, in the film's order. */
  scenes: SceneItem[];
  device: Device;
  /** The piece taken up, by its id. */
  piece?: string;
  /** The scene whose opening is being placed, by its id. */
  opening?: string;
  onPlace: (place: number) => void;
  onPlaying: (on: boolean) => void;
  onPick: (scene: string, piece: string) => void;
  onPiece: (scene: string, piece: string, patch: Partial<SceneLayer>) => void;
  onDeletePiece: (scene: string, piece: string) => void;
  onPortal: (scene: string, portal: SceneItem["portal"]) => void;
}) {
  const room = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [ready, setReady] = useState(false);
  /** The scene the film stands still on, or none while it travels. */
  const [resting, setResting] = useState(0);
  /** The pieces' heights, once the film has made them. */
  const [talls, setTalls] = useState<Record<string, number>>({});
  const screen = SCREENS[device];

  useEffect(() => {
    const el = room.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / screen.w, el.clientHeight / screen.h));
    fit();
    const sized = new ResizeObserver(fit);
    sized.observe(el);
    return () => sized.disconnect();
  }, [screen]);

  // The film in the frame reports to these, whatever they are by then.
  const latest = useRef({ content, scenes, onPlace, onPlaying });
  useEffect(() => {
    latest.current = { content, scenes, onPlace, onPlaying };
    const page = frame.current?.contentWindow;
    if (ready) page?.showDraft?.(content);
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const page = frame.current?.contentWindow;
      if (!page?.heroFilm?.film || !page.showDraft) return;
      window.clearInterval(timer);
      page.showDraft(latest.current.content);
      page.heroFilm.onPlaying = (on) => latest.current.onPlaying(on);
      page.heroFilm.onPlace = (place) => {
        latest.current.onPlace(place);
        const near = Math.round(place);
        const still = Math.abs(place - near) < 0.02 && near < latest.current.scenes.length;
        setResting(still ? near : -1);
        const film = page.heroFilm?.film;
        if (!still || !film) return;
        setTalls((before) => {
          const layers = latest.current.scenes[near].layers ?? [];
          const news = layers.filter((layer) => {
            const tall = film.tall(layer.id);
            return tall !== undefined && tall !== before[layer.id];
          });
          return news.length ? { ...before, ...Object.fromEntries(news.map((layer) => [layer.id, film.tall(layer.id)!])) } : before;
        });
      };
      setReady(true);
    }, 80);
    return () => window.clearInterval(timer);
  }, [frame]);

  // The camera is held still while something on the picture is in hand.
  const holding = !!piece || !!opening;
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.heroFilm?.film?.still(holding);
  }, [holding, ready, frame]);

  // Where the photograph lies: it covers the screen, as the film lays it.
  const w = Math.max(screen.w, (screen.h * 16) / 9);
  const h = (w * 9) / 16;
  const area: Area = { x: ((screen.w - w) / 2) * scale, y: ((screen.h - h) / 2) * scale, w: w * scale, h: h * scale };
  const scene = scenes[resting];

  return (
    <div ref={room} className="grid size-full place-items-center overflow-hidden">
      <div
        className="relative overflow-hidden rounded-xl bg-[#05080f] shadow-2xl"
        style={{ width: screen.w * scale, height: screen.h * scale }}
      >
        <iframe
          ref={frame}
          src="/?preview&frame&only=hero"
          title={t.frame}
          className="absolute left-0 top-0 origin-top-left border-0"
          style={{ width: screen.w, height: screen.h, transform: `scale(${scale})` }}
        />
        {!ready && (
          <p className="absolute inset-0 flex items-center justify-center gap-2 bg-[#05080f] text-sm text-white/80">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            {t.opening}
          </p>
        )}
        {ready && scene && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            onWheel={(event) => frame.current?.contentWindow?.scrollBy({ top: event.deltaY, behavior: "instant" })}
          >
            {opening !== scene.id &&
              scene.layers?.map(
                (layer) =>
                  !layer.hidden && (
                    <PieceBox
                      key={layer.id}
                      layer={layer}
                      tall={talls[layer.id] ?? 0.66}
                      area={area}
                      on={piece === layer.id}
                      onPick={() => onPick(scene.id, layer.id)}
                      onChange={(patch) => onPiece(scene.id, layer.id, patch)}
                      onDelete={() => onDeletePiece(scene.id, layer.id)}
                    />
                  ),
              )}
            {opening === scene.id && !scene.flat && <OpeningBox scene={scene} area={area} onChange={(portal) => onPortal(scene.id, portal)} />}
          </div>
        )}
      </div>
    </div>
  );
}
