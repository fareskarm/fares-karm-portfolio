import { useEffect, useRef } from "react";
import { camera, drawEffects, drawGrade, mixed } from "@/components/hero/effects";
import { cutAt, drawCut } from "@/components/hero/cuts";
import { drawMove, hasMove } from "@/components/hero/moves";
import type { Cut, EffectSet, Grade, Story } from "@/content/hero-film";
import { SAMPLE_H as H, SAMPLE_W as W } from "./useShots";

// The studio's moving samples: a cut, a story or a whole look, played over and over on the
// film's own first pictures, by the very code that draws the film.

/** One turn of a sample, in milliseconds: a rest, the move, a rest. */
const TURN = 2100;

/** Every sample in view shares one clock. */
const playing = new Set<(now: number) => void>();
let raf = 0;
const tick = (now: number) => {
  raf = 0;
  for (const draw of playing) draw(now);
  if (playing.size) raf = requestAnimationFrame(tick);
};
const play = (draw: (now: number) => void) => {
  playing.add(draw);
  raf ||= requestAnimationFrame(tick);
  return () => {
    playing.delete(draw);
  };
};

export default function Sample({
  shots,
  story,
  cut,
  grade = "none",
  effects,
}: {
  shots: HTMLCanvasElement[];
  story: Story;
  /** Draws this cut; "mix" goes through them all. */
  cut?: Cut | "mix";
  grade?: Grade;
  effects?: EffectSet;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || shots.length === 0) return;
    const set = mixed(effects ?? {}, effects ?? {}, 0);
    const screen = (j: number) => shots[((j % shots.length) + shots.length) % shots.length];
    const draw = (now: number) => {
      const i = Math.floor(now / TURN);
      const e = Math.min(1, Math.max(0, ((now % TURN) - 350) / 1400));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#05080f";
      ctx.fillRect(0, 0, W, H);
      const hand = camera(set, now, { x: 0, y: 0 }, W, H);
      if (hand) {
        ctx.translate(W / 2 + hand.x, H / 2 + hand.y);
        ctx.rotate(hand.turn);
        ctx.scale(hand.k, hand.k);
        ctx.translate(-W / 2, -H / 2);
      }
      if (story === "dive") {
        // Into a box in the middle of the picture, where the next one waits.
        const box = 0.28;
        const k = box ** -(e * 0.55 + e * e * (3 - 2 * e) * 0.45);
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(k, k);
        ctx.drawImage(screen(i), -W / 2, -H / 2, W, H);
        ctx.drawImage(screen(i + 1), (-W / 2) * box, (-H / 2) * box, W * box, H * box);
        ctx.restore();
      } else if (hasMove(story)) drawMove(ctx, story, screen, i, e, W, H);
      else drawCut(ctx, cutAt(cut ?? "zoom", i), screen(i), screen(i + 1), e, W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawGrade(ctx, grade, 1, W, H);
      drawEffects(ctx, set, now, W, H, true);
    };
    // With reduced motion a sample stands half way.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(TURN / 2);
    let stop: (() => void) | null = null;
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) stop ??= play(draw);
      else {
        stop?.();
        stop = null;
      }
    });
    watcher.observe(canvas);
    return () => {
      watcher.disconnect();
      stop?.();
    };
  }, [shots, story, cut, grade, effects]);
  return <canvas ref={ref} width={W} height={H} className="block aspect-video w-full rounded-lg bg-[#05080f]" aria-hidden />;
}
