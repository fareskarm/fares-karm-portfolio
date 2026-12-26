// The screens that are a plain list: each one is the shared list screen with its own
// fields and words.

import type { Client } from "@/content/clients";
import type { Award, Course } from "@/content/learning";
import type { Listed, SiteContent } from "@/content/store";
import type { Testimonial } from "@/content/testimonials";
import { LATEST_COURSES, coursesShownFirst } from "@/lib/firstShown";
import { useDraft } from "../draftContext";
import { isPictureAddress } from "../links";
import { s } from "../strings";
import ClientLines from "./ClientLines";
import ListScreen, { type FieldDef } from "./ListScreen";

/** The names of the content's plain lists. */
type ListName = "courses" | "awards" | "testimonials" | "clients";

/** A list of the draft, and the way to change it. */
function useList<K extends ListName>(name: K) {
  const { content, change } = useDraft();
  const onChange = (edit: (list: SiteContent[K]) => SiteContent[K]) =>
    change((now) => ({ ...now, [name]: edit(now[name]) }));
  return [content[name], onChange] as const;
}

const endsWithYear = (value: string) => (/\b(19|20)\d{2}$/.test(value) ? undefined : s.courses.dateError);
const isYear = (value: string) => (/^(19|20)\d{2}$/.test(value) ? undefined : s.awards.yearError);
const isPicture = (value: string) => (isPictureAddress(value) ? undefined : s.list.pictureAddress);

const courseFields: FieldDef<Listed<Course>>[] = [
  { key: "title", label: s.courses.fields.title, required: true },
  { key: "provider", label: s.courses.fields.provider, example: "Yanfaa", required: true },
  { key: "date", label: s.courses.fields.date, hint: s.courses.fields.dateHint, example: "Mar 2024", required: true, check: endsWithYear },
  { key: "topics", label: s.courses.fields.topics, hint: s.courses.fields.topicsHint },
];
const courseStar = { rule: s.courses.rule(LATEST_COURSES), shownFirst: coursesShownFirst<Listed<Course>> };

export function CoursesScreen() {
  const [items, onChange] = useList("courses");
  return (
    <ListScreen
      words={s.courses}
      items={items}
      onChange={onChange}
      fields={courseFields}
      primary={(course) => course.title}
      secondary={(course) => `${course.date} · ${course.provider}`}
      star={courseStar}
      idPrefix="course"
    />
  );
}

const awardFields: FieldDef<Listed<Award>>[] = [
  { key: "title", label: s.awards.fields.title, required: true },
  { key: "issuer", label: s.awards.fields.issuer, required: true },
  { key: "year", label: s.awards.fields.year, example: "2025", required: true, check: isYear },
];

export function AwardsScreen() {
  const [items, onChange] = useList("awards");
  return (
    <ListScreen
      words={s.awards}
      items={items}
      onChange={onChange}
      fields={awardFields}
      primary={(award) => award.title}
      secondary={(award) => `${award.year} · ${award.issuer}`}
      addAt="start"
      idPrefix="award"
    />
  );
}

const testimonialFields: FieldDef<Listed<Testimonial>>[] = [
  { key: "quote", label: s.testimonials.fields.quote, hint: s.testimonials.fields.quoteHint, kind: "text", required: true },
  { key: "name", label: s.testimonials.fields.name, required: true },
  { key: "role", label: s.testimonials.fields.role, example: "Marketing Manager, Hysam Travel", required: true },
];

export function TestimonialsScreen() {
  const [items, onChange] = useList("testimonials");
  return (
    <ListScreen
      words={s.testimonials}
      items={items}
      onChange={onChange}
      fields={testimonialFields}
      primary={(item) => `“${item.quote}”`}
      secondary={(item) => `${item.name} · ${item.role}`}
      idPrefix="testimonial"
    />
  );
}

const clientFields: FieldDef<Listed<Client>>[] = [
  { key: "name", label: s.clients.fields.name, required: true },
  { key: "logo", label: s.clients.fields.logo, hint: s.clients.fields.logoHint, example: "https://…  or  /logos/name.svg", kind: "picture", check: isPicture },
];

export function ClientsScreen() {
  const [items, onChange] = useList("clients");
  return (
    <ListScreen
      words={s.clients}
      items={items}
      onChange={onChange}
      fields={clientFields}
      primary={(client) => client.name}
      picture={(client) => client.logo}
      onWhite
      lead={<ClientLines className="mt-8" />}
      idPrefix="client"
    />
  );
}
