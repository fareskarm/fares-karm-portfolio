// Which screen of the dashboard is open, read from the address: /control/projects.

import { useSyncExternalStore } from "react";

const BASE = "/control";
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
};

const read = () => location.pathname.slice(BASE.length).replace(/^\/|\/$/g, "");

/** The open screen's name, or "" at /control itself. */
export const useRoute = () => useSyncExternalStore(subscribe, read);

export const pathTo = (screen: string) => `${BASE}/${screen}`;

export function go(screen: string) {
  if (read() === screen) return;
  history.pushState(null, "", pathTo(screen));
  listeners.forEach((listener) => listener());
  window.scrollTo(0, 0);
}
