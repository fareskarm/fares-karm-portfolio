import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import LogoMark from "@/components/LogoMark";
import MusicToggle from "@/components/MusicToggle";
import SiteMenu, { MenuIcon } from "@/components/SiteMenu";
import ThemeToggle from "@/components/ThemeToggle";
import { HEADER_LOOKS, oneOf, type HeaderLook } from "@/content/looks";
import { menuTone, shownLinks, showsName } from "@/content/page";
import { useContent } from "@/content/store";

// Over the hero film the glass is almost clear and its text white; once the film has
// passed it takes the page's own glass and colours.
const overFilm =
  "text-white [--glass-tint:#ffffff] [--liquid-fill:9%] [--glass-edge:rgba(255,255,255,0.55)] [--glass-sheen:rgba(255,255,255,0.08)] [--glass-shade:transparent] [--glass-shadow:0_12px_30px_-20px_rgba(0,0,0,0.7)]";

// The same glass with nothing of it left to see: the "clear" look over the film. Kept as
// glass, so the capsule forms out of it once the film has passed and nothing is redrawn.
const noGlass =
  "text-white [text-shadow:0_1px_14px_rgba(0,0,0,0.45)] [--liquid-fill:0%] [--glass-edge:transparent] [--glass-sheen:transparent] [--glass-shade:transparent] [--glass-shadow:0_0_0_0_transparent] [backdrop-filter:none]! [-webkit-backdrop-filter:none]!";

