import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import lightPictures from "./scripts/light-pictures.ts";
import mediaDev, { mediaManifest } from "./scripts/media-dev.ts";
import notFoundPage from "./scripts/not-found-page.ts";
import offlineWorker from "./scripts/offline-worker.ts";
import preloaderInline from "./scripts/preloader-inline.ts";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), mediaDev(), mediaManifest(), lightPictures(), preloaderInline(), notFoundPage(), offlineWorker()],
  build: {
    // Two pages: the site, and the small page shown when the internet is gone (src/offline).
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        offline: fileURLToPath(new URL("./offline.html", import.meta.url)),
      },
    },
  },
  resolve: {
    // "@/..." means "src/...", the same as in tsconfig.app.json.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
