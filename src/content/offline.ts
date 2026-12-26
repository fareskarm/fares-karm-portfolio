// The page a visitor gets when the internet is gone: a few small games to pass the time
// until it comes back, the way a browser offers one of its own. The visitor picks which to
// play; the dashboard picks which are offered, and in what order.

export const GAMES = ["worm", "knight", "road", "smash", "pins", "layers", "router"] as const;
export type GameId = (typeof GAMES)[number];

/** What the page calls each game, and the line that says how it is played. */
export const gameWords: Record<GameId, { name: string; how: string }> = {
  worm: {
    name: "Hungry worm",
    how: "It follows your finger, your mouse or the arrow keys. Feed it, and keep it off its own tail.",
  },
  knight: {
    name: "Knight’s run",
    how: "Tap, click or press Space to jump what the dead connection left on the road. When something flies over, stay down: do not jump.",
  },
  road: {
    name: "The road lies",
    how: "Tap, click or press Space to jump. Nothing on this road is what it looks like, and every fall teaches you one thing.",
  },
  smash: {
    name: "Smash “OFFLINE”",
    how: "Move the bar, keep the dot in the air, and take the bad news apart brick by brick. Catch what falls out of the bricks: most of it helps.",
  },
  pins: {
    name: "Client feedback",
    how: "The client’s comments keep landing on the design. Tap a comment to resolve it. Ten open at once, and the client wins.",
  },
  layers: {
    name: "Final_FINAL",
    how: "A layer slides over the stack. Tap when it sits between the two guides: what hangs over is cut off, and a miss ends it.",
  },
  router: {
    name: "Router says",
    how: "The router blinks its lights. Blink them back in the same order, by tapping or with keys 1 to 4.",
  },
};

/** What the page says above the games, unless he wrote his own. */
export const offlineWords = {
  title: "The internet stepped out.",
  line: "It will be back. Until then, pick a game.",
};

export interface OfflineGame {
  id: GameId;
  /** Not offered to the visitor. */
  hidden?: boolean;
}

export interface Offline {
  /** Every game once, in the order the page offers them. */
  games: OfflineGame[];
  /** Words of his own. One left empty is the built-in one. */
  words: { title?: string; line?: string };
}

export const builtInOffline: Offline = { games: GAMES.map((id) => ({ id })), words: {} };

/** The games the page offers, in order. */
export const offeredGames = (set: Offline) => set.games.filter((game) => !game.hidden).map((game) => game.id);

export const offlineWordsOf = (set: Offline) => ({
  title: set.words.title?.trim() || offlineWords.title,
  line: set.words.line?.trim() || offlineWords.line,
});

/** Saved settings made whole: the saved order first, then any game added to the site since. */
export function completeOffline(saved: unknown): Offline {
  const copy = (saved && typeof saved === "object" ? saved : {}) as Partial<Offline>;
  const kept: OfflineGame[] = [];
  for (const game of Array.isArray(copy.games) ? copy.games : []) {
    if (!game || !(GAMES as readonly unknown[]).includes(game.id) || kept.some((other) => other.id === game.id)) continue;
    kept.push(game.hidden ? { id: game.id, hidden: true } : { id: game.id });
  }
  const added = GAMES.filter((id) => !kept.some((game) => game.id === id)).map((id) => ({ id }));
  const words: Offline["words"] = {};
  for (const part of ["title", "line"] as const) {
    const own = copy.words?.[part];
    if (typeof own === "string" && own) words[part] = own;
  }
  return { games: [...kept, ...added], words };
}
