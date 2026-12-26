import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";

/** How close to the top or bottom of the screen a drag starts scrolling the page. */
const EDGE = 72;

/**
 * A list whose rows are reordered by dragging a handle, with a mouse or a finger, or with
 * the arrow keys while the handle is focused. Mark the list with `listRef`, each row with
 * `data-row={id}`, and spread `handle(id)` on the row's handle. `onMove` is told which row
 * and the place it should take; the rows move as the pointer passes them.
 */
export function useSortable(onMove: (id: string, to: number) => void) {
  const listRef = useRef<HTMLUListElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const move = useRef(onMove);
  useEffect(() => {
    move.current = onMove;
  });

  const rows = () => [...(listRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];

  const start = (id: string) => (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    setDragging(id);
    let y = event.clientY;
    let frame = 0;

    const step = () => {
      frame = requestAnimationFrame(step);
      if (y < EDGE) window.scrollBy(0, -Math.ceil((EDGE - y) / 5));
      else if (y > window.innerHeight - EDGE) window.scrollBy(0, Math.ceil((y - window.innerHeight + EDGE) / 5));

      const list = rows();
      const from = list.findIndex((row) => row.dataset.row === id);
      if (from < 0) return;
      // The row takes the place of the furthest row whose middle the pointer has passed.
      let to = from;
      for (let i = 0; i < list.length; i++) {
        const box = list[i].getBoundingClientRect();
        const middle = box.top + box.height / 2;
        if (i < from && y < middle) {
          to = i;
          break;
        }
        if (i > from && y > middle) to = i;
      }
      if (to !== from) move.current(id, to);
    };

    const follow = (moved: PointerEvent) => {
      y = moved.clientY;
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      setDragging(null);
    };
    // On the window, not the handle: the row is moved in the page while it is dragged.
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    frame = requestAnimationFrame(step);
  };

  const nudge = (id: string) => (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const list = rows();
    const from = list.findIndex((row) => row.dataset.row === id);
    const to = from + (event.key === "ArrowUp" ? -1 : 1);
    if (from < 0 || to < 0 || to >= list.length) return;
    move.current(id, to);
    // Moving the row in the page drops the focus: give it back to the same handle.
    requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"] [data-handle]`)?.focus();
    });
  };

  const handle = (id: string) => ({
    "data-handle": "",
    onPointerDown: start(id),
    onKeyDown: nudge(id),
    // Without this a finger on the handle scrolls the page instead of dragging the row.
    style: { touchAction: "none" as const },
  });

  return { listRef, dragging, handle };
}
