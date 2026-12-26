// Writes the service worker (sw.js) into the built site. It does one thing: it keeps the
// offline page (offline.html, with its script, its styles and the two built-in fonts) in
// the visitor's browser, and when a page of the site is asked for and the internet does not
// answer, it shows that page instead of the browser's own "no internet". Nothing else of the
// site is kept or served by it, so a new release is never held back by an old copy.
//
// The list of files to keep is only known once the site is built (their names carry a
// fingerprint), which is why this is written here and not by hand.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

/** The Latin files of the two built-in fonts: what the offline page is set in. */
const FONTS = /^(rubik|geist-mono)-latin-wght-normal-.*\.woff2$/;

const worker = (name: string, files: string[]) => `// Written by scripts/offline-worker.ts when the site is built. Do not edit.
const CACHE = ${JSON.stringify(name)};
const FILES = ${JSON.stringify(files)};
const PAGE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("fk-offline-") && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // The offline page's own files. Those named by a fingerprint never change, so the kept copy
  // is as good as a fresh one; any other is asked for, and the kept copy stands in when the
  // internet does not answer. An address with a question in it is a real question: it is
  // how the offline page finds out whether the internet is back.
  if (FILES.includes(url.pathname) && url.pathname !== PAGE && !url.search) {
    const kept = () => caches.match(url.pathname, { cacheName: CACHE });
    event.respondWith(
      url.pathname.startsWith("/assets/")
        ? kept().then((copy) => copy || fetch(request))
        : fetch(request).catch(() => kept().then((copy) => copy || Response.error())),
    );
    return;
  }
  // A page of the site: from the internet, and the offline page when it does not answer.
  // The dashboard is left alone: it cannot be worked in without the internet.
  if (request.mode !== "navigate" || url.pathname.startsWith("/control")) return;
  event.respondWith(
    fetch(request).catch(() => caches.match(PAGE, { cacheName: CACHE }).then((kept) => kept || Response.error())),
  );
});
`;

export default function offlineWorker(): Plugin {
  let out = "";
  return {
    name: "offline-worker",
    apply: "build",
    configResolved(config) {
      out = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const page = resolve(out, "offline.html");
      if (!existsSync(page)) return;
      const html = readFileSync(page, "utf8");
      // Everything the page itself names, and the fonts its styles name.
      const named = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
      const fonts = readdirSync(resolve(out, "assets"))
        .filter((file) => FONTS.test(file))
        .map((file) => `/assets/${file}`);
      const files = [...new Set(["/offline.html", "/favicon.svg", ...named, ...fonts])];
      // A new name whenever anything kept has changed, so the browser takes the new copy.
      const mark = createHash("sha256").update(html).update(files.join("|")).digest("hex").slice(0, 10);
      writeFileSync(resolve(out, "sw.js"), worker(`fk-offline-${mark}`, files));
    },
  };
}
