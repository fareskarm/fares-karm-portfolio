// The local demo's versions, team and visits: all kept in this browser's storage. A
// password is never kept here, in any form: the local demo has no accounts to sign in to.

import { complete } from "@/content/store";
import { linked } from "@/lib/linked";
import { clearVisits, readVisits } from "@/lib/visits";
import { sampleVisits } from "./sampleVisits";
import type { Team, TeamStore, Version, VersionStore, VisitStore } from "./backend";

const VERSIONS_KEY = "fk:versions";
const TEAM_KEY = "fk:team";

function read<T>(key: string, empty: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : empty;
  } catch {
    return empty;
  }
}

const readVersions = () =>
  read<Version[]>(VERSIONS_KEY, [])
    .filter((version) => version && typeof version.id === "string" && version.content)
    .map((version) => ({ ...version, content: complete(version.content) }));

function writeVersions(versions: Version[]) {
  try {
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(versions));
  } catch {
    // The browser's storage has a ceiling, and whole copies of the content reach it.
    throw new Error("full");
  }
}

export const localVersions: VersionStore = {
  list: async () => readVersions().sort((a, b) => b.at - a.at),
  add: async (version) => {
    const kept: Version = {
      ...version,
      id: `v-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      at: Date.now(),
    };
    writeVersions([...readVersions(), kept]);
    return kept;
  },
  rename: async (id, label) => writeVersions(readVersions().map((version) => (version.id === id ? { ...version, label } : version))),
  remove: async (id) => writeVersions(readVersions().filter((version) => version.id !== id)),
  trim: async (keep) =>
    writeVersions(
      readVersions()
        .sort((a, b) => b.at - a.at)
        .slice(0, keep),
    ),
};

/** The roles a new team starts with. Both can be changed or deleted. */
export const starterTeam: Team = {
  members: [],
  roles: [
    {
      id: "role-editor",
      name: "Editor",
      areas: ["hero", "projects", "clients", "testimonials", "founder", "about", "experience", "skills", "courses", "awards", "contact", "media"],
      publish: false,
    },
    { id: "role-analyst", name: "Analyst", areas: ["analytics"], publish: false },
  ],
};

export const localTeam: TeamStore = {
  load: async () => {
    const saved = read<Partial<Team> | null>(TEAM_KEY, null);
    if (!saved || !Array.isArray(saved.members) || !Array.isArray(saved.roles)) return starterTeam;
    return { members: saved.members, roles: saved.roles };
  },
  save: async (team) => localStorage.setItem(TEAM_KEY, JSON.stringify(team)),
  setPassword: async () => {
    throw new Error("off");
  },
  sendReset: async () => {
    throw new Error("off");
  },
};

// Beside a real sign-in this is the demo a visitor opens: it shows made-up visits, and
// clearing them lasts until the page is loaded again. With no project linked, they are the
// visits made in this browser.
let cleared = false;
export const localVisits: VisitStore = linked
  ? {
      list: async () => (cleared ? [] : sampleVisits()),
      clear: async () => {
        cleared = true;
      },
    }
  : {
      list: async () => readVisits(),
      clear: async () => clearVisits(),
    };
