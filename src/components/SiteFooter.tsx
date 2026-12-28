import { useEffect, useRef } from "react";
import LogoMark from "@/components/LogoMark";
import { FOOTER_LOOKS, oneOf } from "@/content/looks";
import { shownLinks, showsName, type PageLink } from "@/content/page";
import { useContent } from "@/content/store";
import { BLUE_CARD } from "@/lib/blueCard";
import { DEMO_PATH } from "@/lib/demo";
import { whileVisible } from "@/lib/reach";

const year = new Date().getFullYear();

const small = "font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em]";
const link = "rounded-sm outline-offset-4 transition-colors focus-visible:outline-2";
// Room at the end of the last line, on screens where the round "back to top" button
// would sit on what is written there.
const room = "sm:pr-14 xl:pr-0";

/**
 * The footer's line running across the screen, the way the brands do: set large, one copy
 * filled and the next drawn in outline. One real line for a screen reader, the rest only
 * fill the strip. It stands still off screen, and for a reader who asked for less motion.
 */
function Running({ line }: { line: string }) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    return whileVisible(el, (visible) => {
      el.dataset.run = String(visible);
    });
  }, []);

  // A short line is repeated until one list is about as wide as a screen: the strip moves
  // by half of four lists, and must never show its end.
  const copies = Array.from({ length: Math.max(2, Math.ceil(36 / Math.max(line.length, 1))) }, (_, index) => index);
  const list = "flex shrink-0 items-center motion-reduce:justify-center";
  const words = (real: boolean) =>
    copies.map((copy) => (
      <li
        key={copy}
        aria-hidden={real && copy === 0 ? undefined : true}
        className={`flex shrink-0 items-center whitespace-nowrap ${
          copy ? "motion-reduce:hidden [[data-strip=still]_&]:hidden" : ""
        }`}
      >
        <span className={copy % 2 ? "year-outline" : "text-fg"}>{line}</span>
        <span className="mx-[0.45em] size-[0.14em] shrink-0 rounded-full bg-accent motion-reduce:hidden [[data-strip=still]_&]:hidden" aria-hidden />
      </li>
    ));

  return (
    <div
      ref={strip}
      data-run="false"
      className="strip group overflow-hidden py-9 font-display text-[clamp(3.25rem,10vw,8.5rem)] font-extrabold leading-none tracking-tight motion-safe:[mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] motion-reduce:px-4 motion-reduce:text-center md:py-12"
    >
      <div className="strip-row flex w-max group-data-[run=false]:[animation-play-state:paused] motion-safe:animate-[marquee_70s_linear_infinite] motion-reduce:w-auto motion-reduce:justify-center">
        <ul className={list}>{words(true)}</ul>
        {[1, 2, 3].map((copy) => (
          <ul key={copy} className={`${list} motion-reduce:hidden`} aria-hidden>
            {words(false)}
          </ul>
        ))}
      </div>
    </div>
  );
}

/**
 * The foot of the page: the logo and name, the footer's line, the copyright. Built as one
 * line; it can be laid out five other ways, picked in the dashboard (Header and footer),
 * each for a phone and for a wide screen. `look` is a look asked for by a preview's address.
 */
