// What the studio's panels share, and what they know of the things over the picture: whether
// one shows, and where it stands.

import { INKS, type FilmSettings, type OverId, type OverItem, type OverSet, type Spot } from "@/content/hero-film";
import { INK } from "@/components/hero/layers";
import { s } from "../../strings";

const SWITCHED = ["chapter", "dots", "hint", "buttons"] as const;
type Switched = (typeof SWITCHED)[number];
const switched = (id: OverId): id is Switched => (SWITCHED as readonly string[]).includes(id);

type Spoken = { over?: OverSet } | undefined;

export const spotFor = (item: OverItem | undefined, device: "desktop" | "phone"): Spot => item?.[device] ?? { x: 0, y: 0, size: 1 };

export function isHidden(id: OverId, film: FilmSettings, scene?: Spoken) {
  if (switched(id) && !film.show[id]) return true;
  return !!(scene?.over?.[id] ?? film.over?.[id])?.hidden;
}

/** Hides one or shows it again: in the scene given, or in the whole film. */
export function hideOver(id: OverId, hidden: boolean, film: FilmSettings, scene?: Spoken): { film?: Partial<FilmSettings>; scene?: { over: OverSet } } {
  if (scene) return { scene: { over: { ...scene.over, [id]: { ...scene.over?.[id], hidden: hidden || undefined } } } };
  if (switched(id)) return { film: { show: { ...film.show, [id]: !hidden } } };
  return { film: { over: { ...film.over, [id]: { ...film.over?.[id], hidden: hidden || undefined } } } };
}

/** Only the words for the choices there are, in the order they are kept in. */
export const options = (ids: readonly string[], names: Record<string, string>) => Object.fromEntries(ids.map((id) => [id, names[id]]));

export const BRAND = INKS.map((ink) => ({ hex: INK[ink], name: s.hero.studio.inks[ink] }));

export const small = "btn btn-line inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold outline-offset-2 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent";

export type SetFilm = (patch: Partial<FilmSettings>, what: string) => void;
