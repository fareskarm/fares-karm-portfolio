// The dashboard on Firebase: accounts (Authentication), the content, the team, the kept
// versions and the counted visits (Firestore), and uploaded files (the free file host
// named in lib/linked.ts, or the project's own Storage once that is switched on).
//
// What is kept where, in the database:
//   site/published   what the live site shows                    anyone reads it
//   site/draft       the draft every member works on
//   site/owner       whose site it is: the first account to sign in takes it
//   site/media       the media library's folders
//   team/main        the members and the roles, as the Members screen shows them
//   access/{uid}     one member's rights, for the rules file to read
//   versions/{id}    kept copies of the content
//   visits/{id}      counted visits (a visitor's page writes them: lib/visits.ts)
//   media/{id}       one uploaded picture
//   keys/host        the file host's API key: the owner alone reads it
//   gone/{id}        an upload deleted from the library, waiting to be deleted at the host
// The content travels as text (JSON) in a field, never as a tree of fields: a document
// holds it whole, in the shape the site already knows.
//
// Who may read and write each of these is decided by firestore.rules and storage.rules,
// not by this file: this code runs in a browser, where anyone can change it.

import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  initializeAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { clearLocalDraft, writeLocalDraft } from "@/content/preview";
import { complete, getPublished, type SiteContent } from "@/content/store";
import { firebaseConfig, hasUploadHost, PUBLISHED_KEY, UPLOAD_MB, uploadHost } from "@/lib/linked";
import type { Visit } from "@/lib/visits";
import { s } from "../strings";
import type { Backend, HostStore, MediaFolder, MediaItem, MediaStore, Member, Role, Session, Team, TeamStore, Version, VersionStore, VisitStore } from "./backend";
import { DEMO_KEY } from "./local";
import { starterTeam } from "./localStores";
import { siteLibrary, tidy } from "./siteMedia";

let app: FirebaseApp | undefined;
/** The link to the project, made the first time it is needed. */
const fire = () => {
  app ??= initializeApp(firebaseConfig);
  return { app, auth: getAuth(app), db: getFirestore(app) };
};

/** What marks this tab's own writes of the draft, so it does not take them for someone else's. */
const TAB = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
/** The most kept versions: each is a whole copy of the content. */
const MOST_VERSIONS = 60;
/** A document holds 1 MiB; the content is kept well under it. */
const MOST_BYTES = 900_000;
const MOST_VISITS = 3000;

const codeOf = (problem: unknown) => (problem && typeof problem === "object" && "code" in problem ? String(problem.code) : "");
/** A value as the database takes it: without the parts that are not set. */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function pack(content: SiteContent): string {
  const json = JSON.stringify(content);
  if (new Blob([json]).size > MOST_BYTES) throw new Error("full");
  return json;
}

function unpack(json: unknown): SiteContent | null {
  try {
    return typeof json === "string" ? complete(JSON.parse(json)) : null;
  } catch {
    return null;
  }
}

// --- Who is signed in ----------------------------------------------------------

/** Whether the signed-in account is the owner's: the one account that reads the file host's key. */
let amOwner = false;

async function sessionOf(user: User): Promise<Session> {
  const session = await whoIs(user);
  amOwner = session.owner;
  hostKey = undefined;
  // What members deleted since the owner was last here is deleted at the host now.
  if (session.owner && hasUploadHost) void host.sweep().catch(() => 0);
  return session;
}

