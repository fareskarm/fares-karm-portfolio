// The media library while the site has no hosting behind it. On the dev server only, the
// dashboard's uploads are written into public/media, so each picture gets an address of the
// site's own ("/media/name.webp") the moment it arrives, and ships with the next build.
// The library also lists the pictures the site was built with (public/work and the other
// folders below), so they can be picked again. Any picture can be deleted from it: the file
// leaves public and is kept in "deleted-media" beside it, which no build reads.
// Pictures are kept in folders. Five come with the site: "media" takes uploads, and the
// other four hold the pictures the site was built with. More can be added from the
// dashboard: each is a folder inside public/media, so its pictures are addressed
// "/media/<folder>/name.webp". Renaming a folder changes only what it is called in the
// dashboard (kept in media-folders.json beside this project's package.json), never the
// folder on disk, so no address ever breaks.
// On the hosted site uploads go to the storage service instead (src/control/data/firebase.ts).
// The pictures in these folders still ship with the build, so the build writes their list
// beside the site as media-manifest.json (`mediaManifest`, at the end of this file): a
// hosted site cannot look into its own folders, and the dashboard's library reads that.

import { mkdir, readdir, readFile, rename, rmdir, stat, writeFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { extname, join } from "node:path";
import type { Plugin } from "vite";

const TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
};
/**
 * What is uploaded beside the picture library, each kind in a folder of its own under
 * public: a music track for the site, a font file, and a document to download (the CV).
 */
const OTHER: Record<string, { folder: string; types: Record<string, string> }> = {
  sound: {
    folder: "audio",
    types: { ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav" },
  },
  font: {
    folder: "fonts",
    types: { ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf" },
  },
  // A document a visitor downloads: the CV.
  doc: {
    folder: "files",
    types: { ".pdf": "application/pdf" },
  },
};
const OTHER_NAME = /^[a-z0-9][a-z0-9-]*\.[a-z0-9]+$/;
const LIMIT = 25 * 1024 * 1024;
/** Where uploads go, and the folders of the site's own pictures, in the order they list. */
const UPLOADS = "media";
const SITE_FOLDERS = ["work", "hero", "about", "tools"];
const FOLDERS = [UPLOADS, ...SITE_FOLDERS];
/** Where else a folder's pictures are: the film's scenes and the prints on them are shown with the film. */
const INSIDE: Record<string, string[]> = { hero: ["hero/v2", "hero/v2/prints"] };
/** Where a deleted picture is kept, in the project's folder and outside the site. */
const BIN = "deleted-media";
/** A file name of the library: plain letters, digits and dashes, and a known ending. */
const NAME = /^[a-z0-9][a-z0-9-]*\.(webp|png|jpe?g|gif|avif|svg)$/;
/** The name on disk of a folder added from the dashboard. */
const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;
/** Where the folders' names, and the list of added folders, are kept. */
const FOLDERS_FILE = "media-folders.json";

interface FolderBook {
  /** The names given in the dashboard, by folder key. A folder with none shows its built-in name. */
  labels: Record<string, string>;
  /** The added folders, by their name on disk, in the order they were made. */
  added: string[];
}

const tidy = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "picture";

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

function body(request: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = [];
    let size = 0;
    request.on("data", (part: Buffer) => {
      size += part.length;
      if (size > LIMIT) {
        reject(new Error("too large"));
        request.destroy();
      } else parts.push(part);
    });
    request.on("end", () => resolve(Buffer.concat(parts)));
    request.on("error", reject);
  });
}

const send = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(data));
};

/** Every picture under public, and the folders they are in: what the hosted library starts from. */
async function manifest(root: string) {
  const pictures = join(root, "public");
  const saved = await readFile(join(root, FOLDERS_FILE), "utf8")
    .then((text) => JSON.parse(text) as Partial<FolderBook>)
    .catch(() => ({}) as Partial<FolderBook>);
  const labels = saved.labels && typeof saved.labels === "object" ? saved.labels : {};
  const added = Array.isArray(saved.added) ? saved.added.filter((slug) => typeof slug === "string" && SLUG.test(slug)) : [];
  const inFolder = async (key: string) => (await Promise.all([key, ...(INSIDE[key] ?? [])].map((from) => inPlace(from, key)))).flat();
  const inPlace = async (from: string, key: string) => {
    const names = await readdir(join(pictures, from)).catch(() => [] as string[]);
    return Promise.all(
      names
        .filter((name) => NAME.test(name))
        .map(async (name) => {
          const info = await stat(join(pictures, from, name));
          // Listed as the site's own: on a hosted site a file of the build cannot be deleted from the dashboard.
          return { name, folder: key, url: `/${from}/${name}`, size: info.size, modified: Math.round(info.mtimeMs), site: true };
        }),
    );
  };
  const keys = [UPLOADS, ...added.map((slug) => `${UPLOADS}/${slug}`), ...SITE_FOLDERS];
  const lists = await Promise.all(keys.map(inFolder));
  return {
    items: lists.flatMap((list) => list.sort((a, b) => a.name.localeCompare(b.name))),
    folders: [
      { key: UPLOADS, label: labels[UPLOADS] ?? "", fixed: true },
      ...added.map((slug) => ({ key: `${UPLOADS}/${slug}`, label: labels[`${UPLOADS}/${slug}`] ?? slug, fixed: true })),
      ...SITE_FOLDERS.map((key) => ({ key, label: labels[key] ?? "", fixed: true })),
    ],
  };
}

