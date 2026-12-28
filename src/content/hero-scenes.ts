// The hero is one continuous dive through its photographs.
// Each photograph contains a flat surface (the "portal") that the camera dives
// into; the next photograph is placed inside it.
//
// Portal numbers are fractions of the 16:9 scene: cx, cy = centre, w = width,
// h = height, r = corner radius (as a fraction of the width). Leave h out when
// the portal is 16:9 like the scene.
//
// The numbers are measured, not guessed: after changing a photograph in /hero,
// run `node scripts/prepare-hero.mjs` and copy the portal line it prints.

import type { Cut, EffectSet, Grade, SceneLayer } from "./hero-film.ts";

export type Portal = {
  cx: number;
  cy: number;
  w: number;
  h?: number;
  r?: number;
  /**
   * A true circle, such as a lens: h is then w * 16 / 9. An arch, such as a doorway: round at
   * its head and square at its foot. Neither uses r. Left out: a rectangle.
   */
  shape?: "circle" | "arch";
  label: string;
};

/** How the thing standing in an opening gives way to the next scene. */
export type CoverWay = "fade" | "threads" | "page" | "flip" | "curtain" | "iris";

/** What an opening shows until the camera reaches it. */
export type SceneCover = {
  /** Files in /public. Several take turns as the camera nears, and the last one opens. An iris needs none. */
  pictures: string[];
  opens: CoverWay;
};

export type HeroScene = {
  id: string;
  title: string;
  line: string;
  /** File in /public. Leave out to show placeholder art instead. */
  photo?: string;
  /** What the photograph shows. Only displayed while the photo is missing. */
  shot: string;
  portal: Portal;
  /** Left out: the next scene shows in the opening from the start. */
  cover?: SceneCover;
  /** Placeholder colours, centre then edge. */
  tint: [string, string];
  /** Degrees the camera rolls at the middle of the dive. */
  tilt: number;
  /**
   * The photograph has nowhere to dive into: the story cuts to the next scene instead.
   * What `portal` holds is then not used.
   */
  flat?: boolean;
  /** How this scene gives way to the next. Left out: the story's own move. */
  next?: Cut;
  /** Its length against the other scenes: 1 as they are, 2 twice as long. */
  time?: number;
  /** Pictures and words placed on it, the lowest first. */
  layers?: SceneLayer[];
  /** Its own colour and effects. Left out: the film's. */
  grade?: Grade;
  effects?: EffectSet;
};

/** A photograph taped to the desk's wall: the nearer the lamp, the more light on it and the warmer. */
const print = (name: string, x: number, y: number, w: number, turn: number, light: number, warm: number): SceneLayer => ({
  id: `print-${name}`,
  src: `/hero/v2/prints/${name}.webp`,
  x,
  y,
  w,
  turn,
  shape: "own",
  frame: "tape",
  light,
  warm,
  motion: "still",
});

const deskPrints = [
  print("camp-fire", 0.0909, 0.1787, 0.0825, -3.5, 60, 11),
  print("fire", 0.2584, 0.1574, 0.1926, 2.5, 64, 17),
  print("festival-45", 0.4701, 0.1426, 0.177, -2, 70, 28),
  print("festival-44", 0.6938, 0.1553, 0.1866, 2.5, 81, 47),
  print("hat", 0.8971, 0.1702, 0.1017, -3.5, 89, 61),
  print("card-45", 0.0945, 0.4745, 0.0909, 4, 61, 11),
  print("law-flag", 0.2344, 0.3957, 0.1615, -3, 64, 17),
  print("booklet", 0.7416, 0.4043, 0.1555, -3, 92, 65),
];

/** The desk as one photograph with its prints painted in: what a copy saved before the prints were pieces holds. */
const OLD_DESK = "/hero/v2/desk-prints.webp";
/** Such a copy brought up to date: the same wall, bare, and the prints hung on it. */
export const hangPrints = <T extends HeroScene>(scene: T): T =>
  scene.photo === OLD_DESK ? { ...scene, photo: "/hero/v2/desk-wall.webp", layers: [...deskPrints, ...(scene.layers ?? [])] } : scene;

export const heroScenes: HeroScene[] = [
  {
    id: "v2-camp",
    title: "The Camp",
    line: "I came to study law. A scout tent taught me design.",
    shot: "",
    photo: "/hero/v2/camp.webp",
    portal: { cx: 0.5006, cy: 0.5816, w: 0.1172, h: 0.3484, shape: "arch", label: "tent door" },
    tint: ["#274a86", "#0c1d3a"],
    tilt: -1.5,
  },
  {
    id: "v2-desk",
    title: "The Media Desk",
    line: "Festivals, camps and a university: every poster, photo and video.",
    shot: "",
    photo: "/hero/v2/desk-wall.webp",
    layers: deskPrints,
    portal: { cx: 0.5, cy: 0.6367, w: 0.1591, h: 0.283, shape: "circle", label: "camera lens" },
    cover: { pictures: [], opens: "iris" },
    tint: ["#274a86", "#0c1d3a"],
    tilt: 2,
  },
  {
    id: "v2-set",
    title: "The Set",
    line: "Then a wall for television, with a team of six: nails, thread, three days straight.",
    shot: "",
    photo: "/hero/v2/set-wall.webp",
    portal: { cx: 0.4993, cy: 0.4348, w: 0.1857, h: 0.4495, label: "lettering panel" },
    cover: { pictures: ["/hero/v2/noor-wall.webp"], opens: "threads" },
    tint: ["#274a86", "#0c1d3a"],
    tilt: -1.5,
  },
  {
    id: "v2-workshop",
    title: "Ibtekr Club",
    line: "Makers had the craft. We built them a place to sell it.",
    shot: "",
    photo: "/hero/v2/workshop.webp",
    portal: { cx: 0.4996, cy: 0.5082, w: 0.2593, h: 0.2835, label: "laptop screen" },
    cover: { pictures: ["/hero/v2/ibtekr.webp"], opens: "page" },
    tint: ["#274a86", "#0c1d3a"],
    tilt: 1.5,
  },
  {
    id: "v2-gathering",
    title: "The Gathering",
    line: "Then I made something of my own.",
    shot: "",
    photo: "/hero/v2/gathering.webp",
    portal: { cx: 0.4996, cy: 0.5051, w: 0.1038, h: 0.4005, r: 0.0145, label: "phone screen" },
    cover: { pictures: ["/hero/v2/game.webp"], opens: "flip" },
    tint: ["#274a86", "#0c1d3a"],
    tilt: -2,
  },
  {
    id: "v2-theatre",
    title: "The Theatre",
    line: "Then the curtain opened, and my work had an audience.",
    shot: "",
    photo: "/hero/v2/theatre.webp",
    portal: { cx: 0.4999, cy: 0.4114, w: 0.3233, h: 0.3303, label: "theatre screen" },
    cover: { pictures: ["/work/womens-parliament.webp", "/hero/v2/curtain.webp"], opens: "curtain" },
    tint: ["#274a86", "#0c1d3a"],
    tilt: 0,
  },
  {
    id: "v2-street",
    title: "The Street",
    line: "And finally, people see it.",
    shot: "",
    photo: "/hero/scene-06.webp",
    portal: { cx: 0.4985, cy: 0.2078, w: 0.2554, h: 0.2212, label: "billboard" },
    tint: ["#5b3f9a", "#101538"],
    tilt: 1,
  },
];
