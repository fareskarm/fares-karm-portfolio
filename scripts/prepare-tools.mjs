// Writes one SVG logo per tool into public/tools/, taken from open icon collections
// (Iconify's "logos", "devicon" and "simple-icons" sets). Run with: npm run tools
// A tool that no collection has gets no file: the site then draws its initials.
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sets = {
  logos: require("@iconify-json/logos/icons.json"),
  devicon: require("@iconify-json/devicon/icons.json"),
  si: require("@iconify-json/simple-icons/icons.json"),
};

// file name -> [collection, icon name, colour]. The simple-icons set is one colour only,
// so it needs the brand's colour; the other two sets carry their own colours.
// Only the tools the site lists.
const tools = {
  claude: ["logos", "claude-icon"],
  chatgpt: ["logos", "openai-icon"],
  higgsfield: ["logos", "higgsfield-icon"],
  photoshop: ["logos", "adobe-photoshop"],
  illustrator: ["logos", "adobe-illustrator"],
  indesign: ["logos", "adobe-indesign"],
  lightroom: ["logos", "adobe-lightroom"],
  canva: ["devicon", "canva"],
  figma: ["logos", "figma"],
  "adobe-xd": ["logos", "adobe-xd"],
  sketch: ["logos", "sketch"],
  miro: ["logos", "miro-icon"],
  "premiere-pro": ["logos", "adobe-premiere"],
  "after-effects": ["logos", "adobe-after-effects"],
  shopify: ["logos", "shopify"],
  notion: ["logos", "notion-icon"],
  clickup: ["logos", "clickup-icon"],
  trello: ["logos", "trello"],
  powerpoint: ["si", "microsoftpowerpoint", "#B7472A"],
};

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "tools");
await mkdir(out, { recursive: true });

for (const [file, [setName, name, colour]] of Object.entries(tools)) {
  const set = sets[setName];
  const icon = set.icons[name];
  if (!icon) throw new Error(`${setName} has no icon called "${name}"`);
  const width = icon.width ?? set.width ?? 16;
  const height = icon.height ?? set.height ?? 16;
  const body = colour ? icon.body.replaceAll("currentColor", colour) : icon.body;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>\n`;
  await writeFile(join(out, `${file}.svg`), svg);
  console.log(`${file}.svg`.padEnd(20), `${setName}:${name}`, `${width}x${height}`, `${(svg.length / 1024).toFixed(1)} KB`);
}
console.log(`\n${Object.keys(tools).length} logos written to public/tools`);
