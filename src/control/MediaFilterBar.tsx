import { FolderCog } from "lucide-react";
import { FolderTabs } from "./MediaFolders";
import { s } from "./strings";
import { SearchBox } from "./ui";
import type { MediaFilter } from "./useMediaFilter";

const t = s.media;

/** The folders as a row of tabs, the way into editing them, and the search field. */
export default function MediaFilterBar({ filter, onManage }: { filter: MediaFilter; onManage: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
      {/* The row takes the width that is left and scrolls inside it: it never pushes the rest down. */}
      <FolderTabs filter={filter} className="min-w-0 flex-1 basis-64" />
      <button
        type="button"
        onClick={onManage}
        className="btn btn-line inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8125rem] font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <FolderCog className="size-4" aria-hidden />
        {t.folder.manage}
      </button>
      <SearchBox value={filter.query} onChange={filter.setQuery} label={t.search} className="sm:!w-64" />
    </div>
  );
}
