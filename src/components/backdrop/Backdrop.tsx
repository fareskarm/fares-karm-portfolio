import { useEffect, useRef } from "react";
import { backdropOf, type BackdropKind, type Skin } from "@/content/theme";
import { engines } from "./engines";

/**
 * What is drawn behind the page and answers to the mouse (and to a tap on a phone). One
 * canvas, fixed behind everything; `kind` picks which effect draws on it. Nothing runs
 * for a visitor who asked for reduced motion. "By the theme" is settled here from `skin`;
 * the dashboard and the sign-in page leave it out, since they always wear Studio.
 */
export default function Backdrop({ kind: picked, skin = "studio", className = "" }: { kind: BackdropKind; skin?: Skin; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const kind = backdropOf(picked, skin).drawn;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const engine = engines[kind];
    if (!canvas || !ctx || !engine || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const stop = engine(canvas, ctx);
    return () => {
      stop();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [kind]);

  return <canvas ref={ref} className={`backdrop ${className}`} aria-hidden />;
}
