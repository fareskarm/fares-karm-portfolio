// What the site is to the outside: how Google and a shared link show it, the tools that
// watch its visitors, and the page that stands in for it while it is not ready. Kept in
// the content document, so each of these is drafted, previewed and published like a text.

/** How Google and a shared link show the site. */
export interface ShareSettings {
  /** The grey lines under the title in a Google result. About 150 characters show. */
  description: string;
  /** The card a link shows on WhatsApp, LinkedIn, Facebook and X. Empty title: the tab's title. */
  title: string;
  text: string;
  /** The card's picture, 1200 × 630. Empty: the built-in one (public/og.jpg). */
  image: string;
  imageAlt: string;
  /** The site's own address ("https://fareskarm.com"), which a shared card needs in full. Empty until there is one. */
  address: string;
  /** Asks search engines to leave the site out of their results. */
  hideFromSearch: boolean;
  /** The code Google Search Console gives to prove the site is his (the `content` of its meta tag). */
  googleCode: string;
}

/** The cookie notice a visitor answers before any tracking tool is loaded. */
/** The looks the cookie banner can wear (components/ConsentNotice.tsx draws them). */
export const CONSENT_LOOKS = ["pill", "blue", "yellow", "card", "bar", "spot"] as const;
export type ConsentLook = (typeof CONSENT_LOOKS)[number];

export interface ConsentSettings {
  on: boolean;
  look: ConsentLook;
  /** The bold line that says what the banner is about. */
  title: string;
  text: string;
  accept: string;
  decline: string;
}

export interface TrackingSettings {
  /** Google Analytics 4: "G-XXXXXXXXXX". */
  ga4: string;
  /** Google Tag Manager: "GTM-XXXXXXX". */
  gtm: string;
  /** Microsoft Clarity: the project's id. */
  clarity: string;
  /** Meta (Facebook) Pixel: digits. */
  metaPixel: string;
  /** TikTok Pixel: its id. */
  tiktokPixel: string;
  /** His own code, added to the end of the page's head. */
  code: string;
  consent: ConsentSettings;
  /** The site's own visit counter, which the Analytics screen reads. It keeps no cookie. */
  counter: boolean;
  /** How many days of visits are kept: 90 at most. */
  keepDays: number;
}

/**
 * The designs the coming-soon page can wear, to pick one from (components/soon draws them).
 */
export const COMING_SOON = ["poster", "circle", "tape", "type", "spotlight", "artboard", "blueprint", "stuck", "sign", "knight"] as const;
export type ComingSoonDesign = (typeof COMING_SOON)[number];
/** The designs that have a place for his portrait. */
export const SOON_WITH_PORTRAIT: readonly ComingSoonDesign[] = ["poster", "circle", "tape", "spotlight"];

/** The page that stands in for the site while it is not ready. */
export interface ComingSoonSettings {
  on: boolean;
  design: ComingSoonDesign;
  /** The small line over the headline. Some designs repeat it large (the tape, the sign). */
  kicker: string;
  headline: string;
  text: string;
  /** Shows the contact email under the text. */
  showEmail: boolean;
  /** Shows the links set in Contact (Behance, LinkedIn, Linktree...) as a row of buttons. */
  showLinks: boolean;
  /** The ids of the Contact links left off this page. A link added later shows until it is listed here. */
  hiddenLinks: string[];
  /** Shows his portrait beside the words. */
  showPicture: boolean;
  /** A cut-out of his own for this page. Empty: the About portrait. */
  picture: string;
  /** "Stuck at 99%": what is taking so long, one reason to a line. */
  lines: string;
}

/**
 * How the sign-in page is laid out. "poster": the motto large with the portrait in front of
 * it. "frame": the portrait in a glass card. "circle": the portrait rising out of a disc,
 * everything centred. "wide": the blue over the whole page, the form in a card on it.
 * "peek": the form in the middle of the blue, the portrait looking over the top of it.
 * "pass": the form as a staff pass on a lanyard. "tape": a dark page under a yellow tape,
 * the portrait's head just over the tape. "stage": a dark page and one light from above.
 * "mark": the form first, and the logo very large behind the portrait. "guard": the knight
 * standing at the foot of the panel.
 */