async function whoIs(user: User): Promise<Session> {
  const { auth, db } = fire();
  const email = user.email ?? "";
  const ownerDoc = doc(db, "site", "owner");
  const owner = await getDoc(ownerDoc);

  // Nobody has the site yet: the first account to sign in takes it. The rules file lets
  // this be written once, and never again.
  if (!owner.exists()) {
    const name = getPublished().page.name;
    await setDoc(ownerDoc, { uid: user.uid, name, at: Date.now() });
    return { email, name, owner: true };
  }
  if (owner.data().uid === user.uid) return { email, name: String(owner.data().name || getPublished().page.name), owner: true };

  const access = await getDoc(doc(db, "access", user.uid)).catch(() => null);
  const rights = access?.data();
  if (!rights || rights.paused === true) {
    await signOut(auth);
    throw new Error(s.login.noAccess);
  }
  const role: Role = {
    id: String(rights.role ?? ""),
    name: String(rights.roleName ?? ""),
    areas: Array.isArray(rights.areas) ? rights.areas.map(String) : [],
    publish: rights.publish === true,
  };
  return { email, name: String(rights.name || email), owner: false, role, mustChange: rights.mustChange === true };
}

// --- The team --------------------------------------------------------------------

/** What the rules file reads to decide what a member may do. */
const rightsOf = (member: Member, role: Role | undefined) => ({
  name: member.name,
  email: member.email,
  role: role?.id ?? "",
  roleName: role?.name ?? "",
  areas: role?.areas ?? [],
  publish: role?.publish === true,
  paused: member.paused === true,
  mustChange: member.mustChange === true,
});

async function loadTeam(): Promise<Team> {
  const { db } = fire();
  const saved = (await getDoc(doc(db, "team", "main"))).data() as Partial<Team> | undefined;
  if (!saved || !Array.isArray(saved.members) || !Array.isArray(saved.roles)) return starterTeam;
  // A member who has chosen their own password no longer has to: that is written on their
  // rights, which is the one thing a member may change there.
  const rights = await getDocs(collection(db, "access")).catch(() => null);
  const must = new Map(rights?.docs.map((one) => [one.id, one.data().mustChange === true]));
  return {
    roles: saved.roles,
    members: saved.members.map((member) => (member.uid && must.has(member.uid) ? { ...member, mustChange: must.get(member.uid)! } : member)),
  };
}

async function saveTeam(team: Team) {
  const { db } = fire();
  const batch = writeBatch(db);
  batch.set(doc(db, "team", "main"), plain({ members: team.members, roles: team.roles }));
  // Each member's rights follow their role; a member taken out of the team loses theirs,
  // and with them every way in.
  const before = await getDocs(collection(db, "access"));
  const kept = new Set<string>();
  for (const member of team.members) {
    if (!member.uid) continue;
    kept.add(member.uid);
    batch.set(
      doc(db, "access", member.uid),
      rightsOf(
        member,
        team.roles.find((role) => role.id === member.role),
      ),
    );
  }
  before.docs.forEach((one) => !kept.has(one.id) && batch.delete(one.ref));
  await batch.commit();
}

const team: TeamStore = {
  load: loadTeam,
  save: saveTeam,
  setPassword: async (memberId, password, mustChange) => {
    const now = await loadTeam();
    const member = now.members.find((other) => other.id === memberId);
    if (!member) throw new Error("failed");
    if (member.uid) throw new Error("exists");
    // The account is made through a second, short-lived link to the project, because
    // making an account signs it in, and that must not take the owner's place.
    const maker = initializeApp(firebaseConfig, `maker-${TAB}-${Date.now()}`);
    let uid = "";
    try {
      const made = await createUserWithEmailAndPassword(initializeAuth(maker, { persistence: inMemoryPersistence }), member.email, password);
      uid = made.user.uid;
    } catch (problem) {
      const code = codeOf(problem);
      throw new Error(code === "auth/email-already-in-use" ? "taken" : code === "auth/weak-password" ? "weak" : "failed");
    } finally {
      await deleteApp(maker).catch(() => {});
    }
    await saveTeam({ ...now, members: now.members.map((other) => (other.id === memberId ? { ...other, uid, mustChange } : other)) });
  },
  sendReset: async (memberId) => {
    const member = (await loadTeam()).members.find((other) => other.id === memberId);
    if (!member?.uid) throw new Error("none");
    await sendPasswordResetEmail(fire().auth, member.email).catch(() => {
      throw new Error("failed");
    });
  },
};

