// The dashboard with nothing behind it: the draft is kept in this browser, and there are
// no accounts. While developing, uploaded pictures go to the dev server, which keeps them
// in public/media (scripts/media-dev.ts).
//
// On the hosted site this is the demo a visitor can open from the sign-in page: every
// screen works on a draft of their own, kept in their browser. Nothing is published from
// it and nothing is uploaded, because there is nowhere of theirs to send it.

import { clearLocalDraft, DRAFT_KEY, readLocalDraft, writeLocalDraft } from "@/content/preview";
import { linked } from "@/lib/linked";
import { s } from "../strings";
import type { Backend, MediaFolder, MediaItem, MediaStore, Session } from "./backend";
import { localTeam, localVersions, localVisits } from "./localStores";
import { siteLibrary } from "./siteMedia";

/** Set, in this tab, while the demo is open. */
export const DEMO_KEY = "fk:demo";
const OPEN_KEY = DEMO_KEY;
/** The demo on a built site: there is no dev server behind it to take a file. */
const hosted = !import.meta.env.DEV;
const shut = async (): Promise<never> => {
  throw new Error("demo");
};
const demo: Session = { email: "", name: "Local demo", owner: true };

// The header is what tells the dev server the request is the dashboard's own.
const ask = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const response = await fetch(path, { ...init, headers: { "x-fk-media": "1" } }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok) throw new Error(data?.error ?? "failed");
  return data as T;
};

const devMedia: MediaStore = {
  list: () => ask<{ items: MediaItem[]; folders: MediaFolder[] }>("/__media"),
  upload: (file, folder) =>
    ask<MediaItem>(`/__media?name=${encodeURIComponent(file.name)}${folder ? `&folder=${encodeURIComponent(folder)}` : ""}`, {
      method: "POST",
      body: file,
    }),
  addFolder: (label) => ask<MediaFolder>(`/__media/folders?label=${encodeURIComponent(label)}`, { method: "POST" }),
  renameFolder: async (key, label) => {
    await ask(`/__media/folders/${encodeURIComponent(key)}?label=${encodeURIComponent(label)}`, { method: "PATCH" });
  },
  removeFolder: async (key) => {
    await ask(`/__media/folders/${encodeURIComponent(key)}`, { method: "DELETE" });
  },
  uploadFile: (kind, file) =>
    ask<{ name: string; url: string }>(`/__media?kind=${kind}&name=${encodeURIComponent(file.name)}`, { method: "POST", body: file }),
  remove: async ({ folder, name }) => {
    await ask(`/__media/${encodeURIComponent(folder)}/${encodeURIComponent(name)}`, { method: "DELETE" });
  },
};

/** On a built site the demo lists the site's own pictures, and takes no file. */
const media: MediaStore = hosted
  ? { list: siteLibrary, upload: shut, addFolder: shut, renameFolder: shut, removeFolder: shut, uploadFile: shut, remove: shut }
  : devMedia;

export const localBackend: Backend = {
  kind: "local",
  versions: localVersions,
  team: localTeam,
  visits: localVisits,
  session: async () => (sessionStorage.getItem(OPEN_KEY) ? demo : null),
  signIn: async () => {
    throw new Error(s.login.offTitle);
  },
  signOut: async () => {
    sessionStorage.removeItem(OPEN_KEY);
    // Beside a real sign-in, leaving the demo goes back to it (data/backend.ts).
    if (linked) location.reload();
  },
  loadDraft: async () => readLocalDraft(),
  saveDraft: async (content) => writeLocalDraft(content),
  clearDraft: async () => clearLocalDraft(),
  // The browser tells every other tab when this storage changes, and never the tab that changed it.
  watchDraft: (onChange) => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === DRAFT_KEY || event.key === null) onChange(readLocalDraft());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  },
  media,
  openDemo: async () => {
    sessionStorage.setItem(OPEN_KEY, "1");
    return demo;
  },
};
