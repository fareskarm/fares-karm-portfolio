// What clients and colleagues say about working with the owner. Each is the person's own
// words or a draft they agreed to. With an empty list the section does not show at all.

export interface Testimonial {
  /** Kept in the list but not shown on the site. */
  hidden?: boolean;
  quote: string;
  name: string;
  /** Their role and where, for example "Marketing Manager, Hysam Travel". */
  role: string;
  /** Made-up filler. The site marks it "Sample". */
  sample?: boolean;
}

export const testimonials: Testimonial[] = [
  {
    quote: "He notices the details I would have missed, and he delivers exactly what we agreed on. Working with him was easy from the first call to the final files.",
    name: "Hussein Nasser",
    role: "Client",
  },
  {
    quote: "Fares is the most organised designer I have worked with. His files, his process and his deadlines are always in place, so I never had to follow up.",
    name: "Safwat Kamal",
    role: "Founder, Ibtekr Club",
  },
  {
    quote: "Fares brings order to everything he touches. Give him a festival with a hundred moving parts and you get a plan, a schedule and a team that knows what to do.",
    name: "Sherif El-Shahat",
    role: "Scout Leader",
  },
];
