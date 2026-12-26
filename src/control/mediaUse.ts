import type { SiteContent } from "@/content/store";
import { s } from "./strings";

interface Place {
  /** How the place is named to the reader: "Projects: Hello Again", "Hero film". */
  name: string;
  /** Everything that place holds, as text, to look an address up in. */
  text: string;
}

/** A list of the draft, one place per item, named by the item's title or name. */
const list = (screen: string, items: object[]): Place[] =>
  items.map((item) => {
    const { title, name } = item as { title?: string; name?: string };
    return { name: `${screen}: ${title || name || "…"}`, text: JSON.stringify(item) };
  });

/**
 * Where on the site a picture is shown. Give it the draft once; the function it returns
 * takes a picture's address and names every place that uses it (none: it is free to go).
 */
export function mediaUse(content: SiteContent) {
  const places = [
    ...list(s.nav.hero.label, content.hero.scenes),
    ...list(s.nav.projects.label, content.work.projects),
    ...list(s.nav.clients.label, content.clients),
    ...list(s.nav.testimonials.label, content.testimonials),
    { name: s.nav.founder.label, text: JSON.stringify(content.founder) },
    { name: s.nav.about.label, text: JSON.stringify(content.about) },
    ...list(s.nav.skills.label, content.toolkit.tools),
    ...list(s.nav.courses.label, content.courses),
    ...list(s.nav.awards.label, content.awards),
    { name: s.nav.identity.label, text: JSON.stringify([content.page.logo, content.page.tab]) },
    // The sections added from the dashboard, each named as it is there.
    ...content.page.sections.flatMap((section) =>
      section.custom ? [{ name: `${s.nav.sections.label}: ${section.custom.name}`, text: JSON.stringify(section.custom) }] : [],
    ),
  ];
  return (url: string) => {
    const address = `"${url}"`;
    return places.filter((place) => place.text.includes(address)).map((place) => place.name);
  };
}