/** Writes the list of the site's pictures into the build, and serves it while developing. */
export function mediaManifest(): Plugin {
  let root = process.cwd();
  return {
    name: "fk-media-manifest",
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.method !== "GET" || request.url?.split("?")[0] !== "/media-manifest.json") return next();
        send(response, 200, await manifest(root));
      });
    },
    async generateBundle() {
      this.emitFile({ type: "asset", fileName: "media-manifest.json", source: JSON.stringify(await manifest(root)) });
    },
  };
}

export default function mediaDev(): Plugin {
  return {
    name: "fk-media-dev",
    apply: "serve",
    configureServer(server) {
      const pictures = join(server.config.root, "public");
      const folder = join(pictures, UPLOADS);
      const bin = join(server.config.root, BIN);

      const bookFile = join(server.config.root, FOLDERS_FILE);

      const readBook = async (): Promise<FolderBook> => {
        const saved = await readFile(bookFile, "utf8")
          .then((text) => JSON.parse(text) as Partial<FolderBook>)
          .catch(() => ({}) as Partial<FolderBook>);
        return {
          labels: saved.labels && typeof saved.labels === "object" ? saved.labels : {},
          added: Array.isArray(saved.added) ? saved.added.filter((slug) => typeof slug === "string" && SLUG.test(slug)) : [],
        };
      };
      const writeBook = (book: FolderBook) => writeFile(bookFile, `${JSON.stringify(book, null, 2)}\n`);

      /** An added folder's key: where it is under public, which is also the start of its pictures' addresses. */
      const keyOf = (slug: string) => `${UPLOADS}/${slug}`;
      /** Whether a key names a folder of the library. */
      const isFolder = (key: string, book: FolderBook) => FOLDERS.includes(key) || book.added.some((slug) => keyOf(slug) === key);

      const entry = async (name: string, from = UPLOADS, key = from) => {
        const info = await stat(join(pictures, from, name));
        return {
          name,
          folder: key,
          url: `/${from}/${name}`,
          size: info.size,
          modified: info.mtimeMs,
          site: SITE_FOLDERS.includes(key),
        };
      };

      const inFolder = async (key: string) => {
        const places = [key, ...(INSIDE[key] ?? [])].map(async (from) => {
          const names = await readdir(join(pictures, from)).catch(() => [] as string[]);
          return Promise.all(names.filter((name) => NAME.test(name)).map((name) => entry(name, from, key)));
        });
        return (await Promise.all(places)).flat();
      };

      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.url ?? "/", "http://localhost");

        // A picture of the library, served straight from the folder so a new one shows at once.
        if (request.method === "GET" && url.pathname.startsWith("/media/")) {
          // Either straight in the uploads folder, or in a folder added inside it.
          const parts = url.pathname.slice("/media/".length).split("/").map(decodeURIComponent);
          const name = parts.pop() ?? "";
          if (parts.length > 1 || !parts.every((part) => SLUG.test(part)) || !NAME.test(name)) return next();
          const file = join(folder, ...parts, name);
          if (!(await exists(file))) return next();
          response.setHeader("Content-Type", TYPES[extname(name)]);
          response.setHeader("Cache-Control", "no-cache");
          createReadStream(file).pipe(response);
          return;
        }

        // An uploaded track or font, served the same way.
        const other = Object.values(OTHER).find((kind) => url.pathname.startsWith(`/${kind.folder}/`));
        if (request.method === "GET" && other) {
          const name = decodeURIComponent(url.pathname.slice(other.folder.length + 2));
          const file = join(pictures, other.folder, name);
          const type = other.types[extname(name)];
          if (!OTHER_NAME.test(name) || !type || !(await exists(file))) return next();
          response.setHeader("Content-Type", type);
          response.setHeader("Content-Length", (await stat(file)).size);
          response.setHeader("Cache-Control", "no-cache");
          createReadStream(file).pipe(response);
          return;
        }

        if (!url.pathname.startsWith("/__media")) return next();
        // Only the dashboard's own requests carry this header: another website open in the
        // same browser cannot send it to this server.
        if (request.headers["x-fk-media"] !== "1") return send(response, 403, { error: "forbidden" });

        try {
          if (request.method === "GET" && url.pathname === "/__media") {
            await mkdir(folder, { recursive: true });
            const book = await readBook();
            // Uploads first, then the added folders, newest picture on top; then the site's
            // own pictures by folder and name.
            const fresh = await Promise.all([UPLOADS, ...book.added.map(keyOf)].map(inFolder));
            const site = await Promise.all(SITE_FOLDERS.map(inFolder));
            return send(response, 200, {
              items: [
                ...fresh.flatMap((list) => list.sort((a, b) => b.modified - a.modified)),
                ...site.flatMap((list) => list.sort((a, b) => a.name.localeCompare(b.name))),
              ],
              folders: [
                { key: UPLOADS, label: book.labels[UPLOADS] ?? "", fixed: true },
                ...book.added.map((slug) => ({ key: keyOf(slug), label: book.labels[keyOf(slug)] ?? slug, fixed: false })),
                ...SITE_FOLDERS.map((key) => ({ key, label: book.labels[key] ?? "", fixed: true })),
              ],
            });
          }

          // A new folder, named as it was typed; its name on disk is a tidy form of that.
          if (request.method === "POST" && url.pathname === "/__media/folders") {
            const label = (url.searchParams.get("label") ?? "").trim().slice(0, 60);
            if (!label) return send(response, 400, { error: "name" });
            const book = await readBook();
            const base = tidy(label).slice(0, 36);
            let slug = base;
            for (let count = 2; book.added.includes(slug) || (await exists(join(folder, slug))); count++) slug = `${base}-${count}`;
            await mkdir(join(folder, slug), { recursive: true });
            book.added.push(slug);
            book.labels[keyOf(slug)] = label;
            await writeBook(book);
            return send(response, 200, { key: keyOf(slug), label, fixed: false });
          }

          if ((request.method === "PATCH" || request.method === "DELETE") && url.pathname.startsWith("/__media/folders/")) {
            const key = decodeURIComponent(url.pathname.slice("/__media/folders/".length));
            const book = await readBook();
            if (!isFolder(key, book)) return send(response, 404, { error: "not found" });

            // Renaming changes the name shown, not the folder: every address stays as it is.
            if (request.method === "PATCH") {
              const label = (url.searchParams.get("label") ?? "").trim().slice(0, 60);
              if (!label) return send(response, 400, { error: "name" });
              book.labels[key] = label;
              await writeBook(book);
              return send(response, 200, { key, label });
            }

            // Only a folder that was added here, and only once nothing is left in it.
            const slug = book.added.find((added) => keyOf(added) === key);
            if (!slug) return send(response, 400, { error: "fixed" });
            const left = await readdir(join(folder, slug)).catch(() => [] as string[]);
            if (left.length) return send(response, 409, { error: "full" });
            await rmdir(join(folder, slug)).catch(() => {});
            book.added = book.added.filter((added) => added !== slug);
            delete book.labels[key];
            await writeBook(book);
            return send(response, 200, { key });
          }

          if (request.method === "POST" && url.pathname === "/__media") {
            const given = url.searchParams.get("name") ?? "";
            const ending = extname(given).toLowerCase();
            // A track or a font goes to its own folder and answers with its address only.
            const kind = url.searchParams.get("kind");
            if (kind) {
              const place = Object.hasOwn(OTHER, kind) ? OTHER[kind] : undefined;
              if (!place?.types[ending]) return send(response, 415, { error: "type" });
              const bytes = await body(request);
              if (!bytes.length) return send(response, 400, { error: "empty" });
              const into = join(pictures, place.folder);
              await mkdir(into, { recursive: true });
              const stem = tidy(given.slice(0, -ending.length));
              let file = `${stem}${ending}`;
              for (let count = 2; await exists(join(into, file)); count++) file = `${stem}-${count}${ending}`;
              await writeFile(join(into, file), bytes);
              return send(response, 200, { name: file, url: `/${place.folder}/${file}` });
            }
            if (!TYPES[ending]) return send(response, 415, { error: "type" });
            // Into the folder that was open in the dashboard; with none named, the uploads folder.
            const into = url.searchParams.get("folder") || UPLOADS;
            if (!isFolder(into, await readBook())) return send(response, 400, { error: "folder" });
            const data = await body(request);
            if (!data.length) return send(response, 400, { error: "empty" });
            await mkdir(join(pictures, into), { recursive: true });
            // A name already taken gets a number, so nothing is ever written over.
            const base = tidy(given.slice(0, -ending.length));
            let name = `${base}${ending}`;
            for (let count = 2; await exists(join(pictures, into, name)); count++) name = `${base}-${count}${ending}`;
            await writeFile(join(pictures, into, name), data);
            return send(response, 200, await entry(name, into));
          }

          if (request.method === "DELETE" && url.pathname.startsWith("/__media/")) {
            const [from, name, ...more] = url.pathname.slice("/__media/".length).split("/").map(decodeURIComponent);
            if (more.length || !isFolder(from, await readBook()) || !NAME.test(name ?? ""))
              return send(response, 400, { error: "name" });
            // Out of the site, not off the disk: the file moves beside the project, where a
            // build never looks, so a picture deleted by mistake can be put back by hand.
            await mkdir(join(bin, from), { recursive: true });
            await rename(join(pictures, from, name), join(bin, from, name));
            return send(response, 200, { name });
          }

          return send(response, 404, { error: "not found" });
        } catch (error) {
          const large = error instanceof Error && error.message === "too large";
          return send(response, large ? 413 : 500, { error: large ? "large" : "failed" });
        }
      });
    },
  };
}
