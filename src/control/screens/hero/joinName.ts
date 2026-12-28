import type { FilmSettings } from "@/content/hero-film";
import type { SceneItem } from "@/content/parts";
import { s } from "../../strings";

const t = s.hero.studio;

/** The words for how one scene gives way to the next. */
export function joinName(scene: SceneItem, film: FilmSettings) {
  if (scene.next) return t.cuts[scene.next];
  if (film.story === "cuts" || (film.story === "dive" && scene.flat)) return t.cuts[film.cut];
  return t.stories[film.story].name;
}
