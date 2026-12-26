import { useEffect } from "react";
import Pointer from "@/components/Pointer";
import Backdrop from "@/components/backdrop/Backdrop";
import Falling from "@/components/backdrop/Falling";
import { applyEffects, type Effects } from "@/content/theme";
import { followGlassLight } from "@/lib/glassLight";

/**
 * What makes the dashboard feel like the site it belongs to: the site's own pointer, the
 * effect drawn behind the page that answers to the mouse, what drifts down it, and the look of its buttons,
 * cards and corners. All of it follows the Effects screen, so a change shows here at once.
 * The dashboard is a part of the site, not a thing apart.
 */
export default function SiteFeel({ effects }: { effects: Effects }) {
  useEffect(() => applyEffects(effects), [effects]);
  useEffect(() => followGlassLight(), []);
  return (
    <>
      <Pointer />
      <Backdrop kind={effects.backdrop} />
      {/* Always behind here, and only a little of it: the panels are see-through, and a
          form is being read and filled in over it. */}
      <Falling effects={{ ...effects, fallingAmount: "few" }} behind />
    </>
  );
}
