import { ArrowUpRight, PenLine } from "lucide-react";
import { lookOf, SECTION_LOOKS } from "@/content/looks";
import type { SectionId } from "@/content/page";
import { getPublished } from "@/content/store";
import type { ScreenId } from "../nav";
import { go } from "../route";
import { s } from "../strings";
import ClientLines from "./ClientLines";
import LookWindow from "./LookWindow";

const t = s.sections.look;
const way =
  "inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent";

/** The screen of the Content menu that edits what each section says. */
const contentScreen: Record<SectionId, ScreenId> = {
  work: "projects",
  clients: "clients",
  testimonials: "testimonials",
  gowaak: "founder",
  about: "about",
  experience: "experience",
  skills: "skills",
  courses: "courses",
  awards: "awards",
  contact: "contact",
};

/** The window the pencil of a built-in section opens: the section alone in a box, and its six looks. */
export default function SectionLook({
  id,
  look: saved,
  hidden,
  onChange,
  onClose,
}: {
  id: SectionId;
  /** What the draft holds for this section: nothing while it wears the look it was built with. */
  look?: string;
  hidden?: boolean;
  onChange: (look: string) => void;
  onClose: () => void;
}) {
  return (
    <LookWindow
      kicker={t.kicker}
      title={s.sectionNames[id]}
      note={t.note}
      frameNote={t.frame}
      src={`/?preview&frame=1&only=${id}`}
      looks={SECTION_LOOKS[id]}
      names={s.looks[id]}
      picked={lookOf(id, saved)}
      live={lookOf(id, getPublished().page.sections.find((section) => section.id === id)?.look)}
      warning={hidden ? t.hidden : undefined}
      settings={id === "clients" ? <ClientLines className="mt-4" /> : undefined}
      links={
        <>
          <a href={`/?preview#${id}`} target="fk-preview" className={way}>
            {t.whole}
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
          <button type="button" onClick={() => go(contentScreen[id])} className={way}>
            <PenLine className="size-4" aria-hidden />
            {t.content}
          </button>
        </>
      }
      onChange={onChange}
      onClose={onClose}
    />
  );
}
