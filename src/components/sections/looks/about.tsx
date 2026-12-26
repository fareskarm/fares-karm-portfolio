import { useEffect, useRef, useState, type ComponentType } from "react";
import CountUp from "@/components/CountUp";
import About from "@/components/sections/About";
import Portrait from "@/components/sections/about/Portrait";
import { useStats, type Stat } from "@/components/sections/about/stats";
import type { LookOf } from "@/content/looks";
import { useContent } from "@/content/store";
import { whenReached } from "@/lib/reach";
import styles from "./about.module.css";
import { column, headline, kicker, section } from "./kit";

// The five other looks of About (content/looks.ts). Each shows what the built one shows:
// the kicker and headline, every paragraph with the first reading stronger, the portrait,
// and the numbers by the same rules (about/stats.ts). Only the layout changes.

/** A number as it is drawn: counted up when reached, with whatever was typed around it. */
function Figure({ stat }: { stat: Stat }) {
  return (
    <>
      {stat.before}
      {stat.number !== null && <CountUp value={stat.number} />}
      {stat.after}
    </>
  );
}

/** The paragraphs, the first one in the colour of the text and the rest quieter. */
function Words({ paragraphs, className = "" }: { paragraphs: string[]; className?: string }) {
  return (
    <div className={`space-y-4 text-lg leading-relaxed text-muted ${className}`}>
      {paragraphs.map((text, index) => (
        <p key={index} className={index === 0 ? "text-fg" : undefined}>
          {text}
        </p>
      ))}
    </div>
  );
}

/**
 * How many columns a row of numbers has on a wide screen: one for each number.
 * (Every number stands over its label and is packed to the top of its cell, "justify-end"
 * in a reversed column, so the numbers of a row stay level when one label takes two lines.)
 */
const WIDE = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"];

/**
 * Portrait first: the portrait leads on the left, the words are on the right, and the
 * numbers are a plain list under the words, one to a line.
 */
