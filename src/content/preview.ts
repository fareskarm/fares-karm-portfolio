// A page opened with ?preview in its address shows the draft instead of the published
// content. The dashboard keeps a copy of the draft in this browser's storage, and the
// preview follows it: an edit made in the dashboard shows here without a reload.

import { complete, getPublished, setContent, type SiteContent } from "./store";

/** Where the draft is kept in this browser. */
export const DRAFT_KEY = "fk:draft";

export function readLocalDraft(): SiteContent | null {
  try {
    const saved = localStorage.getItem(DRAFT_KEY);
    return saved ? complete(JSON.parse(saved)) : null;
  } catch {
    // Storage blocked, or a copy that cannot be read: there is no draft.
    return null;
  }
}

export function writeLocalDraft(content: SiteContent) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(content));
}

export function clearLocalDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

export const isPreview = () => new URLSearchParams(location.search).has("preview");

/**
 * A page the dashboard shows in a box beside a setting has `frame` in its address: it plays
 * no preloader, wears no "Preview" tag, and its links lead nowhere (`guardFrame`).
 */
export const isFramed = () => new URLSearchParams(location.search).has("frame");

/**
 * A preview can ask for one section alone, and for a look it does not wear yet:
 * `?preview&only=work&look=grid`. The dashboard shows a section this way in a box while its
 * look is being picked. Outside a preview both are ignored.
 */
export const onlySection = () => (isPreview() ? new URLSearchParams(location.search).get("only") : null);
export const askedLook = () => (isPreview() ? new URLSearchParams(location.search).get("look") : null);

/** Whether the address asks for one page whatever is set: `?preview&show=soon`, `/control?show=sign-in`. */
export const shows = (what: string) => new URLSearchParams(location.search).get("show") === what;

/**
 * What a page in a frame does differently. A link there is only to be looked at: pressing
 * one must not take the box somewhere else. And the mouse over it is told to the dashboard
 * around it, so the dashboard's own pointer crosses the box without stopping at its edge
 * (the page in the box draws none: shrunk with the box it would be a speck).
 */
export function guardFrame() {
  if (!isFramed()) return;
  document.addEventListener(
    "click",
    (event) => {
      if (event.target instanceof Element && event.target.closest("a")) event.preventDefault();
    },
    true,
  );
  const box = window.frameElement;
  if (!box) return;
  window.addEventListener(
    "pointermove",
    (event) => {
      // The box is shrunk to fit: its own pixels are smaller than the dashboard's.
      const at = box.getBoundingClientRect();
      const scale = at.width / innerWidth;
      window.parent.dispatchEvent(
        new PointerEvent("pointermove", {
          pointerType: event.pointerType,
          clientX: at.left + event.clientX * scale,
          clientY: at.top + event.clientY * scale,
        }),
      );
    },
    { passive: true },
  );
}

declare global {
  interface Window {
    /** On a page in a frame: takes the draft straight from the dashboard around it, as it is typed. */
    showDraft?: (content: SiteContent) => void;
  }
}

/** Shows the draft on this page and keeps following it. Does nothing on an ordinary visit. */
export function startPreview() {
  if (!isPreview()) return;
  // With no draft, the preview is the live site.
  const show = () => setContent(readLocalDraft() ?? getPublished());
  show();
  // The hero's studio hands every change over at once. The saved copy, which comes a moment
  // later, is then never newer.
  let handed = false;
  if (isFramed())
    window.showDraft = (content) => {
      handed = true;
      setContent(content);
    };
  window.addEventListener("storage", (event) => {
    if (handed) return;
    if (event.key === DRAFT_KEY || event.key === null) show();
  });
}
