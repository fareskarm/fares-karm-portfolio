import { useCallback, useEffect, useState } from "react";
import type { MediaFolder, MediaItem } from "./data/backend";
import { addFolder, folderLabel, listPictures, removeFolder, removePicture, renameFolder, UPLOADS, uploadPicture } from "./media";
import { s } from "./strings";

/** A folder with the name it is shown under. */
export interface ShownFolder extends MediaFolder {
  /** His name for it, or its built-in one. */
  name: string;
}

const shown = (folder: MediaFolder): ShownFolder => ({ ...folder, name: folderLabel(folder) });

/** The media library: its pictures and folders, and the ways to change them. */
export function useMedia() {
  /** `null` until the list has arrived. */
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [folders, setFolders] = useState<ShownFolder[]>([]);
  const [error, setError] = useState("");
  /** How many pictures are on their way in. */
  const [sending, setSending] = useState(0);

  useEffect(() => {
    let wanted = true;
    listPictures().then(
      (library) => {
        if (!wanted) return;
        setItems(library.items);
        setFolders(library.folders.map(shown));
      },
      () => wanted && setError(s.media.errors.list),
    );
    return () => {
      wanted = false;
    };
  }, []);

  /**
   * Adds pictures one after another, into the folder named or with the uploads. The ones
   * that arrived are returned; the first failure is shown.
   */
  const upload = useCallback(async (files: File[], folder?: string) => {
    setError("");
    const arrived: MediaItem[] = [];
    setSending(files.length);
    for (const file of files) {
      try {
        const item = await uploadPicture(file, folder);
        arrived.push(item);
        setItems((now) => [item, ...(now ?? [])]);
      } catch (problem) {
        setError((now) => now || (problem instanceof Error ? problem.message : s.media.errors.failed(file.name)));
      }
      setSending((now) => now - 1);
    }
    return arrived;
  }, []);

  const remove = useCallback(async (picture: MediaItem) => {
    setError("");
    try {
      await removePicture(picture);
      setItems((now) => now?.filter((item) => item.url !== picture.url) ?? null);
    } catch {
      setError(s.media.errors.remove(picture.name));
    }
  }, []);

  /** Makes a folder, placed after the uploads and the other added ones. Rejects with a sentence fit to show. */
  const add = useCallback(async (label: string) => {
    const folder = shown(await addFolder(label));
    setFolders((now) => {
      // Before the first of the site's own folders.
      const site = now.findIndex((other) => other.fixed && other.key !== UPLOADS);
      const at = site < 0 ? now.length : site;
      return [...now.slice(0, at), folder, ...now.slice(at)];
    });
    return folder;
  }, []);

  const rename = useCallback(async (key: string, label: string) => {
    await renameFolder(key, label);
    setFolders((now) => now.map((folder) => (folder.key === key ? { ...folder, label, name: label } : folder)));
  }, []);

  const removeEmpty = useCallback(async (key: string) => {
    await removeFolder(key);
    setFolders((now) => now.filter((folder) => folder.key !== key));
  }, []);

  return { items, folders, error, sending, upload, remove, addFolder: add, renameFolder: rename, removeFolder: removeEmpty };
}

export type Media = ReturnType<typeof useMedia>;
