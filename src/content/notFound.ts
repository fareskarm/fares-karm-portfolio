// The page a visitor gets at an address the site does not have. Twelve designs, each one
// played with the mouse, and each with a button home whose words can be changed. They are
// drawn by src/notfound, which the dashboard's preview uses too.

export const NOT_FOUND = ["unplugged", "blackout", "knight", "worm", "flee", "chase", "shy", "ball", "lift", "artboard", "tea", "vending"] as const;
export type NotFoundId = (typeof NOT_FOUND)[number];

/** What a design says: its headline, the line under it, and what its button home is called. */
export interface NotFoundWords {
  title: string;
  line: string;
  button: string;
}

/** Each design's own words, used wherever none were written in the dashboard. */
export const notFoundWords: Record<NotFoundId, NotFoundWords> = {
  unplugged: {
    title: "Someone tripped over the cable.",
    line: "This page has no power. Plug it back in if you like, or just head home.",
    button: "Plug me back home",
  },
  blackout: {
    title: "The power’s out.",
    line: "The page you wanted is somewhere in the dark. Have a look round with the torch.",
    button: "Follow the light home",
  },
  knight: {
    title: "The knight charged at a page that isn’t here.",
    line: "The horse saw it coming. Give him a minute, and take the road home.",
    button: "Ride back home",
  },
  worm: {
    title: "The worm was sent to fetch this page.",
    line: "It dozed off on the way. Wake it if you like: it still won’t know where the page went.",
    button: "Let it sleep, go home",
  },
  flee: {
    title: "The page ran off. So does the worm.",
    line: "It was left to guard this address, and it is scared of pointers. Try to catch it. You won’t.",
    button: "Give up, go home",
  },
  chase: {
    title: "You’re not the only one lost here.",
    line: "This one has been stuck on this page for ages and wants out. It will follow you anywhere.",
    button: "Get us both out of here",
  },
  shy: {
    title: "This page is avoiding you.",
    line: "Go on, try to catch it. It has had a lot of practice.",
    button: "Fine. Take me home",
  },
  ball: {
    title: "You’ve wandered off the pitch.",
    line: "There is no page here, but the zero bounces. See how long you can keep it up.",
    button: "Back to the pitch",
  },
  lift: {
    title: "This floor doesn’t exist.",
    line: "The lift stopped at 404. There is nothing behind the doors, but do check.",
    button: "Ground floor, please",
  },
  artboard: {
    title: "This artboard is empty.",
    line: "The designer swears there was a page here yesterday. Click anywhere to leave a comment about it.",
    button: "Ctrl + Z, back home",
  },
  tea: {
    title: "The page stepped out for tea.",
    line: "It said five minutes. The sign has been saying that for a while now.",
    button: "Wait for it at home",
  },
  vending: {
    title: "Your page is stuck in the machine.",
    line: "It is right there behind the glass. Give the machine a shake: something always comes out.",
    button: "Keep the change, go home",
  },
};

export interface NotFound {
  design: NotFoundId;
  /** Words of his own, by design. A word left empty is the design's own. */
  words: Partial<Record<NotFoundId, Partial<NotFoundWords>>>;
}

export const builtInNotFound: NotFound = { design: "unplugged", words: {} };

/** What a design says on this site: his words where he wrote some, its own elsewhere. */
export function wordsOf(set: NotFound, design: NotFoundId = set.design): NotFoundWords {
  const own = set.words[design] ?? {};
  const base = notFoundWords[design];
  return {
    title: own.title?.trim() || base.title,
    line: own.line?.trim() || base.line,
    button: own.button?.trim() || base.button,
  };
}

/** Saved settings made whole. */
export function completeNotFound(saved: unknown): NotFound {
  const copy = (saved && typeof saved === "object" ? saved : {}) as Partial<NotFound>;
  const words: NotFound["words"] = {};
  if (copy.words && typeof copy.words === "object") {
    for (const id of NOT_FOUND) {
      const own = copy.words[id];
      if (!own || typeof own !== "object") continue;
      const kept: Partial<NotFoundWords> = {};
      for (const part of ["title", "line", "button"] as const) if (typeof own[part] === "string" && own[part]) kept[part] = own[part];
      if (Object.keys(kept).length) words[id] = kept;
    }
  }
  return {
    design: (NOT_FOUND as readonly unknown[]).includes(copy.design) ? (copy.design as NotFoundId) : builtInNotFound.design,
    words,
  };
}
