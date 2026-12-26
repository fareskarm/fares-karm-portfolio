import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { s } from "../../strings";
import { Chip } from "../../ui";

const t = s.effects.stage;

/** The screens the preview stands for: a laptop's and a phone's, in CSS pixels. */
const SCREEN = { wide: [1280, 800], tall: [390, 800] } as const;

/**
 * A whole page of the site in a box: drawn by the same code that draws the real page, at a
 * real screen's size, and shrunk to fit. It is live: the mouse plays with it here as a
 * visitor's would. `draw` puts the page into the box it is given and hands back what takes
 * it away again; the page is drawn afresh whenever `stamp` changes.
 */
export default function ScreenStage({ draw, stamp, note }: { draw: (host: HTMLElement) => () => void; stamp: string; note: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);
  const [width, height] = tall ? SCREEN.tall : SCREEN.wide;
  // How much the screen is shrunk to fit its frame.
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const box = frame.current;
    if (!box) return;
    const fit = () => setScale(box.clientWidth / width);
    fit();
    const sized = new ResizeObserver(fit);
    sized.observe(box);
    return () => sized.disconnect();
  }, [width]);
  const [turn, setTurn] = useState(0);

  const drawn = useRef(draw);
  useEffect(() => {
    drawn.current = draw;
  });
  useEffect(() => {
    if (!host.current) return;
    return drawn.current(host.current);
  }, [stamp, tall, turn]);

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <p className="mr-auto font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-muted">{t.preview}</p>
        <Chip small on={!tall} onClick={() => setTall(false)}>
          {t.wide}
        </Chip>
        <Chip small on={tall} onClick={() => setTall(true)}>
          {t.tall}
        </Chip>
      </div>
      <div
        ref={frame}
        className={`relative mx-auto mt-2 overflow-hidden rounded-2xl border border-line ${tall ? "w-56" : "w-full"}`}
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div ref={host} className="absolute left-0 top-0 origin-top-left overflow-hidden" style={{ width, height, transform: `scale(${scale})` }} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-sm leading-snug text-muted">{note}</p>
        <button
          type="button"
          onClick={() => setTurn(turn + 1)}
          className="btn btn-line inline-flex shrink-0 items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <RotateCcw className="size-4" aria-hidden />
          {t.again}
        </button>
      </div>
    </div>
  );
}
