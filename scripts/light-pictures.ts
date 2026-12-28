// Makes a lighter copy (AVIF) of the site's own pictures while the site is built, and tells
// the site where each one is. The pictures in public stay as they are: they are what the
// content names, what the dashboard lists, and what an older browser is shown.
//
// Every copy is named by a fingerprint of the picture it was made from, so a picture that is
// replaced gets a new copy at a new address, and a browser may keep each one for good.
// Copies are kept in node_modules/.cache between builds, so only a new picture takes time.
//
// The site reads the list as `virtual:light-pictures` (src/lib/picture.ts), and index.html
// is given the part of it the hero needs, for the first photograph's early request. While
// developing there are no copies and the list is empty.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import sharp from "sharp";
import type { Plugin } from "vite";
import { heroScenes } from "../src/content/hero-scenes.ts";

const NAME = "virtual:light-pictures";
/** The folders of public whose pictures get a copy, and the smaller widths made besides the full one. */
const FOLDERS: Record<string, number[]> = { hero: [], "hero/v2": [], "hero/v2/prints": [], about: [720], work: [800] };
/** High enough that the copy cannot be told from the picture by eye. */
const QUALITY = 66;
const EFFORT = 5;
/** A copy that saves less than this share of the picture is not worth having. */
const WORTH = 0.92;

/** One copy: its address, and how wide it is. */
type Copy = [address: string, width: number];
type List = Record<string, Copy[]>;

export default function lightPictures(): Plugin {
  let root = "";
  let serving = false;
  let made: Promise<{ list: List; files: Map<string, Buffer> }> | undefined;

  const make = async () => {
    const list: List = {};
    const files = new Map<string, Buffer>();
    const keep = resolve(root, "node_modules/.cache/light-pictures");
    mkdirSync(keep, { recursive: true });

    const one = async (folder: string, file: string, widths: number[]) => {
      const source = readFileSync(resolve(root, "public", folder, file));
      const { width: full = 0 } = await sharp(source).metadata();
      const copies: Copy[] = [];
      for (const width of [...widths.filter((width) => width < full), full]) {
        const mark = createHash("sha256").update(source).update(`${width}|${QUALITY}|${EFFORT}`).digest("hex").slice(0, 10);
        const name = `${basename(file, extname(file))}-${width}-${mark}.avif`;
        const kept = resolve(keep, name);
        if (!existsSync(kept)) writeFileSync(kept, await sharp(source).resize({ width }).avif({ quality: QUALITY, effort: EFFORT }).toBuffer());
        const copy = readFileSync(kept);
        if (copy.length > source.length * WORTH) continue;
        files.set(`assets/${name}`, copy);
        copies.push([`/assets/${name}`, width]);
      }
      // Without a copy at full width a sharp screen would be given a smaller one, enlarged.
      if (copies.at(-1)?.[1] === full) list[`/${folder}/${file}`] = copies;
    };

    const jobs = Object.entries(FOLDERS).flatMap(([folder, widths]) => {
      const path = resolve(root, "public", folder);
      if (!existsSync(path)) return [];
      return readdirSync(path)
        .filter((file) => /\.(webp|png|jpe?g)$/i.test(file))
        .map((file) => () => one(folder, file, widths));
    });
    // A few at a time: each one already uses several of the computer's cores.
    const next = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) await job();
    };
    await Promise.all([next(), next(), next()]);
    // Only what is listed is shipped.
    const listed = new Set(Object.values(list).flatMap((copies) => copies.map(([address]) => address.slice(1))));
    for (const name of files.keys()) if (!listed.has(name)) files.delete(name);
    // In a fixed order, so the same pictures always build the same site.
    return { list: Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1))), files };
  };
  const ready = () => (made ??= make());

  return {
    name: "light-pictures",
    configResolved(config) {
      root = config.root;
      serving = config.command === "serve";
    },
    resolveId(id) {
      return id === NAME ? `\0${NAME}` : undefined;
    },
    async load(id) {
      if (id !== `\0${NAME}`) return;
      return `export default ${JSON.stringify(serving ? {} : (await ready()).list)}`;
    },
    async generateBundle() {
      for (const [fileName, source] of (await ready()).files) this.emitFile({ type: "asset", fileName, source });
    },
    transformIndexHtml: {
      order: "pre",
      async handler(html) {
        const first = heroScenes.find((scene) => scene.photo)?.photo ?? "";
        const light: Record<string, string> = {};
        if (!serving)
          for (const [picture, copies] of Object.entries((await ready()).list))
            if (picture.startsWith("/hero/")) light[picture] = copies[copies.length - 1][0];
        return html.replace("__FIRST_PHOTO__", JSON.stringify(first)).replace("__LIGHT_PHOTOS__", JSON.stringify(light));
      },
    },
  };
}
