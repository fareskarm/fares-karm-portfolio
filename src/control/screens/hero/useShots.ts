import { useEffect, useState } from "react";

/** The size a moving sample is drawn at. */
export const SAMPLE_W = 208;
export const SAMPLE_H = 117;

/** The film's first pictures, small. Every sample is drawn from them. */
export function useShots(photos: string[]) {
  const [shots, setShots] = useState<HTMLCanvasElement[]>([]);
  const list = photos.slice(0, 4).join("\n");
  useEffect(() => {
    let on = true;
    Promise.all(
      list.split("\n").filter(Boolean).map(
        (src) =>
          new Promise<HTMLCanvasElement | null>((done) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
              const canvas = document.createElement("canvas");
              canvas.width = SAMPLE_W * 2;
              canvas.height = SAMPLE_H * 2;
              const k = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
              const ctx = canvas.getContext("2d")!;
              ctx.imageSmoothingQuality = "high";
              ctx.drawImage(img, (canvas.width - img.naturalWidth * k) / 2, (canvas.height - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
              done(canvas);
            };
            img.onerror = () => done(null);
            img.src = src;
          }),
      ),
    ).then((made) => on && setShots(made.filter((shot) => shot !== null)));
    return () => {
      on = false;
    };
  }, [list]);
  return shots;
}
