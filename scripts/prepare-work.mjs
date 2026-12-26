// Prepares the project covers for the Work section.
//
//   npm run work                  every image
//   npm run work -- nasij abyat    only these
//
// Reads every image in work/ (png, jpg or webp, named after the project's id in
// src/content/projects.ts) and writes a 16:9 WebP copy to public/work/.
// To change a cover: replace the file in work/ and run this again.

import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = path.join(root, "work");
const outDir = path.join(root, "public", "work");

const WIDTH = 1280;
const HEIGHT = 720;

await mkdir(outDir, { recursive: true });

const only = process.argv.slice(2);
const files = (await readdir(sourceDir))
  .filter((name) => /\.(png|jpe?g|webp)$/i.test(name) && (!only.length || only.includes(path.parse(name).name)))
  .sort();
if (files.length === 0) {
  console.error("No images found in work/");
  process.exit(1);
}

let total = 0;
for (const name of files) {
  const id = path.parse(name).name;
  const source = sharp(path.join(sourceDir, name));
  const { width, height } = await source.metadata();
  const info = await source
    .resize({ width: WIDTH, height: HEIGHT, fit: "cover", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(outDir, `${id}.webp`));

  total += info.size;
  console.log(
    `${id.padEnd(30)} ${width}x${height} -> ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`,
  );
}
console.log(`${files.length} covers, ${Math.round(total / 1024)} KB in public/work/`);
