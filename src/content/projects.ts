// The projects shown in the Work section, in display order: the first few are the
// ones a visitor sees before "Show all". Gowaak and its game are not here: they have
// their own section (`founder` in site.ts). This list is the content the site is built
// with; the dashboard edits a copy of it (content/store.ts).

import { DEMO_PATH } from "@/lib/demo";

/** How the work came about. Shown as a small tag on the card. */
export const projectLabels = ["Client", "Founder", "In-house", "Volunteer", "Concept", "Outsourced", "Collaboration", "Personal"] as const;
export type ProjectLabel = (typeof projectLabels)[number];

/** The word a card puts before `company`: "At OCTA Studio", "For Hysam Travel". */
export const whoPrefix: Record<ProjectLabel, string> = {
  Client: "For",
  Founder: "At",
  "In-house": "At",
  Volunteer: "For",
  Concept: "For",
  Outsourced: "Via",
  Collaboration: "With",
  Personal: "For",
};

/**
 * The fields the work falls under, in the order the filter tabs show them.
 * A tab appears only once at least one project is in its field.
 */
export const categories: string[] = ["Branding", "Graphic Design", "UI/UX", "Video", "Photography"];

export interface Project {
  id: string;
  title: string;
  /** Which filter tabs the project shows under. It can be in more than one. */
  categories: string[];
  /** Kept in the list but not shown on the site, and not counted. */
  hidden?: boolean;
  /**
   * Starred. In a tab with starred projects, those are the ones a visitor sees first;
   * the rest wait behind "Show all".
   */
  featured?: boolean;
  /** What kind of work it was, in a few words. */
  discipline: string;
  year: number;
  label: ProjectLabel;
  /**
   * Who the work was with, by `label`: the company for in-house work, the client, the
   * organisation volunteered in, the owner's brand. Shown on the card after `whoPrefix`.
   */
  company?: string;
  /**
   * One line on what the work changed: a number, a launch, a reaction. Shown on the card.
   * Only real ones: `sample: true` marks filler that holds the place.
   */
  result?: { text: string; sample?: boolean };
  /** Where the full project is shown: Behance, YouTube, or any other website. */
  source: "behance" | "youtube" | "site";
  href: string;
  /** What the card's button says, for a project on a website. Without it: "View project". */
  action?: string;
  /** Cover image: a file in public/work/ (made from work/ by `npm run work`), or for a
   *  video without one, its own picture on YouTube. */
  cover: string;
  /** Describes the cover for people who cannot see it. */
  coverAlt: string;
}

const cover = (id: string) => `/work/${id}.webp`;
// Behance needs the name after the number: the number alone opens a "page not found".
// A project with an Arabic title has "_" as its name.
const behanceProject = (id: number, slug: string) => `https://www.behance.net/gallery/${id}/${slug}`;
const youtubeVideo = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** A video's own cover, read straight from YouTube: nothing is stored on the site. */
const youtubeCover = (id: string) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;

export const behanceProfile = "https://www.behance.net/fareskarm";
export const youtubeChannel = "https://www.youtube.com/@faresk-32";

