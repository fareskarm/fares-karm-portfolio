import Picture from "@/components/Picture";
import type { LinkItem } from "@/content/parts";
import { useContent } from "@/content/store";

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <path d="M7 17 17 7M8 7h9v9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The buttons of the brand or of a product: the first solid, the others in line. The section's other looks use it too. */
export function Links({ links, small, className = "" }: { links: LinkItem[]; small?: boolean; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      {links
        .filter((link) => link.label.trim() && link.href.trim())
        .map((link, index) => (
        <a
          key={link.id}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className={`btn inline-flex items-center gap-2 rounded-full font-semibold ${
            small ? "px-4 py-2.5 text-sm" : "px-5 py-3"
          } ${index === 0 ? "btn-solid" : "btn-line"}`}
        >
          {link.label}
          <Arrow className="size-4" />
        </a>
      ))}
    </div>
  );
}

/**
 * Gowaak, the brand the owner founded, and under it what came out of it. Kept short on purpose:
 * the brand in one paragraph beside its logo, each product as one strip below.
 */
export default function Founder() {
  const { founder } = useContent();
  const products = founder.products.filter((product) => !product.hidden);

  return (
    <section id="gowaak" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">{founder.kicker}</p>
        <h2 className="mt-5 max-w-4xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
          {founder.headline}
        </h2>

        <div className="mt-10 grid items-center gap-8 md:mt-14 md:grid-cols-12 md:gap-12">
          <div className={founder.cover ? "md:col-span-7" : "md:col-span-9"}>
            <p className="text-lg leading-relaxed text-muted">{founder.text}</p>

            <ul className="mt-6 flex flex-wrap gap-2">
              {founder.roles.map((role, index) => (
                <li key={index} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium">
                  {role}
                </li>
              ))}
            </ul>

            <div className="mt-7">
              <Links links={founder.links} />
            </div>
          </div>

          {founder.cover && (
          <figure className="relative md:col-span-5">
            <div data-pointer-lens className="overflow-hidden rounded-2xl border border-line bg-white">
              <Picture
                src={founder.cover}
                alt={founder.coverAlt}
                width={1280}
                height={720}
                sizes="(min-width: 48rem) 28rem, 92vw"
                loading="lazy"
                decoding="async"
                className="aspect-video w-full object-cover"
              />
            </div>
            {founder.nameArabic && (
              <figcaption className="mt-3 text-sm text-muted" lang="ar" dir="rtl">
                {founder.nameArabic}
              </figcaption>
            )}
          </figure>
          )}
        </div>

        {/* What lives under the brand: one strip for each product, not a second section. */}
        {products.length > 0 && (
        <div className="mt-10 space-y-4 md:mt-12">
        {products.map((product) => (
        <article key={product.id} className="grid items-center gap-x-8 gap-y-4 glass rounded-3xl p-3 sm:p-4 md:grid-cols-12">
          {product.cover && (
            <Picture
              data-pointer-lens
              src={product.cover}
              alt={product.coverAlt}
              width={1280}
              height={720}
              sizes="(min-width: 48rem) 23rem, 92vw"
              loading="lazy"
              decoding="async"
              className="aspect-video w-full rounded-2xl object-cover md:col-span-4"
            />
          )}

          <div className={`px-2 pb-3 sm:px-3 ${product.cover ? "md:col-span-8 md:p-0 md:pr-4" : "pt-3 md:col-span-12 md:px-4"}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {product.tag && (
                <p className="rounded-full bg-(--brand-yellow) px-3 py-1 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#0c1d3a]">
                  {product.tag}
                </p>
              )}
              <p className="font-mono text-xs text-muted">{product.facts.join(" · ")}</p>
            </div>
            <h3 className="mt-3 flex flex-wrap items-baseline gap-x-3 text-2xl font-extrabold tracking-tight md:text-3xl">
              {product.title}
              {product.titleArabic && (
                <span className="text-lg font-medium text-muted" lang="ar" dir="rtl">
                  {product.titleArabic}
                </span>
              )}
            </h3>
            {product.text && <p className="mt-2 max-w-2xl leading-relaxed text-muted">{product.text}</p>}

            <div className="mt-5">
              <Links links={product.links} small />
            </div>
          </div>
        </article>
        ))}
        </div>
        )}
      </div>
    </section>
  );
}
