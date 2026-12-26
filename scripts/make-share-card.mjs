// Makes public/og.jpg, the card a link to the site shows on WhatsApp, LinkedIn and others.
//
// It photographs scripts/share-card.html (1200 x 630) with a browser already on this
// computer, Edge or Chrome, run without a window. The page is served by the dev server,
// so `npm run dev` must be running:
//
//   npm run share
//
// A different address or browser:  npm run share -- http://localhost:5173/scripts/share-card.html
//                                   set BROWSER=C:\path\to\browser.exe

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const url = process.argv[2] ?? "http://localhost:3000/scripts/share-card.html";
const out = "public/og.jpg";

const browser = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((path) => path && existsSync(path));
if (!browser) throw new Error("No Edge or Chrome found. Set BROWSER to a browser's path.");

const dir = mkdtempSync(join(tmpdir(), "share-card-"));
const shot = join(dir, "shot.png");
try {
  // The window is larger than the card: a window of exactly 1200 x 630 loses part of its
  // height to the browser's own frame. The card sits at the top left and is cut out below.
  const run = spawnSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--window-size=1400,900",
      `--user-data-dir=${join(dir, "profile")}`,
      "--virtual-time-budget=10000", // time for the fonts and the portrait to load
      `--screenshot=${shot}`,
      url,
    ],
    { timeout: 90_000 },
  );
  if (!existsSync(shot)) {
    throw new Error(`The browser made no picture. Is the dev server running at ${url}?\n${run.stderr ?? ""}`);
  }

  const info = await sharp(shot)
    .extract({ left: 0, top: 0, width: 1200, height: 630 })
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(out);
  console.log(`${out}: ${info.width} x ${info.height}, ${Math.round(info.size / 1024)} KB`);
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