export const projects: Project[] = [
  {
    id: "ibtekr-club",
    title: "Ibtekr Club",
    categories: ["Branding", "UI/UX"],
    discipline: "Handmade marketplace · Strategy, identity, website, with Safwat Kamal",
    year: 2026,
    // In-house: the owner is a founding partner. The case covers 2024 to 2026.
    label: "In-house",
    source: "behance",
    href: behanceProject(260494151, "Ibtekr-Club-Handmade-Marketplace"),
    cover: cover("ibtekr-club"),
    coverAlt: "The Ibtekr Club store on a computer and on a phone, on the green of the brand",
  },
  {
    id: "toptalla",
    title: "Toptalla",
    categories: ["UI/UX", "Branding"],
    discipline: "Salon platform · Brand, product, website, as part of the team",
    year: 2025,
    label: "In-house",
    company: "Digital Helpers Club",
    source: "behance",
    href: behanceProject(260492557, "Toptalla-Salon-Management-Platform"),
    cover: cover("toptalla"),
    coverAlt: "The Toptalla booking calendar in Arabic on a laptop and a phone",
  },
  {
    id: "octa-studio",
    title: "OCTA Studio",
    categories: ["Branding"],
    discipline: "Visual identity · Brand applications",
    year: 2026,
    label: "In-house",
    // A placeholder: it shows where a result sits on a card.
    result: { text: "One line on what this work changed goes here.", sample: true },
    source: "behance",
    href: behanceProject(258204589, "OCTA-STUDIO-Visual-Identity-Brand-Applications"),
    cover: cover("octa-studio"),
    coverAlt: "OCTA Studio visual identity",
  },
  {
    id: "mansaf-seliq",
    title: "Mansaf & Seliq",
    categories: ["Branding", "Graphic Design"],
    discipline: "Jordanian restaurant in Kuwait · Identity, menu, social media",
    year: 2023,
    label: "In-house",
    company: "Digital Helpers Club",
    source: "behance",
    href: behanceProject(260538949, "Mansaf-Seliq-Restaurant-Identity-and-Social-Media"),
    cover: cover("mansaf-seliq"),
    coverAlt: "The Mansaf & Seliq logo, a red shemagh with no face, beside a dish of mansaf",
  },
  {
    id: "al-futtaim-technologies",
    title: "Al-Futtaim Technologies",
    categories: ["UI/UX"],
    discipline: "Corporate website · UX and UI, with Safwat Kamal",
    year: 2026,
    // Designed, not live.
    label: "In-house",
    company: "Digital Helpers Club",
    source: "behance",
    href: behanceProject(260504643, "Al-Futtaim-Technologies-Website-Design"),
    cover: cover("al-futtaim-technologies"),
    coverAlt: "First screen of the Al-Futtaim Technologies website design, with the phone menu open beside it",
  },
  // Filmed and edited by the owner.
  {
    id: "dashboard",
    title: "The room behind this site",
    categories: ["UI/UX"],
    discipline: "The dashboard that runs this portfolio · Idea, design, decisions, built with AI's help",
    year: 2026,
    label: "Personal",
    source: "site",
    href: DEMO_PATH,
    action: "Try the dashboard",
    cover: cover("dashboard"),
    coverAlt: "The dashboard of this site, with the colours of the site being edited",
  },
  {
    id: "al-ezba",
    title: "Al-Ezba",
    categories: ["Video"],
    discipline: "Scout festival show · Filming, edit",
    year: 2026,
    label: "Volunteer",
    source: "youtube",
    href: youtubeVideo("M4HQxHPnMLQ"),
    cover: youtubeCover("M4HQxHPnMLQ"),
    coverAlt: "Title card for Al-Ezba: the name in Arabic calligraphy beside a man in a suit with his face blacked out",
  },
  {
    id: "ibtekr-your-dream-is-waiting",
    title: "Your Dream Is Waiting",
    categories: ["Video"],
    discipline: "Music video · Direction, filming, edit",
    year: 2024,
    label: "In-house",
    company: "Ibtekr Club",
    source: "youtube",
    href: youtubeVideo("LVlgFsKrRlY"),
    cover: cover("ibtekr-your-dream-is-waiting"),
    coverAlt: "Still from the Ibtekr Club music video",
  },
  {
    id: "noor",
    title: "Noor",
    categories: ["Graphic Design"],
    discipline: "String art wall for a TV set · Design, production file, making, in a team of six",
    year: 2022,
    label: "Collaboration",
    source: "behance",
    href: behanceProject(260508569, "Noor-String-Art-Wall-for-ON-TV"),
    cover: cover("noor"),
    coverAlt: "Mostafa Hosny on the set of Noor, in front of a wall of Arabic calligraphy made of nails and thread",
  },
  {
    id: "desengin",
    title: "DesEngin",
    categories: ["UI/UX", "Branding"],
    discipline: "Tooling design company · Logo, UX and UI",
    year: 2025,
    label: "Client",
    source: "behance",
    href: behanceProject(260503529, "DesEngin-Logo-and-Website-Design"),
    cover: cover("desengin"),
    coverAlt: "The DesEngin logo beside the first screen of its website",
  },
  // Also shown in the Gowaak section (`founder.product` in site.ts): keep the two in step.
  {
    id: "meen-fel-shella",
    title: "Meen Fel Shella?",
    categories: ["UI/UX"],
    discipline: "Party game · Product design, built with AI",
    year: 2026,
    label: "Founder",
    source: "behance",
    href: behanceProject(258108033, "Meen-Fel-Shella-AI-Powered-Game-Product-Design"),
    cover: cover("meen-fel-shella"),
    coverAlt: "Screens from Meen Fel Shella, a party game in Egyptian Arabic",
  },
  {
    id: "hello-again",
    title: "Hello Again",
    categories: ["Graphic Design"],
    discipline: "Theatre poster · Art direction",
    year: 2026,
    label: "In-house", // made inside OCTA Studio, not freelance
    company: "OCTA Studio",
    source: "behance",
    href: behanceProject(258699377, "_"),
    cover: cover("hello-again"),
    coverAlt: "Banner for the play Hello Again above a theatre entrance",
  },
  {
    id: "law-rovers-website",
    title: "Law Rovers Website",
    categories: ["UI/UX"],
    discipline: "Scout website in Arabic · UX and UI, built by Mohamed Gamal",
    year: 2026,
    label: "Volunteer",
    source: "behance",
    href: behanceProject(260541211, "Law-Rovers-Scout-Website-UIUX-in-Arabic"),
    cover: cover("law-rovers-website"),
    coverAlt: "The Arabic home page of the Law Rovers website on a computer and a phone",
  },
  {
    id: "womens-parliament",
    title: "The Women's Parliament",
    categories: ["Graphic Design"],
    discipline: "Theatre play · All of its publicity: art direction, poster, filming, edit",
    year: 2026,
    label: "Client",
    source: "behance",
    href: behanceProject(251231651, "_"),
    cover: cover("womens-parliament"),
    coverAlt: "Poster for the play The Women's Parliament",
  },
  {
    id: "scout-of-law",
    title: "Scout of Law",
    categories: ["Branding"],
    discipline: "Rebranding",
    year: 2025,
    label: "Volunteer",
    source: "behance",
    href: behanceProject(236659621, "Scout-Of-Law-Rebranding"),
    cover: cover("scout-of-law-flag"),
    coverAlt: "The Scout of Law flag with its new logo, flying in front of the flag of Egypt",
  },
  {
    id: "nasij",
    title: "Nasij",
    categories: ["Branding", "Graphic Design"],
    discipline: "Clothing brand · Identity, T-shirt designs",
    year: 2024,
    label: "Client",
    source: "behance",
    href: behanceProject(260496137, "Nasij-Brand-Identity-and-T-shirt-Designs"),
    cover: cover("nasij"),
    coverAlt: "The Nasij logo beside a white and a black T-shirt with Arabic lettering",
  },
  {
    id: "scouting-festival-45",
    title: "45th Scouting Festival",
    categories: ["Graphic Design", "Branding"],
    discipline: "Event look · Print, social media",
    year: 2025,
    // The festival's logo was supplied; everything after it is the owner's work.
    label: "Volunteer",
    source: "behance",
    href: behanceProject(260500963, "45th-Scout-Festival-Identity-Print-and-Social-Media"),
    cover: cover("scouting-festival-45-scarf"),
    coverAlt: "The maroon festival scarf with its slogan in Arabic and the round badge of the 45th festival",
  },
  {
    id: "muhammed-sabry",
    title: "Muhammed Sabry",
    categories: ["Branding"],
    discipline: "Personal brand",
    year: 2026,
    label: "Client",
    source: "behance",
    href: behanceProject(246953259, "Muhammed-sabry-Personal-Brand"),
    cover: cover("muhammed-sabry"),
    coverAlt: "Muhammed Sabry personal brand",
  },
  {
    id: "digital-helpers-club",
    title: "Digital Helpers Club",
    categories: ["Branding", "Graphic Design"],
    discipline: "Design studio · Logo, motion, catalogue, with Safwat Kamal",
    year: 2023,
    label: "In-house",
    source: "behance",
    href: behanceProject(260539465, "Digital-Helpers-Club-Logo-Motion-and-Catalogue"),
    cover: cover("digital-helpers-club"),
    coverAlt: "The Digital Helpers Club logo: four circles that make an eye, on purple",
  },
  {
    id: "abyat",
    title: "Abyat",
    categories: ["UI/UX"],
    discipline: "Home furnishing store · Navigation and listing, supporting designer",
    year: 2024,
    label: "In-house",
    company: "Digital Helpers Club",
    source: "behance",
    href: behanceProject(260497277, "Abyat-E-commerce-Navigation-and-Product-Listing"),
    cover: cover("abyat"),
    coverAlt: "The mega menu of the Abyat store on a computer and its product list on a phone",
  },
  {
    id: "wearable-creations",
    title: "Wearable Creations",
    categories: ["Graphic Design"],
    discipline: "Apparel design · Print on demand",
    year: 2024,
    // Designed for Designer Wear, which printed, made and shipped them.
    label: "Collaboration",
    source: "behance",
    href: behanceProject(198838775, "Wearable-Creations"),
    cover: cover("wearable-creations-designs"),
    coverAlt: "Three designs from the collection: a cat in glasses, a goose in a suit, and a pair of wings with Arabic lettering",
  },
  {
    id: "hysam-travel",
    title: "Hysam Travel",
    categories: ["Branding", "UI/UX"],
    discipline: "Branding · Website",
    year: 2022,
    // In-house: the work came through Digital Helpers Club, the owner's agency. The name
    // matches the Experience section.
    label: "In-house",
    company: "Digital Helpers Club",
    source: "behance",
    href: behanceProject(166051373, "Hysam-travel-travel-agency"),
    cover: cover("hysam-travel"),
    coverAlt: "Hysam Travel brand and website",
  },
  // Filmed and edited by the owner.
  {
    id: "womens-parliament-play",
    title: "The Women's Parliament: The Play",
    categories: ["Video"],
    discipline: "Theatre play · Filming, edit",
    year: 2026,
    label: "Client",
    source: "youtube",
    href: youtubeVideo("_sn3Ag6-xT8"),
    cover: youtubeCover("_sn3Ag6-xT8"),
    coverAlt: "Title card for the play The Women's Parliament: a stone tablet carved with the name, in front of a temple at sunset",
  },
  {
    id: "slcu-still-here",
    title: "Scout of Law: Still Here",
    categories: ["Video"],
    discipline: "Rebrand launch video · Concept, edit",
    year: 2025,
    label: "Volunteer",
    source: "youtube",
    href: youtubeVideo("7tiiKew_9-M"),
    cover: cover("slcu-still-here"),
    coverAlt: "Two lit tents under a crescent moon, with the scales of justice between them and mountains behind",
  },
  {
    id: "slcu-camp-2024",
    title: "SLCU Camp 2024",
    categories: ["Video"],
    discipline: "Camp promo",
    year: 2024,
    label: "Volunteer",
    source: "youtube",
    href: youtubeVideo("hqUtXcMU8hs"),
    cover: cover("slcu-camp-2024"),
    coverAlt: "Aerial view of tents at the Scout of Law camp",
  },
  {
    id: "child-app",
    hidden: true,
    title: "Child App",
    categories: ["UI/UX"],
    discipline: "Mobile app · UI/UX case study",
    year: 2023,
    label: "Concept",
    source: "behance",
    href: behanceProject(173242583, "Child-App-UI-UX-case-study"),
    cover: cover("child-app"),
    coverAlt: "Two phones showing the Child app, a social app for children",
  },
  {
    id: "scouting-festival-44",
    hidden: true,
    title: "44th Scouting Festival",
    categories: ["Branding", "Graphic Design"],
    discipline: "Event identity · Media lead",
    year: 2024,
    label: "Volunteer",
    source: "behance",
    href: behanceProject(191928011, "44th-32nd-Scouting-Festival-Cairo-University"),
    cover: cover("scouting-festival-44"),
    coverAlt: "Identity for the 44th Scouting Festival at Cairo University",
  },
  {
    id: "book-covers",
    hidden: true,
    title: "Book Covers",
    categories: ["Graphic Design"],
    discipline: "Cover design · Print",
    year: 2024,
    label: "Client",
    source: "behance",
    href: behanceProject(209077947, "Book-Covers-Design"),
    cover: cover("book-covers"),
    coverAlt: "Printed copies of a book on sports psychology",
  },
  // Only videos shot wide: no upright (9:16) ones in this list.
];
