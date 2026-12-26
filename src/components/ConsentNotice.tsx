import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight, Cookie } from "lucide-react";
import { isPreview } from "@/content/preview";
import { CONSENT_LOOKS, tracksVisitors, type ConsentLook, type ConsentSettings } from "@/content/site-settings";
import { useContent } from "@/content/store";
import { BLUE_CARD } from "@/lib/blueCard";
import { answerConsent, readConsent } from "@/lib/tracking";

/**
 * The cookie notice: a banner at the page's foot, never a wall over the page. The visitor
 * can keep reading and scrolling with it open. It leans towards the yes without hiding the
 * no, which stays readable and one press away in every look (Tracking tools → Its look). It
 * is shown only when there is something to ask about: a tracking tool that is set.
 *
 * It waits for the opening film to be over. The film is the first thing a visitor sees and
 * keeps its own caption and buttons along the foot of the screen, so the banner comes up
 * once the film has been scrolled past (or skipped), and goes away again if the visitor
 * scrolls back into it. A page without the film shows it a moment after loading.
 *
 * While it is open, <html> carries `data-notice`, which the back-to-top button reads where
 * the two would share the same corner: on a narrow screen, and under the full bar.
 *
 * On a preview page it shows whenever it is switched on, so its look can be judged before
 * any tool is set, and an answer there is not remembered.
 */
