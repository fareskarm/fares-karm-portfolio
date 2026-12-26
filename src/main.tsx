import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/rubik";
import "@fontsource-variable/geist-mono";

import "./index.css";
import Root from "./Root";
import { guardFrame, isPreview, startPreview } from "@/content/preview";
import { getContent } from "@/content/store";
import { applyLook, applyPointer, applyTheme } from "@/content/theme";
import { startLive } from "@/lib/live";
import { pageDrawn } from "@/lib/preloader";

// A page left open across a new release asks for a part of the site that the release
// replaced. One reload brings the new release in; the mark stops it from looping.
window.addEventListener("vite:preloadError", () => {
  try {
    if (sessionStorage.getItem("fk:reloaded")) return;
    sessionStorage.setItem("fk:reloaded", "1");
  } catch {
    return;
  }
  location.reload();
});

// The browser is asked to keep the offline page (src/offline) for a day without internet.
// Only on the built site: while developing there is nothing built to keep.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Private browsing, or a browser that will not: the site works the same without it.
    });
  });
}

// The dashboard lives at /control.
const inControl = /^\/control(\/|$)/.test(location.pathname);
// The site is one page. Any other address has nothing behind it, and says so (src/notfound).
const missing = !inControl && !/^\/(index\.html)?$/.test(location.pathname);

// Colours, fonts and the pointer come from content/theme.ts, for the site and for the
// dashboard alike: the dashboard is a part of the site.
applyTheme();
applyPointer();
if (!inControl) startPreview();
guardFrame();

const draw = () =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Root control={inControl} missing={missing} />
    </StrictMode>,
  );

// On the hosted site the content is what was last published, so the page is drawn once
// that has come (or after a short wait: lib/live.ts), already in its own colours and fonts.
startLive().then(() => {
  applyTheme(getContent().page.theme);
  // Before the first drawing, so a site set to one look never opens in the other.
  applyLook(getContent().page.look, isPreview());
  draw();
  // A preloader over the page leaves once this is on the screen.
  pageDrawn();
});