export default function SiteFooter({ look: asked }: { look?: string | null }) {
  const { page, contact } = useContent();
  const look = oneOf(FOOTER_LOOKS, asked ?? page.footer.look);
  const nav = shownLinks(page);
  const motto = page.footer.motto;
  const copyright = `© ${year} ${page.name}`;

  /** The logo and the name, which lead back to the top. On the blue the logo is the one for a dark ground. */
  const brand = (className: string, onBlue = false) => (
    <a
      href="#top"
      aria-label={page.name}
      className={`flex items-center gap-2.5 font-semibold tracking-tight ${onBlue ? "text-white" : "text-fg"} ${className}`}
    >
      <LogoMark className="h-6 w-auto" logo={onBlue ? { src: page.logo.src, light: "" } : page.logo} />
      {showsName(page) && <span>{page.name}</span>}
    </a>
  );
  /** The small line that leads to the demo of the dashboard. */
  const { text, link: words } = page.footer.demo;
  const demo = (className = "", onBlue = false) =>
    text && words ? (
      <p className={`text-sm ${className}`}>
        {text}{" "}
        <a
          href={DEMO_PATH}
          target="_blank"
          rel="noreferrer"
          className={`${link} font-semibold underline underline-offset-4 ${
            onBlue ? "text-white focus-visible:outline-white" : "text-fg hover:text-accent focus-visible:outline-accent"
          }`}
        >
          {words}
        </a>
      </p>
    ) : null;
  const pages = (className: string) =>
    nav.map((item: PageLink) => (
      <li key={item.id}>
        <a href={item.href} className={`${link} ${className}`}>
          {item.label}
        </a>
      </li>
    ));

  if (look === "big")
    return (
      <footer>
        <div className="mx-auto max-w-6xl px-4 pb-9 section-t sm:px-6">
          {motto && (
            <p className="font-display text-[clamp(3.25rem,13vw,11rem)] font-extrabold leading-[0.88] tracking-tight text-balance text-fg">
              {motto}
            </p>
          )}
          <div
            className={`flex flex-col items-center gap-4 border-t border-line pt-7 text-sm text-muted sm:flex-row sm:justify-between ${room} ${
              motto ? "mt-12 md:mt-16" : ""
            }`}
          >
            {brand("")}
            {demo("text-center")}
            <p>{copyright}</p>
          </div>
        </div>
      </footer>
    );

  if (look === "strip")
    return (
      <footer className="overflow-hidden">
        {motto && <Running line={motto} />}
        <div className={`mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 pb-9 text-sm text-muted sm:flex-row sm:justify-between sm:px-6 ${motto ? "" : "pt-9"}`}>
          <div className={`flex w-full flex-col items-center gap-4 sm:flex-row sm:justify-between ${room}`}>
            {brand("")}
            {demo("text-center")}
            <p>{copyright}</p>
          </div>
        </div>
      </footer>
    );

  if (look === "centre")
    return (
      <footer>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-14 section-t text-center sm:px-6 md:pb-20">
          <a href="#top" aria-label={page.name} className="flex flex-col items-center gap-3 font-semibold tracking-tight text-fg">
            <LogoMark className="h-10 w-auto" logo={page.logo} />
            {showsName(page) && <span>{page.name}</span>}
          </a>
          {motto && <p className="mt-7 font-display text-4xl font-extrabold leading-none tracking-tight text-balance text-fg md:text-6xl">{motto}</p>}
          {nav.length > 0 && (
            <nav aria-label="Footer" className="mt-9">
              <ul className="flex flex-wrap justify-center gap-x-7 gap-y-3 text-sm text-muted">{pages("hover:text-fg focus-visible:outline-accent")}</ul>
            </nav>
          )}
          {demo("mt-9 text-muted")}
          <p className={`text-sm text-muted ${text && words ? "mt-3" : "mt-9"}`}>{copyright}</p>
        </div>
      </footer>
    );

  if (look === "columns")
    return (
      <footer>
        <div className="mx-auto max-w-6xl px-4 pb-9 section-t sm:px-6">
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-[1.6fr_1fr_1fr]">
            <div className="col-span-2 md:col-span-1">
              {brand("")}
              {motto && <p className="mt-5 font-display text-3xl font-extrabold leading-none tracking-tight text-fg md:text-5xl">{motto}</p>}
            </div>
            {nav.length > 0 && (
              <nav aria-label="Footer">
                <p className={`${small} text-accent`}>Menu</p>
                <ul className="mt-4 grid gap-2.5 text-sm text-muted">{pages("hover:text-fg focus-visible:outline-accent")}</ul>
              </nav>
            )}
            {contact.links.length > 0 && (
              <div>
                <p className={`${small} text-accent`}>Elsewhere</p>
                <ul className="mt-4 grid gap-2.5 text-sm text-muted">
                  {contact.links.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} target="_blank" rel="noreferrer" className={`${link} hover:text-fg focus-visible:outline-accent`}>
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className={`mt-12 flex flex-col items-center gap-3 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:justify-between ${room}`}>
            <p>{copyright}</p>
            {demo()}
          </div>
        </div>
      </footer>
    );

  if (look === "blue")
    return (
      // The blue of the Contact card, from edge to edge: the page ends on the brand's colour.
      <footer className="text-white" style={{ background: BLUE_CARD }}>
        <div className="mx-auto max-w-6xl px-4 pb-9 pt-14 sm:px-6 md:pt-20">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            {motto && <p className="font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-balance md:text-7xl">{motto}</p>}
            {nav.length > 0 && (
              <nav aria-label="Footer" className="md:pb-2">
                <ul className="flex flex-wrap gap-x-7 gap-y-3 text-sm text-white/75">{pages("hover:text-white focus-visible:outline-white")}</ul>
              </nav>
            )}
          </div>
          <div
            className={`flex flex-col items-center gap-4 border-t border-white/20 pt-6 text-sm text-white/70 sm:flex-row sm:justify-between ${room} ${
              motto || nav.length ? "mt-12" : ""
            }`}
          >
            {brand("", true)}
            {demo("", true)}
            <p>{copyright}</p>
          </div>
        </div>
      </footer>
    );

  // The logo on the left, the motto in the middle, the copyright on the right.
  return (
    <footer>
      {/* Room on the right, on screens where the round "back to top" button would sit on the copyright. */}
      <div className="mx-auto grid max-w-6xl items-center gap-y-5 px-4 py-9 text-sm text-muted sm:grid-cols-3 sm:px-6 sm:pr-20 xl:pr-6">
        {brand("justify-center sm:justify-self-start")}
        <p className="text-center font-display text-lg font-bold tracking-tight text-fg">{motto}</p>
        <p className="text-center sm:text-right">© {year} {page.name}</p>
        {demo("text-center sm:col-span-3")}
      </div>
    </footer>
  );
}
