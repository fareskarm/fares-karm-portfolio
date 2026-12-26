import type { ReactNode, Ref } from "react";
import { ArrowUpRight } from "lucide-react";
import LogoMark from "@/components/LogoMark";
import PortraitStage from "@/components/PortraitStage";
import { showsName, type PageSettings } from "@/content/page";
import type { LinkItem } from "@/content/parts";
import { BLUE_CARD } from "@/lib/blueCard";

/** What every design of the coming-soon page is given: its words, and what is set to show. */
export interface SoonView {
  page: PageSettings;
  /** The small line over the headline. */
  kicker: string;
  headline: string;
  text: string;
  /** Empty when the email is not shown. */
  email: string;
  links: LinkItem[];
  /** Empty when the portrait is not shown. */
  picture: string;
  motto: string;
  /** "Stuck at 99%": what is taking so long. */
  lines: string[];
}

/** The logo and the name. Every design stands it on a dark ground, so the logo is the one made for one. */
export function Brand({ page, className = "" }: { page: PageSettings; className?: string }) {
  return (
    <div className={`relative flex items-center gap-3 ${className}`}>
      <LogoMark className="h-9 w-auto max-w-40 object-contain" logo={{ src: page.logo.src, light: "" }} />
      {showsName(page) && <span className="text-lg font-semibold tracking-tight">{page.name}</span>}
    </div>
  );
}

const SIZES = { lg: "text-4xl sm:text-5xl xl:text-7xl xl:short:text-6xl", md: "text-3xl sm:text-4xl xl:text-5xl" };

/**
 * The words of the page, the same in every design: the small line, the headline, the line
 * under it, a way to write, and his links. `wrap` lets a design put something of its own
 * around the headline. `split` sets the email and the links beside the words on a wide
 * screen instead of under them, for a design that has little height to give.
 */
export function Words({
  view,
  size = "lg",
  centre = false,
  split = false,
  wrap,
}: {
  view: SoonView;
  size?: keyof typeof SIZES;
  centre?: boolean;
  split?: boolean;
  wrap?: (headline: ReactNode) => ReactNode;
}) {
  const headline = <h1 className={`font-extrabold leading-[1.02] tracking-tight text-balance ${SIZES[size]}`}>{view.headline}</h1>;
  return (
    <div
      className={
        centre ? "flex flex-col items-center text-center" : split ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-end lg:gap-14" : ""
      }
    >
      <div className={centre ? "flex flex-col items-center" : ""}>
        {view.kicker && <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-yellow)]">{view.kicker}</p>}
        {wrap ? wrap(headline) : <div className="mt-5">{headline}</div>}
        {view.text && <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{view.text}</p>}
      </div>
      <div className={`mt-8 ${centre ? "flex flex-col items-center" : ""} ${split ? "lg:mt-0" : ""}`}>
        {view.email && (
          <a
            href={`mailto:${view.email}`}
            className="inline-flex rounded-full bg-white px-6 py-3 font-semibold text-[var(--brand-navy)] outline-offset-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-white"
          >
            {view.email}
          </a>
        )}
        {view.links.length > 0 && (
          <ul className={`flex max-w-xl flex-wrap gap-2 ${view.email ? "mt-6" : ""} ${centre ? "justify-center" : ""}`}>
            {view.links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/[0.06] px-4 py-2 text-sm font-semibold outline-offset-4 transition-colors hover:border-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                >
                  {link.label}
                  <ArrowUpRight className="size-3.5 opacity-70" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * The share card grown to a whole page: the blue, the rings, his portrait standing on the
 * bottom edge, and beside it the words. The page the site had before there were designs to
 * pick from; `children` is what a design lays over it (the dark of "Lights off").
 */
export function Poster({ view, children, ref }: { view: SoonView; children?: ReactNode; ref?: Ref<HTMLElement> }) {
  const { picture, page } = view;
  return (
    <main ref={ref} className="soon" style={{ background: BLUE_CARD }}>
      {picture && (
        <>
          <PortraitStage src={picture} size="h-[80%]" className="hidden lg:block" />
          {/* On a phone the portrait stands under the words, in the middle. Its height is a share of the screen, not of the page, so the words above it can grow without it growing into them. */}
          <PortraitStage src={picture} side="center" size="h-[40svh] short:h-[30svh]" className="lg:hidden" />
        </>
      )}
      <Brand page={page} className="p-6 sm:p-10 lg:p-14" />
      <div className={`relative px-6 pb-10 sm:px-10 lg:mt-auto lg:max-w-[52%] lg:p-14 ${picture ? "max-lg:pb-[43svh] max-lg:short:pb-[32svh]" : "my-auto"}`}>
        <Words view={view} />
        {view.motto && <p className="mt-8 text-2xl font-bold tracking-tight max-lg:hidden [@media(max-height:820px)]:hidden">{view.motto}</p>}
      </div>
      {children}
    </main>
  );
}
