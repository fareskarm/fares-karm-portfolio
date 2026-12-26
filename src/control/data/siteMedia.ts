// The pictures the hosted site was built with, as the media library lists them. The build
// writes their list beside the site (scripts/media-dev.ts, `mediaManifest`), because a
// hosted site cannot look into its own folders the way the dev server does.

import type { MediaFolder, MediaItem } from "./backend";

export async function siteLibrary(): Promise<{ items: MediaItem[]; folders: MediaFolder[] }> {
  const response = await fetch("/media-manifest.json").catch(() => null);
  const data = response?.ok ? await response.json().catch(() => null) : null;
  return {
    items: Array.isArray(data?.items) ? (data.items as MediaItem[]) : [],
    folders: Array.isArray(data?.folders) ? (data.folders as MediaFolder[]) : [],
  };
}

/** A name fit for an address: plain letters, digits and dashes. */
export const tidy = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "picture";
