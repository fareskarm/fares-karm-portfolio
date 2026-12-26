import CountUp from "@/components/CountUp";
import Portrait from "@/components/sections/about/Portrait";
import { useStats } from "@/components/sections/about/stats";
import { useContent } from "@/content/store";

export default function About() {
  const { about, page } = useContent();
  // Counted, or typed in a number's place (about/stats.ts): the same for every look of the section.
  const stats = useStats();
  // Four numbers sit in one row on a wide screen; fewer share the width between them.
  const columns = ["", "", "grid-cols-2", "grid-cols-1 sm:grid-cols-3", "grid-cols-2 lg:grid-cols-4"][stats.length];

  return (
    <section id="about" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        {/* Two columns from the first line: the words on the left, the portrait beside
            them. On a phone the order is headline, portrait, words. */}
        <div className="grid gap-x-16 gap-y-10 md:grid-cols-12 md:grid-rows-[auto_1fr] md:gap-y-8">
          <div className="md:col-span-7">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">{about.kicker}</p>
            <h2 className="mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-5xl lg:text-6xl">
              {about.headline}
            </h2>
          </div>

          {about.photo.src && (
            <div className="mx-auto w-full max-w-sm md:col-span-5 md:col-start-8 md:row-span-2 md:row-start-1 md:max-w-none md:self-center">
              <Portrait src={about.photo.src} alt={about.photo.alt} name={page.name} place={about.place} />
            </div>
          )}

          <div className="space-y-4 text-lg leading-relaxed text-muted md:col-span-7 md:row-start-2">
            {about.paragraphs.map((text, index) => (
              <p key={index} className={index === 0 ? "text-fg" : undefined}>
                {text}
              </p>
            ))}
          </div>
        </div>

        {stats.length > 0 && (
          <dl data-count-group className={`glass-panel mt-14 grid gap-px overflow-hidden rounded-2xl md:mt-20 ${columns}`}>
            {stats.map((stat) => (
              <div key={stat.id} className="glass-cell flex flex-col-reverse gap-2 p-6">
                <dt className="text-sm leading-snug text-muted">{stat.label}</dt>
                <dd className="font-display text-5xl font-extrabold tracking-tight">
                  {stat.before}
                  {stat.number !== null && <CountUp value={stat.number} />}
                  {stat.after}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
