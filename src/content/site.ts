// The built-in text of the page sections. The dashboard edits a copy of it, and the site
// shows the published copy where there is one (content/store.ts).

// In the order of the page. Experience and Skills are what a recruiter looks for first.
// Under 768px the header folds these into a menu.
export const nav = [
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
];

/** The brand the owner founded, with the product that lives under it. */
export const founder = {
  kicker: "Founder",
  headline: "Gowaak. The brand I founded and lead creatively.",
  nameArabic: "جواك — من غير فلتر",
  // One paragraph on purpose, to keep the section short.
  text: "Gowaak means “inside you”, and its line is “no filter”: an Egyptian brand of everyday things printed on demand, with designs that say what you actually think. The idea, the name, the identity, the product designs and the content come from me, and my partner Mohamed Hesham handles operations and development.",
  roles: ["Concept", "Brand identity", "Product design", "Content"],
  cover: "/work/gowaak.webp",
  coverAlt: "The Gowaak logo",
  links: [
    { label: "Visit gowaak.com", href: "https://www.gowaak.com/" },
    { label: "Brand on Behance", href: "https://www.behance.net/gallery/222597357/-GOWAAK" },
  ],
  product: {
    tag: "A Gowaak product",
    title: "Meen Fel Shella?",
    titleArabic: "مين في الشلة؟",
    text: "A party game in Egyptian Arabic, “who in the group…?”: questions, votes and a lot of laughing, in the browser, on one phone passed around or on everyone's own.",
    facts: ["1 to 12 players", "No account needed", "Branding, UI/UX and game design", "Built with AI-assisted development"],
    cover: "/work/meen-fel-shella.webp",
    coverAlt: "Screens and characters from the Meen Fel Shella game",
    links: [
      { label: "Play the game", href: "https://game.gowaak.com/" },
      { label: "Case study on Behance", href: "https://www.behance.net/gallery/258108033/Meen-Fel-Shella-AI-Powered-Game-Product-Design" },
    ],
  },
};

export const contact = {
  kicker: "Contact",
  // The headline in two parts: the question ends its line, the answer starts a new one.
  question: "Got something worth showing?",
  answer: "Let's make it different.",
  // What the owner is available for, as short chips rather than one long sentence.
  openTo: ["Freelance, short or long term", "Full-time or part-time roles", "Remote or on-site"],
  place: "Based in Giza, Egypt",
  /** The address to publish. Empty: the section leads with LinkedIn instead. */
  email: "abdelkadera.dh@gmail.com",
  // Shown under the email: the address and LinkedIn carry another name than the site does,
  // so it is explained once, plainly.
  nameNote: "Fares Karm is the name I work under. My legal name is Abdelkader Ali, which is why you will see it on my email and LinkedIn.",
  /** The CV to download: a PDF in public/, for example "/Fares-Karm-CV.pdf". */
  cv: "",
  /**
   * While the email or the CV is empty, show where it will sit, marked "Sample" and not
   * clickable. Set to false to leave the place out instead.
   */
  holdPlaces: true,
  /** Optional. Digits only with the country code, for example 201001234567. Empty hides the button. */
  whatsapp: "",
  linkedin: "https://www.linkedin.com/in/abdelkaderali",
  links: [
    { label: "Behance", href: "https://www.behance.net/fareskarm" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/abdelkaderali" },
    { label: "GitHub", href: "https://github.com/fareskarm" },
    { label: "YouTube", href: "https://www.youtube.com/@faresk-32" },
    { label: "Instagram", href: "https://www.instagram.com/fares_k23/" },
    { label: "e3mel", href: "https://e3mel.com/creator/fars.krm?src=cr_bio" },
    { label: "Linktree", href: "https://linktr.ee/Fares_karm" },
  ],
};

export const about = {
  kicker: "About",
  headline: "I make good work look like what it is worth.",
  paragraphs: [
    "I'm Fares Karm, a senior multidisciplinary designer, born in Aswan and based in Giza, Egypt. I studied law at Cairo University, and learned design there by doing: in the scout media team, one small team made every poster, photo and video. It turned out to be what I was good at, so I stayed.",
    "Today I take a project from the first sketch to the launch campaign, across branding, UI/UX, graphics and video, without it changing hands. I work in Arabic and English.",
    "AI works for me as a fast assistant; the ideas and the decisions stay mine. That is how I designed and built Meen Fel Shella, my party game.",
  ],
  // The year of the first design course. "Years in design" is counted from it, so it goes up
  // by itself every January. The other numbers are counted from the site's own lists
  // (projects, brands, tools).
  careerStartYear: 2018,
  // Under the name on the portrait.
  place: "Aswan-born · Giza, Egypt",
  // The portrait beside the text. It must be a cut-out with a transparent background,
  // cropped flat along the bottom: see about/Portrait.tsx.
  photo: {
    src: "/about/fares.webp",
    alt: "Fares Karm with his arms crossed, in a purple hoodie with his logo on the pocket",
  },
};

/**
 * Background music, switched on and off from the header.
 *
 * With `src` empty the site plays its built-in theme, which is written as code in
 * lib/ambient.ts and costs no download. To use another track: put the file in public/
 * and name it here (for example "/audio/theme.mp3"): an MP3 of a minute or two that loops
 * cleanly, kept small, and licensed for use on the site.
 */
export const music = {
  /** false: no music and no switch in the header. */
  on: true,
  src: "",
  /** Shown as the switch's tooltip. Optional. */
  title: "",
  /** 0 to 1. Background music should stay well under half. */
  volume: 0.3,
};