// --- Kept versions -----------------------------------------------------------------

const versions: VersionStore = {
  list: async () => {
    const found = await getDocs(query(collection(fire().db, "versions"), orderBy("at", "desc")));
    return found.docs.flatMap((one) => {
      const data = one.data();
      const content = unpack(data.json);
      if (!content) return [];
      const kind = ["manual", "restore", "backup", "publish"].includes(data.kind) ? (data.kind as Version["kind"]) : "manual";
      return [{ id: one.id, at: Number(data.at) || 0, by: String(data.by ?? ""), label: String(data.label ?? ""), kind, content }];
    });
  },
  add: async (version) => {
    const { db } = fire();
    const all = await getDocs(query(collection(db, "versions"), orderBy("at", "desc")));
    if (all.size >= MOST_VERSIONS) throw new Error("full");
    const kept = doc(collection(db, "versions"));
    const at = Date.now();
    await setDoc(kept, { at, by: version.by, label: version.label, kind: version.kind, json: pack(version.content) });
    return { ...version, id: kept.id, at };
  },
  rename: async (id, label) => updateDoc(doc(fire().db, "versions", id), { label }),
  remove: async (id) => deleteDoc(doc(fire().db, "versions", id)),
  trim: async (keep) => {
    const { db } = fire();
    const all = await getDocs(query(collection(db, "versions"), orderBy("at", "desc")));
    const batch = writeBatch(db);
    all.docs.slice(keep).forEach((one) => batch.delete(one.ref));
    await batch.commit();
  },
};

// --- Counted visits ----------------------------------------------------------------

/** Deletes what a question finds, a few hundred at a time, until it finds nothing. */
async function sweep(pick: () => ReturnType<typeof query>) {
  const { db } = fire();
  for (;;) {
    const found = await getDocs(pick());
    if (found.empty) return;
    const batch = writeBatch(db);
    found.docs.forEach((one) => batch.delete(one.ref));
    await batch.commit();
  }
}

const visits: VisitStore = {
  list: async () => {
    const found = await getDocs(query(collection(fire().db, "visits"), orderBy("at", "desc"), limit(MOST_VISITS)));
    return found.docs.flatMap((one): Visit[] => {
      const data = one.data();
      if (typeof data.at !== "number") return [];
      return [
        {
          id: one.id,
          at: data.at,
          seconds: Number(data.seconds) || 0,
          reached: Array.isArray(data.reached) ? data.reached.map(String) : [],
          from: String(data.from ?? ""),
          device: data.device === "phone" || data.device === "tablet" ? data.device : "desktop",
          zone: String(data.zone ?? ""),
          lang: String(data.lang ?? ""),
        },
      ];
    });
  },
  clear: () => sweep(() => query(collection(fire().db, "visits"), limit(400))),
  prune: (keepDays) =>
    sweep(() => query(collection(fire().db, "visits"), where("at", "<", Date.now() - keepDays * 86_400_000), limit(400))),
};

// --- The media library ---------------------------------------------------------------

const UPLOADS = "media";
const PICTURE = /\.(webp|png|jpe?g|gif|avif|svg)$/;
/** Where a track, a font and a document go, and the endings each may have. */
const OTHER = {
  sound: { folder: "audio", endings: /\.(mp3|m4a|ogg|wav)$/ },
  font: { folder: "fonts", endings: /\.(woff2|woff|ttf|otf)$/ },
  doc: { folder: "files", endings: /\.pdf$/ },
};
/** A track may be larger than the rest: the host takes sound as it takes video. */
const LIMIT = { picture: UPLOAD_MB * 1024 * 1024, sound: 25 * 1024 * 1024, font: UPLOAD_MB * 1024 * 1024, doc: UPLOAD_MB * 1024 * 1024 };
/** What marks, in a picture's record, a file kept by the host and not in the project's storage. */
const HOSTED = "host:";

