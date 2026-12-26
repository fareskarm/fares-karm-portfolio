// The script of offline.html: the page the browser keeps from a visit and shows when the
// internet is gone. It runs with nothing but what was kept: the settings come from the copy
// of the published site this browser saved on its last visit (lib/live.ts), and the two
// built-in fonts are part of this page's own files.

import "@fontsource-variable/rubik";
import "@fontsource-variable/geist-mono";
import { completePage } from "@/content/page";
import { applyTheme } from "@/content/theme";
import { mountOffline } from "./index";

/** The site as this browser last saw it. With ?preview it is the draft the dashboard keeps here. */
function saved(): { page?: unknown } | null {
  const preview = new URLSearchParams(location.search).has("preview");
  for (const key of preview ? ["fk:draft", "fk:published"] : ["fk:published"]) {
    try {
      const copy = JSON.parse(localStorage.getItem(key) ?? "null");
      if (copy && typeof copy === "object") return copy;
    } catch {
      // Storage blocked, or a copy that cannot be read: the built-in settings will do.
    }
  }
  return null;
}

const page = completePage(saved()?.page);
applyTheme(page.theme);
document.title = `No internet · ${page.name}`;
mountOffline(document.getElementById("offline")!, page.offline, { name: page.name });