export const SIGN_IN_LAYOUTS = ["poster", "frame", "circle", "wide", "peek", "pass", "tape", "stage", "mark", "guard"] as const;
export type SignInLayout = (typeof SIGN_IN_LAYOUTS)[number];
/** The layouts that have a place for his portrait ("guard" has the knight in it). */
export const SIGN_IN_WITH_PORTRAIT: readonly SignInLayout[] = SIGN_IN_LAYOUTS.filter((layout) => layout !== "guard");

/** The dashboard's sign-in page. */
export interface SignInSettings {
  layout: SignInLayout;
  /** Shows his portrait on the blue panel. */
  showPicture: boolean;
  /** A cut-out of his own for this page. Empty: the About portrait. */
  picture: string;
}

export interface SiteSettings {
  share: ShareSettings;
  tracking: TrackingSettings;
  comingSoon: ComingSoonSettings;
  signIn: SignInSettings;
}

export const KEEP_DAYS = [30, 60, 90] as const;

export const builtInSite: SiteSettings = {
  // The same words index.html carries.
  share: {
    description:
      "Fares Karm is a senior multidisciplinary designer in Egypt working across branding, UI/UX, graphics and video.",
    title: "",
    text: "Branding, UI/UX, graphics and video, from the first sketch to the launch campaign. Based in Giza, Egypt.",
    image: "",
    imageAlt: "Fares Karm, Senior Multidisciplinary Designer. Be Different.",
    address: "",
    hideFromSearch: false,
    googleCode: "",
  },
  tracking: {
    ga4: "",
    gtm: "",
    clarity: "",
    metaPixel: "",
    tiktokPixel: "",
    code: "",
    consent: {
      on: true,
      look: "blue",
      title: "This site uses cookies",
      text: "Only to see what visitors look at, so the site keeps getting better. Nothing is sold or shared.",
      accept: "Accept cookies",
      decline: "No thanks",
    },
    counter: true,
    keepDays: 90,
  },
  comingSoon: {
    on: false,
    design: "poster",
    kicker: "Coming soon",
    headline: "Something different is on its way.",
    text: "The new site is being finished. Come back soon.",
    showEmail: true,
    showLinks: true,
    hiddenLinks: [],
    showPicture: true,
    picture: "",
    lines: [
      "Moving the logo two pixels to the left",
      "Moving it back",
      "Choosing between two blues nobody can tell apart",
      "Exporting final_final_v7",
      "Kerning one last headline",
      "The last 1% takes 90% of the time",
    ].join("\n"),
  },
  signIn: { layout: "wide", showPicture: true, picture: "" },
};

/** What each tool's id looks like, for the dashboard to check one as it is typed. */
export const TOOL_IDS = {
  ga4: /^G-[A-Z0-9]{6,14}$/,
  gtm: /^GTM-[A-Z0-9]{5,10}$/,
  clarity: /^[a-z0-9]{8,14}$/,
  metaPixel: /^\d{10,18}$/,
  tiktokPixel: /^[A-Z0-9]{16,24}$/,
} as const;
export type ToolId = keyof typeof TOOL_IDS;
export const TOOLS = Object.keys(TOOL_IDS) as ToolId[];

/** The tools that are set, and set right: only these are ever loaded. */
export const toolsInUse = (tracking: TrackingSettings) =>
  TOOLS.filter((tool) => TOOL_IDS[tool].test(tracking[tool].trim()));

/** Whether anything here would be loaded for a visitor who accepts. */
export const tracksVisitors = (tracking: TrackingSettings) => toolsInUse(tracking).length > 0 || tracking.code.trim() !== "";
