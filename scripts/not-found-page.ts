// The host answers an address the site does not have with the file 404.html, and with the
// status 404 (firebase.json sends only the dashboard's addresses to index.html). That file
// is the built index.html over again: the site's own script reads the address, finds
// nothing there, and draws the "page not found" page (src/notfound).

import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

export default function notFoundPage(): Plugin {
  let out = "";
  return {
    name: "not-found-page",
    apply: "build",
    configResolved(config) {
      out = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const index = resolve(out, "index.html");
      if (existsSync(index)) copyFileSync(index, resolve(out, "404.html"));
    },
  };
}
