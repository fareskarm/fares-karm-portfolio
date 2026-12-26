// What the dashboard remembers in this browser, outside the content: the role it is
// being looked at as, when he checks what a role can open, and who is signed in.

import { createContext, useContext, useSyncExternalStore } from "react";
import type { Role, Session } from "./data/backend";

const listeners = new Set<() => void>();
const subscribe = (heard: () => void) => {
  listeners.add(heard);
  return () => listeners.delete(heard);
};
const tell = () => listeners.forEach((heard) => heard());

// --- Looking at the dashboard as a role ---------------------------------------

const VIEW_KEY = "fk:view-as";

function readViewAs(): Role | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? "null");
    return saved && typeof saved.id === "string" && Array.isArray(saved.areas) ? (saved as Role) : null;
  } catch {
    return null;
  }
}
let viewAs = readViewAs();

/** The role the dashboard is shown as, or null for his own view. Lasts as long as the tab. */
export const useViewAs = () => useSyncExternalStore(subscribe, () => viewAs);

export function setViewAs(role: Role | null) {
  viewAs = role;
  if (role) sessionStorage.setItem(VIEW_KEY, JSON.stringify(role));
  else sessionStorage.removeItem(VIEW_KEY);
  tell();
}

// --- Who is signed in ----------------------------------------------------------

export const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession is used outside the dashboard");
  return session;
}
