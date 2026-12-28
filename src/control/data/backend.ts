// What the dashboard needs from wherever accounts and content are kept. The screens only
// ever talk to this shape. Behind it is Firebase (firebase.ts) once the site is built with
// a Firebase project's settings; without them, the local demo (local.ts).
// File storage on Firebase needs the pay-as-you-go plan (a card on the account), so uploads go
// to a free file host instead: see uploadHost in lib/linked.ts.

import type { SiteContent } from "@/content/store";
import { linked } from "@/lib/linked";
import type { Visit } from "@/lib/visits";
import { firebaseBackend } from "./firebase";
import { DEMO_KEY, localBackend } from "./local";

export interface Session {
  email: string;
  name: string;
  /** The owner can do everything. */
  owner: boolean;
  /** A member's role: the screens they open, and whether they publish. The owner has none. */
  role?: Role;
  /** A member who has to choose a new password before going in. */
  mustChange?: boolean;
}

/** A picture of the media library. */
export interface MediaItem {
  /** Its file name, which is also what identifies it. */
  name: string;
  /** The key of the folder it is kept in: "media" for uploads, one of the site's own ("work", "tools"), or an added one. */
  folder: string;
  /** Came with the site, not through an upload. */
  site: boolean;
  /** The address to use on the site. */
  url: string;
  /** In bytes. */
  size: number;
  /** When it arrived, in milliseconds. */
  modified: number;
}

/** A folder of the media library. */
export interface MediaFolder {
  /** What identifies it, and what its pictures carry as `folder`. */
  key: string;
  /** The name given to it in the dashboard. Empty: a folder that came with the site, under its built-in name. */
  label: string;
  /** Came with the site: it can be renamed, not deleted. */
  fixed: boolean;
}

export interface MediaStore {
  /** The pictures, newest uploads first, and every folder, the empty ones too. */
  list(): Promise<{ items: MediaItem[]; folders: MediaFolder[] }>;
  /**
   * Stores a picture, in the folder named or with the uploads, and gives it its address.
   * Rejects with a word for what went wrong: "type", "large" or "failed".
   */
  upload(file: File, folder?: string): Promise<MediaItem>;
  /** Makes a folder. Rejects with "name" or "failed". */
  addFolder(label: string): Promise<MediaFolder>;
  /** Changes what a folder is called. No picture's address changes. */
  renameFolder(key: string, label: string): Promise<void>;
  /** Deletes an added folder that has nothing in it. Rejects with "full" if it has. */
  removeFolder(key: string): Promise<void>;
  /** Stores a music track, a font file or a document (a PDF) and gives it its address. Rejects like `upload`. */
  uploadFile(kind: "sound" | "font" | "doc", file: File): Promise<{ name: string; url: string }>;
  /** Takes a picture out of the site and the library, whichever folder it is in. */
  remove(picture: Pick<MediaItem, "folder" | "name">): Promise<void>;
}

/**
 * The file host's own key, which is what lets a deleted upload be deleted at the host too.
 * The key can delete every file kept there, so the owner alone saves it and reads it.
 */
export interface HostStore {
  /** Whether a key is saved. */
  has(): Promise<boolean>;
  /** Tries the key with the host, then saves it. Rejects with "wrong" (the host refused it) or "failed". */
  save(key: string, secret: string): Promise<void>;
  /** Forgets the key. Files deleted from then on stay with the host, on the waiting list. */
  clear(): Promise<void>;
  /** Deletes at the host every file on the waiting list. Resolves to how many it deleted. */
  sweep(): Promise<number>;
}

/** A copy of the whole content, kept so there is a way back to it. */
export interface Version {
  id: string;
  /** When it was kept, in milliseconds. */
  at: number;
  /** Who kept it. */
  by: string;
  /** The name given to it. Empty: it is named by its date. */
  label: string;
  /** Why it exists: kept by hand, kept before an older version or a backup replaced the draft, or made by a publish. */
  kind: "manual" | "restore" | "backup" | "publish";
  content: SiteContent;
}

export interface VersionStore {
  /** Newest first. */
  list(): Promise<Version[]>;
  /** Rejects with "full" when there is no room left for another. */
  add(version: Pick<Version, "by" | "label" | "kind" | "content">): Promise<Version>;
  rename(id: string, label: string): Promise<void>;
  remove(id: string): Promise<void>;
  /** Removes every version but the newest `keep`. */
  trim(keep: number): Promise<void>;
}

