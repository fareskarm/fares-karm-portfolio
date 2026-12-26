// Reading a link to a video, to show the video itself on the page.

export interface Video {
  from: "youtube" | "vimeo";
  id: string;
}

/** The video a YouTube or Vimeo link leads to, or nothing if it is not one. */
export function videoOf(link: string): Video | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music|player)\./, "");
  const clean = (id: string | null | undefined) => (id && /^[\w-]{5,20}$/.test(id) ? id : null);

  if (host === "youtu.be") {
    const id = clean(url.pathname.split("/")[1]);
    return id ? { from: "youtube", id } : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = clean(url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/(shorts|embed|live)\/([^/]+)/)?.[2]);
    return id ? { from: "youtube", id } : null;
  }
  if (host === "vimeo.com") {
    const id = url.pathname.match(/(\d{5,12})(?:\/|$)/)?.[1];
    return id ? { from: "vimeo", id } : null;
  }
  return null;
}

/** The address that plays the video inside the page. */
export const playerOf = (video: Video) =>
  video.from === "youtube"
    ? `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`
    : `https://player.vimeo.com/video/${video.id}`;

/** A YouTube video's own picture. Vimeo gives none without asking its service. */
export const coverOf = (video: Video) => (video.from === "youtube" ? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` : null);
