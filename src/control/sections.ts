// The page's sections as the dashboard names them.

import { isBuiltInSection, type PageSection } from "@/content/page";
import { s } from "./strings";

/** What a section is called: its built-in name, or the name an added one was given. */
export const sectionName = (section: PageSection) =>
  section.custom
    ? section.custom.name.trim() || s.sections.kinds[section.custom.kind].name
    : isBuiltInSection(section.id)
      ? s.sectionNames[section.id]
      : section.id;

/** The sections as places a link can lead to: "#work" and its name. */
export const sectionChoices = (sections: PageSection[]) =>
  sections.map((section) => ({ value: `#${section.id}`, label: sectionName(section) }));