/** What a member may do: the screens of the dashboard they can open, and whether they can publish. */
export interface Role {
  id: string;
  name: string;
  /** The ids of the screens (nav.ts) this role opens. */
  areas: string[];
  publish: boolean;
}

export interface Member {
  id: string;
  /** The account's id at the sign-in service, once the account is made there. */
  uid?: string;
  name: string;
  email: string;
  /** A role's id. */
  role: string;
  /** Has to choose a new password at the first sign-in. */
  mustChange: boolean;
  /** Kept, but cannot sign in. */
  paused?: boolean;
  /** When the account was made, in milliseconds. */
  added: number;
}

export interface Team {
  members: Member[];
  roles: Role[];
}

export interface TeamStore {
  load(): Promise<Team>;
  save(team: Team): Promise<void>;
  /**
   * Makes a member's account with its first password. Rejects with "off" while there is
   * no sign-in service (the local demo keeps no password at all), "exists" when the
   * account is already made (only the member, or a reset link, changes a password then),
   * "taken" when the email already has an account, and "weak" for a password too short.
   */
  setPassword(memberId: string, password: string, mustChange: boolean): Promise<void>;
  /** Emails the member a link to choose a new password. Rejects with "off" like the above. */
  sendReset(memberId: string): Promise<void>;
}

/** The visits the site's own counter recorded. */
export interface VisitStore {
  list(): Promise<Visit[]>;
  clear(): Promise<void>;
  /** Drops the visits older than the days that are kept. The local demo does this as it counts. */
  prune?(keepDays: number): Promise<void>;
}

export interface Backend {
  /** "local": this browser only, for building and trying the dashboard. */
  kind: "local" | "remote";
  versions: VersionStore;
  team: TeamStore;
  visits: VisitStore;
  session(): Promise<Session | null>;
  /** Rejects with a message fit to show when the sign-in fails. */
  signIn(email: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
  /** The draft, or null when nothing has been changed since the last publish. */
  loadDraft(): Promise<SiteContent | null>;
  saveDraft(content: SiteContent): Promise<void>;
  clearDraft(): Promise<void>;
  /**
   * Tells when the draft is changed or discarded somewhere else (the dashboard open in
   * another tab), with the draft as it now is. Returns how to stop listening.
   */
  watchDraft(onChange: (draft: SiteContent | null) => void): () => void;
  media: MediaStore;
  /** Where uploads go to a file host with a key of its own. Absent elsewhere. */
  host?: HostStore;
  /** Enters without an account: the local demo, where nothing reaches the live site. */
  openDemo?(): Promise<Session>;
  /** What the live site shows now, or null when nothing was published yet. Absent: the built-in content is live. */
  loadPublished?(): Promise<SiteContent | null>;
  /**
   * Sends the content to the live site, keeps it as a version, and ends the draft.
   * Absent where there is nothing to publish to (the demo).
   */
  publish?(content: SiteContent, by: string): Promise<void>;
  /** The signed-in member chooses a new password. Rejects with "weak" or "failed". */
  changePassword?(password: string): Promise<void>;
}

// With a Firebase project linked the dashboard signs in for real. "Open the demo" on its
// sign-in page marks this tab as a demo and loads the page again, and from then until the
// demo is left the tab works on the local demo: a visitor shown the dashboard can try every
// screen, and nothing they do leaves their browser.
// With no project linked there is only the local demo, and only while developing.
// The site's own links open it with ?demo in the address (lib/demo.ts), which marks the tab
// before anything is chosen: a visitor lands inside, not at the sign-in page.
const inDemo = () => {
  try {
    if (new URLSearchParams(location.search).has("demo")) {
      sessionStorage.setItem(DEMO_KEY, "1");
      // Out of the address again, or leaving the demo would load it and come straight back.
      history.replaceState(null, "", location.pathname);
    }
    return sessionStorage.getItem(DEMO_KEY) !== null;
  } catch {
    return false;
  }
};

/** The backend in use. */
export const backend: Backend | null = linked ? (inDemo() ? localBackend : firebaseBackend) : import.meta.env.DEV ? localBackend : null;
