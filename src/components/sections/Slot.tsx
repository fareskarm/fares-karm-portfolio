import { Suspense, lazy, type ComponentType } from "react";
import About from "@/components/sections/About";
import Awards from "@/components/sections/Awards";
import Clients from "@/components/sections/Clients";
import Contact from "@/components/sections/Contact";
import Courses from "@/components/sections/Courses";
import Experience from "@/components/sections/Experience";
import Founder from "@/components/sections/Founder";
import Testimonials from "@/components/sections/Testimonials";
import Toolkit from "@/components/sections/Toolkit";
import Work from "@/components/sections/Work";
import { firstLook, lookOf } from "@/content/looks";
import type { SectionId } from "@/content/page";

/** Each section in the look it was built with. These are part of the page from the start. */
const built: Record<SectionId, ComponentType> = {
  work: Work,
  clients: Clients,
  testimonials: Testimonials,
  gowaak: Founder,
  about: About,
  experience: Experience,
  skills: Toolkit,
  courses: Courses,
  awards: Awards,
  contact: Contact,
};

/**
 * The other looks of each section (content/looks.ts). A section's are fetched only when one
 * of them is the look picked for it, so a visitor never downloads a look the page does not wear.
 */
const others: Record<SectionId, ComponentType<{ look: string }>> = {
  work: lazy(() => import("./looks/work")),
  clients: lazy(() => import("./looks/clients")),
  testimonials: lazy(() => import("./looks/testimonials")),
  gowaak: lazy(() => import("./looks/gowaak")),
  about: lazy(() => import("./looks/about")),
  experience: lazy(() => import("./looks/experience")),
  skills: lazy(() => import("./looks/skills")),
  courses: lazy(() => import("./looks/courses")),
  awards: lazy(() => import("./looks/awards")),
  contact: lazy(() => import("./looks/contact")),
};

/** One built-in section of the page, in the look picked for it. */
export default function Slot({ id, look: saved }: { id: SectionId; look?: string | null }) {
  const look = lookOf(id, saved);
  const Built = built[id];
  if (look === firstLook(id)) return <Built />;
  const Other = others[id];
  return (
    // While the look is on its way the section already has its place and its anchor, so a
    // header link to it or to anything below it still lands.
    <Suspense fallback={<section id={id} className="min-h-[70vh] scroll-mt-16" />}>
      <Other look={look} />
    </Suspense>
  );
}
