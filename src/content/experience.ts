// The career on one time axis. Several of these ran side by side, so each role
// carries real dates and the site draws the overlap, instead of a list that hides it.

export type TrackId = "education" | "scouting" | "studios";

export const tracks: { id: TrackId; label: string }[] = [
  { id: "education", label: "Education" },
  { id: "scouting", label: "Volunteer scouting" },
  { id: "studios", label: "Work" },
];

/** A tab over the roles. The dashboard adds, names, orders and deletes them. */
export interface RoleTab {
  id: string;
  label: string;
}

export const roleTabs: RoleTab[] = [
  { id: "full-time", label: "Full-time" },
  { id: "part-time", label: "Part-time" },
  { id: "freelance", label: "Freelance" },
  { id: "volunteer", label: "Volunteer" },
  { id: "education", label: "Education" },
];

/** A scouting festival on the Cairo University ring. */
export interface Mark {
  year: number;
  /** The festival's number. */
  label: string;
  kind: "led" | "supervised";
}

export interface Role {
  title: string;
  org: string;
  track: TrackId;
  /** The ids of the tabs it is under. Under none, it shows only in "All". */
  tabs?: string[];
  /** "2019" or "2019-01". */
  start: string;
  /** Same format. Left out while the role is still running. */
  end?: string;
  /** Not ended, but on hold since this date. The period reads "Paused". */
  pausedFrom?: string;
  /** How the role grew, in order. The last one is where it stands today. */
  steps?: string[];
  note: string;
  marks?: Mark[];
  /** A page where this role can be seen, or where he can be hired through it. */
  link?: { label: string; href: string };
}

export const roles: Role[] = [
  {
    title: "Bachelor of Laws",
    org: "Cairo University",
    track: "education",
    tabs: ["education"],
    start: "2017-09",
    end: "2021-06",
    note: "Law on paper. The scouting, and the design, started here.",
  },
  {
    title: "Media Advisor",
    org: "Scout of Law · Faculty of Law rovers, Cairo University",
    track: "scouting",
    tabs: ["volunteer"],
    start: "2017",
    steps: ["Trainee", "Leader", "Media advisor"],
    note: "Started as a trainee, learned to design in the media committee, and went through every rank of the clan up to media advisor, the role I hold today.",
  },
  {
    title: "Media Team Leader",
    org: "Cairo University scout media team",
    track: "scouting",
    tabs: ["volunteer"],
    start: "2019-01",
    marks: [
      { year: 2022, label: "42", kind: "led" },
      { year: 2023, label: "43", kind: "supervised" },
      { year: 2024, label: "44", kind: "led" },
      { year: 2025, label: "45", kind: "led" },
      { year: 2026, label: "46", kind: "supervised" },
    ],
    note: "Led the media for the 42nd and 44th Scouting Festivals, was deputy lead and designer of the 45th, and supervised the 43rd and 46th: identity, content, coverage and press.",
  },
  {
    title: "Media Commissioner",
    org: "Giza Sea Scout Association",
    track: "scouting",
    tabs: ["volunteer"],
    start: "2020",
    end: "2022",
    note: "Design, photography and video for the association's events and channels.",
  },
  {
    title: "Member · Design & Media",
    org: "Egyptian Sea Scouts",
    track: "scouting",
    tabs: ["volunteer"],
    start: "2020",
    note: "Visual identity, event coverage and social content.",
  },
  {
    title: "Video Editor & Photographer",
    org: "Campfire",
    track: "studios",
    tabs: ["part-time"],
    // The dates are those of the media part.
    start: "2021-07",
    end: "2021-08",
    steps: ["Trip team leader", "Video editor & photographer"],
    note: "I was leading teams on their trips. When the owners found out I could edit and shoot, they gave me the chance: about two months of video editing, photography and filming.",
  },
  {
    title: "Senior Digital Designer & Partner",
    org: "Digital Helpers Club",
    track: "studios",
    tabs: ["full-time"],
    start: "2022-04",
    pausedFrom: "2024", // the year Ibtekr Club started
    note: "Websites, brand identities and campaigns for client businesses. On hold as a company since 2024; Safwat Kamal and I still deliver projects under its name.",
  },
  {
    title: "Product Designer",
    org: "Designer Wear",
    track: "studios",
    tabs: ["freelance"],
    start: "2023",
    end: "2024",
    note: "Designed the products, mostly T-shirts. They printed, made and shipped them. The project closed in 2024.",
    link: { label: "The designs on Behance", href: "https://www.behance.net/gallery/198838775/Wearable-Creations" },
  },
  {
    title: "Founding Partner & Design Team Lead",
    org: "Ibtekr Club",
    track: "studios",
    tabs: ["full-time"],
    start: "2024",
    note: "Photography, identity and marketing for handmade makers.",
  },
  {
    title: "Founder & Creative Lead",
    org: "Gowaak",
    track: "studios",
    tabs: ["part-time"],
    start: "2025",
    note: "The brand I founded and lead creatively: the idea, the identity, the product designs and the content. It sells printed everyday products and runs the party game Meen Fel Shella.",
    link: { label: "Visit gowaak.com", href: "https://www.gowaak.com/" },
  },
  {
    title: "Multidisciplinary Designer",
    org: "OCTA Studio",
    track: "studios",
    tabs: ["part-time"],
    start: "2026",
    note: "Everything creative the studio needs, whatever the job: from its own identity and brand applications to theatre posters and art direction.",
  },
  {
    title: "Freelance Designer",
    org: "Direct clients and e3mel",
    track: "studios",
    tabs: ["freelance"],
    start: "2024", // the first direct client; e3mel came in 2026
    note: "Branding, graphics, UI/UX and video for direct clients, and since 2026 through e3mel, an Egyptian marketplace where clients post a job and makers send their offers.",
    link: { label: "Hire me on e3mel", href: "https://e3mel.com/creator/fars.krm?src=cr_bio" },
  },
];