function PortraitFirst() {
  const { about, page } = useContent();
  const stats = useStats();
  const photo = about.photo.src;
  const beside = photo ? "md:col-span-7 md:col-start-6" : "md:col-span-9";

  return (
    <section id="about" className={section}>
      <div className={column}>
        {/* On a phone the order is headline, portrait, words, as in the built look. */}
        <div className="grid gap-x-16 gap-y-10 md:grid-cols-12 md:grid-rows-[auto_1fr] md:gap-y-8">
          <div className={beside}>
            <p className={kicker}>{about.kicker}</p>
            <h2 className="mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-5xl lg:text-6xl">
              {about.headline}
            </h2>
          </div>

          {photo && (
            <div className="mx-auto w-full max-w-sm md:col-span-5 md:col-start-1 md:row-span-2 md:row-start-1 md:max-w-none">
              <Portrait src={photo} alt={about.photo.alt} name={page.name} place={about.place} />
            </div>
          )}

          <div className={`${beside} md:row-start-2`}>
            <Words paragraphs={about.paragraphs} />
            {stats.length > 0 && (
              <dl data-count-group className="mt-10 divide-y divide-line border-y border-line">
                {stats.map((stat) => (
                  <div key={stat.id} className="flex items-baseline justify-between gap-6 py-4">
                    <dt className="leading-snug text-muted">{stat.label}</dt>
                    <dd className="font-display text-4xl font-extrabold tracking-tight">
                      <Figure stat={stat} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Centred: the headline and the portrait in the middle of the page, the words in two
 * columns under them, and the numbers bare in one row, with no panel around them.
 */
function Centred() {
  const { about, page } = useContent();
  const stats = useStats();

  return (
    <section id="about" className={section}>
      <div className={column}>
        <div className="mx-auto max-w-4xl text-center">
          <p className={kicker}>{about.kicker}</p>
          <h2 className={headline}>{about.headline}</h2>
        </div>

        {about.photo.src && (
          <div className="mx-auto mt-12 w-full max-w-xs md:mt-16 md:max-w-sm">
            <Portrait src={about.photo.src} alt={about.photo.alt} name={page.name} place={about.place} />
          </div>
        )}

        {/* A paragraph is never cut between the two columns. */}
        <Words paragraphs={about.paragraphs} className="mt-12 md:mt-16 md:columns-2 md:gap-x-14 md:space-y-0 md:[&>p]:mb-4 md:[&>p]:break-inside-avoid" />

        {stats.length > 0 && (
          <dl
            data-count-group
            className={`mt-14 grid gap-y-10 border-t border-line pt-12 text-center md:mt-20 ${stats.length > 1 ? "grid-cols-2" : "grid-cols-1"} ${WIDE[stats.length]}`}
          >
            {stats.map((stat, index) => (
              <div key={stat.id} className={`flex flex-col-reverse justify-end gap-2 px-4 ${index ? "lg:border-l lg:border-line" : ""}`}>
                <dt className="text-sm leading-snug text-muted">{stat.label}</dt>
                <dd className="font-display text-5xl font-extrabold tracking-tight md:text-6xl">
                  <Figure stat={stat} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

/**
 * Numbers first: the numbers lead, very large, drawn as outlines that fill in when they are
 * reached. The words come after them, beside a smaller portrait.
 */
function NumbersFirst() {
  const { about, page } = useContent();
  const stats = useStats();
  // The numbers fill in when the row is reached and empty again once it has left the
  // screen, as the counting does.
  const row = useRef<HTMLDListElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!row.current) return;
    return whenReached(row.current, () => setOn(true), { onLeave: () => setOn(false) });
  }, [stats.length]);

  return (
    <section id="about" className={section}>
      <div className={column}>
        <p className={kicker}>{about.kicker}</p>
        <h2 className={`${headline} max-w-4xl`}>{about.headline}</h2>

        {stats.length > 0 && (
          <dl
            ref={row}
            data-count-group
            className={`mt-14 grid gap-x-8 gap-y-10 md:mt-20 ${stats.length > 1 ? "grid-cols-2" : "grid-cols-1"} ${WIDE[stats.length]}`}
          >
            {stats.map((stat) => (
              <div key={stat.id} data-on={on} className="flex flex-col-reverse justify-end border-t border-line pt-5">
                <dt className="mt-3 text-sm leading-snug text-muted">{stat.label}</dt>
                <dd className="year-outline text-6xl font-extrabold leading-none tracking-tight sm:text-7xl lg:text-8xl">
                  <Figure stat={stat} />
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-14 grid items-center gap-x-16 gap-y-12 md:mt-20 md:grid-cols-12">
          <Words paragraphs={about.paragraphs} className={about.photo.src ? "md:col-span-7" : "md:col-span-9"} />
          {about.photo.src && (
            <div className="mx-auto w-full max-w-[17rem] md:col-span-4 md:col-start-9 md:max-w-none">
              <Portrait src={about.photo.src} alt={about.photo.alt} name={page.name} place={about.place} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Profile card: one glass card that holds him whole. The portrait stands on a plate in the
 * logo's colours with his name and place under it, the words are beside it, and the
 * numbers run along the foot of the card, parted by hairlines.
 */
function ProfileCard() {
  const { about, page } = useContent();
  const stats = useStats();
  const photo = about.photo.src;

  return (
    <section id="about" className={section}>
      <div className={column}>
        <p className={kicker}>{about.kicker}</p>
        <h2 className={`${headline} max-w-4xl`}>{about.headline}</h2>

        <div className="glass mt-12 overflow-hidden rounded-3xl md:mt-16">
          <div className="grid items-center gap-x-12 gap-y-8 p-5 sm:p-7 md:grid-cols-12 md:p-10">
            <div className={photo ? "mx-auto w-full max-w-xs md:col-span-4 md:max-w-none" : "md:col-span-3"}>
              {photo && (
                <div className={`${styles.plate} aspect-[4/5] rounded-2xl`}>
                  <img
                    data-pointer-lens
                    src={photo}
                    alt={about.photo.alt}
                    width={1100}
                    height={1501}
                    loading="lazy"
                    decoding="async"
                    className={styles.figure}
                  />
                </div>
              )}
              <p className={`font-display text-xl font-semibold tracking-tight ${photo ? "mt-5" : ""}`}>{page.name}</p>
              <p className="mt-1 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-muted">{about.place}</p>
            </div>
            <Words paragraphs={about.paragraphs} className={photo ? "md:col-span-8" : "md:col-span-9"} />
          </div>

          {stats.length > 0 && (
            <dl data-count-group className={`grid border-t border-line ${stats.length > 1 ? "grid-cols-2" : "grid-cols-1"} ${WIDE[stats.length]}`}>
              {stats.map((stat, index) => (
                // Two to a row on a phone, all in one row on a wide screen: each cell draws
                // the hairlines that part it from the cell before it and the row above it.
                <div
                  key={stat.id}
                  className={`flex flex-col-reverse justify-end gap-2 border-line p-5 sm:p-7 ${index % 2 ? "border-l" : index ? "lg:border-l" : ""} ${
                    index >= 2 ? "border-t lg:border-t-0" : ""
                  }`}
                >
                  <dt className="text-sm leading-snug text-muted">{stat.label}</dt>
                  <dd className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
                    <Figure stat={stat} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Letter: the first paragraph is set large, like a statement. The rest reads as a letter in
 * a narrow column, signed with a small round portrait, his name and his place. The numbers
 * stand quietly in the margin beside it.
 */
function Letter() {
  const { about, page } = useContent();
  const stats = useStats();
  const [first, ...rest] = about.paragraphs;

  return (
    <section id="about" className={section}>
      <div className={column}>
        <p className={kicker}>{about.kicker}</p>
        <h2 className={`${headline} max-w-4xl`}>{about.headline}</h2>

        {first && (
          <p className="mt-12 max-w-5xl font-display text-2xl font-medium leading-snug tracking-tight text-pretty md:mt-16 md:text-[2rem] lg:text-4xl lg:leading-[1.25]">
            {first}
          </p>
        )}

        <div className="mt-12 grid gap-x-16 gap-y-12 border-t border-line pt-10 md:mt-16 md:grid-cols-12 md:pt-12">
          {/* On a phone the letter comes before the numbers: it is what is being read. */}
          <div className="md:order-2 md:col-span-7 md:col-start-6">
            {rest.length > 0 && (
              <div className="space-y-4 text-lg leading-relaxed text-muted">
                {rest.map((text, index) => (
                  <p key={index}>{text}</p>
                ))}
              </div>
            )}
            <div className={`flex items-center gap-4 ${rest.length ? "mt-10" : ""}`}>
              {about.photo.src && (
                <span className={`${styles.plate} block size-16 shrink-0 rounded-full`}>
                  <img
                    src={about.photo.src}
                    alt={about.photo.alt}
                    width={1100}
                    height={1501}
                    loading="lazy"
                    decoding="async"
                    className={styles.face}
                  />
                </span>
              )}
              <p className="min-w-0">
                <span className="block font-display text-xl font-semibold tracking-tight">{page.name}</span>
                <span className="mt-1 block font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-muted">{about.place}</span>
              </p>
            </div>
          </div>

          {stats.length > 0 && (
            <dl data-count-group className="grid grid-cols-2 content-start gap-x-8 gap-y-8 md:order-1 md:col-span-4">
              {stats.map((stat) => (
                <div key={stat.id} className="flex flex-col-reverse justify-end gap-1.5">
                  <dt className="text-sm leading-snug text-muted">{stat.label}</dt>
                  <dd className="font-display text-4xl font-extrabold tracking-tight">
                    <Figure stat={stat} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

const looks: Partial<Record<LookOf<"about">, ComponentType>> = {
  portrait: PortraitFirst,
  centred: Centred,
  numbers: NumbersFirst,
  card: ProfileCard,
  letter: Letter,
};

export default function AboutLooks({ look }: { look: string }) {
  const Look = looks[look as LookOf<"about">] ?? About;
  return <Look />;
}
