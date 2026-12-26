import { useMemo, useState } from "react";
import type { MediaItem } from "./data/backend";
import { UPLOADS } from "./media";
import type { ShownFolder } from "./useMedia";

/** Every folder at once. */
export const ALL_FOLDERS = "all";

/** Narrows the library by a folder and by words of the file name. */
export function useMediaFilter(items: MediaItem[] | null, folders: ShownFolder[]) {
  const [query, setQuery] = useState("");
  const [picked, setFolder] = useState(ALL_FOLDERS);

  // Every folder with how many pictures it holds, the empty ones too: an empty folder is
  // still somewhere to upload into.
  const counted = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items ?? []) counts.set(item.folder, (counts.get(item.folder) ?? 0) + 1);
    return folders.map((folder) => ({ ...folder, count: counts.get(folder.key) ?? 0 }));
  }, [items, folders]);

  // A folder that has just been deleted shows everything again.
  const folder = counted.some((entry) => entry.key === picked) ? picked : ALL_FOLDERS;

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const names = new Map(folders.map((entry) => [entry.key, entry.name.toLowerCase()]));
    return (items ?? []).filter(
      (item) =>
        (folder === ALL_FOLDERS || item.folder === folder) &&
        words.every((word) => item.name.includes(word) || (names.get(item.folder) ?? "").includes(word)),
    );
  }, [items, folders, folder, query]);

  return {
    query,
    setQuery,
    folder,
    setFolder,
    folders: counted,
    shown,
    total: items?.length ?? 0,
    /** Where an upload goes now: the open folder, or the uploads when every folder is shown. */
    target: folder === ALL_FOLDERS ? UPLOADS : folder,
    /** The open folder, or nothing when every folder is shown. */
    open: counted.find((entry) => entry.key === folder) ?? null,
  };
}

export type MediaFilter = ReturnType<typeof useMediaFilter>;
