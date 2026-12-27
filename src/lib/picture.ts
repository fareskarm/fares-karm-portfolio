// The lighter copies of the site's own pictures, made when the site is built
// (scripts/light-pictures.ts). A picture uploaded from the dashboard is not among them and
// is shown as it is.

import copies from "virtual:light-pictures";

/** The picture's lighter copy at full size, or null when it has none. */
export const lightCopy = (src: string): string | null => copies[src]?.at(-1)?.[0] ?? null;

/** Its lighter copies in every width, as a `srcset`, or null when it has none. */
export const lightSet = (src: string): string | null => copies[src]?.map(([address, width]) => `${address} ${width}w`).join(", ") ?? null;

/**
 * Brings a picture in, its lighter copy first: a browser that cannot read the copy is given
 * the picture itself. Resolves once it is ready to be drawn, or only here when `decode` is off.
 */
export async function bring(src: string, priority: "low" | "auto", decode = true): Promise<HTMLImageElement> {
  const load = (address: string) => {
    const img = new Image();
    img.decoding = "async";
    img.fetchPriority = priority;
    img.src = address;
    if (decode) return img.decode().then(() => img);
    return new Promise<HTMLImageElement>((done, failed) => {
      img.onload = () => done(img);
      img.onerror = failed;
    });
  };
  const light = lightCopy(src);
  if (!light) return load(src);
  return load(light).catch(() => load(src));
}
