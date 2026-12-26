import type { ComponentType, ReactNode } from "react";
import Founder, { Links } from "@/components/sections/Founder";
import type { LookOf } from "@/content/looks";
import type { FounderContent, ProductItem } from "@/content/parts";
import { useContent } from "@/content/store";
import { column, headline, kicker, section, two } from "./kit";

// The five other looks of the Founder section (content/looks.ts). Each shows what the built
// one shows: the brand's kicker, headline, paragraph, roles, buttons, picture and Arabic
// name, and every product that is not hidden with all it holds. Each stands with no
// picture and with no products. Only the layout changes.

const shownProducts = (founder: FounderContent) => founder.products.filter((product) => !product.hidden);

/** What he does in the brand, as chips. */
function Roles({ roles, className = "" }: { roles: string[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {roles.map((role, index) => (
        <li key={index} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium">
          {role}
        </li>
      ))}
    </ul>
  );
}

/** The brand's picture on its white ground. `shape` is the frame it fills: 16:9 unless a look asks for another. */
function BrandCover({ founder, className = "", shape = "aspect-video object-cover" }: { founder: FounderContent; className?: string; shape?: string }) {
  return (
    <div data-pointer-lens className={`overflow-hidden border border-line bg-white ${className}`}>
      <img src={founder.cover} alt={founder.coverAlt} width={1280} height={720} loading="lazy" decoding="async" className={`w-full ${shape}`} />
    </div>
  );
}

/** The brand's name in Arabic, where a look writes it under the picture. */
function ArabicName({ founder, className = "" }: { founder: FounderContent; className?: string }) {
  if (!founder.nameArabic) return null;
  return (
    <figcaption className={`text-sm text-muted ${className}`} lang="ar" dir="rtl">
      {founder.nameArabic}
    </figcaption>
  );
}

function ProductCover({ product, className = "" }: { product: ProductItem; className?: string }) {
  return (
    <img
      data-pointer-lens
      src={product.cover}
      alt={product.coverAlt}
      width={1280}
      height={720}
      loading="lazy"
      decoding="async"
      className={`aspect-video w-full object-cover ${className}`}
    />
  );
}

/** The yellow tag over a product's name: the one touch of Gowaak's own colour. */
function Tag({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-full bg-(--brand-yellow) px-3 py-1 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#0c1d3a]">
      {children}
    </p>
  );
}

/**
 * What a product says: its tag and facts, its name in both languages, its line and its
 * buttons. `centred` sets it in the middle, `large` gives the name the size of a headline,
 * and `factsBelow` lists the facts one to a line under the text instead of beside the tag.
 */
function ProductWords({ product, centred, large, factsBelow }: { product: ProductItem; centred?: boolean; large?: boolean; factsBelow?: boolean }) {
  const middle = centred ? "justify-center" : "";
  return (
    <>
      {(product.tag || (!factsBelow && product.facts.length > 0)) && (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${middle}`}>
          {product.tag && <Tag>{product.tag}</Tag>}
          {!factsBelow && <p className="font-mono text-xs text-muted">{product.facts.join(" · ")}</p>}
        </div>
      )}
      <h3
        className={`mt-3 flex flex-wrap items-baseline gap-x-3 font-extrabold tracking-tight ${middle} ${
          large ? "text-3xl md:text-4xl lg:text-5xl" : "text-2xl md:text-3xl"
        }`}
      >
        {product.title}
        {product.titleArabic && (
          <span className={`font-medium text-muted ${large ? "text-xl md:text-2xl" : "text-lg"}`} lang="ar" dir="rtl">
            {product.titleArabic}
          </span>
        )}
      </h3>
      {product.text && <p className={`mt-2 max-w-2xl leading-relaxed text-muted ${centred ? "mx-auto" : ""} ${large ? "text-lg" : ""}`}>{product.text}</p>}
      {factsBelow && product.facts.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line font-mono text-xs text-muted">
          {product.facts.map((fact, index) => (
            <li key={index} className="py-2.5">
              {fact}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5">
        <Links links={product.links} small className={middle} />
      </div>
    </>
  );
}

/**
 * One card: the brand and everything under it inside one large glass card. The picture
 * and the words share its top, and each product is a row of the same card, under a hairline.
 */
function OneCard() {
  const { founder } = useContent();
  const products = shownProducts(founder);

  return (
    <section id="gowaak" className={section}>
      <div className={column}>
        <p className={kicker}>{founder.kicker}</p>
        <h2 className={`${headline} max-w-4xl`}>{founder.headline}</h2>

        <div className="glass mt-10 rounded-3xl p-4 sm:p-6 md:mt-14 md:p-8">
          <div className="grid items-center gap-x-10 gap-y-6 md:grid-cols-12">
            {founder.cover && (
              <figure className="md:col-span-5">
                <BrandCover founder={founder} className="rounded-2xl" />
                <ArabicName founder={founder} className="mt-3" />
              </figure>
            )}
            <div className={founder.cover ? "md:col-span-7" : "md:col-span-10"}>
              <p className="text-lg leading-relaxed text-muted">{founder.text}</p>
              <Roles roles={founder.roles} className="mt-6" />
              <div className="mt-7">
                <Links links={founder.links} />
              </div>
            </div>
          </div>

          {products.length > 0 && (
            <ul className="mt-8 md:mt-10">
              {products.map((product) => (
                <li key={product.id} className="grid items-center gap-x-10 gap-y-4 border-t border-line pt-6 not-last:pb-6 md:grid-cols-12 md:pt-8 md:not-last:pb-8">
                  {product.cover && <ProductCover product={product} className="rounded-2xl md:col-span-4" />}
                  <div className={product.cover ? "md:col-span-8" : "md:col-span-12"}>
                    <ProductWords product={product} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Banner: the brand's picture runs wide across the top. Under it the words are in two
 * columns, the paragraph on one side and the roles and buttons on the other, and the
 * products are cards of their own.
 */
function Banner() {
  const { founder } = useContent();
  const products = shownProducts(founder);

  return (
    <section id="gowaak" className={section}>
      <div className={column}>
        <p className={kicker}>{founder.kicker}</p>
        <h2 className={`${headline} max-w-4xl`}>{founder.headline}</h2>

        {founder.cover && (
          // Wider than the picture was drawn on a wide screen: its middle band fills the frame.
          <figure className="mt-10 md:mt-14">
            <BrandCover founder={founder} className="rounded-3xl" shape="aspect-video object-cover md:aspect-[21/8]" />
            <ArabicName founder={founder} className="mt-3" />
          </figure>
        )}

        <div className="mt-10 grid gap-x-16 gap-y-8 md:mt-12 md:grid-cols-2">
          <p className="text-lg leading-relaxed text-muted">{founder.text}</p>
          <div>
            {/* The roles as a numbered list here, where the built look has chips: the column is theirs. */}
            {founder.roles.length > 0 && (
              <ol className="divide-y divide-line border-y border-line">
                {founder.roles.map((role, index) => (
                  <li key={index} className="flex items-baseline gap-5 py-3">
                    <span className="font-mono text-xs text-muted">{two(index + 1)}</span>
                    <span className="text-lg font-semibold tracking-tight">{role}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-7">
              <Links links={founder.links} />
            </div>
          </div>
        </div>

        {products.length === 1 ? (
          // One product has the whole width: its words on one half, its picture on the other
          // (on a phone the picture comes first, as it does on the cards).
          <article className="glass mt-12 grid items-center gap-x-8 gap-y-4 rounded-3xl p-3 sm:p-4 md:mt-16 md:grid-cols-2">
            <div className={`px-2 pb-3 pt-1 sm:px-3 md:p-6 ${products[0].cover ? "" : "md:col-span-2"}`}>
              <ProductWords product={products[0]} />
            </div>
            {products[0].cover && <ProductCover product={products[0]} className="order-first rounded-2xl md:order-none" />}
          </article>
        ) : (
          products.length > 0 && (
            <div className="mt-12 grid gap-5 md:mt-16 md:grid-cols-2">
              {products.map((product) => (
                <article key={product.id} className="glass flex flex-col rounded-3xl p-3 sm:p-4">
                  {product.cover && <ProductCover product={product} className="rounded-2xl" />}
                  <div className="px-2 pb-3 pt-5 sm:px-3">
                    <ProductWords product={product} />
                  </div>
                </article>
              ))}
            </div>
          )
        )}
      </div>
    </section>
  );
}

/**
 * Centred: everything in the middle of the page, from the top down: the picture, the
 * headline, the words, the roles and the buttons, then the products side by side.
 */
function Centred() {
  const { founder } = useContent();
  const products = shownProducts(founder);

  return (
    <section id="gowaak" className={section}>
      <div className={`${column} text-center`}>
        {founder.cover && (
          <figure className="mx-auto mb-10 w-full max-w-md md:mb-12">
            <BrandCover founder={founder} className="rounded-2xl" />
            <ArabicName founder={founder} className="mt-3" />
          </figure>
        )}
        <p className={kicker}>{founder.kicker}</p>
        <h2 className={`${headline} mx-auto max-w-4xl`}>{founder.headline}</h2>
        <p className="mx-auto mt-8 max-w-3xl text-lg leading-relaxed text-muted">{founder.text}</p>
        <Roles roles={founder.roles} className="mt-6 justify-center" />
        <div className="mt-7">
          <Links links={founder.links} className="justify-center" />
        </div>

        {products.length > 0 && (
          // One product keeps to the middle; more share the row, two at a time.
          <div className={`mx-auto mt-12 grid gap-5 md:mt-16 ${products.length > 1 ? "md:grid-cols-2" : "max-w-2xl"}`}>
            {products.map((product) => (
              <article key={product.id} className="glass flex flex-col rounded-3xl p-3 sm:p-4">
                {product.cover && <ProductCover product={product} className="rounded-2xl" />}
                <div className="px-2 pb-4 pt-6 sm:px-4">
                  <ProductWords product={product} centred />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Products first: the brand is told in short in a narrow column at the side, which stays
 * in place while the page moves, and the products take the room beside it, each large.
 */
function ProductsFirst() {
  const { founder } = useContent();
  const products = shownProducts(founder);
  // With no product to show, the brand's picture takes the room instead.
  const beside = products.length > 0 || !!founder.cover;

  return (
    <section id="gowaak" className={section}>
      <div className={`${column} grid items-start gap-x-12 gap-y-12 lg:grid-cols-12`}>
        <div className={beside ? "lg:sticky lg:top-28 lg:col-span-4" : "lg:col-span-8"}>
          <p className={kicker}>{founder.kicker}</p>
          <h2 className="mt-5 text-3xl font-extrabold leading-[1.08] tracking-tight text-balance md:text-4xl">{founder.headline}</h2>
          {founder.cover && products.length > 0 && (
            <figure className="mt-7 max-w-56">
              <BrandCover founder={founder} className="rounded-xl" />
              <ArabicName founder={founder} className="mt-2.5" />
            </figure>
          )}
          <p className="mt-6 leading-relaxed text-muted">{founder.text}</p>
          <Roles roles={founder.roles} className="mt-5" />
          <div className="mt-6">
            <Links links={founder.links} small />
          </div>
        </div>

        {beside && (
          <div className="space-y-6 lg:col-span-8">
            {products.length === 0 && (
              <figure>
                <BrandCover founder={founder} className="rounded-3xl" />
                <ArabicName founder={founder} className="mt-3" />
              </figure>
            )}
            {products.map((product) => (
              <article key={product.id} className="glass rounded-3xl p-3 sm:p-4">
                {product.cover && <ProductCover product={product} className="rounded-2xl" />}
                <div className="px-2 pb-3 pt-6 sm:px-4 md:pb-5 md:pt-8">
                  <ProductWords product={product} large factsBelow />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Lines: no cards. The brand is the first row and each product a row after it, numbered
 * and parted by hairlines, with its picture small at the end of the row.
 */
function Lines() {
  const { founder } = useContent();
  const products = shownProducts(founder);
  const row = "grid gap-x-8 gap-y-6 border-b border-line py-8 md:grid-cols-[3.5rem_minmax(0,1fr)_17rem] md:py-10";
  const number = "font-mono text-xs text-muted md:pt-2";

  return (
    <section id="gowaak" className={section}>
      <div className={column}>
        <p className={kicker}>{founder.kicker}</p>
        <h2 className={`${headline} max-w-4xl`}>{founder.headline}</h2>

        <div className="mt-10 border-t border-line md:mt-14">
          <div className={row}>
            <p className={number}>{two(1)}</p>
            <div>
              <p className="max-w-2xl text-lg leading-relaxed text-muted">{founder.text}</p>
              {/* The roles in one quiet line, parted by dots: chips would be the only boxes here. */}
              <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-xs uppercase tracking-[0.12em]">
                {founder.roles.map((role, index) => (
                  <li key={index} className="whitespace-nowrap not-last:after:ml-4 not-last:after:text-fg/30 not-last:after:content-['·']">
                    {role}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Links links={founder.links} />
              </div>
            </div>
            {founder.cover && (
              <figure className="max-w-sm md:col-start-3 md:max-w-none">
                <BrandCover founder={founder} className="rounded-xl" />
                <ArabicName founder={founder} className="mt-2.5" />
              </figure>
            )}
          </div>

          {products.map((product, index) => (
            <article key={product.id} className={row}>
              <p className={number}>{two(index + 2)}</p>
              <div>
                <ProductWords product={product} />
              </div>
              {product.cover && <ProductCover product={product} className="max-w-sm rounded-xl md:col-start-3 md:max-w-none" />}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const looks: Partial<Record<LookOf<"gowaak">, ComponentType>> = {
  card: OneCard,
  banner: Banner,
  centred: Centred,
  products: ProductsFirst,
  lines: Lines,
};

export default function FounderLooks({ look }: { look: string }) {
  const Look = looks[look as LookOf<"gowaak">] ?? Founder;
  return <Look />;
}
