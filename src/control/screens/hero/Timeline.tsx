import { Fragment, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Blend, EyeOff, Flag, Plus } from "lucide-react";
import type { FilmSettings } from "@/content/hero-film";
import type { SceneItem } from "@/content/parts";
import { s } from "../../strings";
import { TabRow } from "../../ui";
import { joinName } from "./joinName";

const t = s.hero.studio;

/** The film as a strip: its scenes in order, the move between each two, and the closing card. */
export default function Timeline({
  scenes,
  film,
  here,
  picked,
  joined,
  ending,
  onScene,
  onJoin,
  onEnd,
  onAdd,
  onMove,
}: {
  scenes: SceneItem[];
  film: FilmSettings;
  /** The scene the film stands on, by its id; "end" for the closing card. */
  here: string;
  /** The scene being edited, or the scene the move being edited leaves. */
  picked?: string;
  joined?: string;
  ending: boolean;
  onScene: (id: string) => void;
  onJoin: (id: string) => void;
  onEnd: () => void;
  onAdd: () => void;
  onMove: (from: number, to: number) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; x: number; moved: boolean } | null>(null);
  /** The clip in hand: how far it has been carried, and the place it would drop into. */
  const [carried, setCarried] = useState<{ id: string; dx: number; to: number } | null>(null);
  /** A press that ended a drag is not a pick. */
  const dragged = useRef(false);
  const shown = scenes.filter((scene) => !scene.hidden);

  // The scene the film reaches comes into view, without moving the page.
  useEffect(() => {
    const row = strip.current?.closest<HTMLElement>(".tab-row");
    const clip = strip.current?.querySelector<HTMLElement>(`[data-clip="${CSS.escape(here)}"]`);
    if (!row || !clip || drag.current) return;
    const [a, b] = [row.getBoundingClientRect(), clip.getBoundingClientRect()];
    if (b.left < a.left + 20) row.scrollBy({ left: b.left - a.left - 40, behavior: "smooth" });
    else if (b.right > a.right - 20) row.scrollBy({ left: b.right - a.right + 40, behavior: "smooth" });
  }, [here]);

  const press = (id: string) => (event: ReactPointerEvent<HTMLElement>) => {
    dragged.current = false;
    // A finger moves the strip itself; the panel has buttons to reorder.
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = { id, x: event.clientX, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pull = (event: ReactPointerEvent<HTMLElement>) => {
    const now = drag.current;
    if (!now) return;
    const dx = event.clientX - now.x;
    if (!now.moved && Math.abs(dx) < 6) return;
    now.moved = true;
    const clips = [...strip.current!.querySelectorAll<HTMLElement>("[data-scene]")].filter((clip) => clip.dataset.scene !== now.id);
    const to = clips.filter((clip) => {
      const box = clip.getBoundingClientRect();
      return event.clientX > (box.left + box.right) / 2;
    }).length;
    setCarried({ id: now.id, dx, to });
  };
  const drop = () => {
    const now = drag.current;
    drag.current = null;
    if (now?.moved && carried) {
      dragged.current = true;
      const from = scenes.findIndex((scene) => scene.id === now.id);
      if (from >= 0 && from !== carried.to) onMove(from, carried.to);
    }
    setCarried(null);
  };
  const others = carried ? scenes.filter((scene) => scene.id !== carried.id) : [];
  /** The clip the carried one would come before; "end" after the last. */
  const before = carried ? (others[carried.to]?.id ?? "end") : "";

  return (
    <TabRow label={t.timeline} className="px-4 pb-3 pt-1">
      <div ref={strip} className="flex w-max items-stretch gap-1.5">
        {scenes.map((scene) => {
          const at = shown.indexOf(scene);
          const next = shown[at + 1];
          const on = picked === scene.id;
          return (
            <Fragment key={scene.id}>
              <button
                type="button"
                data-scene={scene.id}
                data-clip={scene.id}
                aria-pressed={on}
                aria-label={t.clip(at + 1, scene.title)}
                title={`${scene.title}. ${t.move}`}
                onPointerDown={press(scene.id)}
                onPointerMove={pull}
                onPointerUp={drop}
                onPointerCancel={drop}
                onClick={() => {
                  if (!dragged.current) onScene(scene.id);
                }}
                className={`relative h-[4.75rem] shrink-0 overflow-hidden rounded-xl border-2 bg-[#05080f] text-left -outline-offset-2 transition-[border-color,box-shadow] focus-visible:outline-2 focus-visible:outline-accent ${
                  on ? "border-[var(--brand-yellow)]" : here === scene.id ? "border-accent" : "border-line hover:border-accent"
                } ${carried?.id === scene.id ? "z-10 cursor-grabbing opacity-90 shadow-2xl" : ""} ${
                  before === scene.id ? "shadow-[-5px_0_0_var(--brand-yellow)]" : ""
                }`}
                style={{
                  width: `${Math.min(15, Math.max(6.5, 8.25 * (scene.time ?? 1)))}rem`,
                  transform: carried?.id === scene.id ? `translateX(${carried.dx}px)` : undefined,
                }}
              >
                {scene.photo && <img src={scene.photo} alt="" draggable={false} className={`absolute inset-0 size-full object-cover ${scene.hidden ? "opacity-30" : ""}`} />}
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/85 to-transparent px-2 pb-1 pt-5 text-xs font-semibold text-white">
                  {scene.hidden ? <EyeOff className="size-3.5 shrink-0" aria-hidden /> : <span className="font-mono text-[var(--brand-yellow)]">{at + 1}</span>}
                  <span className="truncate">{scene.hidden ? t.hiddenTag : scene.title || "…"}</span>
                </span>
              </button>
              {!scene.hidden && (
                <button
                  type="button"
                  aria-pressed={joined === scene.id}
                  aria-label={`${t.join(scene.title, next?.title ?? t.ending)}: ${joinName(scene, film)}`}
                  title={joinName(scene, film)}
                  onClick={() => onJoin(scene.id)}
                  className="group grid w-14 shrink-0 place-items-center content-center gap-1 rounded-lg outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span
                    className={`grid size-8 place-items-center rounded-full border transition-colors ${
                      joined === scene.id
                        ? "border-[var(--brand-yellow)] bg-[var(--brand-yellow)] text-[var(--brand-navy)]"
                        : scene.next
                          ? "border-accent text-accent"
                          : "border-line text-muted group-hover:border-accent group-hover:text-accent"
                    }`}
                  >
                    <Blend className="size-4" aria-hidden />
                  </span>
                  <span className="w-full truncate text-center text-[0.625rem] leading-none text-muted">{joinName(scene, film)}</span>
                </button>
              )}
            </Fragment>
          );
        })}
        <button
          type="button"
          data-clip="end"
          aria-pressed={ending}
          onClick={onEnd}
          className={`flex h-[4.75rem] w-28 shrink-0 flex-col justify-end gap-1 rounded-xl border-2 p-2 text-left text-xs font-semibold text-white -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent ${
            ending ? "border-[var(--brand-yellow)]" : here === "end" ? "border-accent" : "border-line hover:border-accent"
          } ${before === "end" ? "shadow-[-5px_0_0_var(--brand-yellow)]" : ""}`}
          style={{ background: film.end === "blue" ? "linear-gradient(135deg, #5bb9c4 0%, #3f8fb8 45%, #2a62a6 100%)" : "linear-gradient(135deg, #1b3358, #05080f)" }}
        >
          <Flag className="size-4" aria-hidden />
          {t.ending}
        </button>
        <button
          type="button"
          onClick={onAdd}
          className="flex h-[4.75rem] w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-xs font-semibold text-muted outline-offset-2 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Plus className="size-5" aria-hidden />
          {t.addScene}
        </button>
      </div>
    </TabRow>
  );
}