export default function ConsentNotice() {
  const { tracking } = useContent().site;
  const preview = isPreview();
  const [answered, setAnswered] = useState(() => !preview && readConsent() !== null);
  // It arrives a moment after the page, once the visitor has seen what the site is.
  const [ready, setReady] = useState(false);
  const [past, setPast] = useState(false);
  const due = tracking.consent.on && !answered && (preview || tracksVisitors(tracking));
  const shown = due && ready && past;
  const look = lookOf(tracking.consent);

  useEffect(() => {
    if (!due) return;
    const timer = window.setTimeout(() => setReady(true), 1400);
    return () => window.clearTimeout(timer);
  }, [due]);

  useEffect(() => {
    if (!due) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      // The same line the back-to-top button uses: the film's foot above the middle of the
      // screen. It is looked up each time, since the film can be hidden from the dashboard.
      const film = document.getElementById("top");
      setPast(film ? film.getBoundingClientRect().bottom < window.innerHeight * 0.5 : true);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [due]);

  useEffect(() => {
    if (!shown) return;
    const root = document.documentElement;
    root.dataset.notice = look === "bar" ? "bar" : "open";
    return () => {
      delete root.dataset.notice;
    };
  }, [shown, look]);

  if (!due) return null;

  const answer = (choice: "yes" | "no") => {
    if (!preview) answerConsent(choice);
    setAnswered(true);
  };

  // Where it stands. On a preview page it stands clear of the "Preview" tag in the corner.
  const place =
    look === "bar"
      ? `inset-x-0 ${preview ? "bottom-12" : "bottom-0"}`
      : `left-1/2 -translate-x-1/2 ${look === "card" ? "w-[min(25rem,calc(100vw-1.5rem))]" : "w-[min(54rem,calc(100vw-1.5rem))]"} ${
          preview ? "bottom-14" : "bottom-3"
        }`;

  return (
    <>
      {look === "spot" && (
        // The page's own colour rises over its lower part, so the banner is what is left to
        // look at. It takes no clicks: the page under it still scrolls and answers.
        <div
          aria-hidden
          className={`pointer-events-none fixed inset-x-0 bottom-0 z-[39] h-[60vh] transition-opacity duration-700 motion-reduce:transition-none ${
            shown ? "opacity-100" : "opacity-0"
          }`}
          style={{ background: "linear-gradient(to top, color-mix(in srgb, var(--bg) 94%, transparent) 12%, transparent)" }}
        />
      )}
      <div
        role="region"
        aria-label="Cookies"
        // "Built live" draws it like the rest of the page, once it is out (LoadBuild.tsx).
        data-built="box"
        data-shown={shown}
        // Hidden means out of the tab order too: `invisible` takes its buttons away from the
        // keyboard.
        className={`fixed z-40 transition-[opacity,translate,visibility] duration-500 motion-reduce:transition-none ${place} ${
          shown ? "visible translate-y-0 opacity-100" : "invisible translate-y-3 opacity-0"
        }`}
      >
        <NoticeBox consent={tracking.consent} onAnswer={answer} />
      </div>
    </>
  );
}

/** The look in use: a saved one this build does not know falls back to the default. */
const lookOf = (consent: ConsentSettings): ConsentLook => (CONSENT_LOOKS.includes(consent.look) ? consent.look : "blue");

/** A line of the colour around the box and its light under it: what lifts it off the page. */
const glow = (colour: string, edge = 38) =>
  `0 0 0 1px color-mix(in srgb, ${colour} ${edge}%, transparent), 0 24px 60px -20px color-mix(in srgb, ${colour} 60%, transparent), 0 18px 40px -18px rgba(0, 0, 0, 0.7)`;

/** A button filled with a colour of the brand, its words in the navy unless told otherwise. */
const filled = (colour: string, ink = "var(--brand-navy)") =>
  ({ "--btn-bg": colour, "--btn-ink": ink, "--btn-line": "transparent" }) as CSSProperties;
// The accent is the colour that reads on the page's background in either look (bright teal
// on dark, deep teal on light), so the background's colour is the one that reads on it.
const tealYes = filled("var(--accent)", "var(--bg)");

// Its fill is denser than the site's glass, so it reads over a photograph.
const dark = "glass bg-bg/96! backdrop-blur-xl";
const pill = "rounded-3xl p-4 sm:rounded-[2rem] sm:py-3 sm:pl-3.5 sm:pr-3";
const tealBadge = "bg-accent/15 text-accent";

interface Look {
  box: string;
  boxStyle?: CSSProperties;
  badge: string;
  title: string;
  text: string;
  /** Added to the yes button: its fill, its size, and what it does to be seen. */
  yes: string;
  yesStyle?: CSSProperties;
  no: string;
  /** An arrow after the yes button's words. */
  arrow?: boolean;
  /** Everything in one centred column, the yes as wide as the box. */
  stacked?: boolean;
}

const looks: Record<ConsentLook, Look> = {
  // A dark pill with a teal edge; the yes is the one filled button.
  pill: {
    box: `${dark} ${pill}`,
    boxStyle: { boxShadow: glow("var(--accent)") },
    badge: tealBadge,
    title: "text-[0.9375rem] text-fg",
    text: "text-muted",
    yes: "btn-solid btn-halo btn-breathe px-6 py-2.5 text-sm",
    no: "text-fg/70 hover:text-fg",
  },
  // The site's blue card: the brightest thing on a dark page. The default.
  blue: {
    box: `border border-white/25 text-white ${pill}`,
    boxStyle: { background: BLUE_CARD, boxShadow: glow("var(--brand-blue)", 0) },
    badge: "bg-white/15 text-white",
    title: "text-[0.9375rem] text-white",
    text: "text-white/80",
    yes: "btn-light btn-halo btn-breathe px-6 py-2.5 text-sm",
    no: "text-white/80 hover:text-white",
  },
  // The yes in the brand's yellow, a ring pulsing out of it.
  yellow: {
    box: `${dark} ${pill}`,
    boxStyle: { boxShadow: glow("var(--brand-yellow)") },
    // Yellow on yellow cannot be read on a light page: there the cookie is drawn in the navy.
    badge:
      "bg-[color-mix(in_srgb,var(--brand-yellow)_45%,transparent)] text-[var(--brand-navy)] dark:bg-[color-mix(in_srgb,var(--brand-yellow)_18%,transparent)] dark:text-[var(--brand-yellow)]",
    title: "text-[0.9375rem] text-fg",
    text: "text-muted",
    yes: "btn-halo px-6 py-2.5 text-sm",
    yesStyle: filled("var(--brand-yellow)"),
    no: "text-fg/70 hover:text-fg",
  },
  // A taller card: big title, the yes as wide as the card.
  card: {
    box: `${dark} rounded-3xl p-6 sm:p-7`,
    boxStyle: { boxShadow: glow("var(--accent)") },
    badge: `${tealBadge} size-14! [&_svg]:size-7`,
    title: "text-xl font-extrabold tracking-tight text-fg",
    text: "text-sm! text-muted",
    yes: "btn-solid w-full py-3 text-base",
    no: "text-fg/70 hover:text-fg",
    stacked: true,
  },
  // Edge to edge, a teal line on top, a large teal yes with an arrow.
  bar: {
    box: "border-t-2 border-accent bg-bg/97 px-4 py-4 backdrop-blur-xl sm:px-8",
    boxStyle: { boxShadow: "0 -18px 50px -22px rgba(0, 0, 0, 0.8)" },
    badge: tealBadge,
    title: "text-base text-fg",
    text: "text-muted",
    yes: "px-8 py-3 text-[0.9375rem]",
    yesStyle: tealYes,
    no: "text-fg/70 hover:text-fg",
    arrow: true,
  },
  // The page fades behind it; the teal yes glows and breathes. The pill and the blue card
  // carry the same ring and breath.
  spot: {
    box: `${dark} rounded-3xl p-5 sm:rounded-[2.25rem] sm:py-4 sm:pl-5 sm:pr-4`,
    boxStyle: { boxShadow: glow("var(--accent)", 75) },
    badge: `${tealBadge} sm:size-12!`,
    title: "text-base font-extrabold text-fg sm:text-lg",
    text: "text-muted",
    yes: "btn-halo btn-breathe px-7 py-3 text-[0.9375rem]",
    yesStyle: tealYes,
    no: "text-fg/70 hover:text-fg",
  },
};

/**
 * The banner itself, in the look that is set, without a place on the screen: the site
 * stands it at the page's foot, and the dashboard shows it as a sample. A cookie in a
 * round badge and a bold title say what it is before a word of it is read. The streak of
 * light that crosses a button under the mouse crosses the yes by itself every few seconds
 * (index.css, ".btn-beckon"); the no is plain text beside it. Without `onAnswer` it is a
 * picture of itself.
 */
export function NoticeBox({ consent, onAnswer }: { consent: ConsentSettings; onAnswer?: (choice: "yes" | "no") => void }) {
  const look = looks[lookOf(consent)];
  const still = onAnswer ? undefined : -1;
  return (
    <div className={look.box} style={look.boxStyle}>
      <div
        className={
          look.stacked
            ? "flex flex-col items-center gap-5 text-center"
            : "mx-auto flex max-w-6xl flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-5"
        }
      >
        <div className={`flex min-w-0 flex-1 items-center gap-3.5 ${look.stacked ? "flex-col" : ""}`}>
          <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full [&_svg]:size-5 ${look.badge}`}>
            <Cookie />
          </span>
          <div className="min-w-0">
            {consent.title && <p className={`font-bold leading-tight ${look.title}`}>{consent.title}</p>}
            <p className={`mt-1 text-[0.8125rem] leading-snug ${look.text}`}>{consent.text}</p>
          </div>
        </div>
        <div className={`flex shrink-0 items-center gap-1 ${look.stacked ? "w-full flex-col" : ""}`}>
          <button
            type="button"
            tabIndex={still}
            onClick={() => onAnswer?.("yes")}
            style={look.yesStyle}
            className={`btn btn-beckon inline-flex flex-1 items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap ${look.yes}`}
          >
            {consent.accept}
            {look.arrow && <ArrowRight className="size-4" aria-hidden />}
          </button>
          <button
            type="button"
            tabIndex={still}
            onClick={() => onAnswer?.("no")}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold whitespace-nowrap underline-offset-4 outline-offset-2 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-accent ${look.no}`}
          >
            {consent.decline}
          </button>
        </div>
      </div>
    </div>
  );
}
