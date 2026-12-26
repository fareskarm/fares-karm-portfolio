import SampleTag from "@/components/SampleTag";
import { useContent } from "@/content/store";

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <path d="M7 17 17 7M8 7h9v9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const primaryButton =
  "btn btn-light inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold";
const ghostButton =
  "btn btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold";

export default function Contact() {
  const { contact } = useContent();
  const hasEmail = contact.email !== "";

  return (
    <section id="contact" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        {/* The same navy-to-blue as the logo, so the page closes the way the hero film ends. */}
        <div
          className="relative overflow-hidden rounded-3xl px-6 py-14 text-white sm:px-10 md:px-16 md:py-20"
          style={{
            background:
              "radial-gradient(120% 90% at 100% 0%, rgba(63,182,178,0.55), transparent 60%), linear-gradient(135deg, #0c1d3a 0%, #1d4a85 60%, #2f6fb3 100%)",
          }}
        >
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-(--brand-yellow)">
            {contact.kicker}
          </p>
          <h2 className="mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight md:text-6xl">
            <span className="block text-balance">{contact.question}</span>
            <span className="block text-balance">{contact.answer}</span>
          </h2>

          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{contact.openToLabel}</p>
            <ul className="flex flex-wrap gap-2">
              {contact.openTo.map((item) => (
                <li key={item} className="rounded-full border border-white/25 px-3.5 py-1.5 text-sm font-medium">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-white/70">{contact.place}</p>

          {hasEmail ? (
            <a
              href={`mailto:${contact.email}`}
              className="mt-10 inline-block border-b-2 border-white/40 pb-1 text-xl font-semibold tracking-tight break-all transition-colors hover:border-white min-[400px]:text-2xl sm:text-3xl md:text-4xl"
            >
              {contact.email}
            </a>
          ) : (
            contact.holdPlaces && (
              <p className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="border-b-2 border-dashed border-white/40 pb-1 text-2xl font-semibold tracking-tight text-white/55 sm:text-3xl md:text-4xl">
                  your@email.com
                </span>
                <SampleTag onColour />
              </p>
            )
          )}

          {contact.nameNote && <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70">{contact.nameNote}</p>}

          <div className="mt-10 flex flex-wrap gap-3">
            {hasEmail ? (
              <a href={`mailto:${contact.email}`} className={primaryButton}>
                Email me
                <Arrow className="size-4" />
              </a>
            ) : (
              <a href={contact.linkedin} target="_blank" rel="noreferrer" className={primaryButton}>
                Message me on LinkedIn
                <Arrow className="size-4" />
              </a>
            )}
            {contact.cv !== "" ? (
              <a href={contact.cv} download className={ghostButton}>
                Download CV
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
                  <path d="M12 4v12M6 11l6 6 6-6M5 20h14" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            ) : (
              contact.holdPlaces && (
                <span className="inline-flex cursor-not-allowed items-center gap-3 rounded-full border border-dashed border-white/45 px-6 py-3.5 font-semibold text-white/60">
                  Download CV
                  <SampleTag onColour />
                </span>
              )
            )}
            {contact.whatsapp !== "" && (
              <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer" className={ghostButton}>
                WhatsApp
                <Arrow className="size-4" />
              </a>
            )}
          </div>

          <ul className="mt-14 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/20 pt-8">
            {contact.links
              .filter((link) => link.label.trim() && link.href.trim())
              .map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 font-medium text-white/80 transition-colors hover:text-white"
                >
                  {link.label}
                  <Arrow className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
