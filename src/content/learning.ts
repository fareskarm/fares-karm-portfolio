export interface Award {
  /** Kept in the list but not shown on the site. */
  hidden?: boolean;
  title: string;
  issuer: string;
  year: string;
  /** Made-up filler. The site marks it "Sample" so it cannot pass for a real award. */
  sample?: boolean;
}

export interface Course {
  /** Kept in the list but not shown on the site, and not counted. */
  hidden?: boolean;
  /** Starred. If any course is, the starred ones show and the rest wait behind "See all". */
  featured?: boolean;
  title: string;
  provider: string;
  date: string;
  /** What the course covered, as a short line. */
  topics?: string;
}

// Newest first. The two of 2024 were given to a website made by a team, so they are written
// as team credits, and the four CSS Awards share one line. With an empty list the section
// does not show at all.
const TEAM_CREDIT = "team credit, Safwat Kamal's portfolio";

export const awards: Award[] = [
  { title: "Best Team Leader", issuer: "Ibtekr Club", year: "2025" },
  { title: "Web Design Star Award", issuer: `CSS Winners · ${TEAM_CREDIT}`, year: "2024" },
  {
    title: "UX, UI, Innovation and Special Kudos awards",
    issuer: `CSS Awards · ${TEAM_CREDIT}`,
    year: "2024",
  },
  { title: "Ideal Trainer", issuer: "Cairo University Law Rovers camp", year: "2023" },
  { title: "Best Designer of the Month", issuer: "Digital Helpers Club", year: "2022" },
  { title: "Best Project: Timeline", issuer: "Egyptian Sea Scouts", year: "2020" },
];

// Newest first, and short on purpose. The ones with no school behind them say "Self-taught".
export const courses: Course[] = [
  {
    title: "Nmkkn AI Hackathon",
    provider: "Nmkkn Academy",
    date: "Nov 2026",
    topics: "A week building a real product with AI, in a team: Meen Fel Shella, Gowaak's party game",
  },
  {
    title: "UI/UX Design Basics",
    provider: "Yanfaa",
    date: "Mar 2024",
    topics: "User research, wireframing and prototyping, visual design",
  },
  { title: "Social Media Design", provider: "Yanfaa", date: "Aug 2023", topics: "A track of 6 courses" },
  { title: "How Do You Present Your Work?", provider: "Yanfaa", date: "Jul 2023" },
  { title: "Logo Design", provider: "Yanfaa", date: "May 2023", topics: "A track of 6 courses" },
  {
    title: "Digital Design",
    provider: "Self-taught",
    date: "Mar 2022",
    topics: "Design principles, UI and UX, web design",
  },
  {
    title: "Video Editing",
    provider: "Egyptian Sea Scouts",
    date: "Jun 2021",
    topics: "Editing, audio, motion graphics, exporting",
  },
  {
    title: "Photography",
    provider: "Cairo University",
    date: "Mar 2019",
    topics: "Camera basics, composition, lighting, exposure",
  },
  {
    title: "Graphic Design",
    provider: "Self-taught",
    date: "Feb 2018",
    topics: "Design principles, branding and identity, print",
  },
];
