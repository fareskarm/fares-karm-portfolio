// Getting a picture from the device into the media library.

import { backend, type MediaItem } from "./data/backend";
import { s } from "./strings";

/** The kinds of picture the library takes. */
export const ACCEPT = "image/webp,image/png,image/jpeg,image/gif,image/avif,image/svg+xml";
const KINDS = ACCEPT.split(",");

/** A photograph wider or taller than this is made smaller on the way in. */
const MAX_SIDE = 2400;
/** The same for a picture another service reads (the share card): what those services ask for. */
const SHARED_SIDE = 1200;

const store = () => {
  if (!backend) throw new Error("failed");
  return backend.media;
};

/** What to say when the upload was refused for a reason that is not about the file. */
const refused = (word: string) => (word === "off" ? s.media.errors.off : word === "demo" ? s.media.errors.demo : "");

/**
 * Makes a photograph lighter before it is sent: no side longer than MAX_SIDE, saved as
 * WebP. Logos drawn as SVG, and moving or already small pictures, go through untouched.
 *
 * A shared picture is the one a link's card shows on WhatsApp, LinkedIn and the rest. Not
 * all of them read WebP, so it is saved as JPG instead, on white where it was see-through,
 * and no larger than those services ask for.
 */
async function lighten(file: File, shared: boolean): Promise<File> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return file;
  const kind = shared ? "image/jpeg" : "image/webp";
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, (shared ? SHARED_SIDE : MAX_SIDE) / Math.max(picture.width, picture.height));
    if (scale === 1 && file.type === kind) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const pen = canvas.getContext("2d");
    if (pen && shared) {
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, canvas.width, canvas.height);
    }
    pen?.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const lighter = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, kind, 0.86));
    if (!lighter) return file;
    // Kept as it came when the new copy would not be smaller. A shared picture that is not
    // a JPG or a PNG is changed all the same: its kind is the point.
    if (scale === 1 && lighter.size >= file.size && (!shared || file.type === "image/png")) return file;
    return new File([lighter], `${file.name.replace(/\.[^.]+$/, "")}.${shared ? "jpg" : "webp"}`, { type: kind });
  } catch {
    return file;
  }
}

/**
 * Puts one picture in the library. Rejects with a sentence fit to show.
 * `shared`: it is for a link's share card, read by other services (see `lighten`).
 */
export async function uploadPicture(file: File, folder?: string, shared = false): Promise<MediaItem> {
  if (!KINDS.includes(file.type)) throw new Error(s.media.errors.type(file.name));
  try {
    return await store().upload(await lighten(file, shared), folder);
  } catch (error) {
    const word = error instanceof Error ? error.message : "";
    throw new Error(refused(word) || (word === "large" ? s.media.errors.large(file.name) : s.media.errors.failed(file.name)));
  }
}

/** The kinds of music track the site takes. */
export const SOUND_ACCEPT = ".mp3,.m4a,.ogg,.wav,audio/mpeg,audio/mp4,audio/ogg,audio/wav";

/** Stores a music track. Rejects with a sentence fit to show. */
export async function uploadSound(file: File) {
  try {
    return await store().uploadFile("sound", file);
  } catch (error) {
    const word = error instanceof Error ? error.message : "";
    throw new Error(refused(word) || (s.effects.music.errors[word] ?? s.effects.music.errors.failed));
  }
}

/** The kind of document the site takes: a CV to download. */
export const DOC_ACCEPT = ".pdf,application/pdf";

/** Stores a document. Rejects with a sentence fit to show. */
export async function uploadDoc(file: File) {
  try {
    return await store().uploadFile("doc", file);
  } catch (error) {
    const word = error instanceof Error ? error.message : "";
    throw new Error(refused(word) || (s.contact.reach.cvErrors[word] ?? s.contact.reach.cvErrors.failed));
  }
}

/** The kinds of font file the site takes. */
export const FONT_ACCEPT = ".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf";

/** Stores a font file. Rejects with a sentence fit to show. */
export async function uploadFont(file: File) {
  try {
    return await store().uploadFile("font", file);
  } catch (error) {
    const word = error instanceof Error ? error.message : "";
    throw new Error(refused(word) || (s.identity.fonts.errors[word] ?? s.identity.fonts.errors.failed));
  }
}

export const listPictures = () => store().list();

/** Where an upload goes when no folder is chosen. */
export const UPLOADS = "media";

/** A folder's name as shown: the one it was given, or the built-in name of a folder that came with the site. */
export const folderLabel = (folder: { key: string; label: string }) =>
  folder.label || (s.media.folders as Record<string, string>)[folder.key] || folder.key;

/** Makes, renames or deletes a folder. Each rejects with a sentence fit to show. */
const folderWork = async <T>(work: () => Promise<T>): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    const word = error instanceof Error ? error.message : "";
    throw new Error(refused(word) || (s.media.folder.errors[word] ?? s.media.folder.errors.failed));
  }
};
export const addFolder = (label: string) => folderWork(() => store().addFolder(label));
export const renameFolder = (key: string, label: string) => folderWork(() => store().renameFolder(key, label));
export const removeFolder = (key: string) => folderWork(() => store().removeFolder(key));
export const removePicture = (picture: Pick<MediaItem, "folder" | "name">) => store().remove(picture);

/** A file's size in words: "84 KB", "1.2 MB". */
export const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
