import { useLayoutEffect, useRef, type ComponentType, type ReactNode } from "react";
import SampleTag from "@/components/SampleTag";
import Contact from "@/components/sections/Contact";
import type { LookOf } from "@/content/looks";
import { useContent } from "@/content/store";
import { column, kicker, section } from "./kit";
import { Out } from "./parts";

// The other looks of the Contact section (content/looks.ts). All of them say what the
// built card says and follow its rules: the email is a link, or the place held for it
// (marked "Sample") while there is none; the first button is "Email me", or LinkedIn
// while there is no email; the CV and WhatsApp show only when they are set; a link with no
// label or no address is left out.

/** The blue of the built card and of the logo: the page closes the way the hero film ends. */
const blue = {
  background:
    "radial-gradient(120% 90% at 100% 0%, rgba(63,182,178,0.55), transparent 60%), linear-gradient(135deg, #0c1d3a 0%, #1d4a85 60%, #2f6fb3 100%)",
};

const button = "inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold";
// On the blue a focus ring in the accent would not show: it is white there.
const ring = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const ringOnBlue = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

function Down({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <path d="M12 4v12M6 11l6 6 6-6M5 20h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** What every look reads, worked out once the way the built card works it out. */
function useReach() {
  const { contact } = useContent();
  return {
    contact,
    hasEmail: contact.email !== "",
    hasCv: contact.cv !== "",
    hasWhatsapp: contact.whatsapp !== "",
    links: contact.links.filter((link) => link.label.trim() && link.href.trim()),
  };
}

/** The headline in its two lines: the question, then the answer. */
function Question({ className }: { className: string }) {
  const { contact } = useReach();
  return (
    <h2 className={className}>
      <span className="block text-balance">{contact.question}</span>
      <span className="block text-balance">{contact.answer}</span>
    </h2>
  );
}

/** What he is open to, as chips after their label. */
function OpenTo({ onBlue, centred, className = "" }: { onBlue?: boolean; centred?: boolean; className?: string }) {
  const { contact } = useReach();
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 ${centred ? "justify-center" : ""} ${className}`}>
      <p className={`font-mono text-xs font-semibold uppercase tracking-[0.2em] ${onBlue ? "text-white/60" : "text-muted"}`}>{contact.openToLabel}</p>
      <ul className={`flex flex-wrap gap-2 ${centred ? "justify-center" : ""}`}>
        {contact.openTo.map((item) => (
          <li key={item} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${onBlue ? "border-white/25" : "border-line"}`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The buttons of the built card, in the colours of the look they stand in. */
function Buttons({ onBlue, className = "" }: { onBlue?: boolean; className?: string }) {
  const { contact, hasEmail, hasCv, hasWhatsapp } = useReach();
  const first = `btn ${onBlue ? `btn-light ${ringOnBlue}` : `btn-solid ${ring}`} ${button}`;
  const other = `btn ${onBlue ? `btn-ghost ${ringOnBlue}` : `btn-line ${ring}`} ${button}`;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {hasEmail ? (
        <a href={`mailto:${contact.email}`} className={first}>
          Email me
          <Out />
        </a>
      ) : (
        <a href={contact.linkedin} target="_blank" rel="noreferrer" className={first}>
          Message me on LinkedIn
          <Out />
        </a>
      )}
      {hasCv ? (
        <a href={contact.cv} download className={other}>
          Download CV
          <Down />
        </a>
      ) : (
        contact.holdPlaces && (
          <span
            className={`inline-flex cursor-not-allowed items-center gap-3 rounded-full border border-dashed px-6 py-3.5 font-semibold ${
              onBlue ? "border-white/45 text-white/60" : "border-line text-muted"
            }`}
          >
            Download CV
            <SampleTag onColour={onBlue} />
          </span>
        )
      )}
      {hasWhatsapp && (
        <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer" className={other}>
          WhatsApp
          <Out />
        </a>
      )}
    </div>
  );
}

/** The email as a link, or the place held for it while there is none. */
function Email({ onBlue, className = "" }: { onBlue?: boolean; className?: string }) {
  const { contact, hasEmail } = useReach();
  const size = "text-xl font-semibold tracking-tight min-[400px]:text-2xl sm:text-3xl";
  if (hasEmail)
    return (
      <a
        href={`mailto:${contact.email}`}
        className={`inline-block max-w-full border-b-2 pb-1 break-all transition-colors ${size} ${
          onBlue ? `border-white/40 hover:border-white ${ringOnBlue}` : `border-line hover:border-accent ${ring}`
        } ${className}`}
      >
        {contact.email}
      </a>
    );
  if (!contact.holdPlaces) return null;
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`}>
      <span className={`border-b-2 border-dashed pb-1 ${size} ${onBlue ? "border-white/40 text-white/55" : "border-line text-muted"}`}>your@email.com</span>
      <SampleTag onColour={onBlue} />
    </p>
  );
}

/** The other places he can be found, on one line that wraps. */
function Links({ onBlue, centred, className = "" }: { onBlue?: boolean; centred?: boolean; className?: string }) {
  const { links } = useReach();
  if (!links.length) return null;
  return (
    <ul className={`flex flex-wrap gap-x-8 gap-y-3 border-t pt-8 ${centred ? "justify-center" : ""} ${onBlue ? "border-white/20" : "border-line"} ${className}`}>
      {links.map((link) => (
        <li key={link.id}>
          <a
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className={`group inline-flex items-center gap-1.5 font-medium transition-colors ${
              onBlue ? `text-white/80 hover:text-white ${ringOnBlue}` : `text-muted hover:text-fg ${ring}`
            }`}
          >
            {link.label}
            <Out className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The same blue across the whole width of the screen, everything in the middle. */
function Band() {
  const { contact } = useReach();
  return (
    <section id="contact" className="scroll-mt-16 text-white" style={blue}>
      <div className="mx-auto flex max-w-4xl flex-col items-center px-4 section-y text-center sm:px-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-(--brand-yellow)">{contact.kicker}</p>
        <Question className="mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight md:text-7xl" />
        <Email onBlue className="mt-10" />
        {contact.nameNote && <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70">{contact.nameNote}</p>}
        <Buttons onBlue className="mt-10 justify-center" />
        <OpenTo onBlue centred className="mt-12" />
        <p className="mt-4 text-white/70">{contact.place}</p>
        <Links onBlue centred className="mt-12 w-full" />
      </div>
    </section>
  );
}

/** A line of the list in "Split": what it is on the left, where it leads on the right. */
function Way({ label, value, href, download, icon, sample }: { label: string; value: string; href?: string; download?: boolean; icon?: ReactNode; sample?: boolean }) {
  const row = "flex items-center gap-4 py-5";
  // Until the screen is wide the label sits over the value: beside it, in half a card, an
  // address would have no room and would break in the middle.
  const words = (
    <span className="grid min-w-0 flex-1 gap-1.5 xl:grid-cols-[6rem_1fr] xl:items-center xl:gap-4">
      <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white/60">{label}</span>
      <span className="min-w-0 font-semibold tracking-tight break-words lg:text-lg">{value}</span>
    </span>
  );
  if (!href)
    return (
      <li className="border-b border-dashed border-white/25">
        <span className={`${row} cursor-not-allowed text-white/55`}>
          {words}
          {sample && <SampleTag onColour />}
        </span>
      </li>
    );
  // A file and an email open where the visitor is; anything else opens beside the site.
  const outside = !download && !href.startsWith("mailto:");
  return (
    <li className="border-b border-white/20">
      <a
        href={href}
        download={download}
        target={outside ? "_blank" : undefined}
        rel={outside ? "noreferrer" : undefined}
        className={`group ${row} transition-colors hover:text-white ${ringOnBlue}`}
      >
        {words}
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/30 transition-colors duration-300 group-hover:border-white group-hover:bg-white group-hover:text-(--brand-navy)">
          {icon ?? <Out />}
        </span>
      </a>
    </li>
  );
}

/** The question on one side of the card, the ways to reach him listed on the other. */
function Split() {
  const { contact, hasEmail, hasCv, hasWhatsapp, links } = useReach();
  return (
    <section id="contact" className={section}>
      <div className={column}>
        <div className="grid grid-cols-1 gap-x-12 gap-y-12 overflow-hidden rounded-3xl px-6 py-12 text-white sm:px-10 md:grid-cols-2 md:px-14 md:py-16 lg:gap-x-20" style={blue}>
          <div className="flex flex-col">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-(--brand-yellow)">{contact.kicker}</p>
            <Question className="mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight lg:text-5xl" />
            <p className="mt-8 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{contact.openToLabel}</p>
            <ul className="mt-3 grid gap-2">
              {contact.openTo.map((item) => (
                <li key={item} className="flex items-baseline gap-3 font-medium">
                  <span className="size-1.5 shrink-0 -translate-y-0.5 rounded-full bg-(--brand-yellow)" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-white/70 md:mt-auto md:pt-10">{contact.place}</p>
          </div>

          <div>
            <ul className="border-t border-white/20">
              {hasEmail ? (
                <Way label="Email me" value={contact.email} href={`mailto:${contact.email}`} />
              ) : (
                <>
                  {contact.holdPlaces && <Way label="Email" value="your@email.com" sample />}
                  <Way label="LinkedIn" value="Message me on LinkedIn" href={contact.linkedin} />
                </>
              )}
              {hasCv ? (
                <Way label="CV" value="Download CV" href={contact.cv} download icon={<Down />} />
              ) : (
                contact.holdPlaces && <Way label="CV" value="Download CV" sample />
              )}
              {hasWhatsapp && <Way label="WhatsApp" value="Chat on WhatsApp" href={`https://wa.me/${contact.whatsapp}`} />}
              {links.map((link) => (
                <Way key={link.id} label="Find me" value={link.label} href={link.href} />
              ))}
            </ul>
            {contact.nameNote && <p className="mt-6 text-sm leading-relaxed text-white/70">{contact.nameNote}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * A glass card in the page's own colours instead of the blue: the question at the top,
 * and under it a sheet of three labelled cells, the way the rest of the page states facts.
 */
function Glass() {
  const { contact } = useReach();
  const label = "font-mono text-xs font-semibold uppercase tracking-[0.2em] text-muted";
  return (
    <section id="contact" className={section}>
      <div className={column}>
        <div className="glass rounded-3xl px-6 py-12 sm:px-10 md:px-14 md:py-16">
          <p className={kicker}>{contact.kicker}</p>
          <Question className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight md:text-6xl" />

          <dl className="mt-12 grid gap-x-10 border-t border-line md:grid-cols-12">
            <div className="border-b border-line py-6 md:col-span-7 md:border-b-0 md:border-r md:pr-10">
              <dt className={label}>Write to</dt>
              <dd className="mt-3">
                <Email />
                {contact.nameNote && <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">{contact.nameNote}</p>}
              </dd>
            </div>
            <div className="py-6 md:col-span-5">
              <dt className={label}>{contact.openToLabel}</dt>
              <dd className="mt-3">
                <ul className="flex flex-wrap gap-2">
                  {contact.openTo.map((item) => (
                    <li key={item} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium">
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-muted">{contact.place}</p>
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-8 border-t border-line pt-8">
            <Buttons />
            <Links className="border-t-0 pt-0" />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * One line of type made as wide as the box it sits in. The size is measured, not guessed:
 * an address is one unbreakable word, and no fixed size fits a phone and a wide screen both.
 */
function Fitted({ children, max = 240, className = "" }: { children: string; max?: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const outer = box.current;
    const inner = text.current;
    if (!outer || !inner) return;
    const fit = () => {
      const room = outer.clientWidth;
      const width = () => inner.getBoundingClientRect().width;
      // Measured at a known size, then scaled: the width of a line grows with its type size.
      inner.style.fontSize = "100px";
      let size = Math.min((100 * room) / width(), max);
      inner.style.fontSize = `${size}px`;
      // Small type does not scale exactly (each letter sits on a whole pixel), so the real
      // width is looked at once more, and the line is never left wider than its box.
      if (size < max) size = Math.min((size * room) / width(), max);
      inner.style.fontSize = `${size}px`;
      while (width() > room && size > 8) {
        size -= 0.25;
        inner.style.fontSize = `${size}px`;
      }
    };
    fit();
    const sized = new ResizeObserver(fit);
    sized.observe(outer);
    // The display font may arrive after the first measure, and it is not as wide as its stand-in.
    void document.fonts.ready.then(fit);
    return () => sized.disconnect();
  }, [children, max]);

  return (
    <span ref={box} className={`block w-full overflow-hidden ${className}`}>
      {/* Until it is measured: a size that is safe on the narrowest phone. */}
      <span ref={text} className="inline-block whitespace-nowrap text-[5.4vw] leading-[1.1]">
        {children}
      </span>
    </span>
  );
}

/** The email address as large as the screen allows, the rest small around it. */
function Type() {
  const { contact, hasEmail } = useReach();
  const big = "font-display font-extrabold tracking-tight";
  return (
    <section id="contact" className={section}>
      <div className={column}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
          <p className={kicker}>{contact.kicker}</p>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">{contact.place}</p>
        </div>
        <Question className="mt-5 max-w-2xl text-2xl font-bold leading-tight tracking-tight md:text-3xl" />

        <div className="mt-12 border-y border-line py-8 md:mt-16 md:py-12">
          {hasEmail ? (
            <a href={`mailto:${contact.email}`} className={`group block transition-colors hover:text-accent ${ring} ${big}`}>
              <Fitted>{contact.email}</Fitted>
            </a>
          ) : contact.holdPlaces ? (
            <p className={`${big} text-muted`}>
              <Fitted>your@email.com</Fitted>
              <span className="mt-4 block font-sans tracking-normal">
                <SampleTag />
              </span>
            </p>
          ) : (
            // No address and no place held for one: LinkedIn is the way in, so it takes the line.
            <a href={contact.linkedin} target="_blank" rel="noreferrer" className={`block transition-colors hover:text-accent ${ring} ${big}`}>
              <Fitted>Message me on LinkedIn</Fitted>
            </a>
          )}
        </div>

        <div className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
          <div>
            {contact.nameNote && <p className="max-w-md text-sm leading-relaxed text-muted">{contact.nameNote}</p>}
            <OpenTo className={contact.nameNote ? "mt-6" : ""} />
          </div>
          <Buttons className="content-start md:justify-end" />
        </div>
        <Links className="mt-12" />
      </div>
    </section>
  );
}

const tile = "flex min-h-40 flex-col justify-between gap-8 rounded-3xl p-5 sm:p-6 md:min-h-48 md:p-7";
const tileLabel = "font-mono text-xs font-semibold uppercase tracking-[0.16em]";

/** A tile of "Tiles": a way to reach him, the whole of it a link. */
function Tile({
  label,
  value,
  href,
  download,
  icon,
  first,
  fit,
}: {
  label: string;
  value: string;
  href: string;
  download?: boolean;
  icon?: ReactNode;
  first?: boolean;
  /** An address is one word: it is made to fit the tile instead of being broken in two. */
  fit?: boolean;
}) {
  const outside = !download && !href.startsWith("mailto:");
  return (
    <li className={first ? "col-span-2" : undefined}>
      <a
        href={href}
        download={download}
        target={outside ? "_blank" : undefined}
        rel={outside ? "noreferrer" : undefined}
        style={first ? blue : undefined}
        // The blue tile's ring is drawn inside it: outside, white would be lost on a light page.
        className={`group h-full ${tile} ${
          first ? "text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white" : `glass ${ring}`
        }`}
      >
        <span className="flex items-start justify-between gap-2">
          <span className={`${tileLabel} ${first ? "text-(--brand-yellow)" : "text-muted"}`}>{label}</span>
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-full border transition-colors duration-300 sm:size-10 ${
              first
                ? "border-white/40 group-hover:border-white group-hover:bg-white group-hover:text-(--brand-navy)"
                : "border-line group-hover:border-fg group-hover:bg-fg group-hover:text-bg"
            }`}
          >
            {icon ?? <Out />}
          </span>
        </span>
        {fit ? (
          <Fitted max={36} className="font-display font-bold tracking-tight">
            {value}
          </Fitted>
        ) : (
          <span className={`font-display font-bold leading-tight tracking-tight break-words ${first ? "text-2xl sm:text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}>
            {value}
          </span>
        )}
      </a>
    </li>
  );
}

/** The place held for a tile that has nothing to lead to yet: dashed, marked, not a link. */
function HeldTile({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <li className={wide ? "col-span-2" : undefined}>
      <span className={`h-full cursor-not-allowed border border-dashed border-line text-muted ${tile}`}>
        <span className="flex items-start justify-between gap-4">
          <span className={tileLabel}>{label}</span>
          <SampleTag />
        </span>
        <span className="font-display text-xl font-bold leading-tight tracking-tight break-words md:text-2xl">{value}</span>
      </span>
    </li>
  );
}

/** A tile for each way to reach him: email, CV, WhatsApp and every link. The first is the blue one. */
function Ways() {
  const { contact, hasEmail, hasCv, hasWhatsapp, links } = useReach();
  return (
    <section id="contact" className={section}>
      <div className={column}>
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className={kicker}>{contact.kicker}</p>
            <Question className="mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight md:text-6xl" />
          </div>
          <div className="md:col-span-5">
            <OpenTo />
            <p className="mt-4 text-muted">{contact.place}</p>
          </div>
        </div>

        <ul className="mt-12 grid grid-cols-2 gap-3 md:mt-16 md:gap-4 lg:grid-cols-4">
          {hasEmail ? (
            <Tile first fit label="Email me" value={contact.email} href={`mailto:${contact.email}`} />
          ) : (
            <>
              <Tile first label="LinkedIn" value="Message me on LinkedIn" href={contact.linkedin} />
              {contact.holdPlaces && <HeldTile wide label="Email" value="your@email.com" />}
            </>
          )}
          {hasCv ? <Tile label="CV" value="Download CV" href={contact.cv} download icon={<Down />} /> : contact.holdPlaces && <HeldTile label="CV" value="Download CV" />}
          {hasWhatsapp && <Tile label="Chat" value="WhatsApp" href={`https://wa.me/${contact.whatsapp}`} />}
          {links.map((link) => (
            <Tile key={link.id} label="Find me" value={link.label} href={link.href} />
          ))}
        </ul>
        {contact.nameNote && <p className="mt-8 max-w-xl text-sm leading-relaxed text-muted">{contact.nameNote}</p>}
      </div>
    </section>
  );
}

const looks: Partial<Record<LookOf<"contact">, ComponentType>> = {
  band: Band,
  split: Split,
  glass: Glass,
  type: Type,
  ways: Ways,
};

export default function ContactLooks({ look }: { look: string }) {
  const Look = looks[look as LookOf<"contact">] ?? Contact;
  return <Look />;
}
