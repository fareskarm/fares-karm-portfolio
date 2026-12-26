// What the live site shows: the content last published from the dashboard, read from the
// database when the page opens. The site is built with a copy of the content too
// (content/store.ts, `builtIn`), which is what shows when nothing was published yet or the
// database cannot be reached.

import { isPreview, readLocalDraft } from "@/content/preview";
import { builtIn, complete, setContent, setPublished, type SiteContent } from "@/content/store";
import { docUrl, linked, PUBLISHED_KEY } from "./linked";
import "./preloader";

/** How long the first paint waits for the database: with a copy from the last visit, and without one. */
const WAIT_WITH_COPY = 600;
const WAIT_WITHOUT = 1500;

function show(content: SiteContent) {
  setPublished(content);
  // A preview page keeps showing the draft; the published content is only what it falls back to.
  if (!(isPreview() && readLocalDraft())) setContent(content);
}

function lastSeen(): string | null {
  try {
    return localStorage.getItem(PUBLISHED_KEY);
  } catch {
    return null;
  }
}

/** The published content as text, or null when nothing was published yet. */
async function ask(): Promise<string | null> {
  // The preloader's script has usually asked already, before this code arrived (preloader/engine.js).
  const early = window.__fkAsk;
  if (early) {
    window.__fkAsk = undefined;
    return early;
  }
  const response = await fetch(`${docUrl("site/published")}&mask.fieldPaths=json`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("unreachable");
  const data = (await response.json()) as { fields?: { json?: { stringValue?: string } } };
  return data.fields?.json?.stringValue ?? null;
}

let settled: Promise<void> = Promise.resolve();
/** Resolves once the database has answered (or could not be reached), however long that took. */
export const liveSettled = () => settled;

/**
 * Puts the published content on the page. Resolves when the page is ready to be drawn:
 * as soon as the database answers, or after a short wait if it is slow, in which case the
 * page opens on the copy from the last visit and takes up the answer when it comes.
 */
export function startLive(): Promise<void> {
  if (!linked) return Promise.resolve();

  const seen = lastSeen();
  if (seen) {
    try {
      show(complete(JSON.parse(seen)));
    } catch {
      // A copy that cannot be read is as good as none.
    }
  }

  const answer = ask()
    .then((json) => {
      if (json === seen) return;
      try {
        if (json === null) {
          localStorage.removeItem(PUBLISHED_KEY);
          show(builtIn);
          return;
        }
        show(complete(JSON.parse(json)));
        localStorage.setItem(PUBLISHED_KEY, json);
      } catch {
        // Storage blocked or full: the page still shows what came.
      }
    })
    .catch(() => {
      // No connection to the database: the page stays on what it has.
    });

  settled = answer;
  const patience = new Promise<void>((resolve) => window.setTimeout(resolve, seen ? WAIT_WITH_COPY : WAIT_WITHOUT));
  return Promise.race([answer, patience]);
}
