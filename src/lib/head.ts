// The page's head as the outside reads it: Google's description, the card a shared link
// shows, and what search engines are asked. index.html carries the built-in values; this
// keeps the head in step with the content, so a preview shows an edit at once.
//
// A shared link's card is read from the page's file by services that run no script, so at
// publish time index.html itself has to be written from these same settings.

import type { ShareSettings } from "@/content/site-settings";

function meta(key: "name" | "property", id: string, content: string | null) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${id}"]`);
  if (content === null) return tag?.remove();
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(key, id);
    document.head.append(tag);
  }
  tag.content = content;
}

/** The share picture's full address: a card needs it whole, with the site's own address in front. */
export function shareImage(share: ShareSettings, origin = location.origin) {
  const base = share.address.trim().replace(/\/+$/, "") || origin;
  const picture = share.image.trim() || "/og.jpg";
  return /^https?:\/\//.test(picture) ? picture : `${base}${picture}`;
}

export function applyShare(share: ShareSettings, tabTitle: string) {
  const base = share.address.trim().replace(/\/+$/, "") || location.origin;
  const picture = shareImage(share);
  meta("name", "description", share.description.trim());
  meta("property", "og:title", share.title.trim() || tabTitle);
  meta("property", "og:description", share.text.trim());
  meta("property", "og:url", `${base}/`);
  meta("property", "og:image", picture);
  meta("property", "og:image:alt", share.imageAlt.trim());
  meta("name", "twitter:image", picture);
  // The built-in picture's size is known; another one's is left for the service to read.
  meta("property", "og:image:width", share.image.trim() ? null : "1200");
  meta("property", "og:image:height", share.image.trim() ? null : "630");
  meta("name", "robots", share.hideFromSearch ? "noindex, nofollow" : null);
  meta("name", "google-site-verification", share.googleCode.trim() || null);
}
