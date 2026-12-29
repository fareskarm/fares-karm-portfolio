// The site's characters: small animated colleagues, one of whom keeps the visitor company.
// They come in at the end of the opening film and live along the foot of the screen
// (components/friends). This file is what the dashboard sets about them: which one shows,
// and what each of them says.

export const FRIENDS = ["worm", "horse", "client", "pen", "hood", "chameleon", "clapper", "camera"] as const;
export type FriendId = (typeof FRIENDS)[number];

/** When a character says something. The first is said on coming in, the next ones on reaching a section. */
export const FRIEND_LINES = ["hello", "work", "about", "skills", "awards", "contact", "poke", "cross", "thrown", "wake", "bigger", "trick"] as const;
export type FriendLine = (typeof FRIEND_LINES)[number];
export type FriendLines = Record<FriendLine, string>;

export interface FriendSettings {
  /** false: nobody lives on the site. */
  on: boolean;
  who: FriendId;
  /** It says its lines in a bubble. Without this it has no words at all. */
  talks: boolean;
  /** Only the lines he changed. An empty one is not said. */
  lines: Partial<Record<FriendId, Partial<FriendLines>>>;
}

export const FRIEND_WORDS: Record<FriendId, FriendLines> = {
  worm: {
    hello: "Relax. I'm still the logo.",
    work: "I went over every one of these. By the inch.",
    about: "He's the tall one. I'm the brand.",
    skills: "I know one tool: crawling. He has the rest.",
    awards: "He won. I held the logo up.",
    contact: "Write to him. I'd do it, but no thumbs.",
    poke: "Hehe. That's my kerning.",
    cross: "Now I'm a straight line. Happy?",
    thrown: "That was not in the brand guidelines.",
    wake: "Not asleep! Just a very thin line.",
    bigger: "And THAT is why it stays small.",
    trick: "See? Same shape. Better shape.",
  },
  horse: {
    hello: "Meant to do that.",
    work: "I ran past all of these. Slow down for once.",
    about: "My knight. He designs, I do the running.",
    skills: "Mine is running. It's not on the list. Rude.",
    awards: "Second place is just first place, but slower.",
    contact: "Write him. I'll deliver it at full gallop.",
    poke: "Neigh. Professionally.",
    cross: "I'm a war horse, not a button.",
    thrown: "Horses land on their feet. Mostly.",
    wake: "I was guarding! With my eyes shut!",
    bigger: "Easy! I scare at loud logos.",
    trick: "A carrot. Finally, a proper budget.",
  },
  client: {
    hello: "Better.",
    work: "Love it. Change everything.",
    about: "Can he look more premium?",
    skills: "Can he do all of it by Thursday?",
    awards: "Nice. Can the cup be bigger?",
    contact: "Quick call? It's only five minutes.",
    poke: "Don't click the client.",
    cross: "I'll need a revised version of that click.",
    thrown: "Back! With notes.",
    wake: "I was reviewing. In depth.",
    bigger: "Perfect. Now try it smaller.",
    trick: "Approved?! I had nine more rounds.",
  },
  pen: {
    hello: "One stroke. No undo.",
    work: "I see a stray anchor point. I can't unsee it.",
    about: "Good curves. Very few points.",
    skills: "I'm the first one on that list. Check.",
    awards: "Lovely cup. Who drew that handle?",
    contact: "Sign here. I brought myself.",
    poke: "Careful, I'm a vector.",
    cross: "You just moved me half a pixel.",
    thrown: "That arc was perfect, though.",
    wake: "I was easing in. And out.",
    bigger: "Still sharp. That's vectors for you.",
    trick: "Your turn. I won't judge. Much.",
  },
  hood: {
    hello: "Seven scenes. I carried the lights.",
    work: "2px off. I didn't sleep.",
    about: "Same hoodie. Smaller budget.",
    skills: "I know all of these. Don't test me.",
    awards: "It's heavier than it looks. So is he.",
    contact: "He replies. I just carry the mail.",
    poke: "Hey! Not the hood.",
    cross: "I'm not home.",
    thrown: "I'm fine. The hoodie took it.",
    wake: "I'm working! Look how I'm working!",
    bigger: "The client was warned.",
    trick: "This move is not in the portfolio.",
  },
  chameleon: {
    hello: "You didn't see me. Good design.",
    work: "One eye on the work, one eye on you.",
    about: "Purple hoodie. Bold. I can do that too.",
    skills: "Colour matching. I'm a natural.",
    awards: "Gold isn't my colour. Hold on. Now it is.",
    contact: "Go on, write. I'll pretend I'm not here.",
    poke: "You found me. Again.",
    cross: "This is my angry teal.",
    thrown: "I turned sky blue on the way down.",
    wake: "I was blending in. With the floor.",
    bigger: "I turned white. It's called contrast.",
    trick: "RGB, CMYK, oh no.",
  },
  clapper: {
    hello: "Scene eight. The good one.",
    work: "Quiet on set. The work is rolling.",
    about: "The director. He does his own stunts.",
    skills: "Lights, camera, Illustrator.",
    awards: "I'd like to thank the academy. And the hinge.",
    contact: "And now you call him. Action!",
    poke: "Cut!",
    cross: "I'm walking off this set.",
    thrown: "Take 47. Less throwing.",
    wake: "Rolling! We're rolling!",
    bigger: "Cut! Nobody said explosion.",
    trick: "Aaand action!",
  },
  camera: {
    hello: "Got it. You blinked.",
    work: "Every one of these has a good side.",
    about: "He never blinks. Professional.",
    skills: "Focus is a skill. Ask my lens.",
    awards: "Say trophy!",
    contact: "Send him a message. I'll get the reaction shot.",
    poke: "You're touching the lens.",
    cross: "Battery low. Patience lower.",
    thrown: "Motion blur. It's a style.",
    wake: "I was on a long exposure.",
    bigger: "Too close! Too close!",
    trick: "Your best angle: top left.",
  },
};

export const builtInFriend: FriendSettings = { on: true, who: "worm", talks: false, lines: {} };

/** Saved settings made whole. */
export function completeFriend(saved: unknown): FriendSettings {
  const copy = (saved && typeof saved === "object" ? saved : {}) as Partial<FriendSettings>;
  const lines: FriendSettings["lines"] = {};
  for (const id of FRIENDS) {
    const own = copy.lines?.[id];
    if (!own || typeof own !== "object") continue;
    const kept = Object.fromEntries(FRIEND_LINES.filter((key) => typeof own[key] === "string").map((key) => [key, own[key]]));
    if (Object.keys(kept).length) lines[id] = kept;
  }
  return {
    on: typeof copy.on === "boolean" ? copy.on : builtInFriend.on,
    who: (FRIENDS as readonly unknown[]).includes(copy.who) ? (copy.who as FriendId) : builtInFriend.who,
    talks: typeof copy.talks === "boolean" ? copy.talks : builtInFriend.talks,
    lines,
  };
}

export const linesOf = (settings: FriendSettings, id: FriendId): FriendLines => ({ ...FRIEND_WORDS[id], ...settings.lines[id] });
