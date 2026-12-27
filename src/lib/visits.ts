// The site's own visit counter: who came, for how long, how far down the page, and from
// where. It keeps no cookie and nothing that names a person: a visit is a random id that
// lives as long as the browser tab.
//
// Where the visits are kept: on the hosted site, in the site's database, one small
// document a visit (the rules file lets a visitor's page write only that shape, and read
// nothing). While developing they are kept in this browser instead, and a built copy opened
// on this computer or at a trial address counts nothing, so work on the site is never
// counted with the visitors.

import { docUrl, linked } from "./linked";

export interface Visit {
  id: string;
  /** When it began, in milliseconds. */
  at: number;
  /** Seconds the page was actually on screen. */
  seconds: number;
  /** The sections that came to the middle of the screen, by their id ("top" is the opening film). */
  reached: string[];
  /** Where the visitor came from: a site's name, a campaign's source, or empty for a direct visit. */
  from: string;
  device: "phone" | "tablet" | "desktop";
  /** The device's time zone ("Africa/Cairo"), the nearest thing to a country a browser gives. */
  zone: string;
  lang: string;
}

const VISITS_KEY = "fk:visits";
const SESSION_KEY = "fk:visit";
/** On the hosted site: this tab's own visit, so a reload carries it on. */
const OWN_KEY = "fk:visit-own";
/** On the hosted site: how often, in seconds on screen, the time spent is sent. */
const SEND_EVERY = 30;
/** The most that are kept, whatever their age. */
const MOST = 3000;
const DAY = 86_400_000;

export function readVisits(): Visit[] {
  try {
    const saved = JSON.parse(localStorage.getItem(VISITS_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((visit) => visit && typeof visit.id === "string" && typeof visit.at === "number") : [];
  } catch {
    return [];
  }
}

function writeVisits(visits: Visit[]) {
  try {
    localStorage.setItem(VISITS_KEY, JSON.stringify(visits.slice(-MOST)));
  } catch {
    // Storage full or blocked: the visit goes uncounted.
  }
}

export function clearVisits() {
  localStorage.removeItem(VISITS_KEY);
}

/** Drops every visit older than the days that are kept. */
export function pruneVisits(keepDays: number, now = Date.now()) {
  const visits = readVisits();
  const kept = visits.filter((visit) => now - visit.at <= keepDays * DAY);
  if (kept.length !== visits.length) writeVisits(kept);
}

function source(): string {
  const tagged = new URLSearchParams(location.search).get("utm_source");
  if (tagged) return tagged.slice(0, 60);
  try {
    const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
    return host === location.hostname ? "" : host;
  } catch {
    return "";
  }
}

const device = (): Visit["device"] => (innerWidth < 640 ? "phone" : innerWidth < 1024 ? "tablet" : "desktop");

function readOwn(id: string): Visit | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(OWN_KEY) ?? "null");
    return saved && saved.id === id && typeof saved.at === "number" ? (saved as Visit) : undefined;
  } catch {
    return undefined;
  }
}

/** Sends a visit to the database as the one document it is, whole each time. */
function send(visit: Visit) {
  const text = (stringValue: string) => ({ stringValue });
  const fields = {
    at: { integerValue: String(visit.at) },
    seconds: { integerValue: String(visit.seconds) },
    reached: { arrayValue: { values: visit.reached.slice(0, 40).map(text) } },
    from: text(visit.from.slice(0, 120)),
    device: text(visit.device),
    zone: text(visit.zone.slice(0, 60)),
    lang: text(visit.lang.slice(0, 20)),
  };
  // keepalive: the last word still goes out while the page is being left.
  void fetch(docUrl(`visits/${visit.id}`), {
    method: "PATCH",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  }).catch(() => {
    // No connection: this visit goes uncounted.
  });
}

/**
 * Counts this visit, and keeps counting until the page is left. Returns how to stop.
 * A reload in the same tab carries on the same visit.
 */
export function startCounting(keepDays: number): () => void {
  const hosted = linked && !import.meta.env.DEV;
  // A trial address of the host has two dashes in its name: fares-karm--test-1a2b.web.app.
  const trial = /^(localhost|127\.0\.0\.1|\[::1\])$|--/.test(location.hostname);
  if (!import.meta.env.DEV && (!hosted || trial)) return () => {};
  // On the hosted site the old visits are dropped from the dashboard (Analytics), which may.
  if (!hosted) pruneVisits(keepDays);

  let id = sessionStorage.getItem(SESSION_KEY);
  const before = id ? (hosted ? readOwn(id) : readVisits().find((visit) => visit.id === id)) : undefined;
  if (!id || !before) {
    id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(SESSION_KEY, id);
  }
  const visit: Visit = before ?? {
    id,
    at: Date.now(),
    seconds: 0,
    reached: [],
    from: source(),
    device: device(),
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
    lang: navigator.language ?? "",
  };

  // Hosted: kept in this tab, and sent a moment later, so a burst of sections reached while
  // scrolling is one message, not five.
  let waiting = 0;
  const flush = () => {
    window.clearTimeout(waiting);
    waiting = 0;
    send(visit);
  };
  const save = hosted
    ? () => {
        try {
          sessionStorage.setItem(OWN_KEY, JSON.stringify(visit));
        } catch {
          // Storage blocked: a reload starts a new visit.
        }
        if (!waiting) waiting = window.setTimeout(flush, 3000);
      }
    : () => writeVisits([...readVisits().filter((other) => other.id !== visit.id), visit]);
  save();
  if (hosted) flush();

  // A section counts as reached when it crosses the middle of the screen.
  const watcher = new IntersectionObserver(
    (entries) => {
      let fresh = false;
      for (const entry of entries) {
        if (!entry.isIntersecting || visit.reached.includes(entry.target.id)) continue;
        visit.reached.push(entry.target.id);
        fresh = true;
      }
      if (fresh) save();
    },
    { rootMargin: "-45% 0px -45% 0px" },
  );
  const watch = () => document.querySelectorAll("#top, main > section[id]").forEach((section) => watcher.observe(section));
  watch();
  // Sections are drawn after the first paint; look once more when they are there.
  const later = window.setTimeout(watch, 1500);

  // Time counts only while the page is the one being looked at.
  let unsent = false;
  const tick = window.setInterval(() => {
    if (document.visibilityState !== "visible") return;
    visit.seconds += 5;
    if (!hosted) return save();
    unsent = true;
    if (visit.seconds % SEND_EVERY === 0) {
      unsent = false;
      save();
    }
  }, 5000);

  // Hosted: the seconds not sent yet go out when the page is left or put in the background.
  const onHide = () => {
    if (document.visibilityState !== "hidden" || (!unsent && !waiting)) return;
    unsent = false;
    try {
      sessionStorage.setItem(OWN_KEY, JSON.stringify(visit));
    } catch {
      // As above.
    }
    flush();
  };
  if (hosted) document.addEventListener("visibilitychange", onHide);

  return () => {
    watcher.disconnect();
    window.clearTimeout(later);
    window.clearTimeout(waiting);
    window.clearInterval(tick);
    document.removeEventListener("visibilitychange", onHide);
  };
}
