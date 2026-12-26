import { useEffect, useRef, type CSSProperties } from "react";
import { cut, DEFAULT_LINES, timesToFill } from "@/content/lines";
import { whileVisible } from "@/lib/reach";

/** A brand of a moving strip: its name, its logo if it has one, and where a press on it leads. */
export interface StripBrand {
  name: string;
  logo?: string;
  href?: string;
}

/**
 * The one stand-in logo, shown for every brand whose own logo has not been added yet. The
 * other looks of the Clients section draw it too, some at another size.
 */
export function PlaceholderLogo({ className = "size-9 md:size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={`shrink-0 text-accent ${className}`} aria-hidden>
      <rect x="1" y="1" width="38" height="38" rx="11" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.45" />
      <circle cx="15" cy="15" r="5" fill="currentColor" />
      <rect x="22" y="10" width="9" height="9" rx="2.5" fill="currentColor" fillOpacity="0.55" />
      <path d="M10 30l6.5-8 4.5 5 3-3.5 6 6.5H10Z" fill="currentColor" fillOpacity="0.8" />
    </svg>
  );
}

const discs = {
  strip: { disc: "size-14 md:size-19", mark: "size-7 md:size-9" },
  tile: { disc: "size-16 md:size-20", mark: "size-8 md:size-10" },
  small: { disc: "size-12 sm:size-14", mark: "size-6 sm:size-7" },
  capsule: { disc: "size-8 sm:size-11", mark: "size-4 sm:size-5" },
};

/**
 * The white disc every logo sits on, as in the tools strip: always white, so logos keep their
 * own colours in the dark and the light theme and all brands look alike. The logo gets the
 * largest square that stays inside the circle. The name is written beside it, so the picture
 * says nothing of its own.
 */
export function BrandDisc({ logo, size = "strip" }: { logo?: string; size?: keyof typeof discs }) {
  const at = discs[size];
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-white ring-1 ring-black/10 ${at.disc}`}>
      {logo ? (
        <img src={logo} alt="" loading="lazy" decoding="async" className="size-[72%] object-contain" />
      ) : (
        <PlaceholderLogo className={at.mark} />
      )}
    </span>
  );
}

function Tile({ brand }: { brand: StripBrand }) {
  const face = (
    <>
      <BrandDisc logo={brand.logo} />
      {brand.name && (
        <span className="whitespace-nowrap pr-5 text-lg font-bold tracking-tight md:pr-6 md:text-xl">{brand.name}</span>
      )}
    </>
  );
  // Round at both ends, like the tiles of the tools strip.
  const box = "flex min-h-18 items-center gap-3.5 glass-lite rounded-full p-2 md:min-h-23 md:p-2";
  return (
    <li className="shrink-0">
      {brand.href ? (
        <a href={brand.href} target="_blank" rel="noreferrer" aria-label={brand.name || undefined} className={box}>
          {face}
        </a>
      ) : (
        <div className={box}>{face}</div>
      )}
    </li>
  );
}

/**
 * One line of tiles that moves sideways for ever. The list is drawn twice, so the loop has no
 * seam; a list too short to cover the screen is repeated in both halves. The time of one round
 * follows the number of tiles (--tiles), so every line moves at the same pace.
 */
function Row({ brands, reverse }: { brands: StripBrand[]; reverse: boolean }) {
  const group =
    "flex shrink-0 gap-3 pr-3 md:gap-4 md:pr-4 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:pr-0";

  const times = timesToFill(brands.length, 10);

  return (
    <div
      style={{ "--tiles": brands.length * times } as CSSProperties}
      className={`strip-row flex w-max hover:[animation-play-state:paused] group-data-[run=false]:[animation-play-state:paused] motion-reduce:w-auto ${
        reverse
          ? "motion-safe:animate-[marquee_calc(var(--tiles)*5s)_linear_infinite_reverse]"
          : "motion-safe:animate-[marquee_calc(var(--tiles)*5s)_linear_infinite]"
      }`}
    >
      <ul className={group}>
        {brands.map((brand, index) => (
          <Tile key={index} brand={brand} />
        ))}
      </ul>
      {Array.from({ length: times * 2 - 1 }, (_, copy) => (
        <ul key={copy} className={`${group} motion-reduce:hidden`} aria-hidden>
          {brands.map((brand, index) => (
            <Tile key={index} brand={brand} />
          ))}
        </ul>
      ))}
    </div>
  );
}

/**
 * Brands as moving strips of glass tiles. One list, cut into as many lines as asked for; with
 * no number, two, or one for a short list. How fast they move is set in Effects (index.css, "Effects").
 */
export default function LogoStrip({ brands, lines, className = "" }: { brands: StripBrand[]; lines?: number; className?: string }) {
  const rows = cut(brands, lines ?? (brands.length >= 12 ? DEFAULT_LINES : 1));

  // The strips stand still until they are on screen, and stop again once they have left it.
  const stripsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strips = stripsRef.current;
    if (!strips) return;
    return whileVisible(strips, (visible) => {
      strips.dataset.run = String(visible);
    });
  }, []);

  // The edges fade out, so tiles do not pop in and out at the sides of the screen. The
  // padding above and below is room for the tiles' shadows inside the clipped strip.
  return (
    <div
      ref={stripsRef}
      data-run="false"
      className={`strip strip-tiles group -mb-5 grid gap-3 overflow-hidden py-5 motion-safe:[mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)] motion-reduce:px-4 md:gap-4 ${className}`}
    >
      {rows.map((row, index) => (
        <Row key={index} brands={row} reverse={index % 2 === 1} />
      ))}
    </div>
  );
}