// Where the links stop fitting and fold behind the menu button (index.css, ".nav-link").
const WIDE = "(min-width: 768px)";
const onWide = (changed: () => void) => {
  const query = matchMedia(WIDE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/**
 * The header. Built as a capsule of liquid glass that floats over the page: what scrolls
 * under it bends at its rim. On a wide screen it can be laid out five other ways, picked in
 * the dashboard (Header and footer); on a phone it is always the capsule, which the phone
 * menus open from. `look` is a look asked for by a preview's address, before it is picked.
 */
export default function SiteHeader({ look: asked }: { look?: string | null }) {
  const { page } = useContent();
  const nav = shownLinks(page);
  const wide = useSyncExternalStore(onWide, () => matchMedia(WIDE).matches);
  const look: HeaderLook = wide ? oneOf(HEADER_LOOKS, asked ?? page.header) : "capsule";
  const [overHero, setOverHero] = useState(true);
  // The links folded into a menu, on screens too narrow to show them in the capsule.
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  // A menu that covers the page dresses the capsule for itself, not for what is behind.
  const tone = open ? menuTone(page.menu) : null;
  const film = tone ? tone === "film" : overHero;
  const covers = menuTone(page.menu) !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onPress = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!menuRef.current?.contains(target) && !target.closest?.(".site-menu")) close();
    };
    // Under a menu that covers it the page stays where it is; a long menu scrolls itself.
    const onWheel = (event: WheelEvent) => {
      if (covers && !(event.target as Element).closest?.(".menu-scroll")) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    window.addEventListener("resize", close);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener("resize", close);
      window.removeEventListener("wheel", onWheel);
    };
  }, [open, covers]);

  useEffect(() => {
    const hero = document.getElementById("top");
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setOverHero(entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  const glass = film ? overFilm : "text-fg";
  const piece = "liquid pointer-events-auto flex h-14 items-center rounded-full";

  const logo = (
    <a href="#top" aria-label={page.name} className="flex items-center gap-2.5 font-semibold tracking-tight">
      {/* Over the film the header is always light on dark, whichever look the page is in. */}
      <LogoMark className="h-6 w-auto" logo={film ? { src: page.logo.src, light: "" } : page.logo} />
      {showsName(page) && <span className="whitespace-nowrap">{page.name}</span>}
    </a>
  );
  const links = nav.map((item) => (
    <a key={item.id} href={item.href} data-label={item.label} className="nav-link rounded-full px-3 py-2 text-sm">
      {item.label}
    </a>
  ));
  // A site with no music and one look has no switch to show.
  const hasSwitches = page.music.on || page.look.modes === "both";
  const switches = (
    <>
      <MusicToggle />
      {/* A site with one look has nothing to switch. */}
      {page.look.modes === "both" && <ThemeToggle />}
      <div ref={menuRef} className={nav.length ? "md:hidden" : "hidden"}>
        <button
          type="button"
          aria-label={open ? "Close the menu" : "Open the menu"}
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((was) => !was)}
          className="grid size-9 cursor-pointer place-items-center rounded-full transition-colors hover:bg-[color-mix(in_srgb,currentColor_14%,transparent)]"
        >
          <MenuIcon open={open} />
        </button>
      </div>
    </>
  );

  let body: ReactNode;
  if (look === "centre") {
    // The links in the true middle of the capsule, whatever the logo and the switches weigh.
    body = (
      <div data-liquid data-built="frame" className={`${piece} mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] pl-5 pr-2.5 ${glass}`}>
        <div className="justify-self-start">{logo}</div>
        <nav className="flex items-center gap-1" aria-label="Main">
          {links}
        </nav>
        <div className="flex items-center gap-1 justify-self-end">{switches}</div>
      </div>
    );
  } else if (look === "island") {
    // No wider than what it holds, in the middle of the top.
    body = (
      <div data-liquid data-built="frame" className={`${piece} mx-auto w-fit max-w-full gap-4 pl-5 pr-2.5 ${glass}`}>
        {logo}
        <span className="h-5 w-px bg-current opacity-20" aria-hidden />
        <nav className="flex items-center gap-1" aria-label="Main">
          {links}
          {switches}
        </nav>
      </div>
    );
  } else if (look === "pieces") {
    // Three capsules: the logo, the links, the switches.
    body = (
      <div data-built="frame" className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div data-liquid className={`${piece} justify-self-start px-5 ${glass}`}>
          {logo}
        </div>
        {nav.length > 0 && (
          <nav data-liquid className={`${piece} gap-1 px-3 ${glass}`} aria-label="Main">
            {links}
          </nav>
        )}
        {hasSwitches && (
          <div data-liquid className={`${piece} col-start-3 gap-1 justify-self-end px-2.5 ${glass}`}>
            {switches}
          </div>
        )}
      </div>
    );
  } else if (look === "bar") {
    // From edge to edge and against the top. Too wide a piece for the lens, which is drawn
    // for a rim: it takes the plain blur of the stylesheet.
    body = (
      <div data-built="frame" className={`liquid pointer-events-auto ${glass}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between pl-6 pr-3.5">
          {logo}
          <nav className="flex items-center gap-1" aria-label="Main">
            {links}
            {switches}
          </nav>
        </div>
      </div>
    );
  } else {
    // The capsule. "clear" is the same capsule with no glass to it while the film plays.
    body = (
      <div
        data-liquid
        data-built="frame"
        className={`${piece} mx-auto max-w-6xl justify-between pl-5 pr-2.5 ${look === "clear" && film && !open ? noGlass : glass}`}
      >
        {logo}
        <nav className="flex items-center gap-1" aria-label="Main">
          {links}
          {switches}
        </nav>
      </div>
    );
  }

  return (
    <header className={`pointer-events-none fixed inset-x-0 z-50 ${look === "bar" ? "top-0" : "top-3 px-3 sm:px-4"}`}>
      {/* Before the capsule, so the capsule and its button stay over a menu that covers the
          screen. With no links there is no menu to fold them into. */}
      {nav.length > 0 && (
        <div className="md:hidden">
          <SiteMenu
            style={page.menu}
            links={nav}
            open={open}
            motto={page.footer.motto}
            onClose={() => setOpen(false)}
            onPick={() => setOpen(false)}
          />
        </div>
      )}
      {body}
    </header>
  );
}