interface FolderBook {
  /** Names given in the dashboard, by folder key. */
  labels: Record<string, string>;
  /** The folders added from the dashboard, in the order they were made. */
  added: { key: string; label: string }[];
}

async function readBook(): Promise<FolderBook> {
  const saved = (await getDoc(doc(fire().db, "site", "media"))).data();
  return {
    labels: saved?.labels && typeof saved.labels === "object" ? (saved.labels as Record<string, string>) : {},
    added: Array.isArray(saved?.added) ? (saved.added as FolderBook["added"]) : [],
  };
}
const writeBook = (book: FolderBook) => setDoc(doc(fire().db, "site", "media"), plain(book));

/** A file's name tidied for an address, with its ending kept. */
const named = (file: File) => {
  const ending = (file.name.match(/\.[a-z0-9]+$/i)?.[0] ?? "").toLowerCase();
  return { stem: tidy(file.name.slice(0, file.name.length - ending.length)), ending };
};

/** Sends a file to the free host. It names the file itself, from the name given here. */
async function send(name: string, file: File): Promise<{ url: string; path: string }> {
  const form = new FormData();
  form.append("file", file, name);
  form.append("upload_preset", uploadHost.preset);
  try {
    // "auto" lets the host tell a picture from a track from any other file.
    const answer = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadHost.cloud)}/auto/upload`, {
      method: "POST",
      body: form,
    });
    const made = (await answer.json()) as { secure_url?: unknown; public_id?: unknown };
    if (!answer.ok || typeof made.secure_url !== "string") throw new Error("failed");
    return { url: made.secure_url, path: `${HOSTED}${String(made.public_id ?? "")}` };
  } catch {
    throw new Error("failed");
  }
}

/** Puts a file where uploads are kept and gives back its address, and what to keep to find it again. */
async function store(path: string, file: File): Promise<{ url: string; path: string }> {
  if (hasUploadHost) return send(path.slice(path.lastIndexOf("/") + 1), file);
  if (!firebaseConfig.storageBucket) throw new Error("off");
  const { getDownloadURL, getStorage, ref, uploadBytes } = await import("firebase/storage");
  const storage = getStorage(fire().app);
  // Storage not switched on answers with silence: give up after a moment, not two minutes.
  storage.maxUploadRetryTime = 20_000;
  storage.maxOperationRetryTime = 20_000;
  const target = ref(storage, path);
  try {
    await uploadBytes(target, file, { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" });
    return { url: await getDownloadURL(target), path };
  } catch {
    throw new Error("failed");
  }
}

// --- Deleting at the file host -------------------------------------------------------
//
// The upload preset can only add a file. Deleting one takes the host's API key, signed
// into the request. The key is kept in the database where the owner alone reads it, so
// the owner's dashboard deletes at once; a member's delete is written on a waiting list
// (gone/{id}) that the owner's dashboard clears the next time it opens.

interface HostKey {
  key: string;
  secret: string;
}
/** undefined: not looked for yet. null: none saved, or not the owner. */
let hostKey: HostKey | null | undefined;

async function readKey(): Promise<HostKey | null> {
  if (!amOwner) return null;
  if (hostKey !== undefined) return hostKey;
  const saved = (await getDoc(doc(fire().db, "keys", "host")).catch(() => null))?.data();
  hostKey = saved && typeof saved.key === "string" && typeof saved.secret === "string" ? { key: saved.key, secret: saved.secret } : null;
  return hostKey;
}

/** One signed request to the host. Rejects with "wrong" when the host refuses the key. */
async function signed(action: string, fields: Record<string, string>, key: HostKey): Promise<{ result?: unknown }> {
  const all: Record<string, string> = { ...fields, timestamp: String(Math.floor(Date.now() / 1000)) };
  // The host's own recipe: the fields in alphabetical order, the secret after them, hashed.
  const text = `${Object.keys(all).sort().map((name) => `${name}=${all[name]}`).join("&")}${key.secret}`;
  const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  const form = new FormData();
  for (const [name, value] of Object.entries(all)) form.append(name, value);
  form.append("api_key", key.key);
  form.append("signature", [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join(""));
  let answer: Response;
  try {
    answer = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadHost.cloud)}/${action}`, { method: "POST", body: form });
  } catch {
    throw new Error("failed");
  }
  if (answer.status === 401 || answer.status === 403) throw new Error("wrong");
  if (!answer.ok) throw new Error("failed");
  return (await answer.json()) as { result?: unknown };
}

