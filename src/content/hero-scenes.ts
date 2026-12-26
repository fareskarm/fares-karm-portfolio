// The hero is one continuous dive through six photographs.
// Each photograph contains a flat surface (the "portal") that the camera dives
// into; the next photograph is placed inside it.
//
// Portal numbers are fractions of the 16:9 scene: cx, cy = centre, w = width,
// h = height, r = corner radius (as a fraction of the width). Leave h out when
// the portal is 16:9 like the scene.
//
// The numbers are measured, not guessed: after changing a photograph in /hero,
// run `node scripts/prepare-hero.mjs` and copy the portal line it prints.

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
};

export const heroScenes: HeroScene[] = [
  {
    id: "01",
    title: "The Camp",
    line: "It started in a scout tent at Cairo University, with one old laptop.",
    shot: "Scout camp at night. Tents, lantern light, a folding table with a laptop glowing.",
    photo: "/hero/scene-01.webp",
    portal: { cx: 0.4985, cy: 0.4786, w: 0.2578, h: 0.2521, r: 0.0039, label: "laptop screen" },
    tint: ["#274a86", "#0c1d3a"],
    tilt: -2,
  },
  {
    id: "02",
    title: "The Media Desk",
    line: "One committee, one desk. Every poster, photo and video came through it.",
    shot: "Cramped media-committee room. Posters edge to edge on the wall, one blank print pinned in the centre.",
    photo: "/hero/scene-02.webp",
    portal: { cx: 0.4997, cy: 0.3846, w: 0.2746, h: 0.3013, label: "blank print" },
    tint: ["#8a5a22", "#2a1a0c"],
    tilt: 2,
  },
  {
    id: "03",
    title: "The Storeroom",
    line: "I kept seeing great handmade work end up on a shelf in the dark.",
    shot: "Dim storeroom. Dusty shelves full of handmade pieces. A bright hatch window in the back wall.",
    photo: "/hero/scene-03.webp",
    portal: { cx: 0.5, cy: 0.2575, w: 0.2548, h: 0.2137, label: "hatch window" },
    tint: ["#4b443c", "#15120f"],
    tilt: -1.5,
  },
  {
    id: "04",
    title: "The Set",
    line: "Same piece. Proper light. Now it looks like what it is worth.",
    shot: "Product photography set. The vase on a plinth, softboxes, a tethered monitor in the foreground.",
    photo: "/hero/scene-04.webp",
    portal: { cx: 0.4988, cy: 0.6747, w: 0.2344, h: 0.2126, label: "tethered monitor" },
    tint: ["#3fb6b2", "#0f2a2e"],
    tilt: 1.5,
  },
  {
    id: "05",
    title: "The Brand",
    line: "Then it gets a name, a mark, a pack and a page.",
    shot: "Top-down designer desk. Packaging, cards, swatches, a tablet in the centre.",
    photo: "/hero/scene-05.webp",
    portal: { cx: 0.5, cy: 0.4899, w: 0.2356, h: 0.2404, r: 0.0021, label: "tablet screen" },
    tint: ["#2f6fb3", "#0e2440"],
    tilt: -2,
  },
  {
    id: "06",
    title: "The Street",
    line: "And finally, people see it.",
    shot: "Downtown Cairo at blue hour. Traffic, shop lights, one lit billboard on a rooftop.",
    photo: "/hero/scene-06.webp",
    portal: { cx: 0.4985, cy: 0.2078, w: 0.2554, h: 0.2212, label: "billboard" },
    tint: ["#5b3f9a", "#101538"],
    tilt: 1,
  },
];
