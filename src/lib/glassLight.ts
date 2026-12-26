// The highlight on a glass slab follows the mouse across it. The stylesheet draws it at
// --light-x / --light-y (see the glass materials in index.css); this keeps those two set
// on whichever slab the mouse is over. Only for a real mouse.

const SLABS = ".glass, .glass-panel, .gloss, .liquid";

/** Starts following the mouse. Returns the function that stops. */
export function followGlassLight() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};

  let frame = 0;
  let latest: PointerEvent | null = null;
  const place = () => {
    frame = 0;
    if (!latest || !(latest.target instanceof Element)) return;
    const slab = latest.target.closest<HTMLElement>(SLABS);
    if (!slab) return;
    const box = slab.getBoundingClientRect();
    slab.style.setProperty("--light-x", `${Math.round(latest.clientX - box.left)}px`);
    slab.style.setProperty("--light-y", `${Math.round(latest.clientY - box.top)}px`);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    latest = event;
    if (!frame) frame = requestAnimationFrame(place);
  };

  window.addEventListener("pointermove", move, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
  };
}