/** Deletes one hosted file. False when there is no key to do it with, or the host did not do it. */
async function erase(path: string, url: string, key: HostKey | null): Promise<boolean> {
  if (!key) return false;
  // The host files a picture, a track and any other file apart, and says which in the address.
  const kind = url.match(/res\.cloudinary\.com\/[^/]+\/(image|video|raw)\//)?.[1] ?? "image";
  try {
    const { result } = await signed(`${kind}/destroy`, { public_id: path.slice(HOSTED.length), invalidate: "true" }, key);
    return result === "ok" || result === "not found";
  } catch {
    return false;
  }
}

const host: HostStore = {
  has: async () => (await readKey()) !== null,
  save: async (key, secret) => {
    const tried = { key: key.trim(), secret: secret.trim() };
    if (!tried.key || !tried.secret) throw new Error("wrong");
    // Deleting a file that is not there changes nothing, and only a true key gets an answer.
    await signed("image/destroy", { public_id: "fk-key-check" }, tried);
    try {
      await setDoc(doc(fire().db, "keys", "host"), { ...tried, at: Date.now() });
    } catch {
      throw new Error("failed");
    }
    hostKey = tried;
    void host.sweep().catch(() => 0);
  },
  clear: async () => {
    await deleteDoc(doc(fire().db, "keys", "host"));
    hostKey = null;
  },
  sweep: async () => {
    const key = await readKey();
    if (!key) return 0;
    const waiting = await getDocs(query(collection(fire().db, "gone"), limit(200)));
    let done = 0;
    for (const one of waiting.docs) {
      if (!(await erase(String(one.data().path ?? ""), String(one.data().url ?? ""), key))) continue;
      await deleteDoc(one.ref).catch(() => {});
      done++;
    }
    return done;
  },
};

const media: MediaStore = {
  list: async () => {
    const { db } = fire();
    const [site, book, uploaded] = await Promise.all([
      siteLibrary(),
      readBook(),
      getDocs(query(collection(db, "media"), orderBy("modified", "desc"))),
    ]);
    const fresh: MediaItem[] = uploaded.docs.map((one) => {
      const data = one.data();
      return {
        name: String(data.name),
        folder: String(data.folder),
        url: String(data.url),
        size: Number(data.size) || 0,
        modified: Number(data.modified) || 0,
        site: false,
      };
    });
    // The folders the site was built with, under any name given to them since, then the
    // ones added from the live dashboard.
    const built = site.folders.map((folder) => ({ ...folder, label: book.labels[folder.key] ?? folder.label }));
    const folders: MediaFolder[] = [
      ...(built.some((folder) => folder.key === UPLOADS) ? [] : [{ key: UPLOADS, label: book.labels[UPLOADS] ?? "", fixed: true }]),
      ...built,
      ...book.added.filter((folder) => !built.some((other) => other.key === folder.key)).map((folder) => ({ ...folder, fixed: false })),
    ];
    return { items: [...fresh, ...site.items], folders };
  },
  upload: async (file, folder = UPLOADS) => {
    const { db } = fire();
    const { stem, ending } = named(file);
    if (!PICTURE.test(ending)) throw new Error("type");
    if (file.size > LIMIT.picture) throw new Error("large");
    // No two pictures of a folder share a name: a later one is numbered.
    const there = await getDocs(query(collection(db, "media"), where("folder", "==", folder)));
    const taken = new Set(there.docs.map((one) => String(one.data().name)));
    let name = `${stem}${ending}`;
    for (let count = 2; taken.has(name); count++) name = `${stem}-${count}${ending}`;
    const kept = await store(`${folder}/${name}`, file);
    const item: MediaItem = { name, folder, url: kept.url, size: file.size, modified: Date.now(), site: false };
    await setDoc(doc(collection(db, "media")), { ...item, path: kept.path });
    return item;
  },
  addFolder: async (label) => {
    const shown = label.trim().slice(0, 60);
    if (!shown) throw new Error("name");
    const [book, site] = await Promise.all([readBook(), siteLibrary()]);
    const taken = new Set([...book.added, ...site.folders].map((folder) => folder.key));
    const base = tidy(shown).slice(0, 36);
    let key = `${UPLOADS}/${base}`;
    for (let count = 2; taken.has(key); count++) key = `${UPLOADS}/${base}-${count}`;
    await writeBook({ ...book, added: [...book.added, { key, label: shown }] });
    return { key, label: shown, fixed: false };
  },
  renameFolder: async (key, label) => {
    const book = await readBook();
    const shown = label.trim().slice(0, 60);
    await writeBook({
      labels: { ...book.labels, [key]: shown },
      added: book.added.map((folder) => (folder.key === key ? { ...folder, label: shown } : folder)),
    });
  },
  removeFolder: async (key) => {
    const { db } = fire();
    const book = await readBook();
    if (!book.added.some((folder) => folder.key === key)) throw new Error("failed");
    const inside = await getDocs(query(collection(db, "media"), where("folder", "==", key), limit(1)));
    if (!inside.empty) throw new Error("full");
    await writeBook({ ...book, added: book.added.filter((folder) => folder.key !== key) });
  },
  uploadFile: async (kind, file) => {
    const { stem, ending } = named(file);
    if (!OTHER[kind].endings.test(ending)) throw new Error("type");
    if (file.size > LIMIT[kind]) throw new Error("large");
    // The moment it arrived is in the name, so a newer file never hides behind an older one's address.
    const name = `${stem}-${Date.now().toString(36)}${ending}`;
    return { name, url: (await store(`${OTHER[kind].folder}/${name}`, file)).url };
  },
  remove: async ({ folder, name }) => {
    const { app, db } = fire();
    const found = await getDocs(query(collection(db, "media"), where("folder", "==", folder), where("name", "==", name), limit(1)));
    // Not an upload: it is one of the files the site was built with, which only a new build removes.
    if (found.empty) throw new Error("site");
    const path = String(found.docs[0].data().path ?? "");
    if (path.startsWith(HOSTED)) {
      const url = String(found.docs[0].data().url ?? "");
      // With the key (the owner, once it is saved) the file is deleted now; otherwise it
      // is written down, and deleted when the owner's dashboard next opens.
      if (!(await erase(path, url, await readKey()))) {
        await setDoc(doc(collection(db, "gone")), { path, url, at: Date.now() }).catch(() => {});
      }
    } else {
      const { deleteObject, getStorage, ref } = await import("firebase/storage");
      await deleteObject(ref(getStorage(app), path)).catch(() => {
        // Already gone from storage: its line in the library goes all the same.
      });
    }
    await deleteDoc(found.docs[0].ref);
  },
};

// --- The backend -------------------------------------------------------------------

/** Set while this tab's own discard or publish is on its way, so its echo is not taken for someone else's. */
let ownEnd = false;

export const firebaseBackend: Backend = {
  kind: "remote",
  versions,
  team,
  visits,
  media,
  ...(hasUploadHost ? { host } : {}),
  session: async () => {
    const { auth } = fire();
    await auth.authStateReady();
    if (!auth.currentUser) return null;
    return sessionOf(auth.currentUser).catch(() => null);
  },
  signIn: async (email, password) => {
    const { auth } = fire();
    let user: User;
    try {
      user = (await signInWithEmailAndPassword(auth, email, password)).user;
    } catch (problem) {
      const code = codeOf(problem);
      throw new Error(
        code === "auth/too-many-requests"
          ? s.login.tooMany
          : code === "auth/network-request-failed"
            ? s.login.offline
            : code === "auth/user-disabled"
              ? s.login.noAccess
              : s.login.wrong,
      );
    }
    try {
      return await sessionOf(user);
    } catch (problem) {
      await signOut(auth).catch(() => {});
      throw new Error(problem instanceof Error && problem.message === s.login.noAccess ? s.login.noAccess : s.login.offline);
    }
  },
  signOut: async () => {
    // The copy of the draft this browser keeps for the preview goes with the session.
    clearLocalDraft();
    await signOut(fire().auth);
  },
  changePassword: async (password) => {
    const { auth, db } = fire();
    const user = auth.currentUser;
    if (!user) throw new Error("failed");
    try {
      await updatePassword(user, password);
    } catch (problem) {
      throw new Error(codeOf(problem) === "auth/weak-password" ? "weak" : "failed");
    }
    await updateDoc(doc(db, "access", user.uid), { mustChange: false }).catch(() => {
      // The owner has no rights document, and needs none.
    });
  },
  loadPublished: async () => {
    const saved = (await getDoc(doc(fire().db, "site", "published"))).data();
    return unpack(saved?.json);
  },
  publish: async (content, by) => {
    const { db } = fire();
    const json = pack(content);
    const at = Date.now();
    const batch = writeBatch(db);
    batch.set(doc(db, "site", "published"), { json, at, by });
    batch.set(doc(collection(db, "versions")), { at, by, label: "", kind: "publish", json });
    batch.delete(doc(db, "site", "draft"));
    ownEnd = true;
    await batch.commit().catch((problem) => {
      ownEnd = false;
      throw problem;
    });
    clearLocalDraft();
    try {
      // This browser's next visit to the site opens on what was just published.
      localStorage.setItem(PUBLISHED_KEY, json);
    } catch {
      // Storage full or blocked: the site reads it from the database as any visitor does.
    }
  },
  loadDraft: async () => {
    const saved = (await getDoc(doc(fire().db, "site", "draft"))).data();
    const draft = unpack(saved?.json);
    // The preview page reads the draft from this browser.
    if (draft) writeLocalDraft(draft);
    else clearLocalDraft();
    return draft;
  },
  saveDraft: async (content) => {
    const json = pack(content);
    writeLocalDraft(content);
    await setDoc(doc(fire().db, "site", "draft"), { json, at: Date.now(), tab: TAB });
  },
  clearDraft: async () => {
    ownEnd = true;
    clearLocalDraft();
    await deleteDoc(doc(fire().db, "site", "draft")).catch((problem) => {
      ownEnd = false;
      throw problem;
    });
  },
  // The demo is the local one. This tab is marked and loaded again, and comes back on it.
  openDemo: () => {
    sessionStorage.setItem(DEMO_KEY, "1");
    location.reload();
    return new Promise<Session>(() => {});
  },
  watchDraft: (onChange) => {
    // The first word is the draft as it stands, which loadDraft has already read.
    let first = true;
    return onSnapshot(doc(fire().db, "site", "draft"), (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      if (first) {
        first = false;
        return;
      }
      const data = snapshot.data();
      if (data?.tab === TAB) return;
      if (!data && ownEnd) {
        ownEnd = false;
        return;
      }
      const draft = unpack(data?.json);
      if (draft) writeLocalDraft(draft);
      else clearLocalDraft();
      onChange(draft);
    });
  },
};
