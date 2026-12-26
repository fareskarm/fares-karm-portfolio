// Prepares the hero photographs for the site.
//
//   node scripts/prepare-hero.mjs
//
// Reads   hero/scene-01.png ... scene-06.(png|jpg|webp)   (the originals)
// Writes  public/hero/scene-01.webp ...                   (cropped to 16:9, compressed)
// Prints  where the blank "portal" sits in each photograph, as fractions of
//         the 16:9 frame. Copy those numbers into src/content/hero-scenes.ts.

import sharp from "sharp";
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "hero");
const outDir = path.join(root, "public", "hero");

const MAX_WIDTH = 2560;
const QUALITY = 84;
/** A pixel counts as "blank portal" when its darkest channel is at least this bright.
    Tried from strict to loose, because a sheet of paper is shaded and a screen is not. */
const WHITE_LEVELS = [200, 185, 170, 155, 140, 125];

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

/** Finds the largest bright, colourless area and fits a rectangle to its straight edges. */
function findPortal(data, width, height) {
  let best = null;
  for (const white of WHITE_LEVELS) {
    const found = findPortalAt(data, width, height, white);
    if (found && (!best || Math.abs(1 - found.fill) < Math.abs(1 - best.fill))) best = { ...found, white };
    // A clean rectangle is almost exactly full of white.
    if (best && Math.abs(1 - best.fill) < 0.02) break;
  }
  return best;
}

function findPortalAt(data, width, height, white) {
  const size = width * height;
  const label = new Uint8Array(size); // 0 = not white, 1 = white and unvisited, 2 = visited
  for (let p = 0; p < size; p++) {
    const o = p * 3;
    if (Math.min(data[o], data[o + 1], data[o + 2]) >= white) label[p] = 1;
  }

  const stack = new Int32Array(size);
  let best = null;
  for (let start = 0; start < size; start++) {
    if (label[start] !== 1) continue;
    const pixels = [];
    let top = 0;
    stack[top++] = start;
    label[start] = 2;
    const visit = (q) => {
      if (label[q] !== 1) return;
      label[q] = 2;
      stack[top++] = q;
    };
    while (top > 0) {
      const p = stack[--top];
      pixels.push(p);
      const x = p % width;
      if (x > 0) visit(p - 1);
      if (x < width - 1) visit(p + 1);
      if (p >= width) visit(p - width);
      if (p < size - width) visit(p + width);
    }
    if (!best || pixels.length > best.length) best = pixels;
  }
  if (!best) return null;

  // First and last white pixel of every row and column of that area.
  const rowMin = new Map();
  const rowMax = new Map();
  const colMin = new Map();
  const colMax = new Map();
  for (const p of best) {
    const x = p % width;
    const y = (p - x) / width;
    if (!rowMin.has(y) || x < rowMin.get(y)) rowMin.set(y, x);
    if (!rowMax.has(y) || x > rowMax.get(y)) rowMax.set(y, x);
    if (!colMin.has(x) || y < colMin.get(x)) colMin.set(x, y);
    if (!colMax.has(x) || y > colMax.get(x)) colMax.set(x, y);
  }
  const ys = [...rowMin.keys()].sort((a, b) => a - b);
  const xs = [...colMin.keys()].sort((a, b) => a - b);
  // Only the middle half of rows and columns, so rounded corners, glow and
  // anything touching the portal do not move the edges.
  const midRows = ys.slice(Math.floor(ys.length * 0.25), Math.ceil(ys.length * 0.75));
  const midCols = xs.slice(Math.floor(xs.length * 0.25), Math.ceil(xs.length * 0.75));
  const left = median(midRows.map((y) => rowMin.get(y)));
  const right = median(midRows.map((y) => rowMax.get(y))) + 1;
  const topEdge = median(midCols.map((x) => colMin.get(x)));
  const bottom = median(midCols.map((x) => colMax.get(x))) + 1;

  // How far the white starts from each corner, to spot rounded corners.
  const inset = (y, fromLeft) =>
    rowMin.has(y) ? (fromLeft ? rowMin.get(y) - left : right - 1 - rowMax.get(y)) : 0;
  const d = Math.max(
    0,
    median([
      inset(topEdge + 1, true),
      inset(topEdge + 1, false),
      inset(bottom - 2, true),
      inset(bottom - 2, false),
    ]),
  );
  // A circle of radius R starts d pixels in, one row below its top: R = d + 1 + sqrt(2d).
  const radius = d > 0 ? d + 1 + Math.sqrt(2 * d) : 0;

  // One pixel wider all round, so the soft edge of the white never shows as a line.
  return {
    left: left - 1,
    right: right + 1,
    top: topEdge - 1,
    bottom: bottom + 1,
    radius,
    // 1 = the white area is exactly a rectangle.
    fill: best.length / ((right - left) * (bottom - topEdge)),
  };
}

const files = (await readdir(srcDir)).filter((f) => /^scene-\d\d\.(png|jpe?g|webp)$/i.test(f)).sort();
if (files.length === 0) {
  console.error(`No scene-NN images found in ${srcDir}`);
  process.exit(1);
}
await mkdir(outDir, { recursive: true });

for (const file of files) {
  const id = file.slice(6, 8);
  const meta = await sharp(path.join(srcDir, file)).metadata();
  // Centre-crop to exactly 16:9, never enlarging.
  let width = Math.min(MAX_WIDTH, meta.width, Math.floor((meta.height * 16) / 9));
  width -= width % 16;
  const height = (width * 9) / 16;
  const frame = sharp(path.join(srcDir, file)).resize(width, height, { fit: "cover" });

  const outFile = path.join(outDir, `scene-${id}.webp`);
  await frame.clone().webp({ quality: QUALITY, effort: 6 }).toFile(outFile);
  const kb = Math.round((await stat(outFile)).size / 1024);

  const { data } = await frame.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const r = findPortal(data, width, height);
  console.log(`\nscene-${id}  ${meta.width}x${meta.height} -> ${width}x${height} webp, ${kb} KB`);
  if (!r) {
    console.log("  no blank portal found");
    continue;
  }
  const f = (n) => n.toFixed(4);
  console.log(`  pixels  x ${r.left}-${r.right}  y ${r.top}-${r.bottom}  corner ${r.radius.toFixed(1)}px  filled ${(r.fill * 100).toFixed(1)}%  white>=${r.white}`);
  console.log(
    `  portal: { cx: ${f((r.left + r.right) / 2 / width)}, cy: ${f((r.top + r.bottom) / 2 / height)}, ` +
      `w: ${f((r.right - r.left) / width)}, h: ${f((r.bottom - r.top) / height)}, r: ${f(r.radius / width)} }`,
  );
}
