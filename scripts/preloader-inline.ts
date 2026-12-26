// Writes the preloader (src/preloader/engine.js) into index.html, at the top of the body,
// so it runs before any of the site's own script has arrived. Two things only the build
// knows are written into it on the way: where the published content is read from, and the
// addresses of the site's two built-in fonts, which the preloader asks for early so its
// first letters are already set in them.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { minify, type Plugin } from "vite";

/** The built-in fonts, by the name the theme calls them, and the package each comes from. */
const FAMILIES: Record<string, string> = { "Rubik Variable": "rubik", "Geist Mono Variable": "geist-mono" };

export default function preloaderInline(): Plugin {
  let file = "";
  let serving = false;
  let doc = "";
  return {
    name: "preloader-inline",
    configResolved(config) {
      file = resolve(config.root, "src/preloader/engine.js");
      serving = config.command === "serve";
      // The same address src/lib/linked.ts builds (`docUrl`), with the one field the site reads.
      const { VITE_FIREBASE_API_KEY: key, VITE_FIREBASE_PROJECT_ID: project } = config.env;
      doc =
        key && project
          ? `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/site/published?key=${key}&mask.fieldPaths=json`
          : "";
    },
    // While developing, a change to the preloader loads the page again.
    configureServer(server) {
      server.watcher.add(file);
      server.watcher.on("change", (changed) => {
        if (resolve(changed) === file) server.hot.send({ type: "full-reload" });
      });
    },
    transformIndexHtml: {
      order: "post",
      async handler(_html, ctx) {
        // Only the site's own page has a preloader: the offline page (offline.html) opens as it is.
        if (!/(^|[\\/])index\.html$/.test(ctx.filename)) return [];
        const fonts: Record<string, string> = {};
        for (const [family, slug] of Object.entries(FAMILIES)) {
          const name = `${slug}-latin-wght-normal`;
          if (serving) {
            fonts[family] = `/node_modules/@fontsource-variable/${slug}/files/${name}.woff2`;
            continue;
          }
          const built = Object.keys(ctx.bundle ?? {}).find((asset) => asset.includes(`${name}-`) && asset.endsWith(".woff2"));
          if (built) fonts[family] = `/${built}`;
        }
        const source = readFileSync(file, "utf8").replace("__FONTS__", JSON.stringify(fonts)).replace("__DOC__", JSON.stringify(doc));
        const code = serving ? source : (await minify("preloader.js", source)).code;
        return [{ tag: "script", children: code, injectTo: "body-prepend" }];
      },
    },
  };
}
