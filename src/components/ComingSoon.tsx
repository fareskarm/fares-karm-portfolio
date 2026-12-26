import { Suspense, lazy } from "react";
import { COMING_SOON, SOON_WITH_PORTRAIT, type ComingSoonDesign } from "@/content/site-settings";
import { useContent } from "@/content/store";
import { BLUE_CARD } from "@/lib/blueCard";
import { useFitScreen } from "@/lib/fitScreen";
import { Poster, type SoonView } from "./soon/parts";
import "./soon/soon.css";

// The other nine are fetched only when one of them is the page: a site that is open, or one
// that wears the poster, never downloads them.
const Design = lazy(() => import("./soon/designs"));

/**
 * The page that stands in for the site while it is not ready, in the design picked
 * (Settings, "Coming-soon page"). The words, the email, the links and the portrait are the
 * same in all of them; a design only decides how they are staged.
 */
export default function ComingSoon() {
  const { page, site, contact, about } = useContent();
  const { comingSoon } = site;
  const design: ComingSoonDesign = COMING_SOON.includes(comingSoon.design) ? comingSoon.design : "poster";
  const view: SoonView = {
    page,
    kicker: comingSoon.kicker.trim(),
    headline: comingSoon.headline,
    text: comingSoon.text,
    email: comingSoon.showEmail ? contact.email.trim() : "",
    // His links from Contact, as a row of buttons: a visitor who came early still has
    // somewhere to go.
    links: comingSoon.showLinks
      ? contact.links.filter((link) => link.label.trim() && link.href.trim() && !comingSoon.hiddenLinks.includes(link.id))
      : [],
    picture: comingSoon.showPicture && SOON_WITH_PORTRAIT.includes(design) ? comingSoon.picture || about.photo.src : "",
    motto: page.footer.motto,
    lines: comingSoon.lines
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  };

  // One screen, whatever the screen: no design of this page scrolls.
  useFitScreen(JSON.stringify([design, view.kicker, view.headline, view.text, view.email, view.links, view.picture, view.lines]));

  if (design === "poster") return <Poster view={view} />;
  return (
    // Until the design has come, the blue it will most likely stand on.
    <Suspense fallback={<main className="min-h-dvh" style={{ background: BLUE_CARD }} />}>
      <Design design={design} view={view} />
    </Suspense>
  );
}
