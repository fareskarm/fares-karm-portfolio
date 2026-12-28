// Reading the addresses typed into the dashboard.

const parse = (value: string) => {
  try {
    return new URL(value.trim());
  } catch {
    return null;
  }
};

/** A full web address. */
export const isWebLink = (value: string) => {
  const url = parse(value);
  return !!url && (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
};

/** Where a project opens: a web address, or a page of the site itself ("/control?demo"). */
export const isPageAddress = (value: string) => isWebLink(value) || /^\/[^/\s]\S*$/.test(value.trim());

/** A picture: a web address, or a file of the site itself ("/work/name.webp"). */
export const isPictureAddress = (value: string) => isWebLink(value) || /^\/[^/\s]\S*$/.test(value.trim());

export const isBehance = (value: string) => /(^|\.)behance\.net$/.test(parse(value)?.hostname ?? "");

/** The video's id, from any of the shapes a YouTube link takes. */
export function youtubeId(value: string): string | null {
  const url = parse(value);
  if (!url) return null;
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  if (host === "youtu.be") return url.pathname.split("/")[1] || null;
  if (host !== "youtube.com") return null;
  if (url.pathname === "/watch") return url.searchParams.get("v");
  return url.pathname.match(/^\/(shorts|embed|live)\/([^/]+)/)?.[2] ?? null;
}

const YOUTUBE_COVER = /^https:\/\/i\.ytimg\.com\/vi\/[^/]+\/(maxresdefault|hqdefault)\.jpg$/;

/** A video's own picture. Not every video has the large one; `hqdefault` always exists. */
export const youtubeCover = (id: string, size: "maxresdefault" | "hqdefault" = "maxresdefault") =>
  `https://i.ytimg.com/vi/${id}/${size}.jpg`;

export const isYoutubeCover = (value: string) => YOUTUBE_COVER.test(value);

/** The smaller picture of the same video, for when the large one does not exist. */
export const smallerYoutubeCover = (value: string) =>
  value.includes("/maxresdefault.jpg") ? value.replace("/maxresdefault.jpg", "/hqdefault.jpg") : null;

/** A short name for addresses and ids: "OCTA Studio" gives "octa-studio". */
export const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";
