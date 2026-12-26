export interface ToolkitGroup {
  title: string;
  items: string[];
}

// Grouped by the fields the Work section uses.
export const skills: ToolkitGroup[] = [
  {
    title: "Branding & graphics",
    items: ["Visual identity", "Logo design", "Art direction", "Social media design", "Print", "Colour", "Product & merch design"],
  },
  {
    title: "UI/UX",
    items: [
      "User research",
      "Information architecture",
      "Wireframing",
      "Prototyping",
      "Interaction design",
      "Usability testing",
      "Online store setup",
    ],
  },
  {
    title: "Video",
    items: ["Directing", "Screenwriting", "Storyboarding", "Editing", "Colour correction", "Motion graphics"],
  },
  {
    title: "Photography",
    items: ["Product shoots", "Event coverage", "Lighting and composition", "Retouching"],
  },
  {
    title: "Leading the work",
    items: ["Creative direction", "Team leadership", "Campaign planning", "Agile delivery", "Mentoring designers"],
  },
  {
    title: "Directing AI",
    items: [
      "Briefing AI agents",
      "Prompt writing",
      "AI-assisted development",
      "AI image and video",
      "Reviewing and finishing by hand",
    ],
  },
];

export interface Tool {
  name: string;
  /** Address of the tool's logo. Without one, the site draws the name's initials. */
  logo?: string;
}

export interface ToolGroup {
  title: string;
  items: Tool[];
}

/**
 * A logo in public/tools. Most are written by `npm run tools` (scripts/prepare-tools.mjs)
 * from open icon sets. Four are not in those sets and were fetched by hand: capcut and
 * keynote from api.iconify.design (the selfhst and file-icons sets), easyorders from
 * easyorders.eg/brand/mark.svg, magnific from Magnific's own favicon. The script does not
 * touch those four.
 */
const logo = (file: string) => `/tools/${file}.svg`;

// AI first: only the main tools of each group, not every one ever used.
// Groups and tools are plain lists, so the dashboard can add or remove either.
export const tools: ToolGroup[] = [
  {
    title: "AI & agents",
    items: [
      { name: "ChatGPT", logo: logo("chatgpt") },
      { name: "Claude", logo: logo("claude") },
      { name: "Higgsfield", logo: logo("higgsfield") },
      { name: "Magnific", logo: logo("magnific") },
    ],
  },
  {
    title: "Design",
    items: [
      { name: "Photoshop", logo: logo("photoshop") },
      { name: "Illustrator", logo: logo("illustrator") },
      { name: "InDesign", logo: logo("indesign") },
      { name: "Lightroom", logo: logo("lightroom") },
      { name: "Canva", logo: logo("canva") },
    ],
  },
  {
    title: "UI/UX",
    items: [
      { name: "Figma", logo: logo("figma") },
      { name: "Adobe XD", logo: logo("adobe-xd") },
      { name: "Sketch", logo: logo("sketch") },
      { name: "Miro", logo: logo("miro") },
    ],
  },
  {
    title: "Video",
    items: [
      { name: "Premiere Pro", logo: logo("premiere-pro") },
      { name: "After Effects", logo: logo("after-effects") },
      { name: "CapCut", logo: logo("capcut") },
    ],
  },
  {
    title: "Stores",
    items: [
      { name: "Shopify", logo: logo("shopify") },
      { name: "EasyOrders", logo: logo("easyorders") },
    ],
  },
  {
    title: "Planning & presenting",
    items: [
      { name: "Notion", logo: logo("notion") },
      { name: "ClickUp", logo: logo("clickup") },
      { name: "Trello", logo: logo("trello") },
      { name: "Keynote", logo: logo("keynote") },
      { name: "PowerPoint", logo: logo("powerpoint") },
    ],
  },
];

export const toolCount = tools.reduce((sum, group) => sum + group.items.length, 0);
